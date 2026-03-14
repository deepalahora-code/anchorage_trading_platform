import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type MemberRecord = {
  institution_id: string | null;
  role: "admin" | "trader" | "viewer";
};

type ApiKeyRecord = {
  id: string;
  institution_id: string;
};

type ApiKeyDeleteClient = {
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
      select: (columns: "id, institution_id") => {
        eq: (column: "id", value: string) => {
          maybeSingle: () => Promise<{ data: ApiKeyRecord | null; error: { message: string } | null }>;
        };
      };
      delete: () => {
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

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const supabase = (await createClient()) as unknown as ApiKeyDeleteClient;

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: member, error: memberError } = await supabase.from("users").select("institution_id, role").eq("id", user.id).maybeSingle();

  if (memberError || !member?.institution_id) {
    return NextResponse.json({ error: "Institution membership not found." }, { status: 403 });
  }
  if (member.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { data: key, error: keyError } = await supabase.from("api_keys").select("id, institution_id").eq("id", params.id).maybeSingle();
  if (keyError || !key) {
    return NextResponse.json({ error: "API key not found." }, { status: 404 });
  }

  if (key.institution_id !== member.institution_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { error: deleteError } = await supabase.from("api_keys").delete().eq("id", params.id);
  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  await supabase.rpc("create_audit_log", {
    p_action: "api_key_revoked",
    p_metadata: {
      keyId: params.id
    }
  });

  return NextResponse.json({ success: true }, { status: 200 });
}
