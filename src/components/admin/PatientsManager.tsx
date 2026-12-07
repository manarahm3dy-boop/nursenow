"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, Users, Eye, Loader2, GitMerge, Phone, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDateAr } from "@/lib/utils";
import { ORDER_STATUS_META } from "@/lib/permissions-constants";

interface PatientRow {
  id: string;
  name: string;
  primaryPhone: string;
  secondaryPhone: string | null;
  address: string;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
  totalOrders: number;
  totalSpent: string;
}

interface PatientProfileResponse {
  patient: PatientRow;
  orders: {
    id: string;
    orderNumber: string;
    serviceNameSnapshot: string;
    priceSnapshot: string;
    status: keyof typeof ORDER_STATUS_META;
    scheduledAt: string;
    createdAt: string;
    internalNotes: {
      id: string;
      content: string;
      createdAt: string;
      author: { name: string };
    }[];
  }[];
  potentialMatches: {
    id: string;
    name: string;
    primaryPhone: string;
    totalOrders: number;
  }[];
}

export function PatientsManager({
  permissions,
  isAdmin,
}: {
  permissions: string[];
  isAdmin: boolean;
}) {
  const { toast } = useToast();
  const can = (code: string) => isAdmin || permissions.includes(code);

  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [profile, setProfile] = useState<PatientProfileResponse | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/admin/patients${q}`);
      const json = await res.json();
      if (res.ok) setPatients(json.patients || []);
      else toast(json.error || "تعذر تحميل سجل المرضى", "error");
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    const t = setTimeout(loadPatients, 250);
    return () => clearTimeout(t);
  }, [loadPatients]);

  const openProfile = async (id: string) => {
    setProfileLoading(true);
    try {
      const res = await fetch(`/api/admin/patients/${id}`);
      const json = await res.json();
      if (res.ok) setProfile(json);
      else toast(json.error || "تعذر تحميل ملف المريض", "error");
    } finally {
      setProfileLoading(false);
    }
  };

  const handleMerge = async (sourceId: string, targetId: string) => {
    if (!confirm("هل تريد دمج السجلين ونقل جميع الطلبات إلى هذا الملف؟")) return;
    const res = await fetch("/api/admin/patients/merge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourcePatientId: sourceId, targetPatientId: targetId }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "تعذر دمج السجلات", "error");
      return;
    }
    toast("تم دمج سجلات المريض بنجاح");
    loadPatients();
    openProfile(targetId);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">سجل المرضى</h1>
        <p className="text-sm text-slate-500 mt-1">
          يتم ربط الطلبات تلقائيًا بملف المريض عبر رقم الهاتف لمنع التكرار
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المريض أو رقم الهاتف..."
            className="pr-9"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
          </div>
        ) : patients.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Users className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="font-bold">لا توجد سجلات مرضى مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">اسم المريض</th>
                  <th className="px-4 py-3.5">الهاتف الأساسي</th>
                  <th className="px-4 py-3.5">العنوان</th>
                  <th className="px-4 py-3.5">إجمالي الطلبات</th>
                  <th className="px-4 py-3.5">إجمالي القيمة</th>
                  <th className="px-4 py-3.5">آخر طلب</th>
                  <th className="px-4 py-3.5 text-left">الملف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-bold text-slate-900">{p.name}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-700" dir="ltr">
                      {p.primaryPhone}
                      {p.secondaryPhone ? (
                        <span className="block text-xs text-slate-400">
                          {p.secondaryPhone}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                      {p.address}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-sky-700">{p.totalOrders}</td>
                    <td className="px-4 py-3.5 font-bold text-teal-700">
                      {formatCurrency(p.totalSpent)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDateAr(p.lastOrderAt)}
                    </td>
                    <td className="px-4 py-3.5 text-left">
                      {can("patients.view_details") && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openProfile(p.id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          ملف المريض
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Patient Profile Modal */}
      <Modal
        open={Boolean(profile) || profileLoading}
        onClose={() => setProfile(null)}
        title={profile ? `ملف المريض: ${profile.patient.name}` : "جاري التحميل..."}
        maxWidthClass="max-w-3xl"
      >
        {profileLoading || !profile ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-slate-50 border border-slate-200 p-4">
              <div>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" /> الهاتف
                </p>
                <p className="font-bold text-slate-900" dir="ltr">
                  {profile.patient.primaryPhone}
                </p>
                {profile.patient.secondaryPhone && (
                  <p className="text-xs text-slate-500" dir="ltr">
                    إضافي: {profile.patient.secondaryPhone}
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs text-slate-500">إجمالي الطلبات / القيمة</p>
                <p className="font-bold text-teal-700">
                  {profile.patient.totalOrders} طلب —{" "}
                  {formatCurrency(profile.patient.totalSpent)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">أول طلب</p>
                <p className="font-semibold text-slate-800 text-xs">
                  {formatDateAr(profile.patient.firstOrderAt)}
                </p>
              </div>
              <div className="sm:col-span-3">
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> العنوان
                </p>
                <p className="text-sm font-medium text-slate-800">
                  {profile.patient.address}
                </p>
              </div>
            </div>

            {/* Potential Duplicates */}
            {profile.potentialMatches.length > 0 && can("patients.merge") && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2">
                <p className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                  <GitMerge className="h-4 w-4" />
                  تطابقات محتملة في سجل المرضى (يمكنك المراجعة والدمج):
                </p>
                {profile.potentialMatches.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-amber-200 text-xs"
                  >
                    <span>
                      <strong>{m.name}</strong> — {m.primaryPhone} ({m.totalOrders} طلبات)
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMerge(m.id, profile.patient.id)}
                    >
                      دمج في هذا الملف
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Order History */}
            <div className="space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                سجل الطلبات السابقة ({profile.orders.length})
              </h3>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {profile.orders.map((ord) => {
                  const meta = ORDER_STATUS_META[ord.status];
                  return (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-slate-200 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-teal-700" dir="ltr">
                            {ord.orderNumber}
                          </span>
                          <span className="font-bold text-slate-900">
                            {ord.serviceNameSnapshot}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            {formatCurrency(ord.priceSnapshot)}
                          </span>
                          <Badge className={meta.badgeBg}>{meta.labelAr}</Badge>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500">
                        تاريخ الطلب: {formatDateAr(ord.createdAt)} — الموعد:{" "}
                        {formatDateAr(ord.scheduledAt)}
                      </p>
                      {ord.internalNotes.length > 0 && (
                        <div className="border-t border-slate-100 pt-2 space-y-1">
                          {ord.internalNotes.map((n) => (
                            <p key={n.id} className="text-xs text-slate-600">
                              <strong className="text-slate-800">{n.author.name}:</strong>{" "}
                              {n.content}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
