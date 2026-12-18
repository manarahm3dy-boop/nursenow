import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, isNull, ne } from "drizzle-orm";
import { CheckCircle2, Clock, UserCheck, ArrowLeft, ArrowRight } from "lucide-react";
import { db } from "@/db";
import { nurseServices, services } from "@/db/schema";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { WhatsAppFloat } from "@/components/public/WhatsAppFloat";
import { MedicalIcon } from "@/components/MedicalIcon";
import { formatCurrency } from "@/lib/utils";
import { getServerLang } from "@/lib/server-lang";
import { getSiteSettings } from "@/lib/settings";
import { translations } from "@/lib/translations";

export const dynamic = "force-dynamic";

export default async function ServiceDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lang = await getServerLang();
  const t = translations[lang];
  const isAr = lang === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const settings = await getSiteSettings();

  const service = await db.query.services.findFirst({
    where: and(eq(services.id, id), eq(services.isActive, true), isNull(services.deletedAt)),
  });

  if (!service) {
    notFound();
  }

  const assignedNurses = await db.query.nurseServices.findMany({
    where: eq(nurseServices.serviceId, service.id),
    with: {
      nurse: true,
    },
  });

  const activeNurses = assignedNurses
    .map((ns) => ns.nurse)
    .filter((n) => n && n.isActive && !n.deletedAt);

  const related = await db
    .select()
    .from(services)
    .where(
      and(
        eq(services.isActive, true),
        isNull(services.deletedAt),
        ne(services.id, service.id)
      )
    )
    .orderBy(asc(services.sortOrder))
    .limit(3);

  const name = isAr ? service.name : service.nameEn || service.name;
  const desc = isAr ? service.description : service.descriptionEn || service.description;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Main Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF9F0] text-[#2E8B57]">
                  <MedicalIcon name={service.iconName} className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
                    {name}
                  </h1>
                  {service.duration && (
                    <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E8B57]">
                      <Clock className="h-3.5 w-3.5" />
                      {service.duration}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-base leading-relaxed text-[#1F3520]">{desc}</p>

              {Array.isArray(service.details) && service.details.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <h2 className="text-sm font-extrabold text-[#111827]">
                    {isAr ? "ما تشمله الخدمة:" : "What's Included:"}
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {service.details.map((d, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2 rounded-xl bg-[#EEF9F0]/60 px-3.5 py-2.5 text-sm font-medium text-[#1F3520]"
                      >
                        <CheckCircle2 className="h-4 w-4 text-[#2E8B57] shrink-0" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeNurses.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <h2 className="text-sm font-extrabold text-[#111827]">
                    {isAr ? "الممرضون المتاحون لهذه الخدمة:" : "Available Nurses:"}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeNurses.map((n) => (
                      <Link
                        key={n.id}
                        href={`/nurses/${n.id}`}
                        className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 hover:border-[#2E8B57] transition-colors"
                      >
                        {n.photoUrl ? (
                          <img
                            src={n.photoUrl}
                            alt={n.name}
                            className="h-12 w-12 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF9F0] text-[#2E8B57]">
                            <UserCheck className="h-6 w-6" />
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-bold text-[#111827]">
                            {isAr ? n.name : n.nameEn || n.name}
                          </p>
                          <p className="text-xs text-[#2E8B57]">
                            {isAr ? n.specialty : n.specialtyEn || n.specialty}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-5">
              {service.imageUrl && (
                <img
                  src={service.imageUrl}
                  alt={name}
                  className="h-52 w-full rounded-2xl object-cover border border-slate-100"
                />
              )}
              <div className="rounded-2xl bg-[#EEF9F0] border border-[#2E8B57]/20 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#1F3520]">
                    {isAr ? "سعر الخدمة" : "Service Price"}
                  </span>
                  <span className="text-2xl font-black text-[#2E8B57]">
                    {formatCurrency(service.price)}
                  </span>
                </div>
                <Link
                  href={`/order?serviceId=${service.id}`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E8B57] py-3 text-sm font-bold text-white shadow-[0_4px_14px_rgba(46,139,87,0.3)] hover:bg-[#236E44] transition-colors"
                >
                  {t.actions.bookNow}
                  <ArrowIcon className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Related Services */}
          {related.length > 0 && (
            <div className="space-y-5">
              <h2 className="text-xl font-extrabold text-[#111827]">
                {isAr ? "خدمات أخرى قد تهمك" : "Related Services"}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/services/${r.id}`}
                    className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#2E8B57] transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <MedicalIcon name={r.iconName} className="h-5 w-5 text-[#2E8B57]" />
                      <span className="text-sm font-extrabold text-[#2E8B57]">
                        {formatCurrency(r.price)}
                      </span>
                    </div>
                    <p className="font-bold text-[#111827]">
                      {isAr ? r.name : r.nameEn || r.name}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer whatsappNumber={settings.whatsapp_number} />
      <WhatsAppFloat phoneNumber={settings.whatsapp_number} />
    </div>
  );
}
