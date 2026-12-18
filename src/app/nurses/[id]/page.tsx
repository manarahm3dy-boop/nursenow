import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { Clock, UserCheck, CheckCircle2, CalendarCheck } from "lucide-react";
import { db } from "@/db";
import { nurses } from "@/db/schema";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { WhatsAppFloat } from "@/components/public/WhatsAppFloat";
import { formatCurrency } from "@/lib/utils";
import { getServerLang } from "@/lib/server-lang";
import { getSiteSettings } from "@/lib/settings";
import { translations } from "@/lib/translations";

export const dynamic = "force-dynamic";

export default async function NurseProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lang = await getServerLang();
  const t = translations[lang];
  const isAr = lang === "ar";
  const settings = await getSiteSettings();

  const nurse = await db.query.nurses.findFirst({
    where: and(eq(nurses.id, id), eq(nurses.isActive, true), isNull(nurses.deletedAt)),
    with: {
      nurseServices: {
        with: { service: true },
      },
    },
  });

  if (!nurse) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-8">
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div className="h-44 w-44 rounded-2xl bg-[#EEF9F0] overflow-hidden shrink-0 border border-slate-200">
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
              </div>

              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      nurse.isAvailable
                        ? "bg-[#EEF9F0] text-[#2E8B57]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {nurse.isAvailable
                      ? isAr
                        ? "متاح للحجز"
                        : "Available for Booking"
                      : isAr
                      ? "مشغول حاليًا"
                      : "Currently Unavailable"}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
                  {isAr ? nurse.name : nurse.nameEn || nurse.name}
                </h1>
                <p className="text-sm font-bold text-[#2E8B57]">
                  {isAr ? nurse.specialty : nurse.specialtyEn || nurse.specialty}
                </p>
                <p className="text-sm leading-relaxed text-[#1F3520]">
                  {isAr ? nurse.description : nurse.descriptionEn || nurse.description}
                </p>

                <div className="flex items-center gap-2 text-xs font-bold text-[#1F3520] pt-1">
                  <Clock className="h-4 w-4 text-[#2E8B57]" />
                  <span>
                    {isAr ? "ساعات العمل:" : "Working Hours:"} {nurse.workingHours}
                  </span>
                </div>
              </div>
            </div>

            {nurse.nurseServices.length > 0 && (
              <div className="border-t border-slate-100 pt-6 space-y-4">
                <h2 className="text-base font-extrabold text-[#111827]">
                  {isAr ? "الخدمات المقدمة:" : "Services Provided:"}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {nurse.nurseServices.map((ns) => (
                    <div
                      key={ns.serviceId}
                      className="flex items-center justify-between rounded-2xl border border-slate-200 p-4"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#2E8B57]" />
                        <span className="text-sm font-bold text-[#111827]">
                          {isAr ? ns.service.name : ns.service.nameEn || ns.service.name}
                        </span>
                      </div>
                      <span className="text-sm font-extrabold text-[#2E8B57]">
                        {formatCurrency(ns.service.price)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-slate-100 pt-6 flex justify-end">
              <Link
                href={`/order?nurseId=${nurse.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2E8B57] px-6 py-3 text-sm font-bold text-white shadow-[0_4px_14px_rgba(46,139,87,0.3)] hover:bg-[#236E44]"
              >
                <CalendarCheck className="h-4 w-4" />
                {t.actions.bookNow}
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer whatsappNumber={settings.whatsapp_number} />
      <WhatsAppFloat phoneNumber={settings.whatsapp_number} />
    </div>
  );
}
