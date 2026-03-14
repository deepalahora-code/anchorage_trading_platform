import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Props = {
  submittedAt: string | null;
};

function formatDate(value: string | null) {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleString();
}

export function KYCPendingView({ submittedAt }: Props) {
  return (
    <div className="space-y-6">
      <Card className="border-amber-500/30">
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="text-slate-100">KYC Verification</CardTitle>
            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
              Under Review
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-300">
          <p>Submission Date: {formatDate(submittedAt)}</p>
          <p>Estimated Review Time: 3-5 business days</p>
          <Link href="mailto:support@anchorage.example" className="inline-block text-sm text-teal-400 hover:text-teal-300">
            Contact Support
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-slate-100">Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <li className="flex items-center gap-3">
              <span className="inline-flex h-3 w-3 rounded-full bg-emerald-500" />
              <span className="text-sm text-slate-200">Submitted</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="inline-flex h-3 w-3 animate-pulse rounded-full bg-amber-400" />
              <span className="text-sm text-amber-300">Under Review</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="inline-flex h-3 w-3 rounded-full bg-slate-600" />
              <span className="text-sm text-slate-400">Decision</span>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
