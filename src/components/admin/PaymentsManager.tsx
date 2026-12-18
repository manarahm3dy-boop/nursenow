"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Wallet, Eye, CheckCircle2, XCircle, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/lib/i18n";
import { formatCurrency, formatDateAr } from "@/lib/utils";
import { PAYMENT_STATUS_META } from "@/lib/permissions-constants";

interface PaymentRow {
  id: string;
  orderId: string;
  walletNumberSnapshot: string;
  amount: string;
  transactionReference: string;
  receiptUrl: string;
  status: keyof typeof PAYMENT_STATUS_META;
  adminNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  order: {
    id: string;
    orderNumber: string;
    patientName: string;
    phone: string;
    serviceNameSnapshot: string;
    priceSnapshot: string;
  };
  reviewedBy: { id: string; name: string } | null;
}

export function PaymentsManager({ canVerify }: { canVerify: boolean }) {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selected, setSelected] = useState<PaymentRow | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const q = statusFilter !== "ALL" ? `?status=${statusFilter}` : "";
      const res = await fetch(`/api/admin/payments${q}`);
      const json = await res.json();
      if (res.ok) setPayments(json.payments || []);
      else toast(json.error || "تعذر تحميل المدفوعات", "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleReview = async (status: "PAID" | "REJECTED" | "REFUNDED") => {
    if (!selected) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/payments/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر تحديث حالة الدفع", "error");
        return;
      }
      toast(isAr ? "تم تحديث حالة الدفع بنجاح" : "Payment status updated");
      setSelected(null);
      setAdminNote("");
      loadPayments();
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#111827]">
            {isAr ? "مدفوعات Orange Cash" : "Orange Cash Payments"}
          </h1>
          <p className="text-sm text-[#1F3520] mt-1">
            {isAr
              ? "مراجعة إيصالات التحويل يدويًا قبل اعتمادها ضمن الإيرادات"
              : "Manually verify Orange Cash transfer receipts before counting as revenue"}
          </p>
        </div>

        <div className="w-48">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">{isAr ? "جميع الحالات" : "All Statuses"}</option>
            {Object.entries(PAYMENT_STATUS_META).map(([k, m]) => (
              <option key={k} value={k}>
                {isAr ? m.labelAr : m.labelEn}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#2E8B57]" />
          </div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Wallet className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="font-bold">
              {isAr ? "لا توجد إيصالات دفع مسجلة" : "No payment receipts found"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-200 bg-[#EEF9F0]/60 text-xs font-bold text-[#1F3520]">
                <tr>
                  <th className="px-4 py-3.5">{isAr ? "رقم الحجز" : "Booking #"}</th>
                  <th className="px-4 py-3.5">{isAr ? "العميل" : "Customer"}</th>
                  <th className="px-4 py-3.5">{isAr ? "المبلغ" : "Amount"}</th>
                  <th className="px-4 py-3.5">{isAr ? "رقم المرجع" : "Reference"}</th>
                  <th className="px-4 py-3.5">{isAr ? "الحالة" : "Status"}</th>
                  <th className="px-4 py-3.5">{isAr ? "التاريخ" : "Date"}</th>
                  <th className="px-4 py-3.5 text-left">{isAr ? "مراجعة" : "Review"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => {
                  const meta = PAYMENT_STATUS_META[p.status];
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-bold text-[#2E8B57]" dir="ltr">
                        {p.order.orderNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#111827]">{p.order.patientName}</p>
                        <p className="text-xs text-slate-500" dir="ltr">
                          {p.order.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-extrabold text-[#111827]">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#1F3520]">
                        {p.transactionReference}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge className={meta.badgeBg}>
                          {isAr ? meta.labelAr : meta.labelEn}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDateAr(p.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-left">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelected(p);
                            setAdminNote(p.adminNote || "");
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {isAr ? "فحص الإيصال" : "Inspect"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `${isAr ? "مراجعة إيصال الدفع" : "Verify Payment"} — ${selected.order.orderNumber}`
            : ""
        }
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-2xl bg-[#EEF9F0]/60 p-4 border border-[#2E8B57]/20 text-xs">
              <div>
                <p className="text-slate-500">{isAr ? "المبلغ" : "Amount"}</p>
                <p className="text-base font-extrabold text-[#2E8B57]">
                  {formatCurrency(selected.amount)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{isAr ? "مرجع التحويل" : "Transaction Ref"}</p>
                <p className="font-mono font-bold text-[#111827]">
                  {selected.transactionReference}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{isAr ? "محفظة الاستلام" : "Wallet"}</p>
                <p className="font-bold text-[#1F3520]" dir="ltr">
                  {selected.walletNumberSnapshot}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{isAr ? "الحالة الحالية" : "Current Status"}</p>
                <Badge className={PAYMENT_STATUS_META[selected.status].badgeBg}>
                  {isAr
                    ? PAYMENT_STATUS_META[selected.status].labelAr
                    : PAYMENT_STATUS_META[selected.status].labelEn}
                </Badge>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
              <img
                src={selected.receiptUrl}
                alt="Orange Cash Receipt"
                className="max-h-96 w-full object-contain mx-auto"
              />
            </div>

            {canVerify && (
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div>
                  <label className="text-xs font-bold text-[#1F3520]">
                    {isAr ? "ملاحظة الإدارة (اختياري)" : "Admin Note (Optional)"}
                  </label>
                  <Textarea
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder={isAr ? "سبب الرفض أو ملاحظات المراجعة..." : "Verification note..."}
                  />
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={updating}
                    onClick={() => handleReview("REFUNDED")}
                  >
                    <RotateCcw className="h-4 w-4" />
                    {isAr ? "استرداد" : "Refund"}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={updating}
                    onClick={() => handleReview("REJECTED")}
                  >
                    <XCircle className="h-4 w-4" />
                    {isAr ? "رفض الإيصال" : "Reject"}
                  </Button>
                  <Button
                    type="button"
                    disabled={updating}
                    onClick={() => handleReview("PAID")}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {isAr ? "اعتماد وتأكيد الدفع" : "Approve & Mark Paid"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
