import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

type SupabaseError = { message: string } | null;

type UsersTable = {
  select: (columns: string) => {
    eq: (column: string, value: string) => {
      maybeSingle: () => Promise<{
        data: { institution_id: string | null } | null;
        error: SupabaseError;
      }>;
    };
  };
  insert: (values: {
    id: string;
    institution_id: string;
    role: "admin";
    full_name: string;
    mfa_enabled: boolean;
  }) => Promise<{ error: SupabaseError }>;
};

type InstitutionsTable = {
  insert: (values: {
    name: string;
    country: string;
    tier: "standard";
    kyc_status: "pending";
  }) => {
    select: (columns: string) => {
      single: () => Promise<{
        data: { id: string } | null;
        error: SupabaseError;
      }>;
    };
  };
  delete: () => {
    eq: (column: string, value: string) => Promise<{ error: SupabaseError }>;
  };
};

type SupabaseRouteClient = {
  auth: {
    getUser: () => Promise<{
      data: { user: { id: string } | null };
      error: SupabaseError;
    }>;
  };
  from: {
    (table: "users"): UsersTable;
    (table: "institutions"): InstitutionsTable;
  };
  rpc: (
    fn: "create_audit_log",
    args: {
      p_action: string;
      p_metadata: Record<string, unknown>;
    }
  ) => Promise<{ error: SupabaseError }>;
};

const onboardingSchema = z.object({
  company: z.object({
    institutionName: z.string().min(2),
    country: z.string().min(1),
    institutionType: z.string().min(1)
  }),
  admin: z.object({
    fullName: z.string().min(1),
    jobTitle: z.string().optional().default(""),
    phoneNumber: z.string().optional().default("")
  })
});

export async function POST(request: Request) {
  const supabase = (await createClient()) as unknown as SupabaseRouteClient;

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = onboardingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid payload",
        issues: parsed.error.flatten()
      },
      { status: 400 }
    );
  }

  const { company, admin } = parsed.data;

  const { data: existing } = await supabase
    .from("users")
    .select("institution_id")
    .eq("id", user.id)
    .maybeSingle();

  if (existing?.institution_id) {
    return NextResponse.json({ error: "Institution already configured" }, { status: 409 });
  }

  const { data: institution, error: institutionError } = await supabase
    .from("institutions")
    .insert({
      name: company.institutionName,
      country: company.country,
      tier: "standard",
      kyc_status: "pending"
    })
    .select("id")
    .single();

  if (institutionError || !institution) {
    return NextResponse.json({ error: institutionError?.message ?? "Failed to create institution" }, { status: 500 });
  }

  const { error: userInsertError } = await supabase.from("users").insert({
    id: user.id,
    institution_id: institution.id,
    role: "admin",
    full_name: admin.fullName,
    mfa_enabled: false
  });

  if (userInsertError) {
    await supabase.from("institutions").delete().eq("id", institution.id);
    return NextResponse.json({ error: userInsertError.message }, { status: 500 });
  }

  await supabase.rpc("create_audit_log", {
    p_action: "institution_created",
    p_metadata: {
      institution_id: institution.id,
      institution_name: company.institutionName,
      country: company.country,
      institution_type: company.institutionType,
      admin_full_name: admin.fullName,
      admin_job_title: admin.jobTitle,
      admin_phone: admin.phoneNumber
    }
  });

  return NextResponse.json({ success: true, institutionId: institution.id }, { status: 200 });
}
