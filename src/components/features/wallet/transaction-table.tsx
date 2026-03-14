import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type TxStatus = "confirmed" | "pending" | "failed";
type TxType = "deposit" | "withdrawal" | "internal";

export type TransactionRow = {
  id: string;
  type: TxType;
  amount: number;
  fee: number;
  status: TxStatus;
  txHash: string | null;
  createdAt: string;
};

type TransactionTableProps = {
  chain: "BTC" | "ETH";
  transactions: TransactionRow[];
};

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

function txExplorerUrl(chain: "BTC" | "ETH", txHash: string) {
  if (chain === "BTC") {
    return `https://blockstream.info/tx/${txHash}`;
  }
  return `https://etherscan.io/tx/${txHash}`;
}

function badgeClass(status: TxStatus) {
  if (status === "confirmed") return "bg-green-500/20 text-green-300";
  if (status === "failed") return "bg-red-500/20 text-red-300";
  return "bg-amber-500/20 text-amber-300";
}

function truncateHash(hash: string) {
  if (hash.length <= 16) return hash;
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
}

export function TransactionTable({ chain, transactions }: TransactionTableProps) {
  return (
    <Card className="border-border bg-surface">
      <CardHeader>
        <CardTitle className="text-lg">Recent Transactions</CardTitle>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? <p className="text-sm text-muted">No transactions found.</p> : null}

        {transactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Fee</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Tx Hash</th>
                  <th className="px-3 py-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr className="border-b border-border/70" key={tx.id}>
                    <td className="px-3 py-2 capitalize text-foreground">{tx.type}</td>
                    <td className="px-3 py-2 text-foreground">{formatNumber(tx.amount)}</td>
                    <td className="px-3 py-2 text-muted">{formatNumber(tx.fee)}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium capitalize ${badgeClass(tx.status)}`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {tx.txHash ? (
                        <Link
                          className="text-accent hover:underline"
                          href={txExplorerUrl(chain, tx.txHash)}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          {truncateHash(tx.txHash)}
                        </Link>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-muted">{formatDate(tx.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}