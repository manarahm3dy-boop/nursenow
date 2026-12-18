"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Loader2,
  UserCheck,
  Upload,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useLanguage } from "@/lib/i18n";

interface ServiceOption {
  id: string;
  name: string;
  nameEn: string | null;
}

interface NurseRow {
  id: string;
  name: string;
  nameEn: string | null;
  specialty: string;
  specialtyEn: string | null;
  description: string;
  descriptionEn: string | null;
  photoUrl: string | null;
  phone: string | null;
  workingHours: string;
  isAvailable: boolean;
  isActive: boolean;
  nurseServices: { serviceId: string; service: ServiceOption }[];
}

const emptyForm = {
  name: "",
  nameEn: "",
  specialty: "",
  specialtyEn: "",
  description: "",
  descriptionEn: "",
  photoUrl: "",
  phone: "",
  workingHours: "09:00 - 21:00",
  isAvailable: true,
  isActive: true,
  serviceIds: [] as string[],
};

export function NursesManager({
  canManage,
  services,
}: {
  canManage: boolean;
  services: ServiceOption[];
}) {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  const [nurses, setNurses] = useState<NurseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadNurses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/nurses");
      const json = await res.json();
      if (res.ok) setNurses(json.nurses || []);
      else toast(json.error || "تعذر تحميل الممرضين", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadNurses();
  }, [loadNurses]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (n: NurseRow) => {
    setEditingId(n.id);
    setForm({
      name: n.name,
      nameEn: n.nameEn || "",
      specialty: n.specialty,
      specialtyEn: n.specialtyEn || "",
      description: n.description,
      descriptionEn: n.descriptionEn || "",
      photoUrl: n.photoUrl || "",
      phone: n.phone || "",
      workingHours: n.workingHours,
      isAvailable: n.isAvailable,
      isActive: n.isActive,
      serviceIds: n.nurseServices.map((ns) => ns.serviceId),
    });
    setModalOpen(true);
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "nurses");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر رفع الصورة", "error");
        return;
      }
      setForm((f) => ({ ...f, photoUrl: json.url }));
      toast(isAr ? "تم رفع الصورة بنجاح" : "Photo uploaded");
    } finally {
      setUploading(false);
    }
  };

  const toggleService = (serviceId: string) => {
    setForm((f) => ({
      ...f,
      serviceIds: f.serviceIds.includes(serviceId)
        ? f.serviceIds.filter((id) => id !== serviceId)
        : [...f.serviceIds, serviceId],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/nurses/${editingId}` : "/api/admin/nurses";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر حفظ بيانات الممرض", "error");
        return;
      }
      toast(isAr ? "تم حفظ بيانات الممرض بنجاح" : "Nurse saved");
      setModalOpen(false);
      loadNurses();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (n: NurseRow) => {
    if (!confirm(isAr ? `هل تريد حذف "${n.name}"؟` : `Delete "${n.name}"?`)) return;
    const res = await fetch(`/api/admin/nurses/${n.id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "تعذر الحذف", "error");
      return;
    }
    toast(isAr ? "تم حذف الممرض" : "Nurse deleted");
    loadNurses();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#111827]">
            {isAr ? "إدارة الممرضين" : "Nurses Management"}
          </h1>
          <p className="text-sm text-[#1F3520] mt-1">
            {isAr
              ? "إضافة وتعديل الممرضين، الصور الشخصية، التخصصات، والخدمات المسندة"
              : "Manage nurses, photos, specialties, working hours, and assigned services"}
          </p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {isAr ? "إضافة ممرض جديد" : "Add New Nurse"}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex h-56 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-[#2E8B57]" />
        </div>
      ) : nurses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
          <UserCheck className="mx-auto h-10 w-10 text-slate-300 mb-2" />
          <p className="font-bold">{isAr ? "لا يوجد ممرضون مضافون" : "No nurses added yet"}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {nurses.map((n) => (
            <div
              key={n.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col space-y-4"
            >
              <div className="flex items-start gap-4">
                {n.photoUrl ? (
                  <img
                    src={n.photoUrl}
                    alt={n.name}
                    className="h-16 w-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EEF9F0] text-[#2E8B57] shrink-0">
                    <UserCheck className="h-7 w-7" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="font-extrabold text-[#111827] truncate">
                    {isAr ? n.name : n.nameEn || n.name}
                  </h2>
                  <p className="text-xs font-bold text-[#2E8B57] truncate">
                    {isAr ? n.specialty : n.specialtyEn || n.specialty}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <Badge
                      className={
                        n.isActive
                          ? "bg-[#EEF9F0] text-[#2E8B57] border-[#2E8B57]/30 gap-1"
                          : "bg-slate-100 text-slate-600 border-slate-200 gap-1"
                      }
                    >
                      {n.isActive ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> {isAr ? "نشط" : "Active"}
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" /> {isAr ? "معطل" : "Inactive"}
                        </>
                      )}
                    </Badge>
                    <Badge
                      className={
                        n.isAvailable
                          ? "bg-sky-50 text-sky-800 border-sky-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }
                    >
                      {n.isAvailable ? (isAr ? "متاح" : "Available") : isAr ? "مشغول" : "Busy"}
                    </Badge>
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#1F3520] line-clamp-2 flex-1">
                {isAr ? n.description : n.descriptionEn || n.description}
              </p>

              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5 text-[#2E8B57]" />
                <span>{n.workingHours}</span>
              </div>

              {canManage && (
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <Button size="sm" variant="outline" onClick={() => openEdit(n)}>
                    <Edit className="h-3.5 w-3.5" />
                    {isAr ? "تعديل" : "Edit"}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-rose-600 hover:bg-rose-50"
                    onClick={() => handleDelete(n)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingId
            ? isAr
              ? "تعديل بيانات الممرض"
              : "Edit Nurse"
            : isAr
            ? "إضافة ممرض جديد"
            : "Add Nurse"
        }
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "الاسم (عربي) *" : "Name (Arabic) *"}
              </label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "الاسم (إنجليزي)" : "Name (English)"}
              </label>
              <Input
                dir="ltr"
                className="text-right"
                value={form.nameEn}
                onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "التخصص (عربي) *" : "Specialty (Arabic) *"}
              </label>
              <Input
                required
                value={form.specialty}
                onChange={(e) => setForm((f) => ({ ...f, specialty: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "التخصص (إنجليزي)" : "Specialty (English)"}
              </label>
              <Input
                dir="ltr"
                className="text-right"
                value={form.specialtyEn}
                onChange={(e) => setForm((f) => ({ ...f, specialtyEn: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "الهاتف" : "Phone"}
              </label>
              <Input
                dir="ltr"
                className="text-right"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "ساعات العمل" : "Working Hours"}
              </label>
              <Input
                value={form.workingHours}
                onChange={(e) => setForm((f) => ({ ...f, workingHours: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "نبذة ووصف (عربي) *" : "Description (Arabic) *"}
              </label>
              <Textarea
                required
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "نبذة ووصف (إنجليزي)" : "Description (English)"}
              </label>
              <Textarea
                dir="ltr"
                className="text-right"
                value={form.descriptionEn}
                onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))}
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "صورة الممرض" : "Nurse Photo"}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  dir="ltr"
                  className="text-right flex-1"
                  value={form.photoUrl}
                  onChange={(e) => setForm((f) => ({ ...f, photoUrl: e.target.value }))}
                  placeholder="/uploads/nurses/... or https://..."
                />
                <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#EEF9F0] px-3 py-2 text-xs font-bold text-[#2E8B57] cursor-pointer">
                  <Upload className="h-4 w-4" />
                  {uploading ? (isAr ? "جاري الرفع..." : "Uploading...") : isAr ? "رفع صورة" : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadPhoto}
                    disabled={uploading}
                  />
                </label>
                {form.photoUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-rose-600"
                    onClick={() => setForm((f) => ({ ...f, photoUrl: "" }))}
                  >
                    {isAr ? "إزالة" : "Remove"}
                  </Button>
                )}
              </div>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="text-xs font-bold text-[#1F3520]">
                {isAr ? "الخدمات المسندة للممرض:" : "Assigned Services:"}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto rounded-xl border border-slate-200 p-3 bg-slate-50">
                {services.map((s) => (
                  <label
                    key={s.id}
                    className="flex items-center gap-2 text-xs font-semibold text-[#1F3520] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form.serviceIds.includes(s.id)}
                      onChange={() => toggleService(s.id)}
                    />
                    <span>{isAr ? s.name : s.nameEn || s.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 flex gap-6 pt-2">
              <label className="flex items-center gap-2 text-xs font-bold text-[#1F3520] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                {isAr ? "نشط في الموقع" : "Active on Website"}
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-[#1F3520] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.checked }))}
                />
                {isAr ? "متاح للحجز" : "Available for Booking"}
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ" : "Save"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
