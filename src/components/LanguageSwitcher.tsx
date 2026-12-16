"use client";

import React from "react";
import { Globe } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  dark = false,
  className,
}: {
  dark?: boolean;
  className?: string;
}) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-xl border p-0.5 text-xs font-bold",
        dark
          ? "border-slate-700 bg-[#1B2736] text-slate-200"
          : "border-slate-200 bg-[#EAF3FF]/60 text-[#26364A]",
        className
      )}
    >
      <Globe className="mx-1.5 h-3.5 w-3.5 text-[#087FF5]" />
      <button
        type="button"
        onClick={() => setLang("ar")}
        className={cn(
          "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
          lang === "ar"
            ? "bg-[#087FF5] text-white"
            : dark
            ? "text-slate-300 hover:text-white"
            : "text-[#26364A] hover:text-[#087FF5]"
        )}
      >
        العربية
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={cn(
          "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
          lang === "en"
            ? "bg-[#087FF5] text-white"
            : dark
            ? "text-slate-300 hover:text-white"
            : "text-[#26364A] hover:text-[#087FF5]"
        )}
      >
        EN
      </button>
    </div>
  );
}
