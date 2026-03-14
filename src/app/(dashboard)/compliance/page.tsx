import { redirect } from "next/navigation";
import { KYCApprovedView } from "@/components/features/compliance/kyc-approved-view";
import { KYCPendingView } from "@/components/features/compliance/kyc-pending-view";
import { KYCRejectedView } from "@/components/features/compliance/kyc-rejected-view";
import { KYCStartView } from "@/components/features/compliance/kyc-start-view";
import { createClient } from "@/lib/supabase/server";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";

type KycStatus = "pending" | "approved" | "rejected";

type KycRecord = {
  id: string;
  provider: string | null;
  status: string | null;
  submitted_at: string | null;
  updated_at: string | null;
};

type ComplianceSupabaseClient = SupabaseUserContextClient & {
  from: {
    (table: "kyc_records"): {
      select: (columns: string) => {
        eq: (column: "institution_id", value: string) => {
          order: (column: "updated_at", options: { ascending: boolean }) => {
            limit: (value: number) => Promise<{ data: KycRecord[] | null; error: { message: string } | null }>;
          };
        };
      };
    };
  };
};

export default async function CompliancePage() {
  const supabase = (await createClient()) as unknown as ComplianceSupabaseClient;
  const userContext = await getUserContext(supabase);

  if (!userContext) {
    redirect("/login");
  }

  const { data: records } = await supabase
    .from("kyc_records")
    .select("id, provider, status, submitted_at, updated_at")
    .eq("institution_id", userContext.institution.id)
    .order("updated_at", { ascending: false })
    .limit(1);

  const latestRecord = records?.[0] ?? null;
  const kycStatus = userContext.institution.kyc_status as KycStatus;

  if (!latestRecord) {
    return (
      <section className="mx-auto max-w-6xl">
        <KYCStartView institutionName={userContext.institution.name} />
      </section>
    );
  }

  if (kycStatus === "approved") {
    return (
      <section className="mx-auto max-w-6xl">
        <KYCApprovedView
          institutionName={userContext.institution.name}
          provider={latestRecord.provider ?? "sumsub"}
          approvedAt={latestRecord.updated_at ?? latestRecord.submitted_at}
          tier={userContext.institution.tier}
        />
      </section>
    );
  }

  if (kycStatus === "rejected") {
    return (
      <section className="mx-auto max-w-6xl">
        <KYCRejectedView
          institutionName={userContext.institution.name}
          provider={latestRecord.provider ?? "sumsub"}
          updatedAt={latestRecord.updated_at}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl">
      <KYCPendingView submittedAt={latestRecord.submitted_at} />
    </section>
  );
}
