import { AllocationChart } from "@/components/features/dashboard/allocation-chart";
import { AUMChart, type AUMChartPoint } from "@/components/features/dashboard/aum-chart";
import { MetricCards } from "@/components/features/dashboard/metric-cards";
import { RecentOrders, type RecentOrderRow } from "@/components/features/dashboard/recent-orders";
import { createClient } from "@/lib/supabase/server";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";

type DashboardPageClient = {
  from: {
    (table: "assets"): {
      select: (columns: "symbol, balance, wallets!inner(institution_id)") => {
        eq: (column: "wallets.institution_id", value: string) => Promise<{
          data: Array<{ symbol: "BTC" | "ETH"; balance: string }> | null;
          error: { message: string } | null;
        }>;
      };
    };
    (table: "wallets"): {
      select: (columns: "id", options: { head: true; count: "exact" }) => {
        eq: (column: "institution_id", value: string) => {
          eq: (column: "status", value: string) => Promise<{
            count: number | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
    (table: "orders"): {
      select: (
        columns: "id, asset_pair, side, quantity, price, status, created_at",
        options: { count: "exact" }
      ) => {
        eq: (column: "institution_id", value: string) => {
          eq: (column: "status", value: "pending") => {
            order: (column: "created_at", options: { ascending: boolean }) => {
              limit: (value: number) => Promise<{
                count: number | null;
                data: Array<{
                  id: string;
                  asset_pair: string;
                  side: "buy" | "sell";
                  quantity: string;
                  price: string;
                  status: "pending" | "filled" | "cancelled";
                  created_at: string;
                }> | null;
                error: { message: string } | null;
              }>;
            };
          };
        };
      };
    };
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

const BTC_PRICE_USD = 67000;
const ETH_PRICE_USD = 3400;

export default async function DashboardPage() {
  const supabase = await createClient();
  const userContext = await getUserContext(supabase as unknown as SupabaseUserContextClient);

  if (!userContext) {
    return null;
  }

  const institutionId = userContext.institution.id;
  const db = supabase as unknown as DashboardPageClient;

  const [assetsRes, walletsRes, ordersRes, snapshotsRes] = await Promise.all([
    db
      .from("assets")
      .select("symbol, balance, wallets!inner(institution_id)")
      .eq("wallets.institution_id", institutionId),
    db
      .from("wallets")
      .select("id", { head: true, count: "exact" })
      .eq("institution_id", institutionId)
      .eq("status", "active"),
    db
      .from("orders")
      .select("id, asset_pair, side, quantity, price, status, created_at", { count: "exact" })
      .eq("institution_id", institutionId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(5),
    db
      .from("portfolio_snapshots")
      .select("snapshot_at, total_aum_usd, btc_value, eth_value")
      .eq("institution_id", institutionId)
      .order("snapshot_at", { ascending: true })
      .limit(30)
  ]);

  const assets = assetsRes.data ?? [];
  const snapshots = snapshotsRes.data ?? [];

  const totalAumUsd = assets.reduce((sum, asset) => {
    const balance = Number(asset.balance ?? 0);
    const usdValue = asset.symbol === "BTC" ? balance * BTC_PRICE_USD : balance * ETH_PRICE_USD;
    return sum + usdValue;
  }, 0);

  const btcValueUsd = assets
    .filter((asset) => asset.symbol === "BTC")
    .reduce((sum, asset) => sum + Number(asset.balance ?? 0) * BTC_PRICE_USD, 0);

  const ethValueUsd = assets
    .filter((asset) => asset.symbol === "ETH")
    .reduce((sum, asset) => sum + Number(asset.balance ?? 0) * ETH_PRICE_USD, 0);

  const latestSnapshot = snapshots.at(-1);
  const previousSnapshot = snapshots.length > 1 ? snapshots.at(-2) : null;
  const currentAum = Number(latestSnapshot?.total_aum_usd ?? totalAumUsd);
  const previousAum = Number(previousSnapshot?.total_aum_usd ?? currentAum);
  const change24hPct = previousAum > 0 ? ((currentAum - previousAum) / previousAum) * 100 : 0;

  const chartData: AUMChartPoint[] = snapshots.map((snapshot) => ({
    date: snapshot.snapshot_at,
    value: Number(snapshot.total_aum_usd ?? 0)
  }));

  const recentOrders: RecentOrderRow[] = (ordersRes.data ?? []).map((order) => ({
    id: order.id,
    pair: order.asset_pair,
    side: order.side,
    quantity: Number(order.quantity),
    price: Number(order.price),
    status: order.status,
    createdAt: order.created_at
  }));

  return (
    <section className="space-y-6">
      <MetricCards
        activeWallets={walletsRes.count ?? 0}
        change24hPct={change24hPct}
        openOrders={ordersRes.count ?? 0}
        totalAum={currentAum}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <AUMChart data={chartData} />
        </div>
        <AllocationChart btcValue={btcValueUsd} ethValue={ethValueUsd} totalAum={totalAumUsd} />
      </div>

      <RecentOrders orders={recentOrders} />
    </section>
  );
}
