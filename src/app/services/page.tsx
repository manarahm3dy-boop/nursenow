import React from "react";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { ServicesCatalog } from "@/components/public/ServicesCatalog";
import { getPublicActiveServices } from "@/lib/orders-service";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const activeServices = await getPublicActiveServices();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-right">
            <span className="text-sm font-bold text-teal-600">الخدمات والأسعار</span>
            <h1 className="mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">
              خدمات التمريض والرعاية المنزلية
            </h1>
            <p className="mt-3 text-base text-slate-600 max-w-2xl">
              اختر الخدمة الطبية المناسبة لاحتياجك. جميع الأسعار واضحة ومحدثة مباشرة، مع
              إمكانية حجز موعد الزيارة المنزلية فورًا.
            </p>
          </div>

          <ServicesCatalog services={activeServices} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
