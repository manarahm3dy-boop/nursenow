"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, KeyRound, Lock, Loader2, ArrowRight, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { useLanguage } from "@/lib/i18n";

export default function ForgotPasswordPage() {
  const { lang } = useLanguage();
  const isAr = lang === "ar";
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "تعذر إرسال الطلب");
        return;
      }
      setMessage(json.message);
      if (json.resetToken) {
        setToken(json.resetToken);
      }
      setStep("reset");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "تعذر تغيير كلمة المرور");
        return;
      }
      setMessage(json.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#EEF9F0]/50 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#111827] pt-2">
            {isAr ? "استعادة كلمة المرور" : "Reset Password"}
          </h1>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-xl border border-[#2E8B57]/30 bg-[#EEF9F0] px-4 py-3 text-sm font-semibold text-[#2E8B57]">
              {message}
            </div>
          )}

          {step === "request" ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#111827] flex items-center gap-1.5 mb-1">
                  <Mail className="h-3.5 w-3.5 text-[#2E8B57]" />
                  {isAr ? "البريد الإلكتروني المسجل" : "Registered Email"}
                </label>
                <Input
                  required
                  type="email"
                  dir="ltr"
                  className="text-right"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {isAr ? "طلب رمز الاستعادة" : "Request Reset Token"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#111827] flex items-center gap-1.5 mb-1">
                  <KeyRound className="h-3.5 w-3.5 text-[#2E8B57]" />
                  {isAr ? "رمز الاستعادة" : "Reset Token"}
                </label>
                <Input
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#111827] flex items-center gap-1.5 mb-1">
                  <Lock className="h-3.5 w-3.5 text-[#2E8B57]" />
                  {isAr ? "كلمة المرور الجديدة" : "New Password"}
                </label>
                <Input
                  required
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {isAr ? "تعيين كلمة المرور" : "Update Password"}
              </Button>
            </form>
          )}

          <div className="text-center pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2E8B57] hover:underline"
            >
              <BackArrow className="h-3.5 w-3.5" />
              {isAr ? "العودة لتسجيل الدخول" : "Back to Sign In"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
