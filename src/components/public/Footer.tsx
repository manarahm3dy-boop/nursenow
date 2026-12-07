import React from "react";
import Link from "next/link";
import { HeartPulse, Phone, Mail, MapPin, Clock } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
                <HeartPulse className="h-6 w-6" />
              </div>
              <div>
                <span className="block text-lg font-bold text-white">nursenow</span>
                <span className="block text-xs text-teal-400">للرعاية الصحية المنزلية</span>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              منصة رائدة في تقديم خدمات التمريض والرعاية الصحية المنزلية على مدار الساعة
              بإشراف نخبة من الممرضين والممارسين الصحيين المرخصين.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold text-white">روابط سريعة</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-teal-400 transition-colors">
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-teal-400 transition-colors">
                  جميع الخدمات والأسعار
                </Link>
              </li>
              <li>
                <Link href="/order" className="hover:text-teal-400 transition-colors">
                  طلب خدمة منزلية
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-teal-400 transition-colors">
                  تسجيل دخول الموظفين
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold text-white">معلومات التواصل</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-teal-400 shrink-0" />
                <span dir="ltr">9200 00000</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-teal-400 shrink-0" />
                <span>care@nursenow.sa</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-teal-400 shrink-0" />
                <span>الرياض — خدمة منزلية تغطي جميع الأحياء</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-bold text-white">ساعات العمل</h3>
            <div className="rounded-xl bg-slate-800/80 p-4 border border-slate-700/70 space-y-2">
              <div className="flex items-center gap-2 text-teal-400 font-semibold text-sm">
                <Clock className="h-4 w-4" />
                <span>متاحون 24/7</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                نستقبل طلبات الرعاية التمريضية المنزلية طوال أيام الأسبوع مع سرعة استجابة فورية.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} منصة nursenow. جميع الحقوق محفوظة.</p>
          <p>رعاية صحية منزلية آمنة وموثوقة</p>
        </div>
      </div>
    </footer>
  );
}
