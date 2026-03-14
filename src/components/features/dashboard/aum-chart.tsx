"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type AUMChartPoint = {
  date: string;
  value: number;
};

type AUMChartProps = {
  data: AUMChartPoint[];
};

function formatXAxis(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric"
  }).format(new Date(value));
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
}

function formatCompactCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1
  }).format(value);
}

export function AUMChart({ data }: AUMChartProps) {
  return (
    <Card className="border-border bg-surface">
      <CardHeader>
        <CardTitle className="text-slate-200">AUM over 30 days</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[280px] w-full">
          <ResponsiveContainer height="100%" width="100%">
            <AreaChart data={data} margin={{ left: 4, right: 8, top: 8, bottom: 4 }}>
              <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
              <XAxis
                axisLine={false}
                dataKey="date"
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                tickFormatter={formatXAxis}
                tickLine={false}
              />
              <YAxis
                axisLine={false}
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                tickFormatter={formatCompactCurrency}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1e293b",
                  border: "1px solid #334155",
                  borderRadius: "8px",
                  color: "#e2e8f0"
                }}
                formatter={(value: number) => [formatCurrency(value), "AUM"]}
                labelFormatter={(label: string) => formatXAxis(label)}
              />
              <Area
                dataKey="value"
                fill="#14b8a6"
                fillOpacity={0.2}
                stroke="#14b8a6"
                strokeWidth={2}
                type="monotone"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}