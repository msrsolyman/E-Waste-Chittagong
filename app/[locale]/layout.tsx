import { notFound } from "next/navigation";
import { getMessages, setRequestLocale, getTranslations } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import { routing, Locale } from "@/i18n/routing";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { MetaPixel } from "@/components/meta-pixel";
import { getTenantProfile } from "@/lib/tenant-server";
import { buildPageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "brand" });
  const tHero = await getTranslations({ locale, namespace: "hero" });
  const profile = await getTenantProfile();

  const baseMeta = await buildPageMetadata({
    locale,
    path: "",
    title: `${profile.brandName} | ${t("tagline")}`,
    description: tHero("subtitle"),
    absoluteTitle: true,
  });

  return {
    ...baseMeta,
    title: {
      default: `${profile.brandName} | ${t("tagline")}`,
      template: `%s | ${profile.brandName}`,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const [messages, profile] = await Promise.all([
    getMessages(),
    getTenantProfile(),
  ]);

  const baseUrl = profile.siteUrl.replace(/\/+$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "RecyclingCenter"],
        "@id": `${baseUrl}/#organization`,
        name: profile.brandName,
        url: baseUrl,
        logo: `${baseUrl}${profile.logoUrl}`,
        image: `${baseUrl}${profile.tenantId === "mst" ? "/brand/mst-og.jpg" : "/images/concepts/circular-hero.jpg"}`,
        description: profile.tagline,
        email: profile.officialEmail,
        telephone: profile.phoneRaw,
        address: {
          "@type": "PostalAddress",
          streetAddress: profile.streetAddress,
          addressLocality: "Chittagong",
          addressRegion: "Chattogram",
          addressCountry: "BD",
        },
        areaServed: "Worldwide",
        openingHours: "Sa-Th 09:00-18:00",
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: profile.brandName,
        publisher: { "@id": `${baseUrl}/#organization` },
        inLanguage: ["en", "bn", "zh-CN", "ja"],
      },
    ],
  };

  return (
    <NextIntlClientProvider messages={messages} locale={locale}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <div className={`flex min-h-screen flex-col w-full max-w-full overflow-x-hidden ${locale === "bn" ? "font-bengali tracking-normal" : "font-sans"}`}>
          <MetaPixel />
          <AnalyticsTracker />
          <SiteHeader />
          <main className="flex-1 w-full max-w-full overflow-x-hidden">{children}</main>
          <SiteFooter />
        </div>
      </ThemeProvider>
    </NextIntlClientProvider>
  );
}
