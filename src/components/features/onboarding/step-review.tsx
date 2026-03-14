"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { OnboardingData } from "./onboarding-wizard";

type StepReviewProps = {
  data: OnboardingData;
  onBack: () => void;
};

export function StepReview({ data, onBack }: StepReviewProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setIsSubmitting(true);

    const response = await fetch("/api/onboarding", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(payload?.error ?? "Onboarding failed. Please retry.");
      setIsSubmitting(false);
      return;
    }

    router.replace("/app/dashboard");
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-border bg-primary-900 p-4">
        <h3 className="mb-2 text-sm font-semibold text-foreground">Company details</h3>
        <div className="space-y-1 text-sm">
          <p className="text-muted">Institution: <span className="text-foreground">{data.company.institutionName}</span></p>
          <p className="text-muted">Country: <span className="text-foreground">{data.company.country}</span></p>
          <p className="text-muted">Type: <span className="text-foreground">{data.company.institutionType}</span></p>
        </div>
      </div>

      <div className="rounded-md border border-border bg-primary-900 p-4">
        <h3 className="mb-2 text-sm font-semibold text-foreground">Admin user</h3>
        <div className="space-y-1 text-sm">
          <p className="text-muted">Full name: <span className="text-foreground">{data.admin.fullName}</span></p>
          <p className="text-muted">Job title: <span className="text-foreground">{data.admin.jobTitle || "-"}</span></p>
          <p className="text-muted">Phone: <span className="text-foreground">{data.admin.phoneNumber || "-"}</span></p>
        </div>
      </div>

      {error ? <p className="text-xs text-red-400">{error}</p> : null}

      <div className="flex justify-between pt-2">
        <Button onClick={onBack} type="button" variant="secondary">
          Back
        </Button>
        <Button disabled={isSubmitting} onClick={submit} type="button">
          {isSubmitting ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Submitting...
            </span>
          ) : (
            "Submit"
          )}
        </Button>
      </div>
    </div>
  );
}