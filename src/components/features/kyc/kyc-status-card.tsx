import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function KycStatusCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>KYC / KYB Status</CardTitle>
        <CardDescription>Compliance and onboarding checks</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-md bg-accent/15 px-2 py-1 text-xs text-accent">
          <ShieldCheck className="h-3.5 w-3.5" />
          Pending Verification
        </div>
        <p className="text-sm text-muted">Upload institutional documents to complete onboarding.</p>
      </CardContent>
    </Card>
  );
}