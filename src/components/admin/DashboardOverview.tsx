"use client";

import React, { useCallback, useEffect, useState } from "react";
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
  Stethoscope,
  Wallet,
  Sparkles,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { ORDER_STATUS_META } from "@/lib/permissions-constants";

interface StatsResponse {
  kpis: {
    totalOrders: number;
    newOrders: number;
    inProgressOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalPatients: number;
    activeServices: number;
    totalValue: number;
  };
  charts: {
    last7Days: { date: string; label: string; count: number; value: number }[];
    last30Days: { date: string; label: string; count: number; value: number }[];
    topServices: { name: string; count: number; revenue: number }[];
    statusDistribution: { status: string; count: number }[];
  };
}

const PIE_COLORS = ["#0284c7", "#d97706", "#4f46e5", "#0d9488", "#2563eb", "#059669", "#e11d48"];

export function DashboardOverview() {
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
        {
          title: "إجمالي الطلبات",
          value: data.kpis.totalOrders,
          icon: ClipboardList,
          color: "bg-sky-50 text-sky-600",
        },
        {
          title: "الطلبات الجديدة",
          value: data.kpis.newOrders,
          icon: Sparkles,
          color: "bg-teal-50 text-teal-600",
        },
        {
          title: "قيد التنفيذ والمتابعة",
          value: data.kpis.inProgressOrders,
          icon: Clock,
          color: "bg-amber-50 text-amber-600",
        },
        {
          title: "الطلبات المكتملة",
          value: data.kpis.completedOrders,
          icon: CheckCircle2,
          color: "bg-emerald-50 text-emerald-600",
        },
        {
          title: "الطلبات الملغاة",
          value: data.kpis.cancelledOrders,
          icon: XCircle,
          color: "bg-rose-50 text-rose-600",
        },
        {
          title: "إجمالي المرضى",
          value: data.kpis.totalPatients,
          icon: Users,
          color: "bg-indigo-50 text-indigo-600",
        },
        {
          title: "الخدمات النشطة",
          value: data.kpis.activeServices,
          icon: Stethoscope,
          color: "bg-cyan-50 text-cyan-600",
        },
        {
          title: "إجمالي قيمة الطلبات",
          value: formatCurrency(data.kpis.totalValue),
          icon: Wallet,
          color: "bg-emerald-50 text-emerald-700",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">نظرة عامة على المنصة</h1>
          <p className="text-sm text-slate-500 mt-1">
            متابعة الأداء والطلبات والمرضى والخدمات في الوقت الفعلي
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {[
            { id: "7d", label: "آخر 7 أيام" },
            { id: "30d", label: "آخر 30 يومًا" },
            { id: "90d", label: "آخر 90 يومًا" },
            { id: "all", label: "الكل" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id as typeof range)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                range === opt.id
                  ? "bg-teal-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-700">
          {error}
        </div>
      ) : (
        data && (
          <>
            {/* KPI Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {kpiCards.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title}>
                    <CardContent className="p-5 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-slate-500">{card.title}</p>
                        <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                          {card.value}
                        </p>
                      </div>
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.color}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">الطلبات خلال آخر 7 أيام</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.charts.last7Days}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="عدد الطلبات" fill="#0d9488" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">الطلبات خلال آخر 30 يومًا</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.charts.last30Days}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="عدد الطلبات"
                        stroke="#0284c7"
                        fill="#bae6fd"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">أكثر الخدمات طلبًا</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  {data.charts.topServices.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                      لا توجد طلبات مسجلة في هذه الفترة
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.charts.topServices} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                        <YAxis
                          dataKey="name"
                          type="category"
                          width={140}
                          tick={{ fontSize: 11 }}
                        />
                        <Tooltip />
                        <Bar dataKey="count" name="الطلبات" fill="#0284c7" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">توزيع حالات الطلبات</CardTitle>
                </CardHeader>
                <CardContent className="h-72 flex flex-col sm:flex-row items-center gap-4">
                  <div className="h-56 w-full sm:w-1/2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.charts.statusDistribution.filter((s) => s.count > 0)}
                          dataKey="count"
                          nameKey="status"
                          innerRadius={45}
                          outerRadius={80}
                          paddingAngle={2}
                        >
                          {data.charts.statusDistribution
                            .filter((s) => s.count > 0)
                            .map((entry, index) => (
                              <Cell
                                key={entry.status}
                                fill={PIE_COLORS[index % PIE_COLORS.length]}
                              />
                            ))}
                        </Pie>
                        <Tooltip
                          formatter={(val, name) => [
                            val,
                            ORDER_STATUS_META[name as keyof typeof ORDER_STATUS_META]?.labelAr ||
                              name,
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-2 w-full">
                    {data.charts.statusDistribution.map((item, idx) => {
                      const meta =
                        ORDER_STATUS_META[item.status as keyof typeof ORDER_STATUS_META];
                      return (
                        <div
                          key={item.status}
                          className="flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                            />
                            <span className="font-semibold text-slate-700">
                              {meta?.labelAr || item.status}
                            </span>
                          </div>
                          <span className="font-bold text-slate-900">{item.count}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )
      )}
    </div>
  );
}
