import React from "react";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { nurses } from "@/db/schema";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { WhatsAppFloat } from "@/components/public/WhatsAppFloat";
import { OrderForm } from "@/components/public/OrderForm";
import { getPublicActiveServices } from "@/lib/orders-service";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { getServerLang } from "@/lib/server-lang";

export const dynamic = "force-dynamic";

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ serviceId?: string; nurseId?: string }>;
}) {
  const sp = await searchParams;
  const lang = await getServerLang();
  const isAr = lang === "ar";
  const settings = await getSiteSettings();
  const user = await getCurrentUser();

  let services: Awaited<ReturnType<typeof getPublicActiveServices>> = [];
  let activeNurses: {
    id: string;
    name: string;
    nameEn: string | null;
    specialty: string;
    specialtyEn: string | null;
    workingHours: string;
  }[] = [];

  try {
    services = await getPublicActiveServices();
    activeNurses = await db
      .select({
        id: nurses.id,
        name: nurses.name,
        nameEn: nurses.nameEn,
        specialty: nurses.specialty,
        specialtyEn: nurses.specialtyEn,
        workingHours: nurses.workingHours,
      })
      .from(nurses)
      .where(and(eq(nurses.isActive, true), isNull(nurses.deletedAt)))
      .orderBy(asc(nurses.createdAt));
  } catch {
    // fallback empty
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-[#111827]">
              {isAr ? "حجز زيارة تمريضية منزلية" : "Book a Home Nursing Visit"}
            </h1>
            <p className="mt-2 text-sm text-[#26364A] max-w-2xl">
              {isAr
                ? "اختر الخدمة والموعد المناسب، وسيتولى فريقنا الطبي في الإسكندرية مراجعة الحجز وتأكيده."
                : "Select your service and preferred time slot. Our Alexandria care team will review and confirm your booking."}
            </p>
          </div>

          <OrderForm
            services={services}
            nurses={activeNurses}
            initialServiceId={sp.serviceId}
            initialNurseId={sp.nurseId}
            walletNumber={settings.orange_cash_wallet || "01224274670"}
            whatsappNumber={settings.whatsapp_number || "01224274670"}
            prefillUser={
              user
                ? {
                    name: user.name,
                    phone: user.phone || "",
                    address: user.address || "",
                  }
                : null
            }
          />
        </div>
      </main>

      <Footer whatsappNumber={settings.whatsapp_number} />
      <WhatsAppFloat phoneNumber={settings.whatsapp_number} />
    </div>
  );
}
