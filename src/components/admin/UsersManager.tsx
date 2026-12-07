"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Edit, Trash2, Loader2, Activity, UserCog } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatDateAr } from "@/lib/utils";
import { MODULE_LABELS_AR } from "@/lib/permissions-constants";

interface PermissionItem {
  id: string;
  code: string;
  nameAr: string;
  module: string;
}

interface RoleItem {
  id: string;
  name: string;
  labelAr: string;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  roleId: string;
  role: RoleItem;
  lastLoginAt: string | null;
  createdAt: string;
  userPermissions: { permissionId: string; granted: boolean; permission: PermissionItem }[];
}

interface ActivityLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
}

export function UsersManager({
  permissions,
  isAdmin,
}: {
  permissions: string[];
  isAdmin: boolean;
}) {
  const { toast } = useToast();
  const can = (code: string) => isAdmin || permissions.includes(code);
  const canCreate = can("users.create") || can("users.manage");
  const canEdit = can("users.edit") || can("users.manage");
  const canDelete = can("users.delete") || can("users.manage");

  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [allPerms, setAllPerms] = useState<PermissionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    roleId: "",
    isActive: true,
    permissionIds: [] as string[],
  });

  const [logsUser, setLogsUser] = useState<UserRow | null>(null);
  const [logs, setLogs] = useState<ActivityLogRow[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, pRes] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/admin/permissions"),
      ]);
      const uJson = await uRes.json();
      if (uRes.ok) {
        setUsers(uJson.users || []);
        setRoles(uJson.roles || []);
      } else {
        toast(uJson.error || "تعذر تحميل المستخدمين", "error");
      }
      if (pRes.ok) {
        const pJson = await pRes.json();
        setAllPerms(pJson.permissions || []);
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    const employeeRole = roles.find((r) => r.name === "EMPLOYEE") || roles[0];
    setEditingId(null);
    setForm({
      name: "",
      email: "",
      password: "",
      phone: "",
      roleId: employeeRole?.id || "",
      isActive: true,
      permissionIds: [],
    });
    setModalOpen(true);
  };

  const openEdit = (u: UserRow) => {
    setEditingId(u.id);
    setForm({
      name: u.name,
      email: u.email,
      password: "",
      phone: u.phone || "",
      roleId: u.roleId,
      isActive: u.isActive,
      permissionIds: u.userPermissions
        .filter((up) => up.granted)
        .map((up) => up.permissionId),
    });
    setModalOpen(true);
  };

  const togglePerm = (permId: string) => {
    setForm((f) => ({
      ...f,
      permissionIds: f.permissionIds.includes(permId)
        ? f.permissionIds.filter((id) => id !== permId)
        : [...f.permissionIds, permId],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/users/${editingId}` : "/api/admin/users";
      const method = editingId ? "PATCH" : "POST";
      const payload = editingId
        ? {
            name: form.name,
            email: form.email,
            phone: form.phone,
            roleId: form.roleId,
            isActive: form.isActive,
            permissionIds: form.permissionIds,
            ...(form.password ? { password: form.password } : {}),
          }
        : form;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر حفظ بيانات المستخدم", "error");
        return;
      }
      toast(editingId ? "تم تحديث المستخدم بنجاح" : "تم إنشاء حساب الموظف بنجاح");
      setModalOpen(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: UserRow) => {
    if (!confirm(`هل أنت متأكد من حذف حساب "${u.name}"؟`)) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "تعذر حذف المستخدم", "error");
      return;
    }
    toast("تم حذف المستخدم");
    loadData();
  };

  const openLogs = async (u: UserRow) => {
    setLogsUser(u);
    setLogsLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`);
      const json = await res.json();
      if (res.ok) setLogs(json.logs || []);
    } finally {
      setLogsLoading(false);
    }
  };

  const selectedRoleName = roles.find((r) => r.id === form.roleId)?.name;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">إدارة المستخدمين</h1>
          <p className="text-sm text-slate-500 mt-1">
            إدارة حسابات الموظفين وتخصيص صلاحياتهم ومتابعة سجل عملياتهم
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            إضافة موظف جديد
          </Button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <UserCog className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="font-bold">لا يوجد مستخدمون</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">الاسم</th>
                  <th className="px-4 py-3.5">البريد الإلكتروني</th>
                  <th className="px-4 py-3.5">الهاتف</th>
                  <th className="px-4 py-3.5">الدور</th>
                  <th className="px-4 py-3.5">الحالة</th>
                  <th className="px-4 py-3.5">آخر دخول</th>
                  <th className="px-4 py-3.5 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-bold text-slate-900">{u.name}</td>
                    <td className="px-4 py-3.5 text-slate-600" dir="ltr">
                      {u.email}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600" dir="ltr">
                      {u.phone || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge className="bg-sky-50 text-sky-800 border-sky-200">
                        {u.role.labelAr}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        className={
                          u.isActive
                            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                            : "bg-rose-100 text-rose-800 border-rose-200"
                        }
                      >
                        {u.isActive ? "نشط" : "معطل"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDateAr(u.lastLoginAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openLogs(u)}
                        >
                          <Activity className="h-3.5 w-3.5" />
                          السجل
                        </Button>
                        {canEdit && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(u)}
                          >
                            <Edit className="h-3.5 w-3.5" />
                            تعديل
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={() => handleDelete(u)}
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

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "تعديل بيانات الموظف" : "إضافة موظف جديد"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700">الاسم الكامل *</label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">البريد الإلكتروني *</label>
              <Input
                required
                type="email"
                dir="ltr"
                className="text-right"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">
                {editingId ? "كلمة مرور جديدة (اختياري)" : "كلمة المرور *"}
              </label>
              <Input
                required={!editingId}
                type="password"
                minLength={editingId ? undefined : 8}
                dir="ltr"
                className="text-right"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">رقم الهاتف</label>
              <Input
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">الدور *</label>
              <Select
                value={form.roleId}
                onChange={(e) => setForm((f) => ({ ...f, roleId: e.target.value }))}
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.labelAr}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                الحساب نشط
              </label>
            </div>
          </div>

          {selectedRoleName !== "ADMIN" && allPerms.length > 0 && (
            <div className="border-t border-slate-100 pt-4 space-y-2">
              <p className="text-xs font-extrabold text-slate-800">
                الصلاحيات الممنوحة لهذا الموظف:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 p-3 bg-slate-50">
                {allPerms.map((p) => (
                  <label
                    key={p.id}
                    className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form.permissionIds.includes(p.id)}
                      onChange={() => togglePerm(p.id)}
                    />
                    <span className="font-semibold">{p.nameAr}</span>
                    <span className="text-[10px] text-slate-400">
                      ({MODULE_LABELS_AR[p.module] || p.module})
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "جاري الحفظ..." : "حفظ البيانات"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Activity Logs Modal */}
      <Modal
        open={Boolean(logsUser)}
        onClose={() => setLogsUser(null)}
        title={logsUser ? `سجل عمليات: ${logsUser.name}` : ""}
        maxWidthClass="max-w-2xl"
      >
        {logsLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
          </div>
        ) : logs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">
            لا توجد عمليات مسجلة لهذا المستخدم بعد.
          </p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {logs.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">{l.action}</span>
                  <span className="text-slate-500 mr-2">({l.entityType})</span>
                </div>
                <span className="text-slate-400">{formatDateAr(l.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
