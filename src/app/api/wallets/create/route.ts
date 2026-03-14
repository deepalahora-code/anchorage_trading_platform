import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const payloadSchema = z.object({
  chain: z.enum(["BTC", "ETH"]),
  type: z.enum(["hot", "cold"]),
  label: z.string().min(1)
});

function generateMockAddress(chain: "BTC" | "ETH") {
  if (chain === "BTC") {
    return `bc1q${randomBytes(20).toString("hex")}`;
  }

  return `0x${randomBytes(20).toString("hex")}`;
}

type WalletApiClient = {
  auth: {
    getUser: () => Promise<{ data: { user: { id: string } | null } }>;
  };
  from: {
    (table: "users"): {
      select: (columns: "institution_id") => {
        eq: (column: "id", value: string) => {
          maybeSingle: () => Promise<{ data: { institution_id: string } | null; error: { message: string } | null }>;
        };
      };
    };
    (table: "wallets"): {
      insert: (values: {
        institution_id: string;
        chain: "BTC" | "ETH";
        address: string;
        type: "hot" | "cold";
        provider_ref: string;
        status: "active";
      }) => {
        select: (columns: "id, institution_id, chain, address, type, status, created_at") => {
          single: () => Promise<{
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
    (table: "assets"): {
      insert: (values: { wallet_id: string; symbol: "BTC" | "ETH"; balance: number }) => Promise<{ error: { message: string } | null }>;
    };
  };
  rpc: (
    fn: "create_audit_log",
    args: {
      p_action: string;
      p_metadata: Record<string, unknown>;
    }
  ) => Promise<{ error: { message: string } | null }>;
};

export async function POST(request: Request) {
  const supabase = (await createClient()) as unknown as WalletApiClient;

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = payloadSchema.safeParse(rawBody);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const { chain, type, label } = parsed.data;

  const { data: membership, error: membershipError } = await supabase
    .from("users")
    .select("institution_id")
    .eq("id", user.id)
    .maybeSingle();

  if (membershipError || !membership?.institution_id) {
    return NextResponse.json({ error: "Institution membership not found." }, { status: 403 });
  }

  const address = generateMockAddress(chain);

  const { data: wallet, error: walletError } = await supabase
    .from("wallets")
    .insert({
      institution_id: membership.institution_id,
      chain,
      address,
      type,
      provider_ref: label,
      status: "active"
    })
    .select("id, institution_id, chain, address, type, status, created_at")
    .single();

  if (walletError || !wallet) {
    return NextResponse.json({ error: walletError?.message ?? "Failed to create wallet." }, { status: 500 });
  }

  const { error: assetsError } = await supabase.from("assets").insert({
    wallet_id: wallet.id,
    symbol: chain,
    balance: 0
  });

  if (assetsError) {
    return NextResponse.json({ error: assetsError.message }, { status: 500 });
  }

  await supabase.rpc("create_audit_log", {
    p_action: "wallet_created",
    p_metadata: {
      chain,
      type,
      label,
      wallet_id: wallet.id
    }
  });

  return NextResponse.json({ success: true, wallet }, { status: 200 });
}