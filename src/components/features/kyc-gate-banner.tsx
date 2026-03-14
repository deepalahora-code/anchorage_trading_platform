"use client";

import { X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

const messages: Record<string, string> = {
  kyc_pending:
    "Your KYC verification is under review. Trading and custody features will unlock once approved.",
  kyc_rejected: "Your KYC application was rejected. Please contact support or resubmit documents."
};

export function KycGateBanner() {
  const searchParams = useSearchParams();
  const reason = searchParams.get("reason") ?? "";
  const [dismissed, setDismissed] = useState(false);

  const message = messages[reason];

  if (!message || dismissed) {
    return null;
  }

  return (
    <div className="mb-4 flex items-start justify-between gap-3 rounded-md border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-sm text-amber-300">
      <p>{message}</p>
      <button
        aria-label="Dismiss KYC banner"
        className="rounded p-1 text-amber-300 transition-colors hover:bg-amber-400/20"
        onClick={() => setDismissed(true)}
        type="button"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}