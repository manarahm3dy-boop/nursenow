"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { User, Mail, Phone, MapPin, Lock, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/lib/i18n";

export default function RegisterPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إنشاء الحساب");
        return;
      }
      router.push("/profile");
      router.refresh();
    } catch {
      setError(isAr ? "خطأ في الاتصال بالخادم" : "Connection error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#EEF9F0] via-white to-[#EEF9F0]/60 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <LanguageSwitcher />
        </div>

        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#111827] pt-2">
            {isAr ? "إنشاء حساب عميل جديد" : "Create Customer Account"}
          </h1>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-[#2E8B57]" />
              {isAr ? "الاسم الكامل *" : "Full Name *"}
            </label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#2E8B57]" />
              {isAr ? "البريد الإلكتروني *" : "Email *"}
            </label>
            <Input
              required
              type="email"
              dir="ltr"
              className="text-right"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#2E8B57]" />
              {isAr ? "رقم الهاتف / واتساب *" : "Phone / WhatsApp *"}
            </label>
            <Input
              required
              type="tel"
              dir="ltr"
              className="text-right"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#2E8B57]" />
              {isAr ? "العنوان (الإسكندرية)" : "Address (Alexandria)"}
            </label>
            <Input
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#2E8B57]" />
              {isAr ? "كلمة المرور (8 أحرف فأكثر) *" : "Password (8+ chars) *"}
            </label>
            <Input
              required
              type="password"
              minLength={8}
              dir="ltr"
              className="text-right"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                {isAr ? "جاري الإنشاء..." : "Creating..."}
              </>
            ) : isAr ? (
              "إنشاء الحساب"
            ) : (
              "Create Account"
            )}
          </Button>

          <p className="text-center text-xs text-[#1F3520]">
            {isAr ? "لديك حساب بالفعل؟" : "Already have an account?"}{" "}
            <Link href="/login" className="font-bold text-[#2E8B57] hover:underline">
              {isAr ? "تسجيل الدخول" : "Sign In"}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
