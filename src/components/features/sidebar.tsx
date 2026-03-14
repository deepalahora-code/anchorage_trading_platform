"use client";

import {
  ArrowLeftRight,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Wallet
} from "lucide-react";
import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/helpers";

type SidebarProps = {
  institutionName: string;
  role: "admin" | "trader" | "viewer" | string;
  kycStatus: "approved" | "pending" | "rejected" | string;
};

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  children?: Array<{ href: string; label: string }>;
};

const navItems: NavItem[] = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/wallets", label: "Wallets", icon: Wallet },
  { href: "/app/trading", label: "Trading", icon: ArrowLeftRight },
  { href: "/app/compliance", label: "Compliance", icon: ShieldCheck },
  {
    href: "/app/settings",
    label: "Settings",
    icon: Settings,
    children: [
      { href: "/app/settings", label: "Profile" },
      { href: "/app/settings/api-keys", label: "API Keys" },
      { href: "/app/settings/audit", label: "Audit Log" }
    ]
  }
];

function kycDotClass(kycStatus: SidebarProps["kycStatus"]) {
  if (kycStatus === "approved") return "bg-emerald-500";
  if (kycStatus === "rejected") return "bg-red-500";
  return "animate-pulse bg-amber-400";
}

function isActive(pathname: string, href: string) {
  if (href.includes("?")) {
    const pathOnly = href.split("?")[0] ?? href;
    return pathname === pathOnly;
  }

  if (href === "/app/settings") {
    return pathname === "/app/settings" || pathname.startsWith("/app/settings/");
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ institutionName, role, kycStatus }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <aside className="fixed left-0 top-0 flex h-screen w-[240px] flex-col border-r border-border bg-primary-900">
      <div className="border-b border-border px-5 py-5">
        <h1 className="text-lg font-semibold tracking-tight text-accent">Anchorage</h1>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const itemActive = isActive(pathname, item.href);

            return (
              <li key={item.href} className="space-y-1">
                <Link
                  className={cn(
                    "flex items-center gap-2 rounded-md border-l-2 border-transparent px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-foreground",
                    itemActive && "border-l-accent bg-surface text-accent"
                  )}
                  href={item.href}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.label === "Compliance" ? <span className={cn("ml-auto inline-flex h-2.5 w-2.5 rounded-full", kycDotClass(kycStatus))} /> : null}
                </Link>

                {item.children ? (
                  <ul className="space-y-1 pl-7">
                    {item.children.map((child) => {
                      const childActive = isActive(pathname, child.href);
                      return (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            className={cn(
                              "block rounded-md px-2 py-1.5 text-xs text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200",
                              childActive && "bg-slate-800 text-teal-300"
                            )}
                          >
                            {child.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border px-4 py-3">
        <div className="rounded-md border border-border bg-surface px-3 py-2">
          <p className="truncate text-xs font-medium text-foreground">{institutionName}</p>
          <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted">{role}</p>
        </div>
      </div>

      <div className="px-4 pb-4 pt-1">
        <Button className="w-full" onClick={handleSignOut} variant="secondary">
          Sign out
        </Button>
      </div>
    </aside>
  );
}
