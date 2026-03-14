import { Suspense } from "react";
import { redirect } from "next/navigation";
import { KycGateBanner } from "@/components/features/kyc-gate-banner";
import { Sidebar } from "@/components/features/sidebar";
import { ShellHeader } from "@/components/features/shell-header";
import { StatsSkeleton } from "@/components/features/dashboard/stats-skeleton";
import { createClient } from "@/lib/supabase/server";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";

type AuditNotificationRow = {
  id: string;
  action: string;
  created_at: string;
  user: { full_name: string | null } | Array<{ full_name: string | null }> | null;
};

type LayoutQueryClient = {
  from: {
    (table: "audit_logs"): {
      select: (columns: "id, action, created_at, user:users(full_name)") => {
        eq: (column: "institution_id", value: string) => {
          order: (column: "created_at", options: { ascending: boolean }) => {
            limit: (value: number) => Promise<{
              data: AuditNotificationRow[] | null;
              error: { message: string } | null;
            }>;
          };
        };
      };
    };
  };
};

export default async function DashboardLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const userContext = await getUserContext(supabase as unknown as SupabaseUserContextClient);

  if (!userContext) {
    redirect("/login");
  }

  const queryClient = supabase as unknown as LayoutQueryClient;
  const { data: rawNotifications } = await queryClient
    .from("audit_logs")
    .select("id, action, created_at, user:users(full_name)")
    .eq("institution_id", userContext.institution.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const notifications = (rawNotifications ?? []).map((item) => {
    const user = item.user && Array.isArray(item.user) ? item.user[0] : item.user;
    return {
      id: item.id,
      action: item.action,
      createdAt: item.created_at,
      userName: user?.full_name ?? "Unknown"
    };
  });

  return (
    <div className="min-h-screen bg-primary-900 text-foreground">
      <Sidebar institutionName={userContext.institution.name} role={userContext.userRecord.role} kycStatus={userContext.institution.kyc_status} />
      <main className="ml-[240px] min-h-screen px-6 py-6">
        <ShellHeader
          fullName={userContext.userRecord.full_name}
          kycStatus={userContext.institution.kyc_status}
          notifications={notifications}
        />
        <KycGateBanner />
        <Suspense fallback={<StatsSkeleton />}>
          {children}
        </Suspense>
      </main>
    </div>
  );
}
