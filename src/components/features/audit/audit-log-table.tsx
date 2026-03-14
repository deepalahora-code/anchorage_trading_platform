"use client";

import { Fragment, useMemo, useState } from "react";
import { CalendarIcon, ChevronDown, ChevronUp, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar, type CalendarDateRange } from "@/components/ui/calendar";
import { exportToCSV } from "@/lib/utils/export-csv";

export type AuditLogRow = {
  id: string;
  action: string;
  user_id: string | null;
  user_full_name: string | null;
  ip_address: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

type Props = {
  logs: AuditLogRow[];
  users: Array<{ id: string; full_name: string | null }>;
};

const ACTION_BADGE: Record<string, string> = {
  institution_created: "bg-purple-600/20 text-purple-300 border-purple-500/30",
  user_invited: "bg-blue-600/20 text-blue-300 border-blue-500/30",
  kyc_submitted: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  kyc_status_updated: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  wallet_created: "bg-teal-500/20 text-teal-300 border-teal-500/30",
  order_placed: "bg-emerald-600/20 text-emerald-300 border-emerald-500/30",
  api_key_created: "bg-slate-600/20 text-slate-200 border-slate-500/30"
};

function isWithinDateRange(iso: string, range: CalendarDateRange) {
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) return false;
  const from = range.from ? new Date(range.from).setHours(0, 0, 0, 0) : null;
  const to = range.to ? new Date(range.to).setHours(23, 59, 59, 999) : null;
  if (from && target < from) return false;
  if (to && target > to) return false;
  return true;
}

export function AuditLogTable({ logs, users }: Props) {
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [dateRange, setDateRange] = useState<CalendarDateRange>({});

  const filtered = useMemo(() => {
    return logs.filter((log) => {
      const actionMatch = log.action.toLowerCase().includes(search.trim().toLowerCase());
      if (!actionMatch) return false;

      const userMatch = selectedUser === "all" ? true : log.user_id === selectedUser;
      if (!userMatch) return false;

      const dateMatch = isWithinDateRange(log.created_at, dateRange);
      if (!dateMatch) return false;

      return true;
    });
  }, [dateRange, logs, search, selectedUser]);

  return (
    <Card className="border-slate-700 bg-slate-800/70">
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="grid flex-1 gap-3 md:grid-cols-3">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search action..."
              className="bg-slate-900"
            />

            <select
              value={selectedUser}
              onChange={(event) => setSelectedUser(event.target.value)}
              className="h-10 rounded-md border border-border bg-slate-900 px-3 text-sm text-slate-100"
            >
              <option value="all">All users</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.full_name ?? user.id}
                </option>
              ))}
            </select>

            <Popover>
              <PopoverTrigger asChild>
                <Button type="button" variant="secondary" className="justify-start gap-2 bg-slate-900">
                  <CalendarIcon className="h-4 w-4" />
                  {dateRange.from || dateRange.to
                    ? `${dateRange.from ? dateRange.from.toLocaleDateString() : "Any"} - ${
                        dateRange.to ? dateRange.to.toLocaleDateString() : "Any"
                      }`
                    : "Select date range"}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-[300px]">
                <Calendar value={dateRange} onChange={setDateRange} />
                <div className="mt-3 flex justify-end">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setDateRange({})}>
                    Clear
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <Button
            type="button"
            className="gap-2"
            onClick={() =>
              exportToCSV(
                filtered.map((log) => ({
                  action: log.action,
                  user: log.user_full_name ?? log.user_id ?? "Unknown",
                  ip_address: log.ip_address ?? "",
                  metadata: log.metadata,
                  timestamp: new Date(log.created_at).toISOString()
                })),
                `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`
              )
            }
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        <div className="overflow-x-auto rounded-md border border-slate-700">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-900 text-slate-300">
              <tr>
                <th className="px-3 py-2 font-medium">Action</th>
                <th className="px-3 py-2 font-medium">User</th>
                <th className="px-3 py-2 font-medium">IP Address</th>
                <th className="px-3 py-2 font-medium">Details</th>
                <th className="px-3 py-2 font-medium">Timestamp</th>
                <th className="px-3 py-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-slate-400">
                    No audit logs match the current filters.
                  </td>
                </tr>
              ) : null}

              {filtered.map((log) => {
                const detailsPreview = JSON.stringify(log.metadata ?? {}, null, 2);
                const isOpen = expanded[log.id] ?? false;
                return (
                  <Fragment key={log.id}>
                    <tr key={log.id} className="bg-slate-800/40">
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex rounded border px-2 py-1 text-xs ${
                            ACTION_BADGE[log.action] ?? "border-slate-500/30 bg-slate-600/20 text-slate-200"
                          }`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-200">{log.user_full_name ?? "Unknown"}</td>
                      <td className="px-3 py-2 font-mono text-xs text-slate-300">{log.ip_address ?? "-"}</td>
                      <td className="max-w-[320px] truncate px-3 py-2 font-mono text-xs text-slate-300">{detailsPreview}</td>
                      <td className="px-3 py-2 text-slate-200">
                        {new Date(log.created_at).toLocaleString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit"
                        })}
                      </td>
                      <td className="px-3 py-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            setExpanded((prev) => ({
                              ...prev,
                              [log.id]: !isOpen
                            }))
                          }
                        >
                          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </Button>
                      </td>
                    </tr>
                    {isOpen ? (
                      <tr className="bg-slate-900/60">
                        <td colSpan={6} className="px-3 py-3">
                          <pre className="overflow-x-auto rounded-md border border-slate-700 bg-slate-950 p-3 text-xs text-slate-200">
                            {JSON.stringify(log.metadata ?? {}, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
