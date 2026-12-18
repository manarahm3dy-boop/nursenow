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
          ? "border-slate-700 bg-[#172818] text-slate-200"
          : "border-slate-200 bg-[#EEF9F0]/60 text-[#1F3520]",
        className
      )}
    >
      <Globe className="mx-1.5 h-3.5 w-3.5 text-[#2E8B57]" />
      <button
        type="button"
        onClick={() => setLang("ar")}
        className={cn(
          "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
          lang === "ar"
            ? "bg-[#2E8B57] text-white"
            : dark
            ? "text-slate-300 hover:text-white"
            : "text-[#1F3520] hover:text-[#2E8B57]"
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
            ? "bg-[#2E8B57] text-white"
            : dark
            ? "text-slate-300 hover:text-white"
            : "text-[#1F3520] hover:text-[#2E8B57]"
        )}
      >
        EN
      </button>
    </div>
  );
}
