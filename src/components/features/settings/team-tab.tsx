"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type TeamMember = {
  id: string;
  full_name: string | null;
  role: "admin" | "trader" | "viewer";
  mfa_enabled: boolean;
  created_at: string;
};

type Props = {
  team: TeamMember[];
};

const ROLE_BADGE: Record<TeamMember["role"], string> = {
  admin: "border-purple-500/30 bg-purple-600/20 text-purple-300",
  trader: "border-teal-500/30 bg-teal-500/20 text-teal-300",
  viewer: "border-slate-500/30 bg-slate-600/20 text-slate-200"
};

export function TeamTab({ team }: Props) {
  const [toast, setToast] = useState(false);

  return (
    <Card className="border-slate-700 bg-slate-800/70">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-slate-100">Team</CardTitle>
        <Button
          type="button"
          variant="secondary"
          className="gap-2"
          onClick={() => {
            setToast(true);
            setTimeout(() => setToast(false), 2200);
          }}
        >
          <UserPlus className="h-4 w-4" />
          Invite User
        </Button>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-md border border-slate-700">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-900 text-slate-300">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">MFA</th>
                <th className="px-3 py-2">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {team.map((member) => (
                <tr key={member.id}>
                  <td className="px-3 py-2 text-slate-100">{member.full_name ?? "Unknown"}</td>
                  <td className="px-3 py-2">
                    <span className={`rounded border px-2 py-0.5 text-xs capitalize ${ROLE_BADGE[member.role]}`}>
                      {member.role}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-xs ${
                        member.mfa_enabled
                          ? "border-emerald-500/30 bg-emerald-600/20 text-emerald-300"
                          : "border-amber-500/30 bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {member.mfa_enabled ? "Enabled" : "Disabled"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-300">{new Date(member.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>

      {toast ? (
        <div className="fixed right-6 top-6 rounded-md border border-emerald-500/30 bg-emerald-600/20 px-4 py-2 text-sm text-emerald-100">
          Email invitations coming in Phase 3
        </div>
      ) : null}
    </Card>
  );
}
