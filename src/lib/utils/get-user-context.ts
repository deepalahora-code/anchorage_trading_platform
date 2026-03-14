import { cache } from "react";
import type { User } from "@supabase/supabase-js";

type Role = "admin" | "trader" | "viewer";
type KycStatus = "pending" | "approved" | "rejected";

type InstitutionRecord = {
  id: string;
  name: string;
  country: string;
  kyc_status: KycStatus;
  tier: string;
  created_at: string;
};

type UserRecord = {
  id: string;
  full_name: string | null;
  role: Role;
  mfa_enabled: boolean;
  institution: InstitutionRecord | null;
};

type UserContext = {
  user: User;
  institution: InstitutionRecord;
  userRecord: Omit<UserRecord, "institution">;
};

export type SupabaseUserContextClient = {
  auth: {
    getUser: () => Promise<{
      data: { user: User | null };
      error: { message: string } | null;
    }>;
  };
  from: {
    (table: "users"): {
      select: (columns: string) => {
        eq: (column: "id", value: string) => {
          maybeSingle: () => Promise<{
            data: UserRecord | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
  };
};

async function getUserContextInternal(supabase: SupabaseUserContextClient): Promise<UserContext | null> {
  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: userRecord, error: profileError } = await supabase
    .from("users")
    .select("id, full_name, role, mfa_enabled, institution:institutions(id, name, country, kyc_status, tier, created_at)")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !userRecord || !userRecord.institution) {
    return null;
  }

  const { institution, ...restUserRecord } = userRecord;

  return {
    user,
    institution,
    userRecord: restUserRecord
  };
}

export const getUserContext = cache(getUserContextInternal);
