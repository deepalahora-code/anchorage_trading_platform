"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const mapAuthError = (message: string) => {
    const normalized = message.toLowerCase();

    if (normalized.includes("invalid login credentials")) {
      return "Invalid credentials. Check your email and password and try again.";
    }

    if (normalized.includes("account") && normalized.includes("lock")) {
      return "Your account is locked. Contact your platform administrator.";
    }

    return "Unable to sign in. Please try again.";
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    setIsLoading(false);

    if (signInError) {
      const normalized = `${signInError.code ?? ""} ${signInError.message}`.toLowerCase();

      if (normalized.includes("mfa_required") || normalized.includes("multi-factor") || normalized.includes("mfa")) {
        router.replace("/verify-mfa");
        return;
      }

      setError(mapAuthError(signInError.message));
      return;
    }

    router.replace("/app/dashboard");
  };

  return (
    <Card className="border-border/80 bg-surface/80">
      <CardHeader>
        <CardTitle>Sign In</CardTitle>
        <CardDescription>Authenticate to access institutional custody operations.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              autoComplete="email"
              id="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ops@institution.com"
              required
              type="email"
              value={email}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              autoComplete="current-password"
              id="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
              type="password"
              value={password}
            />
          </div>

          {error ? <p className="text-sm text-red-400">{error}</p> : null}

          <Button className="w-full" disabled={isLoading} type="submit">
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </span>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}