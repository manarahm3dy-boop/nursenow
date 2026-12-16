"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  Trash2,
  Loader2,
  ClipboardList,
  MessageSquarePlus,
  UserCheck,
  Calendar,
  MapPin,
  Phone,
} from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDateAr } from "@/lib/utils";
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from "@/lib/permissions-constants";

interface OrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  patientName: string;
  phone: string;
  secondaryPhone: string | null;
  address: string;
  serviceId: string;
  serviceNameSnapshot: string;
  priceSnapshot: string;
  scheduledAt: string;
  notes: string | null;
  status: keyof typeof ORDER_STATUS_META;
  paymentStatus?: keyof typeof PAYMENT_STATUS_META;
  nurseId?: string | null;
  nurse?: { id: string; name: string; nameEn: string | null } | null;
  assignedToId: string | null;
  assignedTo: { id: string; name: string } | null;
  createdAt: string;
}

interface StaffOption {
  id: string;
  name: string;
}

interface ServiceOption {
  id: string;
  name: string;
  price: string;
}

interface OrderDetails extends OrderRow {
  statusHistory: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    createdAt: string;
    changedBy: { id: string; name: string } | null;
  }[];
  internalNotes: {
    id: string;
    content: string;
    createdAt: string;
    author: { id: string; name: string };
  }[];
}

