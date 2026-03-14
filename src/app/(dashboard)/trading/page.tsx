import { OrderEntryForm } from "@/components/features/trading/order-entry-form";
import { OrderHistoryTable, type TradingOrder } from "@/components/features/trading/order-history-table";
import { createClient } from "@/lib/supabase/server";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";

type TradingPageClient = {
  from: {
    (table: "orders"): {
      select: (columns: "id, asset_pair, side, quantity, price, status, created_at") => {
        eq: (column: "institution_id", value: string) => {
          order: (column: "created_at", opts: { ascending: boolean }) => Promise<{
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

export default async function TradingPage() {
  const supabase = await createClient();
  const userContext = await getUserContext(supabase as unknown as SupabaseUserContextClient);

  if (!userContext) {
    return null;
  }

  const db = supabase as unknown as TradingPageClient;

  const { data } = await db
    .from("orders")
    .select("id, asset_pair, side, quantity, price, status, created_at")
    .eq("institution_id", userContext.institution.id)
    .order("created_at", { ascending: false });

  const orders: TradingOrder[] = (data ?? []).map((order) => ({
    id: order.id,
    assetPair: order.asset_pair,
    side: order.side,
    quantity: Number(order.quantity),
    price: Number(order.price),
    status: order.status,
    createdAt: order.created_at
  }));

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Trading</h1>
        <p className="text-sm text-muted">Place institutional orders and monitor execution history.</p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <OrderEntryForm />
        </div>
        <div className="lg:col-span-3">
          <OrderHistoryTable orders={orders} />
        </div>
      </div>
    </section>
  );
}