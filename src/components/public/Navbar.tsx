"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, CalendarCheck, UserCircle, ShieldCheck, LogIn } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { PwaInstallButton } from "@/components/PwaRegistrar";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface SessionSummary {
  id: string;
  name: string;
  roleName: string;
}

export function Navbar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<SessionSummary | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => setUser(d.user || null))
      .catch(() => {});
  }, [pathname]);

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/services", label: t.nav.services },
    { href: "/nurses", label: t.nav.nurses },
    { href: "/order", label: t.nav.book },
  ];

  const isStaff = user && user.roleName !== "CUSTOMER";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      {/* Top utility bar with Language Switcher & PWA Install */}
      <div className="border-b border-slate-100 bg-[#EAF3FF]/60">
        <div className="mx-auto flex h-10 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 text-xs font-semibold text-[#26364A]">
            <span dir="ltr">01224274670</span>
          </div>
          <div className="flex items-center gap-2">
            <PwaInstallButton />
            <LanguageSwitcher />
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/">
          <BrandLogo />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
                  active
                    ? "bg-[#EAF3FF] text-[#087FF5]"
                    : "text-[#26364A] hover:bg-slate-100 hover:text-[#111827]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#26364A] hover:bg-[#EAF3FF] hover:text-[#087FF5] transition-colors"
              >
                <UserCircle className="h-4 w-4 text-[#087FF5]" />
                {t.nav.profile}
              </Link>
              {isStaff && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#26364A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#111827] transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-[#36B6FF]" />
                  {t.nav.admin}
                </Link>
              )}
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#26364A] hover:bg-[#EAF3FF] hover:text-[#087FF5] transition-colors"
            >
              <LogIn className="h-4 w-4 text-[#087FF5]" />
              {t.nav.login}
            </Link>
          )}
          <Link
            href="/order"
            className="inline-flex items-center gap-2 rounded-xl bg-[#087FF5] px-4 py-2 text-sm font-bold text-white shadow-[0_4px_14px_rgba(8,127,245,0.28)] hover:bg-[#0668CC] transition-colors"
          >
            <CalendarCheck className="h-4 w-4" />
            {t.hero.bookBtn}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden rounded-xl p-2 text-[#26364A] hover:bg-slate-100"
          aria-label="Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#26364A] hover:bg-[#EAF3FF] hover:text-[#087FF5]"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <Link
              href="/order"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#087FF5] px-4 py-2.5 text-sm font-bold text-white"
            >
              {t.hero.bookBtn}
            </Link>
            {user ? (
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#26364A]"
              >
                {t.nav.profile}
              </Link>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#26364A]"
              >
                {t.nav.login}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
