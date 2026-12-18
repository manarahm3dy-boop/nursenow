"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, Loader2, ArrowRight, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/lib/i18n";

export default function LoginPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const isAr = lang === "ar";
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? "بيانات الدخول غير صحيحة" : "Invalid credentials"));
        return;
      }

      if (data.user?.role === "CUSTOMER") {
        router.push("/profile");
      } else {
        router.push("/admin");
      }
      router.refresh();
    } catch {
      setError(isAr ? "حدث خطأ في الاتصال بالخادم" : "Connection error");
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
            {isAr ? "تسجيل الدخول" : "Sign In"}
          </h1>
          <p className="text-sm text-[#1F3520]">
            {isAr
              ? "بوابة العملاء وإدارة Nurse Now"
              : "Customer & Staff Portal"}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <Mail className="h-4 w-4 text-[#2E8B57]" />
              {isAr ? "البريد الإلكتروني" : "Email Address"}
            </label>
            <Input
              required
              type="email"
              dir="ltr"
              className="text-right"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[#2E8B57]" />
                {isAr ? "كلمة المرور" : "Password"}
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-bold text-[#2E8B57] hover:underline"
              >
                {isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}
              </Link>
            </div>
            <Input
              required
              type="password"
              dir="ltr"
              className="text-right"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                {isAr ? "جاري تسجيل الدخول..." : "Signing in..."}
              </>
            ) : isAr ? (
              "تسجيل الدخول"
            ) : (
              "Sign In"
            )}
          </Button>

          <p className="text-center text-xs text-[#1F3520]">
            {isAr ? "ليس لديك حساب عميل؟" : "Don't have an account?"}{" "}
            <Link href="/register" className="font-bold text-[#2E8B57] hover:underline">
              {isAr ? "إنشاء حساب جديد" : "Create Account"}
            </Link>
          </p>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F3520] hover:text-[#2E8B57]"
          >
            <BackArrow className="h-4 w-4" />
            {isAr ? "العودة إلى الموقع الرئيسي" : "Back to Home"}
          </Link>
        </div>
      </div>
    </div>
  );
}
