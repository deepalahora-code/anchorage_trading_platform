import Link from "next/link";
import { Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function AccessDenied() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-md border-slate-700 bg-slate-800/70">
        <CardHeader className="items-center text-center">
          <div className="rounded-full border border-slate-600 bg-slate-900 p-3 text-slate-200">
            <Lock className="h-6 w-6" />
          </div>
          <CardTitle className="mt-3 text-xl text-white">Admin access required</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          <p className="text-sm text-slate-300">
            You do not have permission to access audit logs. Contact your institution administrator for access.
          </p>
          <Link href="/app/dashboard">
            <Button variant="secondary" className="w-full">
              Back to dashboard
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
