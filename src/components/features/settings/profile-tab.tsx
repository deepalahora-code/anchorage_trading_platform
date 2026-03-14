"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Props = {
  institution: {
    name: string;
    country: string;
    tier: string;
  };
  user: {
    full_name: string | null;
    role: "admin" | "trader" | "viewer";
  };
};

export function ProfileTab({ institution, user }: Props) {
  const [fullName, setFullName] = useState(user.full_name ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSave() {
    setSaving(true);
    setMessage(null);
    setError(null);

    const response = await fetch("/api/settings/profile", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ full_name: fullName })
    });

    setSaving(false);

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Failed to update profile.");
      return;
    }

    setMessage("Profile updated.");
  }

  return (
    <Card className="border-slate-700 bg-slate-800/70">
      <CardHeader>
        <CardTitle className="text-slate-100">Institution Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">Institution Name</p>
            <p className="mt-1 text-sm text-slate-100">{institution.name}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">Country</p>
            <p className="mt-1 text-sm text-slate-100">{institution.country}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">Tier</p>
            <span className="mt-1 inline-flex rounded border border-slate-500/30 bg-slate-700/60 px-2 py-1 text-xs text-slate-200">
              {institution.tier}
            </span>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">Role</p>
            <p className="mt-1 text-sm capitalize text-slate-100">{user.role}</p>
          </div>
        </div>

        <div className="space-y-3 rounded-md border border-slate-700 bg-slate-900/60 p-4">
          <Label htmlFor="full_name">Full Name</Label>
          <Input id="full_name" value={fullName} onChange={(event) => setFullName(event.target.value)} className="bg-slate-900" />
          <Button type="button" onClick={onSave} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Update profile
          </Button>
          {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
        </div>
      </CardContent>
    </Card>
  );
}
