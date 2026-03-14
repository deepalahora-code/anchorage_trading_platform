"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, TrendingDown, TrendingUp } from "lucide-react";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast-provider";

const MARKET_PRICES: Record<"BTC/USD" | "ETH/USD", { price: number; changePct: number }> = {
  "BTC/USD": { price: 67000, changePct: 2.4 },
  "ETH/USD": { price: 3400, changePct: 1.8 }
};

const formSchema = z
  .object({
    asset_pair: z.enum(["BTC/USD", "ETH/USD"]),
    side: z.enum(["buy", "sell"]),
    quantity: z.coerce.number().positive("Quantity must be greater than 0."),
    order_type: z.enum(["market", "limit"]),
    limit_price: z.coerce.number().positive().optional()
  })
  .refine(
    (data) => {
      if (data.order_type === "limit" && !data.limit_price) return false;
      return true;
    },
    {
      message: "Limit price required for limit orders",
      path: ["limit_price"]
    }
  );

type OrderFormValues = z.infer<typeof formSchema>;

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
}

export function OrderEntryForm() {
  const router = useRouter();
  const toast = useToast();

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      asset_pair: "BTC/USD",
      side: "buy",
      quantity: 0,
      order_type: "market",
      limit_price: undefined
    }
  });

  const selectedPair = form.watch("asset_pair");
  const selectedSide = form.watch("side");
  const quantity = Number(form.watch("quantity") ?? 0);
  const orderType = form.watch("order_type");

  const currentPrice = MARKET_PRICES[selectedPair].price;
  const estimatedTotal = useMemo(() => quantity * currentPrice, [quantity, currentPrice]);

  const onSubmit = form.handleSubmit(async () => {
    const res = await fetch("/api/trading/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        asset_pair: selectedPair,
        side: selectedSide,
        quantity: parseFloat(String(form.getValues("quantity") ?? 0)),
        order_type: form.getValues("order_type"),
        limit_price: form.getValues("limit_price")
          ? parseFloat(String(form.getValues("limit_price")))
          : undefined
      })
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error(err?.error || "Failed to place order");
      return;
    }

    toast.success("Order placed successfully");
    form.reset();
    router.refresh();
  });

  return (
    <Card className="border-border bg-surface">
      <CardHeader>
        <CardTitle className="text-lg">Place Order</CardTitle>
        <p className="text-xs text-muted">
          {selectedPair.replace("/", " ")} {formatUsd(currentPrice)} {MARKET_PRICES[selectedPair].changePct >= 0 ? "+" : ""}
          {MARKET_PRICES[selectedPair].changePct}%
        </p>
      </CardHeader>

      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label>Asset Pair</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["BTC/USD", "ETH/USD"] as const).map((pair) => (
                <button
                  className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                    selectedPair === pair
                      ? "border-accent bg-accent/20 text-accent"
                      : "border-border bg-primary-900 text-muted hover:text-foreground"
                  }`}
                  key={pair}
                  onClick={() => form.setValue("asset_pair", pair)}
                  type="button"
                >
                  {pair}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Side</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                className={`rounded-md border px-3 py-3 text-sm font-semibold ${
                  selectedSide === "buy" ? "border-green-500 bg-green-500 text-white" : "border-border bg-primary-900 text-muted"
                }`}
                onClick={() => form.setValue("side", "buy")}
                type="button"
              >
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="h-4 w-4" /> BUY
                </span>
              </button>
              <button
                className={`rounded-md border px-3 py-3 text-sm font-semibold ${
                  selectedSide === "sell" ? "border-red-500 bg-red-500 text-white" : "border-border bg-primary-900 text-muted"
                }`}
                onClick={() => form.setValue("side", "sell")}
                type="button"
              >
                <span className="inline-flex items-center gap-1">
                  <TrendingDown className="h-4 w-4" /> SELL
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity</Label>
            <div className="relative">
              <Input id="quantity" step="any" type="number" {...form.register("quantity")} />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
                {selectedPair.startsWith("BTC") ? "BTC" : "ETH"}
              </span>
            </div>
            {form.formState.errors.quantity ? <p className="text-xs text-red-400">{form.formState.errors.quantity.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="order_type">Order Type</Label>
            <select
              className="flex h-10 w-full rounded-md border border-border bg-primary-900 px-3 py-2 text-sm text-foreground"
              id="order_type"
              {...form.register("order_type")}
            >
              <option value="market">Market</option>
              <option value="limit">Limit</option>
            </select>
          </div>

          {orderType === "limit" ? (
            <div className="space-y-2">
              <Label htmlFor="limit_price">Limit Price</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted">$</span>
                <Input className="pl-7" id="limit_price" step="any" type="number" {...form.register("limit_price")} />
              </div>
              {form.formState.errors.limit_price ? <p className="text-xs text-red-400">{form.formState.errors.limit_price.message}</p> : null}
            </div>
          ) : null}

          <div className="rounded-md border border-border bg-primary-900 p-3">
            <p className="text-xs text-muted">Estimated Total</p>
            <p className="mt-1 text-base font-medium text-foreground">{formatUsd(estimatedTotal)}</p>
          </div>

          <Button className="w-full" disabled={form.formState.isSubmitting} type="submit">
            {form.formState.isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Placing order...
              </span>
            ) : (
              "Place Order"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
