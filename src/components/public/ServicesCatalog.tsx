"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Clock, CheckCircle2, Stethoscope, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";

export interface PublicServiceItem {
  id: string;
  name: string;
  shortDescription: string | null;
  description: string;
  imageUrl: string | null;
  price: string;
  duration: string | null;
  details: string[];
  isFeatured: boolean;
  isMostPopular: boolean;
}

export function ServicesCatalog({ services }: { services: PublicServiceItem[] }) {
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
          s.description.toLowerCase().includes(q) ||
          (s.shortDescription || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [services, query, filter]);

  return (
    <div className="space-y-8">
      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن خدمة تمريضية..."
            className="pr-10"
          />
        </div>
        <div className="flex items-center gap-2">
          {[
            { id: "all", label: "جميع الخدمات" },
            { id: "popular", label: "الأكثر طلبًا" },
            { id: "featured", label: "المميزة" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                filter === tab.id
                  ? "bg-teal-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Stethoscope className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <p className="text-base font-bold text-slate-700">لا توجد خدمات مطابقة لبحثك</p>
          <p className="text-sm text-slate-500 mt-1">جرّب البحث بكلمات أخرى أو عرض جميع الخدمات.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((service) => (
            <div
              key={service.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-all"
            >
              <div className="relative h-52 w-full bg-slate-100 overflow-hidden">
                {service.imageUrl ? (
                  <img
                    src={service.imageUrl}
                    alt={service.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-teal-50 text-teal-600">
                    <Stethoscope className="h-12 w-12" />
                  </div>
                )}
                <div className="absolute top-3 right-3 flex gap-1.5">
                  {service.isMostPopular && (
                    <span className="rounded-full bg-teal-600 px-3 py-1 text-[11px] font-bold text-white shadow-xs">
                      الأكثر طلبًا
                    </span>
                  )}
                  {service.isFeatured && (
                    <span className="rounded-full bg-sky-600 px-3 py-1 text-[11px] font-bold text-white shadow-xs">
                      خدمة مميزة
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-6">
                <h2 className="text-xl font-extrabold text-slate-900">{service.name}</h2>

                {service.duration && (
                  <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg w-fit">
                    <Clock className="h-3.5 w-3.5" />
                    <span>المدة التقريبية: {service.duration}</span>
                  </div>
                )}

                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {service.description}
                </p>

                {Array.isArray(service.details) && service.details.length > 0 && (
                  <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4">
                    {service.details.map((detail, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto pt-5">
                  <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <span className="block text-xs text-slate-500">سعر الخدمة</span>
                      <span className="text-xl font-extrabold text-teal-700">
                        {formatCurrency(service.price)}
                      </span>
                    </div>
                    <Link
                      href={`/order?serviceId=${service.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition-colors"
                    >
                      طلب الخدمة
                      <ArrowLeft className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
