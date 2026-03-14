import { redirect } from "next/navigation";

export default function SettingsApiKeysRedirectPage() {
  redirect("/app/settings?tab=api-keys");
}
