"use client";

import { Copy, Eye, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils/helpers";
import { CreateWalletDialog } from "./create-wallet-dialog";

export type WalletListItem = {
  id: string;
  chain: "BTC" | "ETH";
  address: string;
  type: "hot" | "cold";
  status: string;
  created_at: string;
  balance: number;
};

type WalletListProps = {
  wallets: WalletListItem[];
};

function truncateAddress(address: string) {
  if (address.length <= 16) return address;
  return `${address.slice(0, 8)}...${address.slice(-8)}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 8
  }).format(value);
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(iso));
}

export function WalletList({ wallets }: WalletListProps) {
  const hasRows = wallets.length > 0;

  const sorted = useMemo(
    () => [...wallets].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [wallets]
  );

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
  };

  if (!hasRows) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <p className="text-sm text-muted">No wallets yet</p>
        <div className="mt-4 inline-flex">
          <CreateWalletDialog buttonLabel="Create Wallet" />
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="min-w-full text-sm">
        <thead className="border-b border-border bg-primary-900/60 text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-4 py-3">Chain</th>
            <th className="px-4 py-3">Address</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Balance</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Created</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((wallet) => (
            <tr className="border-b border-border/70 text-foreground" key={wallet.id}>
              <td className="px-4 py-3">
                <span
                  className={cn(
                    "inline-flex rounded-md px-2 py-1 text-xs font-medium",
                    wallet.chain === "BTC" ? "bg-orange-500/20 text-orange-300" : "bg-purple-500/20 text-purple-300"
                  )}
                >
                  {wallet.chain}
                </span>
              </td>

              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <code className="rounded bg-primary-900 px-2 py-1 text-xs">{truncateAddress(wallet.address)}</code>
                  <button
                    className="rounded p-1 text-muted transition-colors hover:bg-primary-900 hover:text-foreground"
                    onClick={() => copy(wallet.address)}
                    type="button"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
              </td>

              <td className="px-4 py-3">
                <span
                  className={cn(
                    "inline-flex rounded-md px-2 py-1 text-xs font-medium capitalize",
                    wallet.type === "hot" ? "bg-amber-500/20 text-amber-300" : "bg-teal-500/20 text-teal-300"
                  )}
                >
                  {wallet.type}
                </span>
              </td>

              <td className="px-4 py-3 font-medium">{formatNumber(wallet.balance)}</td>
              <td className="px-4 py-3 capitalize text-muted">{wallet.status}</td>
              <td className="px-4 py-3 text-muted">{formatDate(wallet.created_at)}</td>

              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <Link className={buttonVariants({ size: "sm", variant: "secondary" })} href={`/app/wallets/${wallet.id}`}>
                    <Eye className="mr-1 h-3.5 w-3.5" />
                    View
                  </Link>
                  <Button size="sm" variant="ghost">
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    Archive
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
