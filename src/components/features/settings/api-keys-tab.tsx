"use client";

import { useMemo, useState } from "react";
import { Copy, KeyRound, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type ApiKeyRow = {
  id: string;
  name: string;
  key_hash: string;
  scopes: string[] | null;
  last_used_at: string | null;
  created_at: string;
};

type Props = {
  apiKeys: ApiKeyRow[];
  role: "admin" | "trader" | "viewer";
};

function relativeDate(value: string | null) {
  if (!value) return "Never";
  const diffMs = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diffMs)) return "Never";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function maskedHash(hash: string) {
  const suffix = hash.slice(-6);
  return `********${suffix}`;
}

export function ApiKeysTab({ apiKeys, role }: Props) {
  const isAdmin = role === "admin";
  const [keys, setKeys] = useState(apiKeys);
  const [openCreate, setOpenCreate] = useState(false);
  const [showSecret, setShowSecret] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>(["read"]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scopeOptions = useMemo(() => ["read", "trade", "withdraw"], []);

  async function createKey() {
    setLoading(true);
    setError(null);

    const response = await fetch("/api/settings/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, scopes })
    });

    const body = (await response.json().catch(() => null)) as
      | { success?: boolean; key?: string; keys?: ApiKeyRow[]; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !body?.key) {
      setError(body?.error ?? "Failed to create API key.");
      return;
    }

    setShowSecret(body.key);
    setOpenCreate(false);
    setName("");
    setScopes(["read"]);

    const refreshResponse = await fetch("/api/settings/api-keys");
    const refreshBody = (await refreshResponse.json().catch(() => null)) as { keys?: ApiKeyRow[] } | null;
    if (refreshBody?.keys) setKeys(refreshBody.keys);
  }

  async function revokeKey(id: string) {
    const response = await fetch(`/api/settings/api-keys/${id}`, {
      method: "DELETE"
    });

    if (response.ok) {
      setKeys((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <Card className="border-slate-700 bg-slate-800/70">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-slate-100">API Keys</CardTitle>
        <Dialog open={openCreate} onOpenChange={setOpenCreate}>
          <DialogTrigger asChild>
            <Button type="button" className="gap-2" disabled={!isAdmin}>
              <Plus className="h-4 w-4" />
              Create API Key
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create API Key</DialogTitle>
              <DialogDescription>Generate a new API key for institutional integrations.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="key-name">Key name</Label>
                <Input id="key-name" value={name} onChange={(event) => setName(event.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Scopes</Label>
                <div className="space-y-2">
                  {scopeOptions.map((scope) => (
                    <label key={scope} className="flex items-center gap-2 text-sm text-slate-200">
                      <input
                        type="checkbox"
                        checked={scopes.includes(scope)}
                        onChange={(event) => {
                          if (event.target.checked) {
                            setScopes((prev) => Array.from(new Set([...prev, scope])));
                          } else {
                            setScopes((prev) => prev.filter((item) => item !== scope));
                          }
                        }}
                      />
                      {scope}
                    </label>
                  ))}
                </div>
              </div>

              {error ? <p className="text-sm text-red-400">{error}</p> : null}

              <Button type="button" onClick={createKey} disabled={loading} className="w-full gap-2">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                Create key
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent className="space-y-4">
        {!isAdmin ? (
          <p className="rounded border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            Admin role is required to manage API keys.
          </p>
        ) : null}

        <div className="overflow-x-auto rounded-md border border-slate-700">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-900 text-slate-300">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Hash</th>
                <th className="px-3 py-2">Scopes</th>
                <th className="px-3 py-2">Last Used</th>
                <th className="px-3 py-2">Created</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {keys.map((key) => (
                <tr key={key.id}>
                  <td className="px-3 py-2 text-slate-100">{key.name}</td>
                  <td className="px-3 py-2 font-mono text-xs text-slate-300">{maskedHash(key.key_hash)}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {(key.scopes ?? []).map((scope) => (
                        <span key={scope} className="rounded border border-slate-500/30 bg-slate-700 px-2 py-0.5 text-xs text-slate-200">
                          {scope}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-slate-300">{relativeDate(key.last_used_at)}</td>
                  <td className="px-3 py-2 text-slate-300">{new Date(key.created_at).toLocaleString()}</td>
                  <td className="px-3 py-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button type="button" variant="ghost" size="sm" className="text-red-400 hover:text-red-300" disabled={!isAdmin}>
                          Revoke
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Revoke API key?</AlertDialogTitle>
                          <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel asChild>
                            <Button type="button" variant="secondary">
                              Cancel
                            </Button>
                          </AlertDialogCancel>
                          <AlertDialogAction asChild>
                            <Button type="button" onClick={() => revokeKey(key.id)}>
                              Revoke
                            </Button>
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>

      <Dialog open={Boolean(showSecret)} onOpenChange={(open: boolean) => (!open ? setShowSecret(null) : null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy your API key now</DialogTitle>
            <DialogDescription>This key will not be shown again. Copy it now.</DialogDescription>
          </DialogHeader>

          <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            Store this key securely. Anyone with this key can access your account based on granted scopes.
          </div>

          <pre className="overflow-x-auto rounded-md border border-slate-700 bg-slate-950 p-3 font-mono text-sm text-teal-300">
            {showSecret}
          </pre>

          <Button
            type="button"
            className="w-full gap-2"
            onClick={async () => {
              if (!showSecret) return;
              await navigator.clipboard.writeText(showSecret);
            }}
          >
            <Copy className="h-4 w-4" />
            Copy key
          </Button>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
