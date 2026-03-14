import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";

type SnapshotApiClient = {
  from: {
    (table: "portfolio_snapshots"): {
      select: (columns: "snapshot_at, total_aum_usd, btc_value, eth_value") => {
        eq: (column: "institution_id", value: string) => {
          order: (column: "snapshot_at", options: { ascending: boolean }) => {
            limit: (value: number) => Promise<{
              data: Array<{
                snapshot_at: string;
                total_aum_usd: string;
                btc_value: string;
                eth_value: string;
              }> | null;
              error: { message: string } | null;
            }>;
          };
        };
      };
    };
  };
};

export async function GET() {
  const supabase = await createClient();
  const userContext = await getUserContext(supabase as unknown as SupabaseUserContextClient);

  if (!userContext) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = supabase as unknown as SnapshotApiClient;

  const { data, error } = await db
    .from("portfolio_snapshots")
    .select("snapshot_at, total_aum_usd, btc_value, eth_value")
    .eq("institution_id", userContext.institution.id)
    .order("snapshot_at", { ascending: true })
    .limit(30);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ snapshots: data ?? [] }, { status: 200 });
}