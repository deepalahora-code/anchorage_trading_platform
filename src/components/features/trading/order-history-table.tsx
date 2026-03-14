"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export type TradingOrder = {
  id: string;
  assetPair: string;
  side: "buy" | "sell";
  quantity: number;
  price: number;
  status: "pending" | "filled" | "cancelled";
  createdAt: string;
};

type OrderHistoryTableProps = {
  orders: TradingOrder[];
};

type FilterKey = "all" | "pending" | "filled" | "cancelled";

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
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);

  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} minute${mins > 1 ? "s" : ""} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

function statusClass(status: TradingOrder["status"]) {
  if (status === "filled") return "bg-green-500/20 text-green-300";
  if (status === "cancelled") return "bg-slate-500/20 text-slate-300";
  return "bg-amber-500/20 text-amber-300";
}

const PAGE_SIZE = 10;

export function OrderHistoryTable({ orders }: OrderHistoryTableProps) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [page, setPage] = useState(1);

  const filteredOrders = useMemo(() => {
    if (filter === "all") return orders;
    return orders.filter((order) => order.status === filter);
  }, [orders, filter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, safePage]);

  const onFilterChange = (next: FilterKey) => {
    setFilter(next);
    setPage(1);
  };

  return (
    <Card className="border-border bg-surface">
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-lg">Order History</CardTitle>
          <Link className="text-sm text-accent hover:underline" href="/app/trading">
            Refresh
          </Link>
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          {(["all", "pending", "filled", "cancelled"] as const).map((key) => (
            <button
              className={`rounded-md border px-3 py-1.5 text-xs font-medium capitalize ${
                filter === key ? "border-accent bg-accent/20 text-accent" : "border-border text-muted"
              }`}
              key={key}
              onClick={() => onFilterChange(key)}
              type="button"
            >
              {key}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent>
        {pageRows.length === 0 ? (
          <p className="text-sm text-muted">No {filter === "all" ? "orders" : `${filter} orders`}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2">Pair</th>
                  <th className="px-3 py-2">Side</th>
                  <th className="px-3 py-2">Qty</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Total</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Time</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((order) => {
                  const total = order.quantity * order.price;
                  return (
                    <tr className="border-b border-border/70" key={order.id}>
                      <td className="px-3 py-2 text-foreground">{order.assetPair}</td>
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
                      <td className="px-3 py-2 text-foreground">{formatCurrency(total)}</td>
                      <td className="px-3 py-2">
                        <span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium capitalize ${statusClass(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-muted">{relativeTime(order.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex items-center justify-end gap-2">
          <Button disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} size="sm" variant="secondary">
            Prev
          </Button>
          <p className="text-xs text-muted">
            Page {safePage} of {totalPages}
          </p>
          <Button
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            size="sm"
            variant="secondary"
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}