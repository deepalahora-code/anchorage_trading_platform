// Fixed: auth, institution_id resolution, RLS bypass for fill simulation
import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createClient as createServerClient } from "@/lib/supabase/server";

const orderSchema = z
  .object({
    asset_pair: z.enum(["BTC/USD", "ETH/USD"]),
    side: z.enum(["buy", "sell"]),
    quantity: z.coerce.number().positive(),
    order_type: z.enum(["market", "limit"]),
    limit_price: z.coerce.number().positive().optional()
  })
  .refine(
    (data) => {
      if (data.order_type === "limit" && !data.limit_price) return false;
      return true;
    },
    { message: "Limit price required for limit orders", path: ["limit_price"] }
  );

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  status: z.enum(["pending", "filled", "cancelled"]).optional()
});

type OrdersRouteClient = {
  auth: {
    getUser: () => Promise<{ data: { user: { id: string } | null } }>;
  };
  from: {
    (table: "users"): {
      select: (columns: "institution_id, role") => {
        eq: (column: "id", value: string) => {
          single: () => Promise<{
            data: { institution_id: string; role: "admin" | "trader" | "viewer" } | null;
            error: { message: string } | null;
          }>;
          maybeSingle: () => Promise<{
            data: { institution_id: string; role: "admin" | "trader" | "viewer" } | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
    (table: "institutions"): {
      select: (columns: "kyc_status") => {
        eq: (column: "id", value: string) => {
          single: () => Promise<{
            data: { kyc_status: "pending" | "approved" | "rejected" } | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
    (table: "orders"): {
      insert: (values: {
        institution_id: string;
        user_id: string;
        side: "buy" | "sell";
        asset_pair: "BTC/USD" | "ETH/USD";
        quantity: number;
        price: number;
        status: "pending";
        provider_ref: string;
      }) => Promise<{ error: { message: string } | null }>;
      select: (columns: "id, asset_pair, side, quantity, price, status, created_at") => {
        eq: (column: "institution_id", value: string) => {
          eq: (column: "status", value: "pending" | "filled" | "cancelled") => {
            order: (column: "created_at", options: { ascending: boolean }) => {
              range: (from: number, to: number) => Promise<{
                data: Array<{
                  id: string;
                  asset_pair: string;
                  side: "buy" | "sell";
                  quantity: string;
                  price: string;
                  status: "pending" | "filled" | "cancelled";
                  created_at: string;
                }> | null;
                error: { message: string } | null;
              }>;
            };
          };
          order: (column: "created_at", options: { ascending: boolean }) => {
            range: (from: number, to: number) => Promise<{
              data: Array<{
                id: string;
                asset_pair: string;
                side: "buy" | "sell";
                quantity: string;
                price: string;
                status: "pending" | "filled" | "cancelled";
                created_at: string;
              }> | null;
              error: { message: string } | null;
            }>;
          };
        };
      };
      update: (values: { status: "filled" }) => {
        eq: (column: "id", value: string) => Promise<{ error: { message: string } | null }>;
      };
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

export async function POST(req: Request) {
  try {
    const supabase = (await createServerClient()) as unknown as OrdersRouteClient;

    const {
      data: { user }
    } = await supabase.auth.getUser();

    console.log("[orders] user:", user?.id);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = orderSchema.safeParse(await req.json());
    console.log("[orders] payload valid:", result.success);

    if (!result.success) {
      return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
    }

    const { data: userRecord, error: userRecordError } = await supabase
      .from("users")
      .select("institution_id, role")
      .eq("id", user.id)
      .single();

    console.log("[orders] userRecord found:", Boolean(userRecord));

    if (userRecordError) {
      return NextResponse.json({ error: userRecordError.message }, { status: 500 });
    }

    if (!userRecord) {
      return NextResponse.json({ error: "User record not found" }, { status: 404 });
    }

    const { data: institution, error: institutionError } = await supabase
      .from("institutions")
      .select("kyc_status")
      .eq("id", userRecord.institution_id)
      .single();

    console.log("[orders] institution resolved:", Boolean(institution));

    if (institutionError) {
      return NextResponse.json({ error: institutionError.message }, { status: 500 });
    }

    if (!institution || institution.kyc_status !== "approved") {
      return NextResponse.json({ error: "KYC verification required" }, { status: 403 });
    }

    const price =
      result.data.order_type === "market"
        ? result.data.asset_pair === "BTC/USD"
          ? 67000
          : 3400
        : result.data.limit_price!;

    const insertPayload = {
      institution_id: userRecord.institution_id,
      user_id: user.id,
      side: result.data.side,
      asset_pair: result.data.asset_pair,
      quantity: result.data.quantity,
      price,
      status: "pending" as const,
      provider_ref: "lp-ord-" + Date.now()
    };

    const { error: insertError } = await supabase.from("orders").insert(insertPayload);

    console.log("[orders] insert error:", insertError?.message ?? null);

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    void supabase.rpc("create_audit_log", {
      p_action: "order_placed",
      p_metadata: {
        pair: result.data.asset_pair,
        side: result.data.side,
        quantity: result.data.quantity
      }
    });

    const orderIdForFill = insertPayload.provider_ref;

    setTimeout(async () => {
      try {
        const adminClient = createAdminClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!
        );

        const { data: orderLookup } = await adminClient
          .from("orders")
          .select("id")
          .eq("provider_ref", orderIdForFill)
          .maybeSingle();

        if (orderLookup?.id) {
          await adminClient.from("orders").update({ status: "filled" }).eq("id", orderLookup.id);
        }
      } catch (error) {
        console.error("[orders] fill simulation error:", error);
      }
    }, 800);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("[orders] unexpected error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const supabase = (await createServerClient()) as unknown as OrdersRouteClient;

    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: membership } = await supabase
      .from("users")
      .select("institution_id, role")
      .eq("id", user.id)
      .maybeSingle();

    if (!membership?.institution_id) {
      return NextResponse.json({ error: "Institution membership not found." }, { status: 403 });
    }

    const url = new URL(request.url);
    const parsedQuery = listQuerySchema.safeParse({
      limit: url.searchParams.get("limit") ?? undefined,
      offset: url.searchParams.get("offset") ?? undefined,
      status: url.searchParams.get("status") ?? undefined
    });

    if (!parsedQuery.success) {
      return NextResponse.json({ error: "Invalid query parameters." }, { status: 400 });
    }

    const { limit, offset, status } = parsedQuery.data;

    const baseQuery = supabase
      .from("orders")
      .select("id, asset_pair, side, quantity, price, status, created_at")
      .eq("institution_id", membership.institution_id);

    const from = offset;
    const to = offset + limit - 1;

    const result = status
      ? await baseQuery.eq("status", status).order("created_at", { ascending: false }).range(from, to)
      : await baseQuery.order("created_at", { ascending: false }).range(from, to);

    if (result.error) {
      return NextResponse.json({ error: result.error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        success: true,
        orders: result.data ?? []
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[orders][GET] unexpected error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
