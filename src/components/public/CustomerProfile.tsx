"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Calendar,
  Wallet,
  Upload,
  LogOut,
  MessageCircle,
  Loader2,
  XCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/lib/i18n";
import { formatCurrency, formatDateAr } from "@/lib/utils";
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from "@/lib/permissions-constants";

interface BookingRow {
  id: string;
  orderNumber: string;
  serviceNameSnapshot: string;
  priceSnapshot: string;
  scheduledAt: string;
  status: keyof typeof ORDER_STATUS_META;
  paymentMethod: string;
  paymentStatus: keyof typeof PAYMENT_STATUS_META;
  nurse: { id: string; name: string; nameEn: string | null; specialty: string } | null;
}

export function CustomerProfile({
  walletNumber,
  whatsappNumber,
}: {
  walletNumber: string;
  whatsappNumber: string;
}) {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const router = useRouter();
  const isAr = lang === "ar";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userForm, setUserForm] = useState({ name: "", phone: "", address: "", email: "" });
  const [bookings, setBookings] = useState<BookingRow[]>([]);

  const [payModalOrder, setPayModalOrder] = useState<BookingRow | null>(null);
  const [txRef, setTxRef] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/profile");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const json = await res.json();
      if (res.ok) {
        setUserForm({
          name: json.user.name || "",
          phone: json.user.phone || "",
          address: json.user.address || "",
          email: json.user.email || "",
        });
        setBookings(json.orders || []);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: userForm.name,
          phone: userForm.phone,
          address: userForm.address,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر التحديث", "error");
        return;
      }
      toast(isAr ? "تم تحديث بياناتك بنجاح" : "Profile updated");
    } finally {
      setSaving(false);
    }
  };

  const handleCancelBooking = async (orderId: string) => {
    if (!confirm(isAr ? "هل تريد إلغاء هذا الحجز؟" : "Cancel this booking?")) return;
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "تعذر الإلغاء", "error");
      return;
    }
    toast(isAr ? "تم إلغاء الحجز" : "Booking cancelled");
    loadProfile();
  };

  const handleSubmitReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalOrder || !receiptFile || !txRef.trim()) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("orderId", payModalOrder.id);
      fd.append("transactionReference", txRef.trim());
      fd.append("receipt", receiptFile);
      const res = await fetch("/api/payments", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر رفع الإيصال", "error");
        return;
      }
      toast(isAr ? "تم إرسال الإيصال للمراجعة" : "Receipt submitted for review");
      setPayModalOrder(null);
      setTxRef("");
      setReceiptFile(null);
      loadProfile();
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const waClean = whatsappNumber.replace(/[^\d]/g, "");
  const waIntl = waClean.startsWith("0") ? `2${waClean}` : waClean;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#2E8B57]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#111827]">
            {isAr ? "حسابي وحجوزاتي" : "My Profile & Bookings"}
          </h1>
          <p className="text-sm text-[#1F3520] mt-1">{userForm.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`https://wa.me/${waIntl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#1F3520] hover:bg-[#EEF9F0]"
          >
            <MessageCircle className="h-4 w-4 text-[#2E8B57]" />
            {isAr ? "تواصل مع الدعم" : "Contact Support"}
          </a>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            {isAr ? "خروج" : "Logout"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4 h-fit"
        >
          <h2 className="text-base font-extrabold text-[#111827] flex items-center gap-2">
            <User className="h-4 w-4 text-[#2E8B57]" />
            {isAr ? "البيانات الشخصية" : "Personal Information"}
          </h2>

          <div>
            <label className="text-xs font-bold text-[#1F3520]">
              {isAr ? "الاسم" : "Name"}
            </label>
            <Input
              required
              value={userForm.name}
              onChange={(e) => setUserForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#1F3520]">
              {isAr ? "الهاتف" : "Phone"}
            </label>
            <Input
              required
              dir="ltr"
              className="text-right"
              value={userForm.phone}
              onChange={(e) => setUserForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#1F3520]">
              {isAr ? "العنوان" : "Address"}
            </label>
            <Input
              value={userForm.address}
              onChange={(e) => setUserForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
          <Button type="submit" disabled={saving} className="w-full">
            {saving
              ? isAr
                ? "جاري الحفظ..."
                : "Saving..."
              : isAr
              ? "حفظ التعديلات"
              : "Save Changes"}
          </Button>
        </form>

        {/* Bookings List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#111827] flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#2E8B57]" />
              {isAr ? "سجل الحجوزات" : "Booking History"} ({bookings.length})
            </h2>
            <Link
              href="/order"
              className="rounded-xl bg-[#2E8B57] px-4 py-2 text-xs font-bold text-white hover:bg-[#236E44]"
            >
              {isAr ? "حجز جديد" : "New Booking"}
            </Link>
          </div>

          {bookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              {isAr ? "لا توجد حجوزات مسجلة بعد." : "No bookings found yet."}
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((b) => {
                const sMeta = ORDER_STATUS_META[b.status];
                const pMeta = PAYMENT_STATUS_META[b.paymentStatus];
                const canCancel = ["NEW", "UNDER_REVIEW", "CONTACTED", "CONFIRMED"].includes(
                  b.status
                );
                const canPayOrange =
                  b.status !== "CANCELLED" &&
                  (b.paymentStatus === "PENDING" || b.paymentStatus === "REJECTED");

                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-black text-[#2E8B57]" dir="ltr">
                          {b.orderNumber}
                        </span>
                        <h3 className="text-base font-bold text-[#111827]">
                          {b.serviceNameSnapshot}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge className={sMeta.badgeBg}>
                          {isAr ? sMeta.labelAr : sMeta.labelEn}
                        </Badge>
                        <Badge className={pMeta.badgeBg}>
                          {isAr ? pMeta.labelAr : pMeta.labelEn}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-xs text-[#1F3520] gap-2">
                      <span>
                        {isAr ? "الموعد:" : "Scheduled:"} {formatDateAr(b.scheduledAt)}
                      </span>
                      <span className="font-extrabold text-[#2E8B57] text-sm">
                        {formatCurrency(b.priceSnapshot)}
                      </span>
                    </div>

                    {b.nurse && (
                      <p className="text-xs text-[#1F3520]">
                        {isAr ? "الممرض المعين:" : "Assigned Nurse:"}{" "}
                        <strong>{isAr ? b.nurse.name : b.nurse.nameEn || b.nurse.name}</strong>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      {canPayOrange && (
                        <Button size="sm" onClick={() => setPayModalOrder(b)}>
                          <Wallet className="h-3.5 w-3.5" />
                          {isAr ? "دفع Orange Cash" : "Pay Orange Cash"}
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-rose-600 border-rose-200 hover:bg-rose-50"
                          onClick={() => handleCancelBooking(b.id)}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {isAr ? "إلغاء الحجز" : "Cancel"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Orange Cash Payment Modal */}
      <Modal
        open={Boolean(payModalOrder)}
        onClose={() => setPayModalOrder(null)}
        title={isAr ? "إرسال إيصال Orange Cash" : "Submit Orange Cash Receipt"}
      >
        {payModalOrder && (
          <form onSubmit={handleSubmitReceipt} className="space-y-4">
            <div className="rounded-xl bg-[#EEF9F0] p-4 space-y-1">
              <p className="text-xs text-[#1F3520]">
                {isAr ? "رقم محفظة Orange Cash" : "Orange Cash Wallet"}
              </p>
              <p className="text-xl font-black text-[#2E8B57]" dir="ltr">
                {walletNumber}
              </p>
              <p className="text-xs font-bold text-[#111827]">
                {isAr ? "المبلغ:" : "Amount:"}{" "}
                {formatCurrency(payModalOrder.priceSnapshot)}
              </p>
            </div>

            <div>
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "رقم مرجع التحويل *" : "Transaction Reference *"}
              </label>
              <Input
                required
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "صورة إيصال التحويل *" : "Receipt Screenshot *"}
              </label>
              <label className="mt-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#2E8B57]/50 p-4 text-xs font-bold text-[#2E8B57] cursor-pointer">
                <Upload className="h-4 w-4" />
                <span>{receiptFile ? receiptFile.name : isAr ? "اختر صورة" : "Choose Image"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <Button type="submit" disabled={uploading} className="w-full">
              {uploading
                ? isAr
                  ? "جاري الرفع..."
                  : "Uploading..."
                : isAr
                ? "إرسال للمراجعة"
                : "Submit for Verification"}
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
