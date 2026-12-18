"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export function WhatsAppFloat({
  phoneNumber = "01224274670",
}: {
  phoneNumber?: string;
}) {
  const { lang } = useLanguage();
  const clean = phoneNumber.replace(/[^\d]/g, "");
  const intl = clean.startsWith("0") ? `2${clean}` : clean;
  const text = encodeURIComponent(
    lang === "ar"
      ? "مرحبًا Nurse Now، أود الاستفسار عن خدمات التمريض المنزلي."
      : "Hello Nurse Now, I would like to inquire about home nursing services."
  );

  return (
    <a
      href={`https://wa.me/${intl}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#2E8B57] px-4 py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(46,139,87,0.45)] hover:bg-[#236E44] transition-transform hover:scale-105"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">
        {lang === "ar" ? "واتساب" : "WhatsApp"}
      </span>
    </a>
  );
}
