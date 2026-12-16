"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Clock, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/lib/i18n";
import { formatCurrency, formatDateAr } from "@/lib/utils";
import { ORDER_STATUS_META } from "@/lib/permissions-constants";

interface CalendarOrder {
  id: string;
  orderNumber: string;
  patientName: string;
  phone: string;
  address: string;
  serviceNameSnapshot: string;
  priceSnapshot: string;
  scheduledAt: string;
  status: keyof typeof ORDER_STATUS_META;
  nurse: { id: string; name: string; nameEn: string | null } | null;
}

export function CalendarManager() {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  const [view, setView] = useState<"day" | "week" | "month">("week");
  const [cursor, setCursor] = useState(() => new Date());
  const [orders, setOrders] = useState<CalendarOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CalendarOrder | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders");
      const json = await res.json();
      if (res.ok) setOrders(json.orders || []);
      else toast(json.error || "تعذر تحميل التقويم", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const shiftDate = (delta: number) => {
    const next = new Date(cursor);
    if (view === "day") next.setDate(next.getDate() + delta);
    else if (view === "week") next.setDate(next.getDate() + delta * 7);
    else next.setMonth(next.getMonth() + delta);
    setCursor(next);
  };

  const daysToShow = useMemo(() => {
    const result: Date[] = [];
    if (view === "day") {
      result.push(new Date(cursor));
    } else if (view === "week") {
      const start = new Date(cursor);
      const day = start.getDay();
      start.setDate(start.getDate() - day);
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        result.push(d);
      }
    } else {
      const year = cursor.getFullYear();
      const month = cursor.getMonth();
      const totalDays = new Date(year, month + 1, 0).getDate();
      for (let i = 1; i <= totalDays; i++) {
        result.push(new Date(year, month, i));
      }
    }
    return result;
  }, [cursor, view]);

  const getOrdersForDay = (d: Date) => {
    const key = d.toISOString().slice(0, 10);
    return orders.filter(
      (o) => o.scheduledAt && new Date(o.scheduledAt).toISOString().slice(0, 10) === key
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#111827] flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-[#087FF5]" />
            {isAr ? "تقويم الحجوزات" : "Booking Calendar"}
          </h1>
          <p className="text-sm text-[#26364A] mt-1">
            {isAr
              ? "عرض المواعيد اليومية والأسبوعية والشهرية ومنع تعارض الممرضين"
              : "Daily, weekly, and monthly schedule with conflict prevention"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {(["day", "week", "month"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  view === v ? "bg-[#087FF5] text-white" : "text-[#26364A]"
                }`}
              >
                {v === "day"
                  ? isAr
                    ? "يومي"
                    : "Day"
                  : v === "week"
                  ? isAr
                    ? "أسبوعي"
                    : "Week"
                  : isAr
                  ? "شهري"
                  : "Month"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <Button size="icon" variant="outline" onClick={() => shiftDate(-1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => setCursor(new Date())}>
              {isAr ? "اليوم" : "Today"}
            </Button>
            <Button size="icon" variant="outline" onClick={() => shiftDate(1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#087FF5]" />
        </div>
      ) : (
        <div
          className={`grid gap-4 ${
            view === "day"
              ? "grid-cols-1"
              : view === "week"
              ? "grid-cols-1 md:grid-cols-7"
              : "grid-cols-2 sm:grid-cols-4 lg:grid-cols-7"
          }`}
        >
          {daysToShow.map((day) => {
            const dayOrders = getOrdersForDay(day);
            const isToday =
              day.toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10);

            return (
              <div
                key={day.toISOString()}
                className={`rounded-2xl border bg-white p-3 min-h-[140px] flex flex-col space-y-2 ${
                  isToday ? "border-[#087FF5] ring-1 ring-[#087FF5]/30" : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                  <span className="font-extrabold text-[#111827]">
                    {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-US", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    }).format(day)}
                  </span>
                  {dayOrders.length > 0 && (
                    <span className="rounded-full bg-[#EAF3FF] px-2 py-0.5 text-[10px] font-bold text-[#087FF5]">
                      {dayOrders.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 flex-1">
                  {dayOrders.map((ord) => {
                    const meta = ORDER_STATUS_META[ord.status];
                    return (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => setSelected(ord)}
                        className="w-full text-right rounded-xl border border-slate-200 bg-[#EAF3FF]/50 p-2 text-[11px] hover:border-[#087FF5] transition-colors cursor-pointer space-y-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#087FF5]" dir="ltr">
                            {new Date(ord.scheduledAt).toTimeString().slice(0, 5)}
                          </span>
                          <Badge className={`${meta.badgeBg} text-[9px] px-1.5 py-0`}>
                            {isAr ? meta.labelAr : meta.labelEn}
                          </Badge>
                        </div>
                        <p className="font-bold text-[#111827] truncate">
                          {ord.patientName}
                        </p>
                        <p className="text-slate-500 truncate">{ord.serviceNameSnapshot}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.orderNumber} — ${selected.patientName}` : ""}
      >
        {selected && (
          <div className="space-y-3 text-sm">
            <p className="flex items-center gap-2 text-[#26364A]">
              <Clock className="h-4 w-4 text-[#087FF5]" />
              {formatDateAr(selected.scheduledAt)}
            </p>
            <p className="font-bold text-[#111827]">
              {selected.serviceNameSnapshot} — {formatCurrency(selected.priceSnapshot)}
            </p>
            {selected.nurse && (
              <p className="flex items-center gap-2 text-xs font-bold text-[#087FF5]">
                <UserCheck className="h-4 w-4" />
                {isAr ? selected.nurse.name : selected.nurse.nameEn || selected.nurse.name}
              </p>
            )}
            <p className="text-xs text-slate-600">{selected.address}</p>
            <p className="text-xs text-slate-600" dir="ltr">
              {selected.phone}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
