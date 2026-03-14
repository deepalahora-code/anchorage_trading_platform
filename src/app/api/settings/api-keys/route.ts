import { createHash, randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const createSchema = z.object({
  name: z.string().min(1),
  scopes: z.array(z.enum(["read", "trade", "withdraw"])).min(1)
});

type MemberRecord = {
  institution_id: string | null;
  role: "admin" | "trader" | "viewer";
};

type ApiKeyRecord = {
  id: string;
  name: string;
  key_hash: string;
  scopes: string[] | null;
  last_used_at: string | null;
  created_at: string;
};

type ApiKeysClient = {
  auth: {
    getUser: () => Promise<{ data: { user: { id: string } | null } }>;
  };
  from: {
    (table: "users"): {
      select: (columns: "institution_id, role") => {
        eq: (column: "id", value: string) => {
          maybeSingle: () => Promise<{ data: MemberRecord | null; error: { message: string } | null }>;
        };
      };
    };
    (table: "api_keys"): {
      insert: (values: { institution_id: string; name: string; key_hash: string; scopes: string[] }) => Promise<{
        error: { message: string } | null;
      }>;
      select: (columns: "id, name, key_hash, scopes, last_used_at, created_at") => {
        eq: (
          column: "institution_id",
          value: string
        ) => Promise<{ data: ApiKeyRecord[] | null; error: { message: string } | null }>;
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

async function getMemberContext(client: ApiKeysClient, userId: string) {
  const { data: member, error } = await client.from("users").select("institution_id, role").eq("id", userId).maybeSingle();
  if (error || !member?.institution_id) return null;
  return member;
}

export async function POST(request: Request) {
  const supabase = (await createClient()) as unknown as ApiKeysClient;

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const member = await getMemberContext(supabase, user.id);
  if (!member) {
    return NextResponse.json({ error: "Institution membership not found." }, { status: 403 });
  }
  if (member.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const institutionId = member.institution_id as string;

  const body = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const plaintextKey = `anc_live_${randomBytes(32).toString("hex")}`;
  const keyHash = createHash("sha256").update(plaintextKey).digest("hex");

  const { error: insertError } = await supabase.from("api_keys").insert({
    institution_id: institutionId,
    name: parsed.data.name,
    key_hash: keyHash,
    scopes: parsed.data.scopes
  });

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  await supabase.rpc("create_audit_log", {
    p_action: "api_key_created",
    p_metadata: {
      name: parsed.data.name,
      scopes: parsed.data.scopes
    }
  });

  return NextResponse.json({ success: true, key: plaintextKey }, { status: 200 });
}

export async function GET() {
  const supabase = (await createClient()) as unknown as ApiKeysClient;

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const member = await getMemberContext(supabase, user.id);
  if (!member) {
    return NextResponse.json({ error: "Institution membership not found." }, { status: 403 });
  }
  if (member.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const institutionId = member.institution_id as string;

  const { data, error } = await supabase
    .from("api_keys")
    .select("id, name, key_hash, scopes, last_used_at, created_at")
    .eq("institution_id", institutionId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, keys: data ?? [] }, { status: 200 });
}
