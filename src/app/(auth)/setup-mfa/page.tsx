"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type MfaUpdateClient = {
  from: {
    (table: "users"): {
      update: (values: { mfa_enabled: boolean }) => {
        eq: (column: "id", value: string) => Promise<unknown>;
      };
    };
  };
};

function normalizeQrCode(qrCode: string) {
  if (qrCode.startsWith("data:image")) {
    return qrCode;
  }

  const svg = qrCode.trim();
  if (svg.startsWith("<svg")) {
    const encoded = encodeURIComponent(svg)
      .replace(/'/g, "%27")
      .replace(/"/g, "%22");
    return `data:image/svg+xml,${encoded}`;
  }

  return qrCode;
}

export default function SetupMfaPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const hasEnrolledRef = useRef(false);

  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isEnrolling, setIsEnrolling] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const enroll = async () => {
      if (hasEnrolledRef.current) return;
      hasEnrolledRef.current = true;

      setError(null);
      setIsEnrolling(true);

      const { data: sessionData } = await supabase.auth.getUser();
      if (!sessionData.user) {
        router.replace("/login");
        return;
      }

      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Institution Console"
      });

      if (enrollError) {
        setError(enrollError.message);
        setIsEnrolling(false);
        return;
      }

      if (!data?.id || !data.totp?.qr_code) {
        setError("Unable to initialize TOTP enrollment.");
        setIsEnrolling(false);
        return;
      }

      setFactorId(data.id);
      setQrCode(normalizeQrCode(data.totp.qr_code));
      setIsEnrolling(false);
    };

    void enroll();
  }, [router, supabase]);

  const onVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!factorId) {
      setError("MFA factor not initialized.");
      return;
    }

    setError(null);
    setIsVerifying(true);

    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code: verifyCode
    });

    if (verifyError) {
      setError(verifyError.message);
      setIsVerifying(false);
      return;
    }

    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (user) {
      await (supabase as unknown as MfaUpdateClient).from("users").update({ mfa_enabled: true }).eq("id", user.id);
    }

    setIsVerifying(false);
    router.replace("/app/dashboard");
  };

  return (
    <Card className="border-border/80 bg-surface/80">
      <CardHeader>
        <CardTitle>Set Up MFA</CardTitle>
        <CardDescription>Enroll a TOTP authenticator to secure institutional access.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isEnrolling ? (
          <div className="flex items-center gap-2 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            Generating secure QR code...
          </div>
        ) : null}

        {qrCode ? (
          <div className="mx-auto w-fit rounded-lg border border-border bg-white p-2">
            <Image alt="MFA QR Code" className="h-[180px] w-[180px]" height={180} src={qrCode} unoptimized width={180} />
          </div>
        ) : null}

        <form className="space-y-3" onSubmit={onVerify}>
          <div className="space-y-2">
            <Label htmlFor="mfa-code">Verification code</Label>
            <Input
              id="mfa-code"
              inputMode="numeric"
              maxLength={6}
              onChange={(event) => setVerifyCode(event.target.value)}
              pattern="[0-9]{6}"
              placeholder="123456"
              required
              value={verifyCode}
            />
          </div>

          {error ? <p className="text-sm text-red-400">{error}</p> : null}

          <Button className="w-full" disabled={!factorId || isVerifying || isEnrolling} type="submit">
            {isVerifying ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </span>
            ) : (
              "Verify and Continue"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
