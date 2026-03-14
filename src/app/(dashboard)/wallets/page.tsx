import { Card, CardContent } from "@/components/ui/card";
import { WalletList, type WalletListItem } from "@/components/features/wallet/wallet-list";
import { CreateWalletDialog } from "@/components/features/wallet/create-wallet-dialog";
import { createClient } from "@/lib/supabase/server";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

type WalletsPageClient = {
  from: {
    (table: "wallets"): {
      select: (
        columns: "id, chain, address, type, status, created_at"
      ) => {
        eq: (
          column: "institution_id",
          value: string
        ) => Promise<{
          data: Array<{
            id: string;
            chain: "BTC" | "ETH";
            address: string;
            type: "hot" | "cold";
            status: string;
            created_at: string;
          }> | null;
          error: { message: string } | null;
        }>;
      };
    };
    (table: "assets"): {
      select: (columns: "wallet_id, balance") => {
        in: (
          column: "wallet_id",
          values: string[]
        ) => Promise<{
          data: Array<{ wallet_id: string; balance: string }> | null;
          error: { message: string } | null;
        }>;
      };
    };
  };
};

export default async function WalletsPage() {
  const supabase = await createClient();
  const userContext = await getUserContext(supabase as unknown as SupabaseUserContextClient);

  if (!userContext) {
    return null;
  }

  const client = supabase as unknown as WalletsPageClient;

  const { data: wallets } = await client
    .from("wallets")
    .select("id, chain, address, type, status, created_at")
    .eq("institution_id", userContext.institution.id);

  const walletRows = wallets ?? [];
  const walletIds = walletRows.map((wallet) => wallet.id);

  const { data: assets } = walletIds.length
    ? await client.from("assets").select("wallet_id, balance").in("wallet_id", walletIds)
    : { data: [] as Array<{ wallet_id: string; balance: string }> };

  const balanceByWallet = new Map<string, number>();
  (assets ?? []).forEach((asset) => {
    const prev = balanceByWallet.get(asset.wallet_id) ?? 0;
    balanceByWallet.set(asset.wallet_id, prev + Number(asset.balance ?? 0));
  });

  const walletsWithBalances: WalletListItem[] = walletRows.map((wallet) => ({
    ...wallet,
    balance: balanceByWallet.get(wallet.id) ?? 0
  }));

  const totalAumUsd = walletsWithBalances.reduce((sum, wallet) => sum + wallet.balance, 0);

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Wallet Management</h1>
          <p className="text-sm text-muted">Institutional custody wallets across supported chains.</p>
        </div>
        <CreateWalletDialog />
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="border-border bg-surface">
          <CardContent className="space-y-2 p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Total Wallets</p>
            <p className="text-2xl font-medium text-white">{walletsWithBalances.length}</p>
          </CardContent>
        </Card>

        <Card className="border-border bg-surface">
          <CardContent className="space-y-2 p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Combined AUM (USD)</p>
            <p className="text-2xl font-medium text-white">{formatUsd(totalAumUsd)}</p>
          </CardContent>
        </Card>
      </div>

      <WalletList wallets={walletsWithBalances} />
    </section>
  );
}