"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type AllocationChartProps = {
  btcValue: number;
  ethValue: number;
  totalAum: number;
};

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}

export function AllocationChart({ btcValue, ethValue, totalAum }: AllocationChartProps) {
  const safeTotal = totalAum > 0 ? totalAum : 1;
  const data = [
    {
      name: "BTC",
      value: btcValue,
      color: "#f97316",
      pct: (btcValue / safeTotal) * 100
    },
    {
      name: "ETH",
      value: ethValue,
      color: "#8b5cf6",
      pct: (ethValue / safeTotal) * 100
    }
  ];

  return (
    <Card className="border-border bg-surface">
      <CardHeader>
        <CardTitle className="text-slate-200">Asset Allocation</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative h-[260px] w-full">
          <ResponsiveContainer height="100%" width="100%">
            <PieChart>
              <Pie
                cx="50%"
                cy="50%"
                data={data}
                dataKey="value"
                innerRadius={60}
                outerRadius={95}
                paddingAngle={2}
              >
                {data.map((entry) => (
                  <Cell fill={entry.color} key={entry.name} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <p className="text-xs text-muted">Total AUM</p>
              <p className="text-lg font-semibold text-white">{formatUsd(totalAum)}</p>
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {data.map((item) => (
            <div className="flex items-center justify-between text-sm" key={item.name}>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-slate-300">{item.name}</span>
              </div>
              <div className="text-right">
                <p className="text-white">{formatUsd(item.value)}</p>
                <p className="text-xs text-muted">{item.pct.toFixed(1)}%</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}