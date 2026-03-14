"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Props = {
  institutionName: string;
  provider: string;
  approvedAt: string | null;
  tier: string;
};

function formatDate(value: string | null) {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleDateString();
}

function nextReviewDate(value: string | null) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  date.setFullYear(date.getFullYear() + 1);
  return date.toLocaleDateString();
}

export function KYCApprovedView({ institutionName, provider, approvedAt, tier }: Props) {
  const [showToast, setShowToast] = useState(false);

  const summary = useMemo(
    () => [
      { label: "KYC Status", value: "Approved" },
      { label: "AML Status", value: "Clear" },
      { label: "Account Tier", value: tier },
      { label: "Next Review Date", value: nextReviewDate(approvedAt) }
    ],
    [approvedAt, tier]
  );

  return (
    <div className="space-y-6">
      <Card className="border-emerald-600/30 bg-slate-800/60">
        <CardContent className="p-8">
          <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="rounded-full bg-emerald-500/20 p-3 text-emerald-400">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-white">Verification Complete</h1>
                <p className="text-sm text-slate-300">
                  {institutionName} - Approved on {formatDate(approvedAt)} - Provider {provider.toUpperCase()}
                </p>
              </div>
            </div>
            <Button
              type="button"
              className="gap-2"
              onClick={() => {
                setShowToast(true);
                setTimeout(() => setShowToast(false), 2200);
              }}
            >
              <Download className="h-4 w-4" />
              Download Compliance Report
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-slate-100">Compliance Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            {summary.map((item) => (
              <div key={item.label} className="rounded-lg border border-slate-700 bg-slate-900/70 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-400">{item.label}</p>
                <p className="mt-1 text-base font-medium text-white">{item.value}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {showToast ? (
        <div className="fixed right-6 top-6 rounded-md border border-emerald-500/30 bg-emerald-600/20 px-4 py-3 text-sm text-emerald-100">
          Report generation coming soon
        </div>
      ) : null}
    </div>
  );
}