export function OrdersManager({
  permissions,
  isAdmin,
  services,
}: {
  permissions: string[];
  isAdmin: boolean;
  services: ServiceOption[];
}) {
  const { toast } = useToast();
  const can = (code: string) => isAdmin || permissions.includes(code);

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [nurses, setNurses] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [serviceFilter, setServiceFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selectedOrder, setSelectedOrder] = useState<OrderDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({
    patientName: "",
    phone: "",
    secondaryPhone: "",
    address: "",
    serviceId: services[0]?.id || "",
    scheduledAt: "",
    notes: "",
  });

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (serviceFilter !== "ALL") params.set("serviceId", serviceFilter);
      if (dateFrom) params.set("from", dateFrom);
      if (dateTo) params.set("to", dateTo);

      const res = await fetch(`/api/admin/orders?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setOrders(json.orders || []);
        setStaff(json.staff || []);
        setNurses(json.nurses || []);
      } else {
        toast(json.error || "تعذر تحميل الطلبات", "error");
      }
    } catch {
      toast("خطأ في الاتصال بالخادم", "error");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, serviceFilter, dateFrom, dateTo, toast]);

  useEffect(() => {
    const t = setTimeout(loadOrders, 250);
    return () => clearTimeout(t);
  }, [loadOrders]);

  const openDetails = async (id: string) => {
    setDetailsLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}`);
      const json = await res.json();
      if (res.ok) {
        setSelectedOrder(json.order);
      } else {
        toast(json.error || "تعذر تحميل تفاصيل الطلب", "error");
      }
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleStatusChange = async (orderId: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر تحديث الحالة", "error");
        return;
      }
      toast("تم تحديث حالة الطلب بنجاح");
      loadOrders();
      if (selectedOrder?.id === orderId) openDetails(orderId);
    } catch {
      toast("خطأ في الاتصال", "error");
    }
  };

  const handleAssignNurse = async (orderId: string, nurseId: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nurseId: nurseId || null }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر تعيين الممرض", "error");
        return;
      }
      toast("تم تعيين الممرض بنجاح");
      loadOrders();
      if (selectedOrder?.id === orderId) openDetails(orderId);
    } catch {
      toast("خطأ في الاتصال", "error");
    }
  };

  const handleAssignStaff = async (orderId: string, assignedToId: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignedToId: assignedToId || null }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر تعيين الموظف", "error");
        return;
      }
      toast("تم تحديث الموظف المسؤول");
      loadOrders();
      if (selectedOrder?.id === orderId) openDetails(orderId);
    } catch {
      toast("خطأ في الاتصال", "error");
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newNote.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newNote }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر إضافة الملاحظة", "error");
        return;
      }
      setNewNote("");
      toast("تمت إضافة الملاحظة الداخلية");
      openDetails(selectedOrder.id);
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا الطلب؟")) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "تعذر حذف الطلب", "error");
      return;
    }
    toast("تم حذف الطلب");
    setSelectedOrder(null);
    loadOrders();
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newOrderForm,
          customerName: newOrderForm.patientName,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "تعذر إنشاء الطلب", "error");
        return;
      }
      toast("تم إنشاء الطلب بنجاح");
      setCreateOpen(false);
      setNewOrderForm({
        patientName: "",
        phone: "",
        secondaryPhone: "",
        address: "",
        serviceId: services[0]?.id || "",
        scheduledAt: "",
        notes: "",
      });
      loadOrders();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">إدارة الطلبات</h1>
          <p className="text-sm text-slate-500 mt-1">
            متابعة طلبات العملاء وتحديث الحالات وتعيين الموظفين
          </p>
        </div>
        {can("orders.create") && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            إضافة طلب جديد
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الطلب، اسم المريض، أو الهاتف..."
            className="pr-9"
          />
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">جميع الحالات</option>
          {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.labelAr}
            </option>
          ))}
        </Select>
        <Select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)}>
          <option value="ALL">جميع الخدمات</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <div className="flex gap-2">
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            title="من تاريخ"
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            title="إلى تاريخ"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <ClipboardList className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="font-bold">لا توجد طلبات مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">رقم الطلب</th>
                  <th className="px-4 py-3.5">المريض / الهاتف</th>
                  <th className="px-4 py-3.5">الخدمة</th>
                  <th className="px-4 py-3.5">السعر</th>
                  <th className="px-4 py-3.5">موعد الخدمة</th>
                  <th className="px-4 py-3.5">الممرض</th>
                  <th className="px-4 py-3.5">المسؤول</th>
                  <th className="px-4 py-3.5">الدفع</th>
                  <th className="px-4 py-3.5">الحالة</th>
                  <th className="px-4 py-3.5 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status];
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-bold text-teal-700" dir="ltr">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">{order.patientName}</p>
                        <p className="text-xs text-slate-500" dir="ltr">
                          {order.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700">
                        {order.serviceNameSnapshot}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {formatCurrency(order.priceSnapshot)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatDateAr(order.scheduledAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        {can("orders.edit") ? (
                          <select
                            value={order.nurseId || ""}
                            onChange={(e) => handleAssignNurse(order.id, e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                          >
                            <option value="">غير معين</option>
                            {nurses.map((nr) => (
                              <option key={nr.id} value={nr.id}>
                                {nr.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs text-slate-600">
                            {order.nurse?.name || "غير معين"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {can("orders.edit") ? (
                          <select
                            value={order.assignedToId || ""}
                            onChange={(e) => handleAssignStaff(order.id, e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                          >
                            <option value="">غير معين</option>
                            {staff.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs text-slate-600">
                            {order.assignedTo?.name || "غير معين"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {order.paymentStatus && PAYMENT_STATUS_META[order.paymentStatus] ? (
                          <Badge className={PAYMENT_STATUS_META[order.paymentStatus].badgeBg}>
                            {PAYMENT_STATUS_META[order.paymentStatus].labelAr}
                          </Badge>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {can("orders.change_status") ? (
                          <select
                            value={order.status}
                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                            className={`rounded-full border px-2.5 py-1 text-xs font-bold ${statusMeta.badgeBg}`}
                          >
                            {Object.entries(ORDER_STATUS_META).map(([k, m]) => (
                              <option key={k} value={k}>
                                {m.labelAr}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge className={statusMeta.badgeBg}>{statusMeta.labelAr}</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openDetails(order.id)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            التفاصيل
                          </Button>
                          {can("orders.delete") && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={() => handleDeleteOrder(order.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      <Modal
        open={Boolean(selectedOrder) || detailsLoading}
        onClose={() => setSelectedOrder(null)}
        title={
          selectedOrder ? `تفاصيل الطلب ${selectedOrder.orderNumber}` : "جاري التحميل..."
        }
        maxWidthClass="max-w-3xl"
      >
        {detailsLoading || !selectedOrder ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-4 border border-slate-200">
              <div>
                <p className="text-xs text-slate-500">اسم المريض</p>
                <p className="font-bold text-slate-900">{selectedOrder.patientName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" /> الهاتف
                </p>
                <p className="font-bold text-slate-900" dir="ltr">
                  {selectedOrder.phone}
                  {selectedOrder.secondaryPhone ? ` / ${selectedOrder.secondaryPhone}` : ""}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">الخدمة والسعر وقت الطلب</p>
                <p className="font-bold text-teal-700">
                  {selectedOrder.serviceNameSnapshot} —{" "}
                  {formatCurrency(selectedOrder.priceSnapshot)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> موعد الزيارة
                </p>
                <p className="font-bold text-slate-900">
                  {formatDateAr(selectedOrder.scheduledAt)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> العنوان
                </p>
                <p className="text-sm font-medium text-slate-800">{selectedOrder.address}</p>
              </div>
              {selectedOrder.notes && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500">ملاحظات العميل</p>
                  <p className="text-sm text-slate-700">{selectedOrder.notes}</p>
                </div>
              )}
            </div>

            {/* Internal Notes */}
            <div className="space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <MessageSquarePlus className="h-4 w-4 text-teal-600" />
                الملاحظات الداخلية للفريق
              </h3>
              {(can("orders.edit") || can("orders.change_status")) && (
                <form onSubmit={handleAddNote} className="flex gap-2">
                  <Input
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="أضف ملاحظة داخلية..."
                  />
                  <Button type="submit" disabled={savingNote}>
                    إضافة
                  </Button>
                </form>
              )}
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedOrder.internalNotes.length === 0 ? (
                  <p className="text-xs text-slate-400">لا توجد ملاحظات داخلية بعد.</p>
                ) : (
                  selectedOrder.internalNotes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                    >
                      <div className="flex justify-between text-slate-500 mb-1">
                        <span className="font-bold text-slate-700">{n.author.name}</span>
                        <span>{formatDateAr(n.createdAt)}</span>
                      </div>
                      <p className="text-slate-800">{n.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Status History */}
            <div className="space-y-2">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <UserCheck className="h-4 w-4 text-sky-600" />
                سجل تغييرات الحالة
              </h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {selectedOrder.statusHistory.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span>
                      تم التغيير إلى{" "}
                      <strong>
                        {ORDER_STATUS_META[h.toStatus as keyof typeof ORDER_STATUS_META]
                          ?.labelAr || h.toStatus}
                      </strong>{" "}
                      {h.changedBy ? `بواسطة ${h.changedBy.name}` : ""}
                    </span>
                    <span className="text-slate-500">{formatDateAr(h.createdAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Order Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="إضافة طلب جديد من لوحة التحكم"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700">اسم المريض *</label>
            <Input
              required
              value={newOrderForm.patientName}
              onChange={(e) =>
                setNewOrderForm((f) => ({ ...f, patientName: e.target.value }))
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700">الهاتف الأساسي *</label>
              <Input
                required
                value={newOrderForm.phone}
                onChange={(e) => setNewOrderForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">هاتف إضافي</label>
              <Input
                value={newOrderForm.secondaryPhone}
                onChange={(e) =>
                  setNewOrderForm((f) => ({ ...f, secondaryPhone: e.target.value }))
                }
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">الخدمة *</label>
            <Select
              required
              value={newOrderForm.serviceId}
              onChange={(e) =>
                setNewOrderForm((f) => ({ ...f, serviceId: e.target.value }))
              }
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {formatCurrency(s.price)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">موعد الخدمة *</label>
            <Input
              required
              type="datetime-local"
              value={newOrderForm.scheduledAt}
              onChange={(e) =>
                setNewOrderForm((f) => ({ ...f, scheduledAt: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">العنوان بالتفصيل *</label>
            <Textarea
              required
              value={newOrderForm.address}
              onChange={(e) =>
                setNewOrderForm((f) => ({ ...f, address: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">ملاحظات</label>
            <Textarea
              value={newOrderForm.notes}
              onChange={(e) =>
                setNewOrderForm((f) => ({ ...f, notes: e.target.value }))
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "جاري الحفظ..." : "حفظ الطلب"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
