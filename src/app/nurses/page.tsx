import React from "react";
import Link from "next/link";
import { and, asc, eq, isNull } from "drizzle-orm";
import { Clock, UserCheck, CheckCircle2 } from "lucide-react";
import { db } from "@/db";
import { nurses } from "@/db/schema";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { WhatsAppFloat } from "@/components/public/WhatsAppFloat";
import { getServerLang } from "@/lib/server-lang";
import { getSiteSettings } from "@/lib/settings";
import { translations } from "@/lib/translations";

export const dynamic = "force-dynamic";

export default async function NursesPage() {
  const lang = await getServerLang();
  const t = translations[lang];
  const isAr = lang === "ar";
  const settings = await getSiteSettings();

  const activeNurses = await db.query.nurses.findMany({
    where: and(eq(nurses.isActive, true), isNull(nurses.deletedAt)),
    orderBy: [asc(nurses.createdAt)],
    with: {
      nurseServices: {
        with: { service: { columns: { id: true, name: true, nameEn: true } } },
      },
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <h1 className="text-3xl font-extrabold text-[#111827] sm:text-4xl">
              {t.sections.nursesTitle}
            </h1>
            <p className="mt-3 text-base text-[#1F3520] max-w-2xl">
              {t.sections.nursesSubtitle}
            </p>
          </div>

          {activeNurses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
              {isAr ? "لا يوجد ممرضون متاحون حاليًا." : "No active nurses available right now."}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {activeNurses.map((nurse) => (
                <div
                  key={nurse.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col"
                >
                  <div className="h-60 w-full bg-[#EEF9F0] overflow-hidden relative">
                    {nurse.photoUrl ? (
                      <img
                        src={nurse.photoUrl}
                        alt={isAr ? nurse.name : nurse.nameEn || nurse.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#2E8B57]">
                        <UserCheck className="h-14 w-14" />
                      </div>
                    )}
                    <span
                      className={`absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-bold ${
                        nurse.isAvailable
                          ? "bg-[#2E8B57] text-white"
                          : "bg-slate-800 text-white"
                      }`}
                    >
                      {nurse.isAvailable
                        ? isAr
                          ? "متاح للحجز"
                          : "Available"
                        : isAr
                        ? "مشغول حاليًا"
                        : "Busy"}
                    </span>
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <h2 className="text-xl font-extrabold text-[#111827]">
                      {isAr ? nurse.name : nurse.nameEn || nurse.name}
                    </h2>
                    <p className="text-xs font-bold text-[#2E8B57] mt-1">
                      {isAr ? nurse.specialty : nurse.specialtyEn || nurse.specialty}
                    </p>
                    <p className="mt-3 text-sm text-[#1F3520] line-clamp-3 flex-1">
                      {isAr ? nurse.description : nurse.descriptionEn || nurse.description}
                    </p>

                    <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#1F3520]">
                      <Clock className="h-4 w-4 text-[#2E8B57]" />
                      <span>{nurse.workingHours}</span>
                    </div>

                    {nurse.nurseServices.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {nurse.nurseServices.slice(0, 3).map((ns) => (
                          <span
                            key={ns.serviceId}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EEF9F0] px-2 py-1 text-[11px] font-semibold text-[#2E8B57]"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {isAr ? ns.service.name : ns.service.nameEn || ns.service.name}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                      <Link
                        href={`/nurses/${nurse.id}`}
                        className="flex-1 rounded-xl border border-slate-200 py-2.5 text-center text-xs font-bold text-[#1F3520] hover:bg-[#EEF9F0] hover:text-[#2E8B57]"
                      >
                        {t.actions.details}
                      </Link>
                      <Link
                        href={`/order?nurseId=${nurse.id}`}
                        className="flex-1 rounded-xl bg-[#2E8B57] py-2.5 text-center text-xs font-bold text-white hover:bg-[#236E44]"
                      >
                        {t.actions.bookNow}
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer whatsappNumber={settings.whatsapp_number} />
      <WhatsAppFloat phoneNumber={settings.whatsapp_number} />
    </div>
  );
}
