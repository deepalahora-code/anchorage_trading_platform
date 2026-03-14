import { createClient } from "@/lib/supabase/server";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";
import { AccessDenied } from "@/components/features/audit/access-denied";
import { AuditLogTable, type AuditLogRow } from "@/components/features/audit/audit-log-table";

type AuditRowDB = {
  id: string;
  action: string;
  user_id: string | null;
  ip_address: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  user: { full_name: string | null } | Array<{ full_name: string | null }> | null;
};

type AuditPageQueryClient = {
  from: {
    (table: "audit_logs"): {
      select: (
        columns: "id, action, user_id, ip_address, metadata, created_at, user:users(full_name)",
        options: { count: "exact" }
      ) => {
        eq: (column: "institution_id", value: string) => {
          order: (column: "created_at", options: { ascending: boolean }) => {
            range: (
              from: number,
              to: number
            ) => Promise<{ data: AuditRowDB[] | null; error: { message: string } | null; count: number | null }>;
          };
        };
      };
    };
    (table: "users"): {
      select: (columns: "id, full_name") => {
        eq: (
          column: "institution_id",
          value: string
        ) => Promise<{ data: Array<{ id: string; full_name: string | null }> | null; error: { message: string } | null }>;
      };
    };
  };
};

function mapAuditRow(row: AuditRowDB): AuditLogRow {
  const user =
    row.user && Array.isArray(row.user) ? row.user[0] : row.user && !Array.isArray(row.user) ? row.user : null;

  return {
    id: row.id,
    action: row.action,
    user_id: row.user_id,
    user_full_name: user?.full_name ?? null,
    ip_address: row.ip_address,
    metadata: row.metadata,
    created_at: row.created_at
  };
}

export default async function AuditSettingsPage() {
  const supabase = await createClient();
  const userContext = await getUserContext(supabase as unknown as SupabaseUserContextClient);

  if (!userContext || userContext.userRecord.role !== "admin") {
    return <AccessDenied />;
  }

  const queryClient = supabase as unknown as AuditPageQueryClient;

  const [auditResult, usersResult] = await Promise.all([
    queryClient
      .from("audit_logs")
      .select("id, action, user_id, ip_address, metadata, created_at, user:users(full_name)", { count: "exact" })
      .eq("institution_id", userContext.institution.id)
      .order("created_at", { ascending: false })
      .range(0, 49),
    queryClient.from("users").select("id, full_name").eq("institution_id", userContext.institution.id)
  ]);

  const logs = (auditResult.data ?? []).map(mapAuditRow);
  const users = usersResult.data ?? [];

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-white">Audit Logs</h1>
        <p className="text-sm text-slate-400">Institution activity trail. Showing latest {logs.length} records.</p>
      </div>
      <AuditLogTable logs={logs} users={users} />
    </section>
  );
}
