"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Settings, Languages, Save, Loader2 } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/lib/i18n";

export function SettingsManager({ initialTab = "general" }: { initialTab?: string }) {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  const [tab, setTab] = useState<"general" | "language">(
    initialTab === "language" ? "language" : "general"
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    orange_cash_wallet: "01224274670",
    whatsapp_number: "01224274670",
    default_language: "ar",
    site_name: "Nurse Now",
    support_email: "care@nursenow.eg",
    city_ar: "الإسكندرية",
    city_en: "Alexandria",
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings");
      const json = await res.json();
      if (res.ok && json.settings) {
        setForm((prev) => ({ ...prev, ...json.settings }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر حفظ الإعدادات", "error");
        return;
      }
      toast(isAr ? "تم حفظ الإعدادات بنجاح" : "Settings saved successfully");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#111827]">
          {tab === "language"
            ? isAr
              ? "إعدادات اللغة"
              : "Language Settings"
            : isAr
            ? "الإعدادات العامة"
            : "General Settings"}
        </h1>
        <p className="text-sm text-[#26364A] mt-1">
          {isAr
            ? "إدارة رقم محفظة Orange Cash، رقم واتساب، وإعدادات اللغة الافتراضية"
            : "Configure Orange Cash wallet number, WhatsApp contact, and language preferences"}
        </p>
      </div>

      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setTab("general")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === "general" ? "bg-[#087FF5] text-white" : "text-[#26364A]"
          }`}
        >
          <Settings className="h-4 w-4" />
          {isAr ? "الإعدادات العامة" : "General"}
        </button>
        <button
          type="button"
          onClick={() => setTab("language")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
            tab === "language" ? "bg-[#087FF5] text-white" : "text-[#26364A]"
          }`}
        >
          <Languages className="h-4 w-4" />
          {isAr ? "اللغة" : "Language"}
        </button>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-[#087FF5]" />
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
        >
          {tab === "general" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-[#26364A]">
                  {isAr ? "رقم محفظة Orange Cash *" : "Orange Cash Wallet Number *"}
                </label>
                <Input
                  required
                  dir="ltr"
                  className="text-right"
                  value={form.orange_cash_wallet}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, orange_cash_wallet: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#26364A]">
                  {isAr ? "رقم واتساب للتواصل *" : "WhatsApp Number *"}
                </label>
                <Input
                  required
                  dir="ltr"
                  className="text-right"
                  value={form.whatsapp_number}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, whatsapp_number: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#26364A]">
                  {isAr ? "اسم المنصة" : "Platform Name"}
                </label>
                <Input
                  value={form.site_name}
                  onChange={(e) => setForm((f) => ({ ...f, site_name: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#26364A]">
                  {isAr ? "البريد الإلكتروني للدعم" : "Support Email"}
                </label>
                <Input
                  type="email"
                  dir="ltr"
                  className="text-right"
                  value={form.support_email}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, support_email: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#26364A]">
                  {isAr ? "المدينة (عربي)" : "City (Arabic)"}
                </label>
                <Input
                  value={form.city_ar}
                  onChange={(e) => setForm((f) => ({ ...f, city_ar: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#26364A]">
                  {isAr ? "المدينة (إنجليزي)" : "City (English)"}
                </label>
                <Input
                  value={form.city_en}
                  onChange={(e) => setForm((f) => ({ ...f, city_en: e.target.value }))}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#26364A] block mb-2">
                  {isAr ? "تبديل لغة العرض الحالية:" : "Switch Current Display Language:"}
                </label>
                <LanguageSwitcher />
              </div>
              <div>
                <label className="text-xs font-bold text-[#26364A]">
                  {isAr ? "اللغة الافتراضية للموقع" : "Default Platform Language"}
                </label>
                <Select
                  value={form.default_language}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, default_language: e.target.value }))
                  }
                >
                  <option value="ar">العربية (RTL)</option>
                  <option value="en">English (LTR)</option>
                </Select>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ الإعدادات" : "Save Settings"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
