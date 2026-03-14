"use client";

import { Copy } from "lucide-react";

type AddressCopyProps = {
  address: string;
};

export function AddressCopy({ address }: AddressCopyProps) {
  return (
    <div className="flex items-center gap-2">
      <code className="break-all rounded bg-primary-900 px-2 py-1 text-xs text-foreground">{address}</code>
      <button
        className="rounded p-1 text-muted transition-colors hover:bg-primary-900 hover:text-foreground"
        onClick={() => navigator.clipboard.writeText(address)}
        type="button"
      >
        <Copy className="h-4 w-4" />
      </button>
    </div>
  );
}