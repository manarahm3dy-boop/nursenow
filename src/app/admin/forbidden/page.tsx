import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-xs space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-extrabold text-slate-900">غير مصرح لك بالوصول</h1>
        <p className="text-sm text-slate-600">
          ليس لديك الصلاحية المطلوبة لعرض هذه الصفحة. يرجى التواصل مع مدير النظام إذا
          كنت بحاجة إلى هذه الصلاحية.
        </p>
        <Link
          href="/admin"
          className="inline-flex items-center justify-center rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
        >
          العودة إلى لوحة التحكم
        </Link>
      </div>
    </div>
  );
}
