import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Props = {
  institutionName: string;
  provider: string;
  updatedAt: string | null;
};

function formatDate(value: string | null) {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleString();
}

export function KYCRejectedView({ institutionName, provider, updatedAt }: Props) {
  return (
    <Card className="border-red-600/30">
      <CardHeader>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-red-600/20 p-2 text-red-400">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <CardTitle className="text-slate-100">Verification Rejected</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-slate-300">
        <p>
          {institutionName} failed KYC verification with {provider.toUpperCase()}.
        </p>
        <p>Decision time: {formatDate(updatedAt)}</p>
        <p className="text-slate-400">
          Please contact support or resubmit documentation from this page after updates are ready.
        </p>
        <Link href="mailto:support@anchorage.example" className="inline-block text-teal-400 hover:text-teal-300">
          Contact Support
        </Link>
      </CardContent>
    </Card>
  );
}
