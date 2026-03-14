"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { Topbar } from "@/components/features/topbar";

type NotificationItem = {
  id: string;
  action: string;
  userName: string;
  createdAt: string;
};

type Props = {
  fullName: string | null;
  kycStatus: "approved" | "pending" | "rejected" | string;
  notifications: NotificationItem[];
};

function toTitleCase(value: string) {
  return value
    .replace(/[-_]/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
    .join(" ");
}

export function ShellHeader({ fullName, kycStatus, notifications }: Props) {
  const pathname = usePathname();

  const crumbs = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    const appIndex = segments.indexOf("app");
    const afterApp = appIndex >= 0 ? segments.slice(appIndex + 1) : segments;
    return afterApp.length > 0 ? afterApp.map(toTitleCase) : ["Dashboard"];
  }, [pathname]);

  const title = crumbs[crumbs.length - 1] ?? "Dashboard";

  return (
    <div className="mb-4 space-y-3">
      <Topbar fullName={fullName} kycStatus={kycStatus} notifications={notifications} title={title} />
      <div className="rounded-md border border-border bg-slate-900/50 px-3 py-2 text-xs text-slate-400">
        {crumbs.join(" / ")}
      </div>
    </div>
  );
}
