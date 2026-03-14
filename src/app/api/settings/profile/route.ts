import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const payloadSchema = z.object({
  full_name: z.string().min(1)
});

type ProfileClient = {
  auth: {
    getUser: () => Promise<{ data: { user: { id: string } | null } }>;
  };
  from: {
    (table: "users"): {
      update: (values: { full_name: string }) => {
        eq: (column: "id", value: string) => Promise<{ error: { message: string } | null }>;
      };
    };
  };
};

export async function PATCH(request: Request) {
  const supabase = (await createClient()) as unknown as ProfileClient;

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const { error } = await supabase.from("users").update({ full_name: parsed.data.full_name }).eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
