"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Sparkles,
  CalendarDays,
  Stethoscope,
  UserCheck,
  Users,
  Wallet,
  Bell,
  Settings,
  Languages,
  ShieldCheck,
  UserCog,
  LogOut,
  Menu,
  X,
  ExternalLink,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  matchPath: string;
  labelKey: keyof typeof import("@/lib/translations").translations.ar.adminNav | "users";
  icon: React.ComponentType<{ className?: string }>;
  requiredAny?: string[];
  badge?: number;
}

export function AdminShell({
  user,
  children,
}: {
  user: AuthUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { lang, t } = useLanguage();
  const isAr = lang === "ar";

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch("/api/admin/notifications")
      .then((r) => (r.ok ? r.json() : { unreadCount: 0 }))
      .then((d) => setUnreadCount(d.unreadCount || 0))
      .catch(() => {});
  }, [pathname]);

  const navItems: NavItem[] = [
    { href: "/admin", matchPath: "/admin", labelKey: "dashboard", icon: LayoutDashboard },
    {
      href: "/admin/orders",
      matchPath: "/admin/orders",
      labelKey: "allBookings",
      icon: ClipboardList,
      requiredAny: ["orders.view"],
    },
    {
      href: "/admin/orders?status=NEW",
      matchPath: "/admin/orders?status=NEW",
      labelKey: "newBookings",
      icon: Sparkles,
      requiredAny: ["orders.view"],
    },
    {
      href: "/admin/calendar",
      matchPath: "/admin/calendar",
      labelKey: "calendar",
      icon: CalendarDays,
      requiredAny: ["orders.view"],
    },
    {
      href: "/admin/services",
      matchPath: "/admin/services",
      labelKey: "services",
      icon: Stethoscope,
      requiredAny: ["services.manage", "services.create", "services.edit", "services.delete"],
    },
    {
      href: "/admin/nurses",
      matchPath: "/admin/nurses",
      labelKey: "nurses",
      icon: UserCheck,
      requiredAny: ["nurses.view", "nurses.manage"],
    },
    {
      href: "/admin/patients",
      matchPath: "/admin/patients",
      labelKey: "customers",
      icon: Users,
      requiredAny: ["patients.view"],
    },
    {
      href: "/admin/payments",
      matchPath: "/admin/payments",
      labelKey: "payments",
      icon: Wallet,
      requiredAny: ["payments.view", "payments.verify"],
    },
    {
      href: "/admin/notifications",
      matchPath: "/admin/notifications",
      labelKey: "notifications",
      icon: Bell,
      requiredAny: ["notifications.view", "stats.view", "orders.view"],
      badge: unreadCount,
    },
    {
      href: "/admin/settings",
      matchPath: "/admin/settings",
      labelKey: "settings",
      icon: Settings,
      requiredAny: ["settings.manage"],
    },
    {
      href: "/admin/settings?tab=language",
      matchPath: "/admin/settings?tab=language",
      labelKey: "language",
      icon: Languages,
      requiredAny: ["settings.manage"],
    },
    {
      href: "/admin/users",
      matchPath: "/admin/users",
      labelKey: "users",
      icon: UserCog,
      requiredAny: ["users.view", "users.manage"],
    },
    {
      href: "/admin/permissions",
      matchPath: "/admin/permissions",
      labelKey: "permissions",
      icon: ShieldCheck,
      requiredAny: ["permissions.manage"],
    },
  ];

  const visibleNav = navItems.filter((item) => {
    if (!item.requiredAny) return true;
    if (user.roleName === "ADMIN") return true;
    return item.requiredAny.some((code) => user.permissions.includes(code));
  });

  const getLabel = (key: NavItem["labelKey"]) => {
    if (key === "users") return isAr ? "الموظفين" : "Employees";
    return t.adminNav[key];
  };

  const isActive = (item: NavItem) => {
    if (item.href === "/admin") return pathname === "/admin";
    if (item.href === "/admin/orders?status=NEW") {
      return pathname === "/admin/orders" && searchParams.get("status") === "NEW";
    }
    if (item.href === "/admin/orders") {
      return pathname === "/admin/orders" && searchParams.get("status") !== "NEW";
    }
    if (item.href === "/admin/settings?tab=language") {
      return pathname === "/admin/settings" && searchParams.get("tab") === "language";
    }
    if (item.href === "/admin/settings") {
      return pathname === "/admin/settings" && searchParams.get("tab") !== "language";
    }
    return pathname.startsWith(item.matchPath);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#EEF9F0]/40">
      {/* Dark Navy Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col bg-[#1F3520] text-slate-200 transition-all duration-200 shrink-0",
          collapsed ? "w-20" : "w-68"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-700/60 px-4">
          <Link href="/admin" className="overflow-hidden">
            {collapsed ? (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2E8B57] text-white font-black text-sm">
                NN
              </div>
            ) : (
              <BrandLogo dark size="sm" />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700/50 hover:text-white cursor-pointer"
          >
            {collapsed ? (
              <PanelRightOpen className="h-4 w-4" />
            ) : (
              <PanelRightClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors",
                  active
                    ? "bg-[#2E8B57] text-white shadow-[0_4px_14px_rgba(46,139,87,0.35)]"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{getLabel(item.labelKey)}</span>}
                </div>
                {!collapsed && item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-[#7AD085] px-2 py-0.5 text-[10px] font-black text-[#111827]">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-700/60 p-3 space-y-1.5">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.adminNav.publicSite}</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <span>{loggingOut ? t.actions.loading : t.adminNav.logout}</span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#1F3520] text-white h-full shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-700/60 px-4">
              <BrandLogo dark size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold",
                      active ? "bg-[#2E8B57] text-white" : "text-slate-300 hover:bg-white/10"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      <span>{getLabel(item.labelKey)}</span>
                    </div>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="rounded-full bg-[#7AD085] px-2 py-0.5 text-[10px] font-black text-[#111827]">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-slate-700/60 p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <LogOut className="h-4 w-4" />
                <span>{t.adminNav.logout}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl p-2 text-[#1F3520] hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-[#111827] hidden sm:inline">
              {isAr ? `مرحبًا، ${user.name}` : `Welcome, ${user.name}`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/admin/notifications"
              className="relative rounded-xl border border-slate-200 p-2 text-[#1F3520] hover:bg-[#EEF9F0] hover:text-[#2E8B57]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2E8B57] text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <span className="rounded-full bg-[#EEF9F0] border border-[#2E8B57]/25 px-3 py-1 text-xs font-bold text-[#2E8B57]">
              {isAr ? user.roleLabelAr : user.roleLabelEn || user.roleLabelAr}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
