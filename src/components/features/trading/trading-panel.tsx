import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function TradingPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Trading</CardTitle>
        <CardDescription>Execution and order routing</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted">No active orders.</p>
        <Button variant="secondary">Create Test Order</Button>
      </CardContent>
    </Card>
  );
}