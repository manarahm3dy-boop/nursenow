"use client";

import React from "react";
import Link from "next/link";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useLanguage } from "@/lib/i18n";

export function Footer({ whatsappNumber = "01224274670" }: { whatsappNumber?: string }) {
  const { lang, t } = useLanguage();
  const waIntl = whatsappNumber.startsWith("0")
    ? `2${whatsappNumber}`
    : whatsappNumber;

  return (
    <footer className="border-t border-slate-800 bg-[#1F3520] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo dark />
            <p className="text-sm leading-relaxed text-slate-300">
              {lang === "ar"
                ? "خدمات تمريض منزلي في الإسكندرية، لنقدم لك الرعاية التي تحتاجها بكل اهتمام واحترافية."
                : "Professional home nursing services in Alexandria, delivering clinical care right to your home."}
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold text-white">
              {lang === "ar" ? "روابط سريعة" : "Quick Links"}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-[#7AD085] transition-colors">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-[#7AD085] transition-colors">
                  {t.nav.services}
                </Link>
              </li>
              <li>
                <Link href="/nurses" className="hover:text-[#7AD085] transition-colors">
                  {t.nav.nurses}
                </Link>
              </li>
              <li>
                <Link href="/order" className="hover:text-[#7AD085] transition-colors">
                  {t.nav.book}
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#7AD085] transition-colors">
                  {t.nav.login}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold text-white">
              {lang === "ar" ? "معلومات التواصل" : "Contact Info"}
            </h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#7AD085] shrink-0" />
                <span dir="ltr">{whatsappNumber}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 text-[#7AD085] shrink-0" />
                <a
                  href={`https://wa.me/${waIntl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#7AD085]"
                >
                  {t.actions.whatsappContact}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#7AD085] shrink-0" />
                <span>care@nursenow.eg</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#7AD085] shrink-0" />
                <span>{lang === "ar" ? "الإسكندرية، مصر" : "Alexandria, Egypt"}</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold text-white">
              {lang === "ar" ? "ساعات العمل" : "Working Hours"}
            </h3>
            <div className="rounded-2xl bg-[#172818] p-4 border border-slate-700/70 space-y-2">
              <div className="flex items-center gap-2 text-[#7AD085] font-semibold text-sm">
                <Clock className="h-4 w-4" />
                <span>24/7</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {lang === "ar"
                  ? "نستقبل طلبات الرعاية التمريضية المنزلية في الإسكندرية طوال أيام الأسبوع."
                  : "Accepting home nursing booking requests across Alexandria 7 days a week."}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-700/60 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} Nurse Now.{" "}
            {lang === "ar" ? "جميع الحقوق محفوظة." : "All rights reserved."}
          </p>
          <p>
            {lang === "ar"
              ? "رعاية تمريضية منزلية آمنة وموثوقة"
              : "Safe & Reliable Home Nursing Care"}
          </p>
        </div>
      </div>
    </footer>
  );
}
