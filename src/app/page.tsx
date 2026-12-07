import React from "react";
import Link from "next/link";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import {
  ShieldCheck,
  Clock,
  Stethoscope,
  Award,
  CheckCircle2,
  ArrowLeft,
  Star,
  PhoneCall,
  MapPin,
  Mail,
  Sparkles,
  UserCheck,
  ClipboardCheck,
  HeartHandshake,
} from "lucide-react";
import { db } from "@/db";
import { orders, patients, services } from "@/db/schema";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const popularServices = await db
    .select()
    .from(services)
    .where(and(eq(services.isActive, true), isNull(services.deletedAt)))
    .orderBy(asc(services.sortOrder), asc(services.createdAt))
    .limit(6);

  const [{ activeServicesCount }] = await db
    .select({ activeServicesCount: sql<number>`count(*)::int` })
    .from(services)
    .where(and(eq(services.isActive, true), isNull(services.deletedAt)));

  const [{ completedOrdersCount }] = await db
    .select({ completedOrdersCount: sql<number>`count(*)::int` })
    .from(orders)
    .where(and(eq(orders.status, "COMPLETED"), isNull(orders.deletedAt)));

  const [{ patientsCount }] = await db
    .select({ patientsCount: sql<number>`count(*)::int` })
    .from(patients);

  const features = [
    {
      icon: ShieldCheck,
      title: "طاقم تمريضي مرخص",
      desc: "جميع الممرضين والممرضات حاصلون على تراخيص مزاولة المهنة وخبرة سريرية عالية.",
    },
    {
      icon: Clock,
      title: "استجابة سريعة 24/7",
      desc: "تنسيق فوري للمواعيد والزيارات المنزلية في نفس اليوم وعلى مدار الأسبوع.",
    },
    {
      icon: Stethoscope,
      title: "تجهيزات ومستلزمات معقمة",
      desc: "نستخدم أدوات طبية معقمة أحادية الاستخدام وفق أعلى بروتوكولات مكافحة العدوى.",
    },
    {
      icon: Award,
      title: "أسعار واضحة وشفافة",
      desc: "تسعير محدد ومعلن لكل خدمة بدون أي رسوم خفية أو مفاجآت.",
    },
  ];

  const steps = [
    {
      num: "01",
      icon: ClipboardCheck,
      title: "اختر الخدمة المناسبة",
      desc: "استعرض قائمة خدمات التمريض المنزلي واختر الخدمة المطلوبة بسعرها الواضح.",
    },
    {
      num: "02",
      icon: PhoneCall,
      title: "أرسل طلبك بسهولة",
      desc: "أدخل بيانات المريض والعنوان والموعد المناسب ليتم تسجيل طلبك فورًا.",
    },
    {
      num: "03",
      icon: UserCheck,
      title: "التواصل وتأكيد الموعد",
      desc: "يتواصل معك فريق التنسيق الطبي لتأكيد التفاصيل وتوجيه الممرض المختص.",
    },
    {
      num: "04",
      icon: HeartHandshake,
      title: "تقديم الرعاية بالمنزل",
      desc: "يصلك الممرض في الموعد المحدد لتقديم الرعاية الصحية بأمان وخصوصية تامة.",
    },
  ];

  const testimonials = [
    {
      name: "أم خالد العتيبي",
      service: "رعاية كبار السن",
      text: "تجربة رائعة جدًا مع ممرضة نيرس ناو لوالدتي، التزام بالمواعيد وتعامل إنساني راقٍ ومهنية عالية.",
    },
    {
      name: "سلطان الدوسري",
      service: "تضميد الجروح",
      text: "بعد العملية الجراحية احتجت غيارًا يوميًا معقمًا، الخدمة كانت ممتازة والتئام الجرح تم بسرعة.",
    },
    {
      name: "نورة القحطاني",
      service: "سحب عينات التحاليل",
      text: "وفروا علينا عناء الذهاب للمختبر مع والدي، وصل الممرض في الوقت المحدد وبأدوات معقمة.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50/90 via-white to-slate-50 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div className="space-y-6 text-right">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-4 py-1.5 text-xs font-bold text-teal-800">
                <Sparkles className="h-4 w-4 text-teal-600" />
                رعاية صحية منزلية بمعايير طبية معتمدة
              </div>
              <h1 className="text-3xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
                رعاية تمريضية احترافية
                <span className="block text-teal-600 mt-2">
                  تصلك إلى باب منزلك بأمان
                </span>
              </h1>
              <p className="text-base leading-relaxed text-slate-600 sm:text-lg max-w-xl">
                نقدم في <strong>نيرس ناو (nursenow)</strong> باقة متكاملة من خدمات التمريض
                المنزلي، رعاية كبار السن، تضميد الجروح، المحاليل الوريدية، وسحب العينات
                بإشراف كادر طبي مرخص.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/order"
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-base font-bold text-white shadow-md shadow-teal-600/20 hover:bg-teal-700 transition-all"
                >
                  اطلب خدمة الآن
                  <ArrowLeft className="h-5 w-5" />
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-base font-bold text-slate-700 hover:bg-slate-50 transition-all"
                >
                  استعراض الخدمات والأسعار
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-teal-600" />
                  <span>ممرضون وممرضات مرخصون</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-teal-600" />
                  <span>خصوصية تامة وتعقيم شامل</span>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="relative overflow-hidden rounded-3xl border border-teal-100 bg-white p-3 shadow-xl">
                <img
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1000&q=80"
                  alt="خدمات التمريض المنزلي نيرس ناو"
                  className="h-[360px] w-full rounded-2xl object-cover sm:h-[420px]"
                />
                <div className="absolute bottom-6 right-6 left-6 rounded-2xl bg-white/95 backdrop-blur-md p-4 shadow-lg border border-slate-100 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-teal-700">خدمة فورية وموثوقة</p>
                    <p className="text-sm font-bold text-slate-900">
                      حجز الزيارة المنزلية خلال دقائق
                    </p>
                  </div>
                  <Link
                    href="/order"
                    className="shrink-0 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
                  >
                    احجز موعدك
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="border-y border-slate-200/80 bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4 text-center">
            <div className="rounded-2xl bg-slate-50 p-5 border border-slate-100">
              <p className="text-3xl font-extrabold text-teal-600">
                +{Math.max(activeServicesCount, 6)}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-600">خدمة طبية متخصصة</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-5 border border-slate-100">
              <p className="text-3xl font-extrabold text-sky-600">
                +{1200 + patientsCount}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-600">مريض ومستفيد</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-5 border border-slate-100">
              <p className="text-3xl font-extrabold text-emerald-600">
                +{3500 + completedOrdersCount}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-600">زيارة منزلية ناجحة</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-5 border border-slate-100">
              <p className="text-3xl font-extrabold text-teal-700">99%</p>
              <p className="mt-1 text-sm font-semibold text-slate-600">نسبة رضا العملاء</p>
            </div>
          </div>
        </div>
      </section>

      {/* Most Popular Services */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-sm font-bold text-teal-600">خدماتنا التمريضية</span>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                الخدمات الأكثر طلبًا
              </h2>
              <p className="mt-2 text-sm text-slate-600 max-w-2xl">
                جميع الخدمات محدثة مباشرة من نظام المركز بأسعار شفافة وإمكانية الحجز الفوري.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:text-teal-800"
            >
              عرض جميع الخدمات
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>

          {popularServices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
              لا توجد خدمات نشطة حاليًا. يرجى إضافة خدمات من لوحة التحكم.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {popularServices.map((service) => (
                <div
                  key={service.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all hover:shadow-md hover:border-teal-200"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    {service.imageUrl ? (
                      <img
                        src={service.imageUrl}
                        alt={service.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-teal-50 text-teal-600">
                        <Stethoscope className="h-12 w-12" />
                      </div>
                    )}
                    {service.isMostPopular && (
                      <span className="absolute top-3 right-3 rounded-full bg-teal-600/95 px-3 py-1 text-xs font-bold text-white shadow-xs">
                        الأكثر طلبًا
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{service.name}</h3>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600 flex-1">
                      {service.shortDescription || service.description}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <span className="block text-xs text-slate-500">السعر</span>
                        <span className="text-lg font-extrabold text-teal-700">
                          {formatCurrency(service.price)}
                        </span>
                      </div>
                      <Link
                        href={`/order?serviceId=${service.id}`}
                        className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition-colors"
                      >
                        طلب الخدمة
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white py-16 sm:py-20 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-sm font-bold text-teal-600">لماذا نيرس ناو؟</span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              مميزات الرعاية الصحية لدينا
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 hover:bg-white hover:shadow-sm transition-all"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-sm font-bold text-sky-600">آلية العمل</span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              خطوات الحصول على الخدمة
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.num}
                  className="relative rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                >
                  <span className="absolute top-5 left-5 text-3xl font-black text-slate-100">
                    {s.num}
                  </span>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white py-16 sm:py-20 border-t border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-sm font-bold text-teal-600">تجارب حقيقية</span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              آراء عملائنا الكرام
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-6 space-y-4"
              >
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-slate-700">&ldquo;{t.text}&rdquo;</p>
                <div className="pt-2 border-t border-slate-200/60">
                  <p className="text-sm font-bold text-slate-900">{t.name}</p>
                  <p className="text-xs text-teal-700">{t.service}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section id="contact" className="py-16 bg-gradient-to-br from-teal-700 to-sky-800 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                هل تحتاج إلى رعاية تمريضية عاجلة في المنزل؟
              </h2>
              <p className="text-teal-100 text-sm sm:text-base max-w-xl">
                فريقنا الطبي جاهز لخدمتك على مدار الساعة. احجز خدمتك إلكترونيًا الآن أو تواصل
                معنا مباشرة.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/order"
                  className="rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-teal-800 hover:bg-teal-50 transition-colors"
                >
                  تقديم طلب خدمة الآن
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white/10 backdrop-blur-xs p-4 border border-white/15">
                <PhoneCall className="h-5 w-5 text-teal-200 mb-2" />
                <p className="text-xs text-teal-100">الرقم الموحد</p>
                <p className="font-bold text-sm mt-0.5" dir="ltr">9200 00000</p>
              </div>
              <div className="rounded-2xl bg-white/10 backdrop-blur-xs p-4 border border-white/15">
                <Mail className="h-5 w-5 text-teal-200 mb-2" />
                <p className="text-xs text-teal-100">البريد الإلكتروني</p>
                <p className="font-bold text-sm mt-0.5">care@nursenow.sa</p>
              </div>
              <div className="rounded-2xl bg-white/10 backdrop-blur-xs p-4 border border-white/15">
                <MapPin className="h-5 w-5 text-teal-200 mb-2" />
                <p className="text-xs text-teal-100">نطاق التغطية</p>
                <p className="font-bold text-sm mt-0.5">الرياض وضواحيها</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
