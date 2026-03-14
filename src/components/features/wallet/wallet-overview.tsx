import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function WalletOverview() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Wallet Overview</CardTitle>
        <CardDescription>Consolidated custody balances</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">$0.00</p>
        <p className="mt-1 text-sm text-muted">Connect treasury accounts to load balances.</p>
      </CardContent>
    </Card>
  );
}