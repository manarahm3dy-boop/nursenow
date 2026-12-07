import React from "react";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { OrderForm } from "@/components/public/OrderForm";
import { getPublicActiveServices } from "@/lib/orders-service";

export const dynamic = "force-dynamic";

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ serviceId?: string }>;
}) {
  const sp = await searchParams;
  const services = await getPublicActiveServices();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-right">
            <span className="text-sm font-bold text-teal-600">حجز موعد منزلي</span>
            <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
              طلب خدمة تمريضية منزلية
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              املأ النموذج التالي وسيتولى فريقنا الطبي تنسيق الزيارة المنزلية في الموعد
              المحدد.
            </p>
          </div>

          <OrderForm services={services} initialServiceId={sp.serviceId} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
