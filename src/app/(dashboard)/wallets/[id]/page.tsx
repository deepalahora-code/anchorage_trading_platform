import { notFound } from "next/navigation";
import { AddressCopy } from "@/components/features/wallet/address-copy";
import { AddressQR } from "@/components/features/wallet/address-qr";
import { TransactionTable, type TransactionRow } from "@/components/features/wallet/transaction-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";

type WalletDetailClient = {
  from: {
    (table: "wallets"): {
      select: (columns: "id, institution_id, chain, address, type, status, created_at") => {
        eq: (column: "id", value: string) => {
          eq: (column: "institution_id", value: string) => {
            maybeSingle: () => Promise<{
              data: {
                id: string;
                institution_id: string;
                chain: "BTC" | "ETH";
                address: string;
                type: "hot" | "cold";
                status: string;
                created_at: string;
              } | null;
              error: { message: string } | null;
            }>;
          };
        };
      };
    };
    (table: "assets"): {
      select: (columns: "id, symbol, balance, last_updated") => {
        eq: (column: "wallet_id", value: string) => Promise<{
          data: Array<{ id: string; symbol: string; balance: string; last_updated: string }> | null;
          error: { message: string } | null;
        }>;
      };
    };
    (table: "transactions"): {
      select: (columns: "id, type, amount, fee, status, tx_hash, created_at") => {
        eq: (column: "wallet_id", value: string) => {
          order: (column: "created_at", options: { ascending: boolean }) => {
            limit: (value: number) => Promise<{
              data: Array<{
                id: string;
                type: "deposit" | "withdrawal" | "internal";
                amount: string;
                fee: string;
                status: "pending" | "confirmed" | "failed";
                tx_hash: string | null;
                created_at: string;
              }> | null;
              error: { message: string } | null;
            }>;
          };
        };
      };
    };
  };
};

type WalletDetailPageProps = {
  params: Promise<{ id: string }>;
};

function formatBalance(value: number) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 8
  }).format(value);
}

export default async function WalletDetailPage({ params }: WalletDetailPageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const userContext = await getUserContext(supabase as unknown as SupabaseUserContextClient);

  if (!userContext) {
    notFound();
  }

  const client = supabase as unknown as WalletDetailClient;

  const { data: wallet } = await client
    .from("wallets")
    .select("id, institution_id, chain, address, type, status, created_at")
    .eq("id", id)
    .eq("institution_id", userContext.institution.id)
    .maybeSingle();

  if (!wallet) {
    notFound();
  }

  const [{ data: assets }, { data: transactions }] = await Promise.all([
    client.from("assets").select("id, symbol, balance, last_updated").eq("wallet_id", wallet.id),
    client
      .from("transactions")
      .select("id, type, amount, fee, status, tx_hash, created_at")
      .eq("wallet_id", wallet.id)
      .order("created_at", { ascending: false })
      .limit(10)
  ]);

  const totalBalance = (assets ?? []).reduce((sum, asset) => sum + Number(asset.balance ?? 0), 0);

  const txRows: TransactionRow[] = (transactions ?? []).map((tx) => ({
    id: tx.id,
    type: tx.type,
    amount: Number(tx.amount),
    fee: Number(tx.fee),
    status: tx.status,
    txHash: tx.tx_hash,
    createdAt: tx.created_at
  }));

  return (
    <section className="space-y-4">
      <Card className="border-border bg-surface">
        <CardHeader>
          <CardTitle className="text-lg">Wallet Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm text-muted">Chain: <span className="text-foreground">{wallet.chain}</span></p>
            <p className="text-sm text-muted">Type: <span className="capitalize text-foreground">{wallet.type}</span></p>
            <p className="text-sm text-muted">Status: <span className="capitalize text-foreground">{wallet.status}</span></p>
            <p className="text-sm text-muted">Balance: <span className="text-foreground">{formatBalance(totalBalance)}</span></p>
            <AddressCopy address={wallet.address} />
          </div>

          <AddressQR address={wallet.address} />
        </CardContent>
      </Card>

      <TransactionTable chain={wallet.chain} transactions={txRows} />
    </section>
  );
}
