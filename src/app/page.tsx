import React from "react";
import Link from "next/link";
import { and, asc, eq, isNull } from "drizzle-orm";
import {
  ShieldCheck,
  Clock,
  Stethoscope,
  Award,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  PhoneCall,
  MapPin,
  MessageCircle,
  ClipboardCheck,
  UserCheck,
  HeartHandshake,
  CalendarCheck,
} from "lucide-react";
import { db } from "@/db";
import { nurses, services } from "@/db/schema";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { WhatsAppFloat } from "@/components/public/WhatsAppFloat";
import { MedicalIcon } from "@/components/MedicalIcon";
import { formatCurrency } from "@/lib/utils";
import { getServerLang } from "@/lib/server-lang";
import { getSiteSettings } from "@/lib/settings";
import { translations } from "@/lib/translations";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const lang = await getServerLang();
  const t = translations[lang];
  const isAr = lang === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const settings = await getSiteSettings();
  const whatsappNumber = settings.whatsapp_number || "01224274670";
  const waIntl = whatsappNumber.startsWith("0")
    ? `2${whatsappNumber}`
    : whatsappNumber;

  let activeServices: (typeof services.$inferSelect)[] = [];
  let activeNurses: (typeof nurses.$inferSelect)[] = [];

  try {
    activeServices = await db
      .select()
      .from(services)
      .where(and(eq(services.isActive, true), isNull(services.deletedAt)))
      .orderBy(asc(services.sortOrder), asc(services.createdAt))
      .limit(6);

    activeNurses = await db
      .select()
      .from(nurses)
      .where(and(eq(nurses.isActive, true), isNull(nurses.deletedAt)))
      .orderBy(asc(nurses.createdAt))
      .limit(3);
  } catch {
    // Graceful fallback if DB is temporarily unavailable
  }

  const whyItems = isAr
    ? [
        {
          icon: ShieldCheck,
          title: "طاقم تمريضي مرخص",
          desc: "جميع الممرضين والممرضات حاصلون على تراخيص مزاولة المهنة وخبرة سريرية موثوقة.",
        },
        {
          icon: Clock,
          title: "استجابة سريعة في الإسكندرية",
          desc: "تنسيق فوري للمواعيد والزيارات المنزلية في نفس اليوم وعلى مدار الأسبوع.",
        },
        {
          icon: Stethoscope,
          title: "معايير تعقيم طبية",
          desc: "استخدام أدوات طبية معقمة أحادية الاستخدام وفق بروتوكولات مكافحة العدوى.",
        },
        {
          icon: Award,
          title: "أسعار واضحة وشفافة",
          desc: "تسعير معلن لكل خدمة بالجنيه المصري مع خيارات دفع مرنة عبر Orange Cash.",
        },
      ]
    : [
        {
          icon: ShieldCheck,
          title: "Licensed Nursing Team",
          desc: "All nurses hold active clinical licenses and verified hospital experience.",
        },
        {
          icon: Clock,
          title: "Fast Response in Alexandria",
          desc: "Rapid scheduling for same-day home nursing visits 7 days a week.",
        },
        {
          icon: Stethoscope,
          title: "Strict Clinical Sterilization",
          desc: "Single-use sterile medical supplies following infection control standards.",
        },
        {
          icon: Award,
          title: "Transparent EGP Pricing",
          desc: "Clear upfront pricing in EGP with convenient Orange Cash verification.",
        },
      ];

  const howSteps = isAr
    ? [
        {
          num: "01",
          icon: ClipboardCheck,
          title: "اختر الخدمة",
          desc: "تصفح الخدمات التمريضية واختر الرعاية المناسبة لحالتك.",
        },
        {
          num: "02",
          icon: CalendarCheck,
          title: "حدد الموعد والممرض",
          desc: "اختر الوقت المناسب لك ومنطقة السكن في الإسكندرية.",
        },
        {
          num: "03",
          icon: UserCheck,
          title: "تأكيد الحجز",
          desc: "يتم مراجعة الطلب وتأكيد الموعد وإرسال بيانات الممرض.",
        },
        {
          num: "04",
          icon: HeartHandshake,
          title: "الرعاية في بيتك",
          desc: "يصلك الممرض في الموعد المحدد لتقديم الرعاية بكل اهتمام.",
        },
      ]
    : [
        {
          num: "01",
          icon: ClipboardCheck,
          title: "Select Service",
          desc: "Browse our nursing services and pick the care you need.",
        },
        {
          num: "02",
          icon: CalendarCheck,
          title: "Choose Time & Nurse",
          desc: "Pick an available appointment slot and your area in Alexandria.",
        },
        {
          num: "03",
          icon: UserCheck,
          title: "Booking Confirmation",
          desc: "Our team reviews your booking and confirms nurse assignment.",
        },
        {
          num: "04",
          icon: HeartHandshake,
          title: "Care at Your Home",
          desc: "Your licensed nurse arrives on time to deliver dedicated care.",
        },
      ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#EAF3FF] via-white to-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#087FF5]/25 bg-white px-4 py-1.5 text-xs font-bold text-[#087FF5] shadow-xs">
                <ShieldCheck className="h-4 w-4" />
                {t.hero.badge}
              </div>

              <h1 className="text-3xl font-extrabold leading-tight text-[#111827] sm:text-5xl">
                {t.hero.title}
              </h1>

              <p className="text-base leading-relaxed text-[#26364A] sm:text-lg max-w-xl">
                {t.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/order"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#087FF5] px-6 py-3.5 text-base font-bold text-white shadow-[0_6px_20px_rgba(8,127,245,0.35)] hover:bg-[#0668CC] transition-all"
                >
                  {t.hero.bookBtn}
                  <ArrowIcon className="h-5 w-5" />
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-base font-bold text-[#26364A] hover:bg-[#EAF3FF] hover:border-[#087FF5]/40 transition-all"
                >
                  {t.hero.exploreBtn}
                </Link>
              </div>

              <div className="flex items-center gap-2 pt-3 text-xs sm:text-sm font-semibold text-[#26364A]">
                <CheckCircle2 className="h-4 w-4 text-[#087FF5] shrink-0" />
                <span>{t.hero.trusted}</span>
              </div>
            </div>

            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-[#087FF5]/20 bg-white p-2.5 shadow-[0_20px_50px_rgba(8,127,245,0.14)]">
                <img
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1000&q=80"
                  alt="Nurse Now Home Healthcare"
                  className="h-[340px] w-full rounded-2xl object-cover sm:h-[420px]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Preview */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl font-extrabold text-[#111827] sm:text-3xl">
                {t.sections.servicesTitle}
              </h2>
              <p className="mt-2 text-sm text-[#26364A] max-w-2xl">
                {t.sections.servicesSubtitle}
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#087FF5] hover:underline"
            >
              {t.sections.viewAllServices}
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          {activeServices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-[#EAF3FF]/40 p-10 text-center text-sm text-[#26364A]">
              {isAr
                ? "لا توجد خدمات مفعلة حاليًا."
                : "No active services configured yet."}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {activeServices.map((svc) => {
                const svcName = isAr ? svc.name : svc.nameEn || svc.name;
                const svcDesc = isAr
                  ? svc.shortDescription || svc.description
                  : svc.shortDescriptionEn || svc.descriptionEn || svc.description;

                return (
                  <div
                    key={svc.id}
                    className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs hover:border-[#087FF5]/50 hover:shadow-[0_10px_30px_rgba(8,127,245,0.08)] transition-all"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF3FF] text-[#087FF5]">
                        <MedicalIcon name={svc.iconName} className="h-6 w-6" />
                      </div>
                      <span className="text-lg font-extrabold text-[#087FF5]">
                        {formatCurrency(svc.price)}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-[#111827]">{svcName}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-[#26364A] flex-1">
                      {svcDesc}
                    </p>

                    <div className="mt-5 flex items-center gap-2 pt-4 border-t border-slate-100">
                      <Link
                        href={`/services/${svc.id}`}
                        className="flex-1 rounded-xl border border-slate-200 bg-white py-2 text-center text-xs font-bold text-[#26364A] hover:bg-[#EAF3FF] hover:text-[#087FF5] transition-colors"
                      >
                        {t.actions.details}
                      </Link>
                      <Link
                        href={`/order?serviceId=${svc.id}`}
                        className="flex-1 rounded-xl bg-[#087FF5] py-2 text-center text-xs font-bold text-white hover:bg-[#0668CC] transition-colors"
                      >
                        {t.actions.bookNow}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Why Choose Nurse Now */}
      <section className="py-16 sm:py-20 bg-[#EAF3FF]/50 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl font-extrabold text-[#111827] sm:text-3xl">
              {t.sections.whyTitle}
            </h2>
            <p className="mt-2 text-sm text-[#26364A]">{t.sections.whySubtitle}</p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {whyItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF3FF] text-[#087FF5]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#111827]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#26364A]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl font-extrabold text-[#111827] sm:text-3xl">
              {t.sections.howTitle}
            </h2>
            <p className="mt-2 text-sm text-[#26364A]">{t.sections.howSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {howSteps.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.num}
                  className="relative rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                >
                  <span className="absolute top-4 left-4 text-3xl font-black text-[#EAF3FF]">
                    {s.num}
                  </span>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#087FF5] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#111827]">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#26364A]">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Nurses Preview */}
      {activeNurses.length > 0 && (
        <section className="py-16 sm:py-20 bg-[#EAF3FF]/40 border-t border-slate-200/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="text-2xl font-extrabold text-[#111827] sm:text-3xl">
                  {t.sections.nursesTitle}
                </h2>
                <p className="mt-2 text-sm text-[#26364A]">{t.sections.nursesSubtitle}</p>
              </div>
              <Link
                href="/nurses"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#087FF5] hover:underline"
              >
                {t.nav.nurses}
                <ArrowIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {activeNurses.map((nurse) => (
                <div
                  key={nurse.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col"
                >
                  <div className="h-56 w-full bg-[#EAF3FF] overflow-hidden">
                    {nurse.photoUrl ? (
                      <img
                        src={nurse.photoUrl}
                        alt={isAr ? nurse.name : nurse.nameEn || nurse.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#087FF5]">
                        <UserCheck className="h-14 w-14" />
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="text-lg font-bold text-[#111827]">
                      {isAr ? nurse.name : nurse.nameEn || nurse.name}
                    </h3>
                    <p className="text-xs font-bold text-[#087FF5] mt-1">
                      {isAr ? nurse.specialty : nurse.specialtyEn || nurse.specialty}
                    </p>
                    <p className="text-xs text-[#26364A] mt-2 line-clamp-2 flex-1">
                      {isAr ? nurse.description : nurse.descriptionEn || nurse.description}
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <Link
                        href={`/nurses/${nurse.id}`}
                        className="text-xs font-bold text-[#26364A] hover:text-[#087FF5]"
                      >
                        {t.actions.details}
                      </Link>
                      <Link
                        href={`/order?nurseId=${nurse.id}`}
                        className="rounded-xl bg-[#087FF5] px-4 py-2 text-xs font-bold text-white hover:bg-[#0668CC]"
                      >
                        {t.actions.bookNow}
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Contact & WhatsApp Section */}
      <section className="py-16 bg-[#26364A] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                {t.sections.contactTitle}
              </h2>
              <p className="text-slate-300 text-sm sm:text-base max-w-xl">
                {t.sections.contactSubtitle}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={`https://wa.me/${waIntl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#087FF5] px-6 py-3 text-sm font-bold text-white hover:bg-[#0668CC] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  {t.actions.whatsappContact}
                </a>
                <Link
                  href="/order"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#111827] hover:bg-[#EAF3FF] transition-colors"
                >
                  {t.hero.bookBtn}
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#1D2A3A] p-5 border border-slate-700">
                <PhoneCall className="h-5 w-5 text-[#36B6FF] mb-2" />
                <p className="text-xs text-slate-400">
                  {isAr ? "الهاتف / واتساب / Orange Cash" : "Phone / WhatsApp / Orange Cash"}
                </p>
                <p className="font-bold text-base mt-1" dir="ltr">
                  {whatsappNumber}
                </p>
              </div>
              <div className="rounded-2xl bg-[#1D2A3A] p-5 border border-slate-700">
                <MapPin className="h-5 w-5 text-[#36B6FF] mb-2" />
                <p className="text-xs text-slate-400">
                  {isAr ? "نطاق الخدمة" : "Coverage Area"}
                </p>
                <p className="font-bold text-base mt-1">
                  {isAr ? "الإسكندرية، مصر" : "Alexandria, Egypt"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer whatsappNumber={whatsappNumber} />
      <WhatsAppFloat phoneNumber={whatsappNumber} />
    </div>
  );
}
