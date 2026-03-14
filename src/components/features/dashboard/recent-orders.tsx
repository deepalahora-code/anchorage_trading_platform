import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type OrderStatus = "pending" | "filled" | "cancelled";

export type RecentOrderRow = {
  id: string;
  pair: string;
  side: "buy" | "sell";
  quantity: number;
  price: number;
  status: OrderStatus;
  createdAt: string;
};

type RecentOrdersProps = {
  orders: RecentOrderRow[];
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 6
  }).format(value);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
}

function relativeTime(isoDate: string) {
  const now = Date.now();
  const diffMs = now - new Date(isoDate).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
}

function statusClass(status: OrderStatus) {
  if (status === "filled") return "bg-green-500/20 text-green-300";
  if (status === "cancelled") return "bg-red-500/20 text-red-300";
  return "bg-amber-500/20 text-amber-300";
}

export function RecentOrders({ orders }: RecentOrdersProps) {
  return (
    <Card className="border-border bg-surface">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-slate-200">Recent Orders</CardTitle>
        <Link className="text-sm text-accent hover:underline" href="/app/trading">
          View all orders
        </Link>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? <p className="text-sm text-muted">No pending orders.</p> : null}

        {orders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2">Pair</th>
                  <th className="px-3 py-2">Side</th>
                  <th className="px-3 py-2">Quantity</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Time</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr className="border-b border-border/70" key={order.id}>
                    <td className="px-3 py-2 text-foreground">{order.pair}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex rounded-md px-2 py-1 text-xs font-medium uppercase ${
                          order.side === "buy" ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"
                        }`}
                      >
                        {order.side}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-foreground">{formatNumber(order.quantity)}</td>
                    <td className="px-3 py-2 text-foreground">{formatCurrency(order.price)}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium capitalize ${statusClass(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-muted">{relativeTime(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}