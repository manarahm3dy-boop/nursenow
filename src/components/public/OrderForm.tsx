"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Calendar,
  Phone,
  MapPin,
  User,
  FileText,
  Loader2,
  Stethoscope,
  UserCheck,
  Wallet,
  Upload,
  MessageCircle,
  Clock,
} from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import type { PublicServiceItem } from "@/components/public/ServicesCatalog";

export interface PublicNurseOption {
  id: string;
  name: string;
  nameEn: string | null;
  specialty: string;
  specialtyEn: string | null;
  workingHours: string;
}

interface OrderFormProps {
  services: PublicServiceItem[];
  nurses: PublicNurseOption[];
  initialServiceId?: string;
  initialNurseId?: string;
  walletNumber: string;
  whatsappNumber: string;
  prefillUser?: {
    name: string;
    phone: string;
    address: string;
  } | null;
}

const TIME_SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
];

export function OrderForm({
  services,
  nurses,
  initialServiceId,
  initialNurseId,
  walletNumber,
  whatsappNumber,
  prefillUser,
}: OrderFormProps) {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  const defaultServiceId =
    services.find((s) => s.id === initialServiceId)?.id || services[0]?.id || "";
  const defaultNurseId =
    nurses.find((n) => n.id === initialNurseId)?.id || "";

  const [patientName, setPatientName] = useState(prefillUser?.name || "");
  const [phone, setPhone] = useState(prefillUser?.phone || "");
  const [secondaryPhone, setSecondaryPhone] = useState("");
  const [address, setAddress] = useState(prefillUser?.address || "");
  const [serviceId, setServiceId] = useState(defaultServiceId);
  const [nurseId, setNurseId] = useState(defaultNurseId);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [datePart, setDatePart] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState("10:00");
  const [bookedHours, setBookedHours] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"ORANGE_CASH" | "CASH_ON_VISIT">(
    "ORANGE_CASH"
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createdOrder, setCreatedOrder] = useState<{
    id: string;
    orderNumber: string;
    serviceName: string;
    price: string;
    scheduledAt: string;
    paymentMethod: string;
    walletNumber: string;
  } | null>(null);

  // Orange Cash receipt submission state
  const [txRef, setTxRef] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submittingReceipt, setSubmittingReceipt] = useState(false);
  const [receiptSubmitted, setReceiptSubmitted] = useState(false);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) || null,
    [services, serviceId]
  );

  useEffect(() => {
    if (!datePart) return;
    const params = new URLSearchParams({ date: datePart });
    if (nurseId) params.set("nurseId", nurseId);
    fetch(`/api/availability?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setBookedHours(d.bookedHours || []))
      .catch(() => setBookedHours([]));
  }, [datePart, nurseId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!serviceId) {
      const msg = isAr ? "يرجى اختيار الخدمة المطلوبة" : "Please select a service";
      setError(msg);
      toast(msg, "error");
      return;
    }

    if (nurseId && bookedHours.includes(timeSlot)) {
      const msg = isAr
        ? "هذا الموعد محجوز بالفعل للممرض المختار. يرجى اختيار وقت آخر."
        : "This time slot is already booked for the selected nurse.";
      setError(msg);
      toast(msg, "error");
      return;
    }

    setLoading(true);
    try {
      const scheduledAt = `${datePart}T${timeSlot}:00`;
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          customerName: patientName,
          phone,
          secondaryPhone,
          address,
          serviceId,
          nurseId: nurseId || null,
          scheduledAt,
          notes,
          paymentMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || (isAr ? "تعذر إرسال الحجز" : "Booking failed");
        setError(msg);
        toast(msg, "error");
        return;
      }

      toast(
        isAr ? "تم تسجيل الحجز بنجاح وهو قيد المراجعة" : "Booking submitted for review!",
        "success"
      );
      setCreatedOrder({
        ...data.order,
        walletNumber: data.walletNumber || walletNumber,
      });
    } catch {
      const msg = isAr
        ? "حدث خطأ في الاتصال بالخادم، يرجى المحاولة مرة أخرى."
        : "Connection error. Please try again.";
      setError(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleReceiptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdOrder || !receiptFile || !txRef.trim()) {
      toast(
        isAr
          ? "يرجى إدخال رقم المرجع وإرفاق صورة الإيصال"
          : "Please enter transaction reference and attach receipt image",
        "error"
      );
      return;
    }

    setSubmittingReceipt(true);
    try {
      const fd = new FormData();
      fd.append("orderId", createdOrder.id);
      fd.append("transactionReference", txRef.trim());
      fd.append("receipt", receiptFile);

      const res = await fetch("/api/payments", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر إرسال الإيصال", "error");
        return;
      }
      setReceiptSubmitted(true);
      toast(
        isAr
          ? "تم استلام الإيصال وهو قيد المراجعة اليدوية من الإدارة"
          : "Receipt submitted and is under manual admin review",
        "success"
      );
    } finally {
      setSubmittingReceipt(false);
    }
  };

  if (createdOrder) {
    const waClean = whatsappNumber.replace(/[^\d]/g, "");
    const waIntl = waClean.startsWith("0") ? `2${waClean}` : waClean;
    const waMsg = encodeURIComponent(
      isAr
        ? `مرحبًا Nurse Now، قمت بإنشاء حجز رقم ${createdOrder.orderNumber} لخدمة (${createdOrder.serviceName}) بقيمة ${createdOrder.price} ج.م.`
        : `Hello Nurse Now, I created booking ${createdOrder.orderNumber} for (${createdOrder.serviceName}) - ${createdOrder.price} EGP.`
    );

    return (
      <div className="rounded-3xl border border-[#087FF5]/25 bg-white p-6 sm:p-10 shadow-sm max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF3FF] text-[#087FF5]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="text-2xl font-extrabold text-[#111827]">
            {isAr ? "تم تسجيل طلب الحجز بنجاح" : "Booking Request Received"}
          </h2>
          <p className="mt-2 text-sm text-[#26364A]">
            {isAr
              ? "حالة الحجز الحالية: قيد المراجعة — سيتم التأكيد بعد مراجعة الفريق الطبي."
              : "Current Status: Pending Review — Our team will confirm your appointment shortly."}
          </p>
        </div>

        <div className="rounded-2xl bg-[#EAF3FF]/60 border border-[#087FF5]/20 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="text-xs font-semibold text-[#26364A]">
              {isAr ? "رقم الحجز الفريد" : "Booking ID"}
            </span>
            <span className="text-lg font-black text-[#087FF5]" dir="ltr">
              {createdOrder.orderNumber}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#26364A]">
              {isAr ? "الخدمة" : "Service"}
            </span>
            <span className="text-sm font-bold text-[#111827]">
              {createdOrder.serviceName}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#26364A]">
              {isAr ? "المبلغ المطلوب" : "Total Amount"}
            </span>
            <span className="text-base font-extrabold text-[#087FF5]">
              {formatCurrency(createdOrder.price)}
            </span>
          </div>
        </div>

        {/* Orange Cash Manual Payment Box */}
        {createdOrder.paymentMethod === "ORANGE_CASH" && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4">
            <div className="flex items-center gap-2 text-[#111827] font-extrabold text-sm">
              <Wallet className="h-5 w-5 text-[#087FF5]" />
              <span>
                {isAr
                  ? "الدفع عبر Orange Cash (مراجعة يدوية)"
                  : "Pay via Orange Cash (Manual Verification)"}
              </span>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500">
                  {isAr ? "رقم محفظة Orange Cash" : "Orange Cash Wallet Number"}
                </p>
                <p className="text-xl font-black text-[#087FF5]" dir="ltr">
                  {createdOrder.walletNumber}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">
                  {isAr ? "المبلغ المطلوب تحويله" : "Exact Amount"}
                </p>
                <p className="text-lg font-extrabold text-[#111827]">
                  {formatCurrency(createdOrder.price)}
                </p>
              </div>
            </div>

            {receiptSubmitted ? (
              <div className="rounded-xl border border-[#087FF5]/30 bg-[#EAF3FF] p-4 text-sm font-bold text-[#087FF5]">
                {isAr
                  ? "تم استلام إيصال التحويل بنجاح وحالته الآن (قيد المراجعة) من الإدارة."
                  : "Transfer receipt submitted! Payment status is now Under Review."}
              </div>
            ) : (
              <form onSubmit={handleReceiptSubmit} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-[#26364A]">
                    {isAr ? "رقم مرجع التحويل *" : "Transaction Reference *"}
                  </label>
                  <Input
                    required
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value)}
                    placeholder={isAr ? "أدخل رقم العملية من رسالة التحويل" : "Enter transaction reference"}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#26364A]">
                    {isAr ? "صورة إيصال التحويل *" : "Transfer Receipt Image *"}
                  </label>
                  <label className="mt-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#087FF5]/50 bg-white p-4 text-xs font-bold text-[#087FF5] cursor-pointer hover:bg-[#EAF3FF]/40">
                    <Upload className="h-4 w-4" />
                    <span>
                      {receiptFile
                        ? receiptFile.name
                        : isAr
                        ? "اضغط لاختيار صورة الإيصال (JPG/PNG)"
                        : "Choose receipt screenshot (JPG/PNG)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
                <Button type="submit" disabled={submittingReceipt} className="w-full">
                  {submittingReceipt
                    ? isAr
                      ? "جاري رفع الإيصال..."
                      : "Uploading Receipt..."
                    : isAr
                    ? "إرسال الإيصال للمراجعة"
                    : "Submit Receipt for Verification"}
                </Button>
              </form>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <a
            href={`https://wa.me/${waIntl}?text=${waMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#26364A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#111827]"
          >
            <MessageCircle className="h-4 w-4 text-[#36B6FF]" />
            {isAr ? "تأكيد عبر واتساب" : "Send via WhatsApp"}
          </a>
          <Link
            href="/profile"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#26364A] hover:bg-[#EAF3FF]"
          >
            {isAr ? "متابعة حجوزاتي" : "Track My Bookings"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <User className="h-4 w-4 text-[#087FF5]" />
              {isAr ? "اسم العميل / المريض *" : "Customer / Patient Name *"}
            </label>
            <Input
              required
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder={isAr ? "مثال: محمد أحمد علي" : "Full Name"}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <Phone className="h-4 w-4 text-[#087FF5]" />
              {isAr ? "رقم الهاتف / واتساب *" : "Phone / WhatsApp Number *"}
            </label>
            <Input
              required
              type="tel"
              dir="ltr"
              className="text-right"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <Phone className="h-4 w-4 text-slate-400" />
              {isAr ? "رقم إضافي (اختياري)" : "Secondary Phone (Optional)"}
            </label>
            <Input
              type="tel"
              dir="ltr"
              className="text-right"
              value={secondaryPhone}
              onChange={(e) => setSecondaryPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <Stethoscope className="h-4 w-4 text-[#087FF5]" />
              {isAr ? "الخدمة المطلوبة *" : "Required Service *"}
            </label>
            <Select
              required
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {(isAr ? s.name : s.nameEn || s.name)} — {formatCurrency(s.price)}
                </option>
              ))}
            </Select>
          </div>

          {nurses.length > 0 && (
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
                <UserCheck className="h-4 w-4 text-[#087FF5]" />
                {isAr ? "اختيار الممرض (اختياري)" : "Select Nurse (Optional)"}
              </label>
              <Select value={nurseId} onChange={(e) => setNurseId(e.target.value)}>
                <option value="">
                  {isAr ? "تعيين أقرب ممرض متاح تلقائيًا" : "Auto-assign nearest available nurse"}
                </option>
                {nurses.map((n) => (
                  <option key={n.id} value={n.id}>
                    {(isAr ? n.name : n.nameEn || n.name)} —{" "}
                    {isAr ? n.specialty : n.specialtyEn || n.specialty} ({n.workingHours})
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#087FF5]" />
              {isAr ? "تاريخ الزيارة *" : "Preferred Date *"}
            </label>
            <Input
              required
              type="date"
              min={todayStr}
              value={datePart}
              onChange={(e) => setDatePart(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#087FF5]" />
              {isAr ? "الموعد المتاح *" : "Available Time Slot *"}
            </label>
            <Select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
              {TIME_SLOTS.map((slot) => {
                const isTaken = Boolean(nurseId && bookedHours.includes(slot));
                return (
                  <option key={slot} value={slot} disabled={isTaken}>
                    {slot}{" "}
                    {isTaken ? (isAr ? "(محجوز)" : "(Booked)") : ""}
                  </option>
                );
              })}
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#087FF5]" />
              {isAr ? "المنطقة والعنوان بالتفصيل (الإسكندرية) *" : "Area & Detailed Address (Alexandria) *"}
            </label>
            <Textarea
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={
                isAr
                  ? "مثال: سموحة، شارع فوزي معاذ، عمارة 12، الدور الرابع"
                  : "Area, Street, Building, Apartment..."
              }
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-[#087FF5]" />
              {isAr ? "طريقة الدفع" : "Payment Method"}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("ORANGE_CASH")}
                className={`rounded-xl border p-3.5 text-right transition-all cursor-pointer ${
                  paymentMethod === "ORANGE_CASH"
                    ? "border-[#087FF5] bg-[#EAF3FF] text-[#087FF5]"
                    : "border-slate-200 bg-white text-[#26364A]"
                }`}
              >
                <p className="font-bold text-sm">Orange Cash</p>
                <p className="text-xs opacity-80 mt-0.5" dir="ltr">
                  {walletNumber}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("CASH_ON_VISIT")}
                className={`rounded-xl border p-3.5 text-right transition-all cursor-pointer ${
                  paymentMethod === "CASH_ON_VISIT"
                    ? "border-[#087FF5] bg-[#EAF3FF] text-[#087FF5]"
                    : "border-slate-200 bg-white text-[#26364A]"
                }`}
              >
                <p className="font-bold text-sm">
                  {isAr ? "الدفع عند الزيارة" : "Cash on Visit"}
                </p>
                <p className="text-xs opacity-80 mt-0.5">
                  {isAr ? "سداد نقدي للممرض" : "Pay nurse directly"}
                </p>
              </button>
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-slate-400" />
              {isAr ? "ملاحظات مختصرة عن حالة المريض" : "Brief Notes About Patient's Condition"}
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isAr ? "الأعراض، الأدوية الحالية، أو أي تعليمات..." : "Symptoms, medications, or special instructions..."
              }
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            {error}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={loading || services.length === 0}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              {isAr ? "جاري تسجيل الحجز..." : "Submitting Booking..."}
            </>
          ) : isAr ? (
            "تأكيد وإرسال طلب الحجز"
          ) : (
            "Confirm & Submit Booking"
          )}
        </Button>
      </form>

      {/* Summary Sidebar */}
      <div className="space-y-6">
        <div className="rounded-3xl border border-[#087FF5]/20 bg-white p-6 shadow-xs space-y-4 sticky top-28">
          <h3 className="text-lg font-extrabold text-[#111827] border-b border-slate-100 pb-3">
            {isAr ? "ملخص الحجز" : "Booking Summary"}
          </h3>
          {selectedService ? (
            <>
              <div>
                <p className="font-bold text-[#111827]">
                  {isAr ? selectedService.name : selectedService.nameEn || selectedService.name}
                </p>
                {selectedService.duration && (
                  <p className="text-xs text-[#087FF5] mt-1">{selectedService.duration}</p>
                )}
                <p className="text-xs text-[#26364A] mt-2 leading-relaxed">
                  {isAr
                    ? selectedService.shortDescription || selectedService.description
                    : selectedService.shortDescriptionEn ||
                      selectedService.descriptionEn ||
                      selectedService.description}
                </p>
              </div>
              <div className="rounded-2xl bg-[#EAF3FF] border border-[#087FF5]/20 p-4 flex items-center justify-between">
                <span className="text-sm font-bold text-[#26364A]">
                  {isAr ? "التكلفة" : "Price"}
                </span>
                <span className="text-2xl font-black text-[#087FF5]">
                  {formatCurrency(selectedService.price)}
                </span>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">
              {isAr ? "اختر خدمة لعرض التفاصيل" : "Select a service to see details"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
