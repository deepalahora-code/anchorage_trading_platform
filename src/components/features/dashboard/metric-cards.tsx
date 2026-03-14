"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";

type MetricCardsProps = {
  totalAum: number;
  activeWallets: number;
  openOrders: number;
  change24hPct: number;
};

function useCountUp(target: number, durationMs = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1);
      const next = target * progress;
      setValue(next);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return value;
}

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2
  }).format(value);
}

export function MetricCards({ totalAum, activeWallets, openOrders, change24hPct }: MetricCardsProps) {
  const aumAnimated = useCountUp(totalAum);
  const walletsAnimated = useCountUp(activeWallets);
  const ordersAnimated = useCountUp(openOrders);
  const changeAnimated = useCountUp(change24hPct);

  const isPositive = change24hPct >= 0;

  const cards = useMemo(
    () => [
      {
        label: "Total AUM",
        value: formatUsd(aumAnimated),
        extra: (
          <span className={`inline-flex items-center gap-1 text-xs ${isPositive ? "text-green-400" : "text-red-400"}`}>
            {isPositive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
            {formatNumber(Math.abs(changeAnimated))}%
          </span>
        )
      },
      {
        label: "Active Wallets",
        value: Math.round(walletsAnimated).toLocaleString("en-US")
      },
      {
        label: "Open Orders",
        value: Math.round(ordersAnimated).toLocaleString("en-US")
      },
      {
        label: "24h Change",
        value: `${isPositive ? "+" : "-"}${formatNumber(Math.abs(changeAnimated))}%`
      }
    ],
    [aumAnimated, walletsAnimated, ordersAnimated, changeAnimated, isPositive]
  );

  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {cards.map((card) => (
        <Card className="border-border bg-surface" key={card.label}>
          <CardContent className="space-y-2 p-5">
            <p className="text-[13px] font-medium text-muted">{card.label}</p>
            <p className="text-[28px] font-medium leading-none text-white">{card.value}</p>
            {card.extra ? <div>{card.extra}</div> : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}