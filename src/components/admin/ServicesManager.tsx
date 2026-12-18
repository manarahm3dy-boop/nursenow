"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Loader2,
  Stethoscope,
  Star,
  Flame,
  Upload,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/input";
import { MedicalIcon, MEDICAL_ICON_OPTIONS } from "@/components/MedicalIcon";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";

interface ServiceRow {
  id: string;
  name: string;
  nameEn?: string | null;
  shortDescription: string | null;
  shortDescriptionEn?: string | null;
  description: string;
  descriptionEn?: string | null;
  imageUrl: string | null;
  iconName?: string | null;
  price: string;
  duration: string | null;
  details: string[];
  isActive: boolean;
  isFeatured: boolean;
  isMostPopular: boolean;
  sortOrder: number;
}

const emptyForm = {
  name: "",
  nameEn: "",
  shortDescription: "",
  shortDescriptionEn: "",
  description: "",
  descriptionEn: "",
  imageUrl: "",
  iconName: "HeartPulse",
  price: "200",
  duration: "",
  detailsText: "",
  isActive: true,
  isFeatured: false,
  isMostPopular: false,
  sortOrder: 0,
};

export function ServicesManager({
  permissions,
  isAdmin,
}: {
  permissions: string[];
  isAdmin: boolean;
}) {
  const { toast } = useToast();
  const can = (code: string) => isAdmin || permissions.includes(code);
  const canEdit = can("services.edit") || can("services.manage");
  const canCreate = can("services.create") || can("services.manage");
  const canDelete = can("services.delete") || can("services.manage");
  const canEditPrice = can("services.edit_price") || can("services.manage");

  const [services, setServices] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/services");
      const json = await res.json();
      if (res.ok) setServices(json.services || []);
      else toast(json.error || "تعذر تحميل الخدمات", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, sortOrder: services.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (s: ServiceRow) => {
    setEditingId(s.id);
    setForm({
      name: s.name,
      nameEn: s.nameEn || "",
      shortDescription: s.shortDescription || "",
      shortDescriptionEn: s.shortDescriptionEn || "",
      description: s.description,
      descriptionEn: s.descriptionEn || "",
      imageUrl: s.imageUrl || "",
      iconName: s.iconName || "HeartPulse",
      price: String(Number(s.price)),
      duration: s.duration || "",
      detailsText: Array.isArray(s.details) ? s.details.join("\n") : "",
      isActive: s.isActive,
      isFeatured: s.isFeatured,
      isMostPopular: s.isMostPopular,
      sortOrder: s.sortOrder,
    });
    setModalOpen(true);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر رفع الصورة", "error");
        return;
      }
      setForm((f) => ({ ...f, imageUrl: json.url }));
      toast("تم رفع الصورة بنجاح");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const details = form.detailsText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      const payload: Record<string, unknown> = {
        name: form.name,
        nameEn: form.nameEn,
        shortDescription: form.shortDescription,
        shortDescriptionEn: form.shortDescriptionEn,
        description: form.description,
        descriptionEn: form.descriptionEn,
        imageUrl: form.imageUrl,
        iconName: form.iconName,
        duration: form.duration,
        details,
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        isMostPopular: form.isMostPopular,
        sortOrder: Number(form.sortOrder) || 0,
      };

      if (!editingId || canEditPrice) {
        payload.price = Number(form.price);
      }

      const url = editingId ? `/api/admin/services/${editingId}` : "/api/admin/services";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر حفظ الخدمة", "error");
        return;
      }

      toast(editingId ? "تم تحديث الخدمة بنجاح" : "تمت إضافة الخدمة بنجاح");
      setModalOpen(false);
      loadServices();
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (
    s: ServiceRow,
    field: "isActive" | "isFeatured" | "isMostPopular"
  ) => {
    const res = await fetch(`/api/admin/services/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !s[field] }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "تعذر التحديث", "error");
      return;
    }
    toast("تم التحديث");
    loadServices();
  };

  const handleDelete = async (s: ServiceRow) => {
    if (!confirm(`هل تريد حذف/أرشفة خدمة "${s.name}"؟`)) return;
    const res = await fetch(`/api/admin/services/${s.id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "تعذر حذف الخدمة", "error");
      return;
    }
    toast(json.message || "تم حذف الخدمة");
    loadServices();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">إدارة الخدمات</h1>
          <p className="text-sm text-slate-500 mt-1">
            التحكم الكامل بالخدمات والأسعار التي تظهر في الموقع الخارجي
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            إضافة خدمة جديدة
          </Button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
          </div>
        ) : services.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Stethoscope className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="font-bold">لا توجد خدمات مضافة بعد</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">الترتيب</th>
                  <th className="px-4 py-3.5">الخدمة</th>
                  <th className="px-4 py-3.5">السعر</th>
                  <th className="px-4 py-3.5">المدة</th>
                  <th className="px-4 py-3.5">الحالة</th>
                  <th className="px-4 py-3.5">التمييز</th>
                  <th className="px-4 py-3.5 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-bold text-slate-500">{s.sortOrder}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {s.imageUrl ? (
                          <img
                            src={s.imageUrl}
                            alt={s.name}
                            className="h-11 w-14 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="flex h-11 w-14 items-center justify-center rounded-lg bg-teal-50 text-teal-600 shrink-0">
                            <Stethoscope className="h-5 w-5" />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-900">{s.name}</p>
                          <p className="text-xs text-slate-500 line-clamp-1 max-w-xs">
                            {s.shortDescription || s.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-teal-700">
                      {formatCurrency(s.price)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {s.duration || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => handleToggle(s, "isActive")}
                        className="cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Badge
                          className={
                            s.isActive
                              ? "bg-emerald-100 text-emerald-800 border-emerald-200 gap-1"
                              : "bg-slate-100 text-slate-600 border-slate-200 gap-1"
                          }
                        >
                          {s.isActive ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> نشطة
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3 w-3" /> متوقفة
                            </>
                          )}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canEdit}
                          onClick={() => handleToggle(s, "isFeatured")}
                          title="خدمة مميزة"
                          className={`rounded-lg p-1.5 border cursor-pointer ${
                            s.isFeatured
                              ? "bg-amber-50 border-amber-200 text-amber-600"
                              : "bg-white border-slate-200 text-slate-300"
                          }`}
                        >
                          <Star className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={!canEdit}
                          onClick={() => handleToggle(s, "isMostPopular")}
                          title="الأكثر طلبًا"
                          className={`rounded-lg p-1.5 border cursor-pointer ${
                            s.isMostPopular
                              ? "bg-teal-50 border-teal-200 text-teal-600"
                              : "bg-white border-slate-200 text-slate-300"
                          }`}
                        >
                          <Flame className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {(canEdit || canEditPrice) && (
                          <Button size="sm" variant="outline" onClick={() => openEdit(s)}>
                            <Edit className="h-3.5 w-3.5" />
                            تعديل
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={() => handleDelete(s)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "تعديل الخدمة" : "إضافة خدمة جديدة"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700">اسم الخدمة (عربي) *</label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">اسم الخدمة (إنجليزي)</label>
              <Input
                dir="ltr"
                className="text-right"
                value={form.nameEn}
                onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">الأيقونة الطبية</label>
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF9F0] text-[#2E8B57] shrink-0">
                  <MedicalIcon name={form.iconName} className="h-5 w-5" />
                </div>
                <Select
                  value={form.iconName}
                  onChange={(e) => setForm((f) => ({ ...f, iconName: e.target.value }))}
                >
                  {MEDICAL_ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">السعر (ج.م) *</label>
              <Input
                required
                type="number"
                step="0.01"
                min="0"
                disabled={Boolean(editingId) && !canEditPrice}
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              />
              {editingId && !canEditPrice && (
                <p className="text-[11px] text-amber-600 mt-1">
                  ليس لديك صلاحية تعديل الأسعار
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">المدة التقريبية</label>
              <Input
                value={form.duration}
                onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                placeholder="مثال: 60 دقيقة"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-700">وصف مختصر</label>
              <Input
                value={form.shortDescription}
                onChange={(e) =>
                  setForm((f) => ({ ...f, shortDescription: e.target.value }))
                }
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-700">الوصف الكامل *</label>
              <Textarea
                required
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="text-xs font-bold text-slate-700">
                صورة الخدمة (رابط سحابي أو رفع عبر Vercel Blob)
              </label>
              <div className="flex gap-2">
                <Input
                  dir="ltr"
                  className="text-right"
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  placeholder="https://..."
                />
                <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0">
                  <Upload className="h-4 w-4" />
                  {uploading ? "جاري الرفع..." : "رفع صورة"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadImage}
                    disabled={uploading}
                  />
                </label>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-700">
                تفاصيل ومميزات الخدمة (كل نقطة في سطر مستقل)
              </label>
              <Textarea
                value={form.detailsText}
                onChange={(e) => setForm((f) => ({ ...f, detailsText: e.target.value }))}
                placeholder={"قياس العلامات الحيوية\nأدوات معقمة أحادية الاستخدام"}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">ترتيب الظهور</label>
              <Input
                type="number"
                value={form.sortOrder}
                onChange={(e) =>
                  setForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-4">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                نشطة بالموقع
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, isFeatured: e.target.checked }))
                  }
                />
                خدمة مميزة
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isMostPopular}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, isMostPopular: e.target.checked }))
                  }
                />
                الأكثر طلبًا
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "جاري الحفظ..." : "حفظ الخدمة"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
