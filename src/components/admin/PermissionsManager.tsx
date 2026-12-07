"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Edit, Trash2, Loader2, ShieldCheck, Save } from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { MODULE_LABELS_AR } from "@/lib/permissions-constants";

interface PermissionRow {
  id: string;
  code: string;
  nameAr: string;
  module: string;
  description: string | null;
  isSystem: boolean;
}

interface RoleRow {
  id: string;
  name: string;
  labelAr: string;
  rolePermissions: { permissionId: string }[];
}

export function PermissionsManager() {
  const { toast } = useToast();
  const [permissions, setPermissions] = useState<PermissionRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [employeePermIds, setEmployeePermIds] = useState<string[]>([]);
  const [savingRole, setSavingRole] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PermissionRow | null>(null);
  const [savingPerm, setSavingPerm] = useState(false);
  const [form, setForm] = useState({
    code: "",
    nameAr: "",
    module: "orders",
    description: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/permissions");
      const json = await res.json();
      if (res.ok) {
        setPermissions(json.permissions || []);
        setRoles(json.roles || []);
        const emp = (json.roles || []).find((r: RoleRow) => r.name === "EMPLOYEE");
        if (emp) {
          setEmployeePermIds(emp.rolePermissions.map((rp: { permissionId: string }) => rp.permissionId));
        }
      } else {
        toast(json.error || "تعذر تحميل الصلاحيات", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const employeeRole = roles.find((r) => r.name === "EMPLOYEE");

  const toggleEmployeePerm = (id: string) => {
    setEmployeePermIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const saveEmployeeRolePerms = async () => {
    if (!employeeRole) return;
    setSavingRole(true);
    try {
      const res = await fetch(`/api/admin/roles/${employeeRole.id}/permissions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionIds: employeePermIds }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر حفظ صلاحيات الدور", "error");
        return;
      }
      toast("تم تحديث الصلاحيات الافتراضية لدور الموظف");
      loadData();
    } finally {
      setSavingRole(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ code: "", nameAr: "", module: "orders", description: "" });
    setModalOpen(true);
  };

  const openEdit = (p: PermissionRow) => {
    setEditing(p);
    setForm({
      code: p.code,
      nameAr: p.nameAr,
      module: p.module,
      description: p.description || "",
    });
    setModalOpen(true);
  };

  const handleSavePerm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPerm(true);
    try {
      const url = editing
        ? `/api/admin/permissions/${editing.id}`
        : "/api/admin/permissions";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر حفظ الصلاحية", "error");
        return;
      }
      toast(editing ? "تم تحديث الصلاحية" : "تمت إضافة الصلاحية الجديدة");
      setModalOpen(false);
      loadData();
    } finally {
      setSavingPerm(false);
    }
  };

  const handleDeletePerm = async (p: PermissionRow) => {
    if (!confirm(`هل تريد حذف الصلاحية "${p.nameAr}"؟`)) return;
    const res = await fetch(`/api/admin/permissions/${p.id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "تعذر حذف الصلاحية", "error");
      return;
    }
    toast("تم حذف الصلاحية");
    loadData();
  };

  const grouped = permissions.reduce<Record<string, PermissionRow[]>>((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">مكتبة الصلاحيات</h1>
          <p className="text-sm text-slate-500 mt-1">
            إنشاء وتعديل الصلاحيات والتحكم في الصلاحيات الافتراضية للأدوار
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          إضافة صلاحية جديدة
        </Button>
      </div>

      {loading ? (
        <div className="flex h-56 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Permissions Library */}
          <div className="lg:col-span-2 space-y-4">
            {Object.entries(grouped).map(([mod, list]) => (
              <div
                key={mod}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-teal-600" />
                    قسم: {MODULE_LABELS_AR[mod] || mod}
                  </h2>
                  <Badge className="bg-slate-100 text-slate-700 border-slate-200">
                    {list.length} صلاحيات
                  </Badge>
                </div>

                <div className="divide-y divide-slate-100">
                  {list.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">{p.nameAr}</p>
                        <p className="text-xs text-slate-500">
                          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">
                            {p.code}
                          </code>
                          {p.description ? ` — ${p.description}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" onClick={() => openEdit(p)}>
                          <Edit className="h-4 w-4 text-slate-600" />
                        </Button>
                        {!p.isSystem && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={() => handleDeletePerm(p)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Employee Role Default Permissions */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-teal-200 bg-white p-5 shadow-xs space-y-4 sticky top-24">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  الصلاحيات الأساسية لدور الموظف
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  دور مدير النظام (Admin) يمتلك جميع الصلاحيات تلقائيًا. يمكنك هنا تحديد
                  الصلاحيات الافتراضية لدور الموظف، أو تخصيصها لكل موظف من صفحة
                  المستخدمين.
                </p>
              </div>

              <div className="max-h-96 overflow-y-auto space-y-2 border-y border-slate-100 py-3">
                {permissions.map((p) => (
                  <label
                    key={p.id}
                    className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50 p-1.5 rounded-lg"
                  >
                    <input
                      type="checkbox"
                      checked={employeePermIds.includes(p.id)}
                      onChange={() => toggleEmployeePerm(p.id)}
                    />
                    <span>{p.nameAr}</span>
                  </label>
                ))}
              </div>

              <Button
                onClick={saveEmployeeRolePerms}
                disabled={savingRole || !employeeRole}
                className="w-full"
              >
                <Save className="h-4 w-4" />
                {savingRole ? "جاري الحفظ..." : "حفظ صلاحيات دور الموظف"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "تعديل الصلاحية" : "إضافة صلاحية جديدة"}
      >
        <form onSubmit={handleSavePerm} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700">الاسم العربي *</label>
            <Input
              required
              value={form.nameAr}
              onChange={(e) => setForm((f) => ({ ...f, nameAr: e.target.value }))}
              placeholder="مثال: تصدير التقارير"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">الكود البرمجي *</label>
            <Input
              required
              dir="ltr"
              className="text-right"
              disabled={Boolean(editing?.isSystem)}
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="reports.export"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">القسم *</label>
            <Select
              value={form.module}
              onChange={(e) => setForm((f) => ({ ...f, module: e.target.value }))}
            >
              {Object.entries(MODULE_LABELS_AR).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">الوصف</label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" disabled={savingPerm}>
              {savingPerm ? "جاري الحفظ..." : "حفظ"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
