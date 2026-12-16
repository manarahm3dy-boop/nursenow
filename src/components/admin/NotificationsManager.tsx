"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Loader2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/lib/i18n";
import { formatDateAr } from "@/lib/utils";

interface NotificationRow {
  id: string;
  type: string;
  titleAr: string;
  titleEn: string;
  messageAr: string;
  messageEn: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsManager() {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  const [items, setItems] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/notifications");
      const json = await res.json();
      if (res.ok) {
        setItems(json.notifications || []);
        setUnreadCount(json.unreadCount || 0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const markAsRead = async (id?: string, markAll = false) => {
    const res = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, markAll }),
    });
    if (res.ok) {
      toast(isAr ? "تم التحديث" : "Marked as read");
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#111827] flex items-center gap-2">
            <Bell className="h-6 w-6 text-[#087FF5]" />
            {isAr ? "الإشعارات" : "Notifications"} ({unreadCount})
          </h1>
          <p className="text-sm text-[#26364A] mt-1">
            {isAr
              ? "تنبيهات الحجوزات الجديدة، إيصالات Orange Cash، وتحديثات الممرضين"
              : "Real-time alerts for new bookings, receipts, status updates, and assignments"}
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="outline" onClick={() => markAsRead(undefined, true)}>
            <CheckCheck className="h-4 w-4" />
            {isAr ? "تحديد الكل كمقروء" : "Mark All as Read"}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex h-56 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-[#087FF5]" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
          {isAr ? "لا توجد إشعارات حاليًا" : "No notifications yet"}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.isRead
                  ? "border-slate-200 bg-white"
                  : "border-[#087FF5]/40 bg-[#EAF3FF]/60"
              }`}
            >
              <div className="space-y-1">
                <p className="text-sm font-extrabold text-[#111827]">
                  {isAr ? n.titleAr : n.titleEn}
                </p>
                <p className="text-xs text-[#26364A]">
                  {isAr ? n.messageAr : n.messageEn}
                </p>
                <p className="text-[11px] text-slate-400">{formatDateAr(n.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link && (
                  <Link
                    href={n.link}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#087FF5] hover:bg-[#EAF3FF]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {isAr ? "فتح" : "Open"}
                  </Link>
                )}
                {!n.isRead && (
                  <Button size="sm" variant="outline" onClick={() => markAsRead(n.id)}>
                    {isAr ? "تمت القراءة" : "Mark Read"}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
