import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/features/onboarding/onboarding-wizard";
import { createClient } from "@/lib/supabase/server";

type OnboardingCheckClient = {
  auth: {
    getUser: () => Promise<{
      data: { user: { id: string } | null };
      error: { message: string } | null;
    }>;
  };
  from: {
    (table: "users"): {
      select: (columns: string) => {
        eq: (column: "id", value: string) => {
          maybeSingle: () => Promise<{
            data: { institution_id: string | null } | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
  };
};

export default async function OnboardingPage() {
  const supabase = (await createClient()) as unknown as OnboardingCheckClient;
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: member } = await supabase
    .from("users")
    .select("institution_id")
    .eq("id", user.id)
    .maybeSingle();

  if (member?.institution_id) {
    redirect("/app/dashboard");
  }

  return <OnboardingWizard />;
}
