import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { hasPermission, requireAuth } from "@/lib/auth";
import { DashboardOverview } from "@/components/admin/DashboardOverview";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await requireAuth();

  if (!hasPermission(user, "stats.view")) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              مرحبًا بك، {user.name}
            </h1>
            <p className="text-sm text-slate-500">
              استخدم القائمة الجانبية للوصول إلى الأقسام المصرح لك بها.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          {hasPermission(user, "orders.view") && (
            <Link
              href="/admin/orders"
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white"
            >
              إدارة الطلبات
            </Link>
          )}
          {hasPermission(user, "patients.view") && (
            <Link
              href="/admin/patients"
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white"
            >
              سجل المرضى
            </Link>
          )}
        </div>
      </div>
    );
  }

  return <DashboardOverview />;
}
