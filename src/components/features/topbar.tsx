"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { formatRelativeTime } from "@/lib/utils/format";

type KycStatus = "approved" | "pending" | "rejected" | string;

type NotificationItem = {
  id: string;
  action: string;
  userName: string;
  createdAt: string;
};

type TopbarProps = {
  title: string;
  fullName: string | null;
  kycStatus: KycStatus;
  notifications?: NotificationItem[];
};

function getInitials(fullName: string | null) {
  if (!fullName) return "U";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0]?.toUpperCase() ?? "")
    .join("");

  return initials || "U";
}

function getKycBadge(kycStatus: KycStatus) {
  if (kycStatus === "approved") {
    return {
      label: "Verified",
      className: "border-teal-500/40 bg-teal-500/15 text-teal-400"
    };
  }

  if (kycStatus === "rejected") {
    return {
      label: "Rejected",
      className: "border-red-500/40 bg-red-500/15 text-red-400"
    };
  }

  return {
    label: "Pending",
    className: "border-amber-500/40 bg-amber-500/15 text-amber-400"
  };
}

export function Topbar({ title, fullName, kycStatus, notifications = [] }: TopbarProps) {
  const router = useRouter();
  const [readAll, setReadAll] = useState(false);
  const badge = getKycBadge(kycStatus);

  const visibleNotifications = useMemo(() => notifications.slice(0, 5), [notifications]);
  const unreadCount = readAll ? 0 : visibleNotifications.length;

  const onSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-border pb-4">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>

      <div className="flex items-center gap-3">
        <span className={`inline-flex items-center rounded-md border px-2 py-1 text-xs font-medium ${badge.className}`}>
          {badge.label}
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-surface text-muted transition-colors hover:text-foreground"
              type="button"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] font-semibold leading-4 text-accent-foreground">
                {unreadCount}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[340px] p-0">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <DropdownMenuLabel className="p-0">Notifications</DropdownMenuLabel>
              <button
                className="text-xs text-teal-300 hover:text-teal-200"
                onClick={() => setReadAll(true)}
                type="button"
              >
                Mark all read
              </button>
            </div>
            <div className="max-h-[320px] overflow-y-auto p-1">
              {visibleNotifications.length === 0 ? (
                <p className="px-2 py-3 text-xs text-slate-400">No recent notifications.</p>
              ) : (
                visibleNotifications.map((item) => (
                  <div key={item.id} className="rounded-sm px-2 py-2 hover:bg-slate-800">
                    <p className="text-sm text-slate-100">{item.action}</p>
                    <p className="text-xs text-slate-400">by {item.userName}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{formatRelativeTime(item.createdAt)}</p>
                  </div>
                ))
              )}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-xs font-semibold text-foreground"
            >
              {getInitials(fullName)}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>{fullName ?? "User"}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/app/settings">Profile</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onSignOut}>Sign Out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
