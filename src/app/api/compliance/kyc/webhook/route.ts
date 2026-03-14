import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { z } from "zod";

const webhookSchema = z.object({
  institution_id: z.string().uuid(),
  status: z.enum(["approved", "rejected"]),
  provider_ref: z.string().min(1)
});

type AdminSupabaseClient = {
  from: {
    (table: "kyc_records"): {
      update: (values: { status: "approved" | "rejected"; updated_at: string }) => {
        eq: (column: "institution_id", value: string) => {
          eq: (column: "provider_ref", value: string) => Promise<{ error: { message: string } | null }>;
        };
      };
    };
    (table: "institutions"): {
      update: (values: { kyc_status: "approved" | "rejected" }) => {
        eq: (column: "id", value: string) => Promise<{ error: { message: string } | null }>;
      };
    };
  };
  rpc: (
    fn: "create_audit_log",
    args: {
      p_action: string;
      p_metadata: Record<string, unknown>;
    }
  ) => Promise<{ error: { message: string } | null }>;
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = webhookSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: "Missing SUPABASE_SERVICE_ROLE_KEY." }, { status: 500 });
  }

  const supabase = createAdminClient(supabaseUrl, serviceRoleKey) as unknown as AdminSupabaseClient;
  const nowIso = new Date().toISOString();

  const { institution_id, status, provider_ref } = parsed.data;

  const { error: kycError } = await supabase
    .from("kyc_records")
    .update({
      status,
      updated_at: nowIso
    })
    .eq("institution_id", institution_id)
    .eq("provider_ref", provider_ref);

  if (kycError) {
    return NextResponse.json({ error: kycError.message }, { status: 500 });
  }

  const { error: institutionError } = await supabase
    .from("institutions")
    .update({ kyc_status: status })
    .eq("id", institution_id);

  if (institutionError) {
    return NextResponse.json({ error: institutionError.message }, { status: 500 });
  }

  await supabase.rpc("create_audit_log", {
    p_action: "kyc_status_updated",
    p_metadata: {
      institution_id,
      provider_ref,
      status
    }
  });

  return NextResponse.json({ received: true }, { status: 200 });
}
