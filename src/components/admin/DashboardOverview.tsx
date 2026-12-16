"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  UserCheck,
  Wallet,
  Sparkles,
  Loader2,
  CalendarDays,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDateAr } from "@/lib/utils";
import { ORDER_STATUS_META } from "@/lib/permissions-constants";
import { useLanguage } from "@/lib/i18n";

interface StatsResponse {
  kpis: {
    totalOrders: number;
    newOrders: number;
    confirmedOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalNurses: number;
    totalCustomers: number;
    activeServices: number;
    totalRevenue: number;
    pendingPaymentsCount: number;
    pendingPaymentsAmount: number;
  };
  charts: {
    last7Days: { date: string; label: string; count: number; revenue: number }[];
    last30Days: { date: string; label: string; count: number; revenue: number }[];
    topServices: { name: string; count: number }[];
    statusDistribution: { status: string; count: number }[];
  };
  recentBookings: {
    id: string;
    orderNumber: string;
    patientName: string;
    serviceNameSnapshot: string;
    priceSnapshot: string;
    status: keyof typeof ORDER_STATUS_META;
    scheduledAt: string;
  }[];
  upcomingCalendar: {
    id: string;
    orderNumber: string;
    patientName: string;
    serviceNameSnapshot: string;
    scheduledAt: string;
    status: keyof typeof ORDER_STATUS_META;
  }[];
}

const PIE_COLORS = ["#087FF5", "#f59e0b", "#36B6FF", "#26364A", "#1d4ed8", "#111827", "#e11d48"];

