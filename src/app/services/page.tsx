import React from "react";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { WhatsAppFloat } from "@/components/public/WhatsAppFloat";
import { ServicesCatalog } from "@/components/public/ServicesCatalog";
import { getPublicActiveServices } from "@/lib/orders-service";
import { getServerLang } from "@/lib/server-lang";
import { getSiteSettings } from "@/lib/settings";
import { translations } from "@/lib/translations";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const lang = await getServerLang();
  const t = translations[lang];
  const settings = await getSiteSettings();
  let activeServices: Awaited<ReturnType<typeof getPublicActiveServices>> = [];
  try {
    activeServices = await getPublicActiveServices();
  } catch {
    activeServices = [];
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <h1 className="text-3xl font-extrabold text-[#111827] sm:text-4xl">
              {t.sections.servicesTitle}
            </h1>
            <p className="mt-3 text-base text-[#1F3520] max-w-2xl">
              {t.sections.servicesSubtitle}
            </p>
          </div>

          <ServicesCatalog services={activeServices} />
        </div>
      </main>

      <Footer whatsappNumber={settings.whatsapp_number} />
      <WhatsAppFloat phoneNumber={settings.whatsapp_number} />
    </div>
  );
}
