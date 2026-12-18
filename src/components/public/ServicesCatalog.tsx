"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Clock, CheckCircle2, ArrowLeft, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { MedicalIcon } from "@/components/MedicalIcon";
import { formatCurrency } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";

export interface PublicServiceItem {
  id: string;
  name: string;
  nameEn?: string | null;
  shortDescription: string | null;
  shortDescriptionEn?: string | null;
  description: string;
  descriptionEn?: string | null;
  imageUrl: string | null;
  iconName?: string | null;
  price: string;
  duration: string | null;
  details: string[];
  isFeatured: boolean;
  isMostPopular: boolean;
}

export function ServicesCatalog({ services }: { services: PublicServiceItem[] }) {
  const { lang, t } = useLanguage();
  const isAr = lang === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "popular" | "featured">("all");

  const filtered = useMemo(() => {
    return services.filter((s) => {
      if (filter === "popular" && !s.isMostPopular) return false;
      if (filter === "featured" && !s.isFeatured) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          (s.nameEn || "").toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          (s.descriptionEn || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [services, query, filter]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isAr ? "ابحث عن خدمة تمريضية..." : "Search nursing services..."}
            className="pr-10"
          />
        </div>
        <div className="flex items-center gap-2">
          {[
            { id: "all", label: isAr ? "جميع الخدمات" : "All Services" },
            { id: "popular", label: isAr ? "الأكثر طلبًا" : "Most Popular" },
            { id: "featured", label: isAr ? "المميزة" : "Featured" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                filter === tab.id
                  ? "bg-[#2E8B57] text-white"
                  : "bg-[#EEF9F0] text-[#1F3520] hover:bg-[#2E8B57]/15"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-[#111827]">
            {isAr ? "لا توجد خدمات مطابقة لبحثك" : "No matching services found"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((service) => {
            const name = isAr ? service.name : service.nameEn || service.name;
            const desc = isAr
              ? service.description
              : service.descriptionEn || service.description;

            return (
              <div
                key={service.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-[#2E8B57]/50 hover:shadow-[0_10px_30px_rgba(46,139,87,0.08)] transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF9F0] text-[#2E8B57]">
                    <MedicalIcon name={service.iconName} className="h-6 w-6" />
                  </div>
                  <div className="text-left">
                    <span className="block text-[11px] text-slate-500">
                      {isAr ? "السعر" : "Price"}
                    </span>
                    <span className="text-lg font-extrabold text-[#2E8B57]">
                      {formatCurrency(service.price)}
                    </span>
                  </div>
                </div>

                <h2 className="text-lg font-extrabold text-[#111827]">{name}</h2>

                {service.duration && (
                  <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E8B57] bg-[#EEF9F0] px-2.5 py-1 rounded-lg w-fit">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{service.duration}</span>
                  </div>
                )}

                <p className="mt-3 text-sm leading-relaxed text-[#1F3520] line-clamp-3">
                  {desc}
                </p>

                {Array.isArray(service.details) && service.details.length > 0 && (
                  <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4">
                    {service.details.slice(0, 3).map((detail, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-[#1F3520]"
                      >
                        <CheckCircle2 className="h-4 w-4 text-[#2E8B57] shrink-0 mt-0.5" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto pt-5 flex items-center gap-2 border-t border-slate-100 mt-5">
                  <Link
                    href={`/services/${service.id}`}
                    className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-center text-xs font-bold text-[#1F3520] hover:bg-[#EEF9F0] hover:text-[#2E8B57] transition-colors"
                  >
                    {t.actions.details}
                  </Link>
                  <Link
                    href={`/order?serviceId=${service.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#2E8B57] py-2.5 text-xs font-bold text-white hover:bg-[#236E44] transition-colors"
                  >
                    {t.actions.bookNow}
                    <ArrowIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