export function DashboardOverview() {
  const { lang } = useLanguage();
  const isAr = lang === "ar";

  const [range, setRange] = useState<"7d" | "30d" | "90d" | "all">("30d");
  const [data, setData] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (selectedRange: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/stats?range=${selectedRange}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "تعذر تحميل الإحصائيات");
        return;
      }
      setData(json);
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats(range);
  }, [range, fetchStats]);

  const kpiCards = data
    ? [
        { title: isAr ? "إجمالي الحجوزات" : "Total Bookings", value: data.kpis.totalOrders, icon: ClipboardList },
        { title: isAr ? "الحجوزات الجديدة" : "New Bookings", value: data.kpis.newOrders, icon: Sparkles },
        { title: isAr ? "الحجوزات المؤكدة" : "Confirmed Bookings", value: data.kpis.confirmedOrders, icon: CheckCircle2 },
        { title: isAr ? "الحجوزات المكتملة" : "Completed Bookings", value: data.kpis.completedOrders, icon: CheckCircle2 },
        { title: isAr ? "الحجوزات الملغاة" : "Cancelled Bookings", value: data.kpis.cancelledOrders, icon: XCircle },
        { title: isAr ? "إجمالي الممرضين" : "Total Nurses", value: data.kpis.totalNurses, icon: UserCheck },
        { title: isAr ? "إجمالي العملاء" : "Total Customers", value: data.kpis.totalCustomers, icon: Users },
        { title: isAr ? "إجمالي الإيرادات (المؤكدة)" : "Total Verified Revenue", value: formatCurrency(data.kpis.totalRevenue), icon: Wallet },
        { title: isAr ? "مدفوعات قيد الانتظار" : "Pending Payments", value: `${data.kpis.pendingPaymentsCount} (${formatCurrency(data.kpis.pendingPaymentsAmount)})`, icon: Clock },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#111827]">
            {isAr ? "لوحة التحكم والإحصائيات" : "Dashboard Overview"}
          </h1>
          <p className="text-sm text-[#26364A] mt-1">
            {isAr
              ? "بيانات حية ومحدثة من قاعدة البيانات للحجوزات والممرضين والإيرادات"
              : "Real-time database metrics for bookings, nurses, customers, and verified revenue"}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {[
            { id: "7d", label: isAr ? "7 أيام" : "7D" },
            { id: "30d", label: isAr ? "30 يومًا" : "30D" },
            { id: "90d", label: isAr ? "90 يومًا" : "90D" },
            { id: "all", label: isAr ? "الكل" : "All" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id as typeof range)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                range === opt.id
                  ? "bg-[#087FF5] text-white"
                  : "text-[#26364A] hover:bg-[#EAF3FF]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#087FF5] px-4 py-2 text-xs font-bold text-white hover:bg-[#0668CC]"
        >
          <Plus className="h-4 w-4" />
          {isAr ? "إدارة الحجوزات" : "Manage Bookings"}
        </Link>
        <Link
          href="/admin/payments"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#26364A] px-4 py-2 text-xs font-bold text-white hover:bg-[#111827]"
        >
          <Wallet className="h-4 w-4 text-[#36B6FF]" />
          {isAr ? "مراجعة مدفوعات Orange Cash" : "Verify Orange Cash"}
        </Link>
        <Link
          href="/admin/nurses"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#26364A] hover:bg-[#EAF3FF]"
        >
          <UserCheck className="h-4 w-4 text-[#087FF5]" />
          {isAr ? "إدارة الممرضين" : "Manage Nurses"}
        </Link>
        <Link
          href="/admin/calendar"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#26364A] hover:bg-[#EAF3FF]"
        >
          <CalendarDays className="h-4 w-4 text-[#087FF5]" />
          {isAr ? "تقويم المواعيد" : "Booking Calendar"}
        </Link>
      </div>

      {loading && !data ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#087FF5]" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-700">
          {error}
        </div>
      ) : (
        data && (
          <>
            {/* KPI Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {kpiCards.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title}>
                    <CardContent className="p-5 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-[#26364A]">{card.title}</p>
                        <p className="mt-1.5 text-xl font-extrabold text-[#111827]">
                          {card.value}
                        </p>
                      </div>
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF3FF] text-[#087FF5]">
                        <Icon className="h-6 w-6" />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {isAr ? "نظرة عامة على الحجوزات" : "Booking Overview"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.charts.last7Days}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        name={isAr ? "الحجوزات" : "Bookings"}
                        fill="#087FF5"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {isAr ? "الإيرادات المؤكدة (ج.م)" : "Revenue Overview (EGP)"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.charts.last30Days}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name={isAr ? "الإيرادات" : "Revenue"}
                        stroke="#087FF5"
                        fill="#EAF3FF"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {isAr ? "توزيع حالات الحجوزات" : "Booking Status Chart"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-64 flex items-center gap-3">
                  <div className="h-48 w-1/2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.charts.statusDistribution.filter((s) => s.count > 0)}
                          dataKey="count"
                          nameKey="status"
                          innerRadius={38}
                          outerRadius={68}
                        >
                          {data.charts.statusDistribution
                            .filter((s) => s.count > 0)
                            .map((entry, idx) => (
                              <Cell
                                key={entry.status}
                                fill={PIE_COLORS[idx % PIE_COLORS.length]}
                              />
                            ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-1.5 text-xs">
                    {data.charts.statusDistribution.map((item, idx) => {
                      const meta =
                        ORDER_STATUS_META[item.status as keyof typeof ORDER_STATUS_META];
                      return (
                        <div key={item.status} className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-[#26364A]">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                            />
                            {isAr ? meta?.labelAr : meta?.labelEn}
                          </span>
                          <span className="font-bold text-[#111827]">{item.count}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Bookings + Upcoming Calendar */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">
                    {isAr ? "أحدث الحجوزات" : "Recent Bookings"}
                  </CardTitle>
                  <Link
                    href="/admin/orders"
                    className="text-xs font-bold text-[#087FF5] hover:underline"
                  >
                    {isAr ? "عرض الكل" : "View All"}
                  </Link>
                </CardHeader>
                <CardContent>
                  {data.recentBookings.length === 0 ? (
                    <p className="text-sm text-slate-400 py-6 text-center">
                      {isAr ? "لا توجد حجوزات حتى الآن" : "No bookings yet"}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="border-b border-slate-100 text-slate-500">
                          <tr>
                            <th className="py-2 text-right">#</th>
                            <th className="py-2 text-right">{isAr ? "العميل" : "Customer"}</th>
                            <th className="py-2 text-right">{isAr ? "الخدمة" : "Service"}</th>
                            <th className="py-2 text-right">{isAr ? "السعر" : "Price"}</th>
                            <th className="py-2 text-right">{isAr ? "الحالة" : "Status"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.recentBookings.map((b) => {
                            const meta = ORDER_STATUS_META[b.status];
                            return (
                              <tr key={b.id}>
                                <td className="py-2.5 font-bold text-[#087FF5]" dir="ltr">
                                  {b.orderNumber}
                                </td>
                                <td className="py-2.5 font-semibold text-[#111827]">
                                  {b.patientName}
                                </td>
                                <td className="py-2.5 text-[#26364A]">
                                  {b.serviceNameSnapshot}
                                </td>
                                <td className="py-2.5 font-bold text-[#111827]">
                                  {formatCurrency(b.priceSnapshot)}
                                </td>
                                <td className="py-2.5">
                                  <Badge className={meta.badgeBg}>
                                    {isAr ? meta.labelAr : meta.labelEn}
                                  </Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">
                    {isAr ? "المواعيد القادمة" : "Upcoming Calendar"}
                  </CardTitle>
                  <Link
                    href="/admin/calendar"
                    className="text-xs font-bold text-[#087FF5] hover:underline"
                  >
                    {isAr ? "التقويم" : "Calendar"}
                  </Link>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.upcomingCalendar.length === 0 ? (
                    <p className="text-sm text-slate-400 py-6 text-center">
                      {isAr ? "لا توجد مواعيد قادمة" : "No upcoming appointments"}
                    </p>
                  ) : (
                    data.upcomingCalendar.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-100 bg-[#EAF3FF]/50 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#087FF5]" dir="ltr">
                            {item.orderNumber}
                          </span>
                          <span className="text-[#26364A]">
                            {formatDateAr(item.scheduledAt)}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#111827]">
                          {item.patientName} — {item.serviceNameSnapshot}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )
      )}
    </div>
  );
}
