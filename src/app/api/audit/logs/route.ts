import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  search: z.string().optional(),
  from_date: z.string().optional(),
  to_date: z.string().optional(),
  user_id: z.string().optional()
});

type MemberRecord = {
  institution_id: string | null;
  role: "admin" | "trader" | "viewer";
};

type AuditRowDB = {
  id: string;
  action: string;
  user_id: string | null;
  ip_address: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  user: { full_name: string | null } | Array<{ full_name: string | null }> | null;
};

type AuthClient = {
  auth: {
    getUser: () => Promise<{ data: { user: { id: string } | null } }>;
  };
};

type MembershipClient = {
  from: {
    (table: "users"): {
      select: (columns: "institution_id, role") => {
        eq: (column: "id", value: string) => {
          maybeSingle: () => Promise<{
            data: MemberRecord | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
  };
};

type AuditQueryBuilder = {
  ilike: (column: "action", value: string) => AuditQueryBuilder;
  gte: (column: "created_at", value: string) => AuditQueryBuilder;
  lte: (column: "created_at", value: string) => AuditQueryBuilder;
  eq: (column: "institution_id" | "user_id", value: string) => AuditQueryBuilder;
  order: (
    column: "created_at",
    options: { ascending: boolean }
  ) => {
    range: (
      from: number,
      to: number
    ) => Promise<{
      data: AuditRowDB[] | null;
      error: { message: string } | null;
      count: number | null;
    }>;
  };
};

type AuditLogsClient = {
  from: {
    (table: "audit_logs"): {
      select: (
        columns: "id, action, user_id, ip_address, metadata, created_at, user:users(full_name)",
        options: { count: "exact" }
      ) => {
        eq: (column: "institution_id", value: string) => AuditQueryBuilder;
      };
    };
  };
};

export async function GET(request: Request) {
  const supabase = await createClient();
  const authClient = supabase as unknown as AuthClient;
  const membershipClient = supabase as unknown as MembershipClient;
  const auditClient = supabase as unknown as AuditLogsClient;

  const {
    data: { user }
  } = await authClient.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: member, error: memberError } = await membershipClient
    .from("users")
    .select("institution_id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (memberError || !member?.institution_id) {
    return NextResponse.json({ error: "Institution membership not found." }, { status: 403 });
  }

  if (member.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    page: url.searchParams.get("page") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
    search: url.searchParams.get("search") ?? undefined,
    from_date: url.searchParams.get("from_date") ?? undefined,
    to_date: url.searchParams.get("to_date") ?? undefined,
    user_id: url.searchParams.get("user_id") ?? undefined
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters." }, { status: 400 });
  }

  const { page, limit, search, from_date, to_date, user_id } = parsed.data;
  const offset = (page - 1) * limit;
  const to = offset + limit - 1;

  let query = auditClient
    .from("audit_logs")
    .select("id, action, user_id, ip_address, metadata, created_at, user:users(full_name)", { count: "exact" })
    .eq("institution_id", member.institution_id);

  if (search && search.trim()) {
    query = query.ilike("action", `%${search.trim()}%`);
  }

  if (from_date) {
    query = query.gte("created_at", new Date(`${from_date}T00:00:00`).toISOString());
  }

  if (to_date) {
    query = query.lte("created_at", new Date(`${to_date}T23:59:59.999`).toISOString());
  }

  if (user_id) {
    query = query.eq("user_id", user_id);
  }

  const { data, error, count } = await query.order("created_at", { ascending: false }).range(offset, to);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const logs = (data ?? []).map((row) => {
    const userData = row.user && Array.isArray(row.user) ? row.user[0] : row.user;
    return {
      id: row.id,
      action: row.action,
      user_id: row.user_id,
      user_full_name: userData?.full_name ?? null,
      ip_address: row.ip_address,
      metadata: row.metadata,
      created_at: row.created_at
    };
  });

  return NextResponse.json(
    {
      success: true,
      page,
      limit,
      total: count ?? 0,
      logs
    },
    { status: 200 }
  );
}
