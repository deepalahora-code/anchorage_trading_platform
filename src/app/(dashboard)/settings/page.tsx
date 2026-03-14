import { redirect } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileTab } from "@/components/features/settings/profile-tab";
import { ApiKeysTab, type ApiKeyRow } from "@/components/features/settings/api-keys-tab";
import { TeamTab, type TeamMember } from "@/components/features/settings/team-tab";
import { createClient } from "@/lib/supabase/server";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";

type SettingsQueryClient = {
  from: {
    (table: "api_keys"): {
      select: (columns: "id, name, key_hash, scopes, last_used_at, created_at") => {
        eq: (
          column: "institution_id",
          value: string
        ) => Promise<{ data: ApiKeyRow[] | null; error: { message: string } | null }>;
      };
    };
    (table: "users"): {
      select: (columns: "id, full_name, role, mfa_enabled, created_at") => {
        eq: (
          column: "institution_id",
          value: string
        ) => Promise<{ data: TeamMember[] | null; error: { message: string } | null }>;
      };
    };
  };
};

export default async function SettingsPage({
  searchParams
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const supabase = await createClient();
  const userContext = await getUserContext(supabase as unknown as SupabaseUserContextClient);

  if (!userContext) {
    redirect("/login");
  }

  const queryClient = supabase as unknown as SettingsQueryClient;

  const [keysResult, teamResult] = await Promise.all([
    queryClient.from("api_keys").select("id, name, key_hash, scopes, last_used_at, created_at").eq("institution_id", userContext.institution.id),
    queryClient.from("users").select("id, full_name, role, mfa_enabled, created_at").eq("institution_id", userContext.institution.id)
  ]);

  const apiKeys = keysResult.data ?? [];
  const team = teamResult.data ?? [];
  const params = (await searchParams) ?? {};
  const selectedTab = params.tab === "api-keys" ? "api-keys" : params.tab === "team" ? "team" : "profile";

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-white">Settings</h1>
        <p className="text-sm text-slate-400">Manage institution profile, API keys, and team access.</p>
      </div>

      <Tabs defaultValue={selectedTab}>
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="api-keys">API Keys</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <ProfileTab
            institution={{
              name: userContext.institution.name,
              country: userContext.institution.country,
              tier: userContext.institution.tier
            }}
            user={{
              full_name: userContext.userRecord.full_name,
              role: userContext.userRecord.role
            }}
          />
        </TabsContent>

        <TabsContent value="api-keys">
          <ApiKeysTab apiKeys={apiKeys} role={userContext.userRecord.role} />
        </TabsContent>

        <TabsContent value="team">
          <TeamTab team={team} />
        </TabsContent>
      </Tabs>
    </section>
  );
}
