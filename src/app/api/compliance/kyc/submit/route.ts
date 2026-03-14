import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const fieldSchema = z.object({
  legal_name: z.string().min(2),
  registration_number: z.string().min(1),
  country: z.string().min(1),
  business_type: z.enum(["Hedge Fund", "Family Office", "Corporate Treasury", "Bank", "Other"]),
  website_url: z.string().url(),
  beneficial_owners: z.string().min(2)
});

const ownersSchema = z
  .array(
    z.object({
      full_name: z.string().min(2),
      nationality: z.string().min(2),
      ownership_percent: z.coerce.number().min(0.01),
      date_of_birth: z.string().min(1)
    })
  )
  .min(1)
  .max(3);

type KycSubmitClient = {
  auth: {
    getUser: () => Promise<{ data: { user: { id: string } | null } }>;
  };
  from: {
    (table: "users"): {
      select: (columns: "institution_id") => {
        eq: (column: "id", value: string) => {
          maybeSingle: () => Promise<{ data: { institution_id: string | null } | null; error: { message: string } | null }>;
        };
      };
    };
    (table: "institutions"): {
      update: (values: { kyc_status: "pending" }) => {
        eq: (column: "id", value: string) => Promise<{ error: { message: string } | null }>;
      };
    };
    (table: "kyc_records"): {
      upsert: (values: {
        institution_id: string;
        provider: "sumsub";
        provider_ref: string;
        status: "pending";
        submitted_at: string;
        updated_at: string;
      }) => Promise<{ error: { message: string } | null }>;
    };
  };
  storage: {
    from: (bucket: "kyc-documents") => {
      upload: (
        path: string,
        fileBody: Blob,
        options: { upsert: boolean; contentType: string }
      ) => Promise<{ error: { message: string } | null }>;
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

function sanitizeFilename(filename: string) {
  return filename.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export async function POST(request: Request) {
  const supabase = (await createClient()) as unknown as KycSubmitClient;

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();

  const parsedFields = fieldSchema.safeParse({
    legal_name: formData.get("legal_name"),
    registration_number: formData.get("registration_number"),
    country: formData.get("country"),
    business_type: formData.get("business_type"),
    website_url: formData.get("website_url"),
    beneficial_owners: formData.get("beneficial_owners")
  });

  if (!parsedFields.success) {
    return NextResponse.json({ error: "Invalid compliance form payload." }, { status: 400 });
  }

  const ownersParsed = ownersSchema.safeParse(JSON.parse(parsedFields.data.beneficial_owners) as unknown);
  if (!ownersParsed.success) {
    return NextResponse.json({ error: "Beneficial owners data is invalid." }, { status: 400 });
  }

  const certificate = formData.get("certificate");
  const proofAddress = formData.get("proof_address");
  const amlPolicy = formData.get("aml_policy");

  if (!(certificate instanceof File) || !(proofAddress instanceof File) || !(amlPolicy instanceof File)) {
    return NextResponse.json({ error: "All required documents must be uploaded." }, { status: 400 });
  }

  const { data: membership, error: membershipError } = await supabase
    .from("users")
    .select("institution_id")
    .eq("id", user.id)
    .maybeSingle();

  if (membershipError || !membership?.institution_id) {
    return NextResponse.json({ error: "Institution membership not found." }, { status: 403 });
  }

  const institutionId = membership.institution_id;
  const nowIso = new Date().toISOString();

  const uploads: Array<{ key: string; file: File }> = [
    { key: "certificate", file: certificate },
    { key: "proof_address", file: proofAddress },
    { key: "aml_policy", file: amlPolicy }
  ];

  for (const item of uploads) {
    const path = `${institutionId}/${item.key}-${Date.now()}-${sanitizeFilename(item.file.name)}`;
    const { error: uploadError } = await supabase.storage.from("kyc-documents").upload(path, item.file, {
      upsert: true,
      contentType: item.file.type || "application/octet-stream"
    });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }
  }

  const providerRef = randomUUID();

  const { error: recordError } = await supabase.from("kyc_records").upsert({
    institution_id: institutionId,
    provider: "sumsub",
    provider_ref: providerRef,
    status: "pending",
    submitted_at: nowIso,
    updated_at: nowIso
  });

  if (recordError) {
    return NextResponse.json({ error: recordError.message }, { status: 500 });
  }

  const { error: institutionUpdateError } = await supabase
    .from("institutions")
    .update({ kyc_status: "pending" })
    .eq("id", institutionId);

  if (institutionUpdateError) {
    return NextResponse.json({ error: institutionUpdateError.message }, { status: 500 });
  }

  await supabase.rpc("create_audit_log", {
    p_action: "kyc_submitted",
    p_metadata: {
      provider: "sumsub",
      provider_ref: providerRef,
      legal_name: parsedFields.data.legal_name,
      country: parsedFields.data.country,
      business_type: parsedFields.data.business_type,
      owners: ownersParsed.data
    }
  });

  return NextResponse.json({ success: true }, { status: 200 });
}
