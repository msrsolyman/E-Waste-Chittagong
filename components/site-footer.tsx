"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { BrandLogo } from "@/components/brand-logo";
import { useTenant } from "@/components/tenant-provider";
import { MapPin, Mail, Phone, ShieldCheck, Lock } from "lucide-react";

export function SiteFooter() {
  const tNav = useTranslations("nav");
  const tFooter = useTranslations("footer");
  const tContact = useTranslations("contact");
  const tenant = useTenant();
  const isMst = tenant.tenantId === "mst";
  const currentYear = new Date().getFullYear();

  const accentText = isMst
    ? "hover:text-lime-700 dark:hover:text-lime-400"
    : "hover:text-emerald-600 dark:hover:text-emerald-400";
  const iconColor = isMst ? "text-lime-700 dark:text-lime-400" : "text-emerald-600";

  return (
    <footer className="relative border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-950 transition-colors overflow-hidden">
      {/* Subtle top tech accent line */}
      <div
        className={`h-[2px] w-full bg-gradient-to-r from-transparent ${
          isMst ? "via-lime-500/60" : "via-emerald-500/40"
        } to-transparent`}
      />

      {/* Subtle cyber grid background */}
      <div className="absolute inset-0 bg-grid-tech mask-radial opacity-30 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Info */}
          <div className="space-y-4">
            <BrandLogo size="md" />
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {tFooter("about")}
            </p>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                isMst
                  ? "bg-lime-500/10 dark:bg-lime-500/15 text-lime-800 dark:text-lime-300 border-lime-500/25"
                  : "bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/20"
              }`}
            >
              <ShieldCheck className={`w-3.5 h-3.5 ${iconColor}`} />
              <span>{tFooter("ethicalBadge")}</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {tFooter("quickLinks")}
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/about" className={`text-slate-600 dark:text-slate-400 ${accentText} transition`}>
                  {tNav("about")}
                </Link>
              </li>
              <li>
                <Link href="/products" className={`text-slate-600 dark:text-slate-400 ${accentText} transition`}>
                  {tNav("products")}
                </Link>
              </li>
              <li>
                <Link href="/services" className={`text-slate-600 dark:text-slate-400 ${accentText} transition`}>
                  {tNav("services")}
                </Link>
              </li>
              <li>
                <Link href="/process" className={`text-slate-600 dark:text-slate-400 ${accentText} transition`}>
                  {tNav("process")}
                </Link>
              </li>
              <li>
                <Link href="/gallery" className={`text-slate-600 dark:text-slate-400 ${accentText} transition`}>
                  {tNav("gallery")}
                </Link>
              </li>
              <li>
                <Link href="/track" className={`text-slate-600 dark:text-slate-400 ${accentText} transition font-medium`}>
                  {tNav("track")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {tNav("contact")}
            </h4>
            <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className={`w-4 h-4 ${iconColor} mt-0.5 shrink-0`} />
                <span>{tenant.streetAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className={`w-4 h-4 ${iconColor} shrink-0`} />
                <a href={`mailto:${tenant.officialEmail}`} className={accentText}>
                  {tenant.officialEmail}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className={`w-4 h-4 ${iconColor} mt-0.5 shrink-0`} />
                <div className="flex flex-col">
                  <a href={`tel:${tenant.phoneRaw}`} className={accentText}>
                    {tenant.phoneDisplay}
                  </a>
                  <a
                    href={tenant.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`text-[11px] font-semibold hover:underline mt-0.5 ${
                      isMst
                        ? "text-lime-700 dark:text-lime-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {tContact("whatsappChat")}
                  </a>
                </div>
              </li>
            </ul>
          </div>

          {/* Commercial & Compliance */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              {tFooter("legal")}
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/privacy" className={`text-slate-600 dark:text-slate-400 ${accentText} transition`}>
                  {tFooter("privacyPolicy")}
                </Link>
              </li>
              <li>
                <Link href="/inquiry" className={`text-slate-600 dark:text-slate-400 ${accentText} transition`}>
                  {tNav("rfq")}
                </Link>
              </li>
              <li className="pt-2">
                <a
                  href="/admin/login"
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                >
                  <Lock className="w-3 h-3" />
                  <span>{tNav("admin")}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>
            © {currentYear} {tenant.brandName}. {tFooter("allRights")}
          </p>
          <p className="text-[11px] text-slate-400">{tFooter("portLogisticsTag")}</p>
        </div>
      </div>
    </footer>
  );
}
