import React from "react";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { WhatsAppFloat } from "@/components/public/WhatsAppFloat";
import { CustomerProfile } from "@/components/public/CustomerProfile";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const settings = await getSiteSettings();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <CustomerProfile
            walletNumber={settings.orange_cash_wallet || "01224274670"}
            whatsappNumber={settings.whatsapp_number || "01224274670"}
          />
        </div>
      </main>
      <Footer whatsappNumber={settings.whatsapp_number} />
      <WhatsAppFloat phoneNumber={settings.whatsapp_number} />
    </div>
  );
}
