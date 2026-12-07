"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Calendar, Phone, MapPin, User, FileText, Loader2, Stethoscope } from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import type { PublicServiceItem } from "@/components/public/ServicesCatalog";

interface OrderFormProps {
  services: PublicServiceItem[];
  initialServiceId?: string;
}

export function OrderForm({ services, initialServiceId }: OrderFormProps) {
  const { toast } = useToast();
  const defaultServiceId =
    services.find((s) => s.id === initialServiceId)?.id || services[0]?.id || "";

  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [secondaryPhone, setSecondaryPhone] = useState("");
  const [address, setAddress] = useState("");
  const [serviceId, setServiceId] = useState(defaultServiceId);
  const [scheduledAt, setScheduledAt] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<{
    orderNumber: string;
    serviceName: string;
    price: string;
    scheduledAt: string;
  } | null>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) || null,
    [services, serviceId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!serviceId) {
      setError("يرجى اختيار الخدمة المطلوبة");
      return;
    }

    setLoading(true);
    try {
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
          scheduledAt,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "تعذر إرسال الطلب";
        setError(msg);
        toast(msg, "error");
        return;
      }

      toast("تم إرسال طلبك بنجاح!", "success");
      setCreatedOrder(data.order);
    } catch {
      const msg = "حدث خطأ في الاتصال بالخادم، يرجى المحاولة مرة أخرى.";
      setError(msg);
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-8 sm:p-10 text-center shadow-sm max-w-2xl mx-auto">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          تم استلام طلبك بنجاح!
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          سيتواصل معك فريق التنسيق الطبي في نيرس ناو قريبًا لتأكيد الموعد.
        </p>

        <div className="mt-6 rounded-2xl bg-slate-50 border border-slate-200 p-5 text-right space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="text-xs font-semibold text-slate-500">رقم الطلب الفريد</span>
            <span className="text-lg font-black text-teal-700" dir="ltr">
              {createdOrder.orderNumber}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">الخدمة المطلوبة</span>
            <span className="text-sm font-bold text-slate-900">{createdOrder.serviceName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">السعر المعتمد</span>
            <span className="text-sm font-bold text-teal-700">
              {formatCurrency(createdOrder.price)}
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            onClick={() => {
              setCreatedOrder(null);
              setPatientName("");
              setPhone("");
              setSecondaryPhone("");
              setAddress("");
              setScheduledAt("");
              setNotes("");
            }}
          >
            تقديم طلب آخر
          </Button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            العودة للرئيسية
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-2 rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs space-y-6"
      >
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
              <User className="h-4 w-4 text-teal-600" />
              اسم المريض <span className="text-rose-500">*</span>
            </label>
            <Input
              required
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="مثال: محمد عبدالله السالم"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
              <Phone className="h-4 w-4 text-teal-600" />
              رقم الهاتف الأساسي <span className="text-rose-500">*</span>
            </label>
            <Input
              required
              type="tel"
              dir="ltr"
              className="text-right"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="05XXXXXXXX"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
              <Phone className="h-4 w-4 text-slate-400" />
              رقم هاتف إضافي (اختياري)
            </label>
            <Input
              type="tel"
              dir="ltr"
              className="text-right"
              value={secondaryPhone}
              onChange={(e) => setSecondaryPhone(e.target.value)}
              placeholder="05XXXXXXXX"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
              <Stethoscope className="h-4 w-4 text-teal-600" />
              الخدمة المطلوبة <span className="text-rose-500">*</span>
            </label>
            <Select
              required
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
            >
              {services.length === 0 && <option value="">لا توجد خدمات متاحة حاليًا</option>}
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {formatCurrency(s.price)}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-teal-600" />
              موعد الخدمة المفضل <span className="text-rose-500">*</span>
            </label>
            <Input
              required
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-teal-600" />
              العنوان بالتفصيل <span className="text-rose-500">*</span>
            </label>
            <Textarea
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="المدينة، الحي، اسم الشارع، رقم المنزل أو الشقة..."
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-slate-400" />
              ملاحظات إضافية (اختياري)
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أي تفاصيل طبية أو تفضيلات خاصة بالمريض..."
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
              جاري إرسال الطلب...
            </>
          ) : (
            "تأكيد وإرسال الطلب"
          )}
        </Button>
      </form>

      {/* Summary Sidebar */}
      <div className="space-y-6">
        <div className="rounded-3xl border border-teal-200/80 bg-white p-6 shadow-xs space-y-4 sticky top-24">
          <h3 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-3">
            ملخص الخدمة المختارة
          </h3>
          {selectedService ? (
            <>
              {selectedService.imageUrl && (
                <img
                  src={selectedService.imageUrl}
                  alt={selectedService.name}
                  className="h-40 w-full rounded-2xl object-cover"
                />
              )}
              <div>
                <p className="font-bold text-slate-900">{selectedService.name}</p>
                {selectedService.duration && (
                  <p className="text-xs text-sky-700 mt-1">
                    المدة: {selectedService.duration}
                  </p>
                )}
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  {selectedService.shortDescription || selectedService.description}
                </p>
              </div>
              <div className="rounded-2xl bg-teal-50 border border-teal-100 p-4 flex items-center justify-between">
                <span className="text-sm font-bold text-teal-900">السعر الحالي</span>
                <span className="text-2xl font-black text-teal-700">
                  {formatCurrency(selectedService.price)}
                </span>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">اختر خدمة لعرض تفاصيلها وسعرها.</p>
          )}
        </div>
      </div>
    </div>
  );
}
