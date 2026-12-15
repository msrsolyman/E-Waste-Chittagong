import * as React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { prisma } from "@/lib/prisma";
import { getTenantProfile } from "@/lib/tenant-server";
import { buildPageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { ProductCard, ProductCardData } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import { OperationsReel, ReelItem } from "@/components/operations-reel";
import { BulkRateCalculator, PricedLotOption } from "@/components/bulk-rate-calculator";
import { ScrollReveal } from "@/components/scroll-reveal";
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Cpu,
  Layers,
  Ship,
  ArrowUpRight,
  Recycle,
  Video,
  MessageSquare,
} from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const [tBrand, tHero, profile] = await Promise.all([
    getTranslations({ locale, namespace: "brand" }),
    getTranslations({ locale, namespace: "hero" }),
    getTenantProfile(),
  ]);

  return buildPageMetadata({
    locale,
    path: "",
    title: `${profile.brandName} | ${tBrand("tagline")}`,
    description: tHero("subtitle"),
    absoluteTitle: true,
    keywords:
      profile.tenantId === "mst"
        ? [
            "MST E Waste Recycling",
            "E-Waste Recycling Bangladesh",
            "Computer & Laptop Scrap Exporter",
            "PCB Motherboard Scrap Chittagong",
            "Mobile Logic Board & CPU Scrap",
            "B2B Electronic Scrap Export",
          ]
        : [
            "E-Waste Chittagong",
            "Electronics Recycling Bangladesh",
            "Printed Circuit Board Scrap",
            "B2B E-Waste Exporter",
            "Chittagong Port Scrap Metal",
          ],
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const profile = await getTenantProfile();
  const isMst = profile.tenantId === "mst";

  // Fetch featured published products + (for MST) gallery videos & hero banner
  const [products, mstGalleryItems, heroBannerSetting] = await Promise.all([
    prisma.product.findMany({
      where: {
        status: "PUBLISHED",
      },
      take: 3,
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { nameEn: true, nameBn: true, nameZh: true, nameJa: true } },
      },
    }),
    isMst
      ? prisma.galleryItem.findMany({
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    isMst
      ? prisma.companySetting.findUnique({
          where: { key: "hero_banner" },
        })
      : Promise.resolve(null),
  ]);

  let heroBannerUrl = "/images/products/facility-dismantling.jpg";
  if (heroBannerSetting?.value) {
    try {
      const parsed = JSON.parse(heroBannerSetting.value);
      if (parsed.url) heroBannerUrl = parsed.url;
    } catch {}
  }

  const mstReelItems: ReelItem[] = mstGalleryItems
    .filter((g) => /\.(mp4|mov|webm)(\?.*)?$/i.test(g.imageUrl))
    .map((g) => ({
      id: g.id,
      type: "video",
      title: g.titleEn,
      titleBn: g.titleBn || g.titleEn,
      titleZh: g.titleZh || undefined,
      titleJa: g.titleJa || undefined,
      subtitle: g.caption || g.titleEn,
      subtitleBn: g.titleBn || g.caption || g.titleEn,
      mediaUrl: g.imageUrl,
      posterUrl: g.imageUrl.replace(/\.(mp4|mov|webm)(\?.*)?$/i, ".jpg"),
      tag: g.category || "VERIFIED STOCK",
      tagBn: "যাচাইকৃত স্টক",
    }));

  // Map to localized card data
  const localizedProducts: ProductCardData[] = products.map((p) => {
    let title = p.titleEn;
    let shortDesc = p.shortDescEn;
    let categoryName = p.category.nameEn;

    if (locale === "bn") {
      if (p.titleBn) title = p.titleBn;
      if (p.shortDescBn) shortDesc = p.shortDescBn;
      if (p.category.nameBn) categoryName = p.category.nameBn;
    } else if (locale === "zh-CN") {
      if (p.titleZh) title = p.titleZh;
      if (p.shortDescZh) shortDesc = p.shortDescZh;
      if (p.category.nameZh) categoryName = p.category.nameZh;
    } else if (locale === "ja") {
      if (p.titleJa) title = p.titleJa;
      if (p.shortDescJa) shortDesc = p.shortDescJa;
      if (p.category.nameJa) categoryName = p.category.nameJa;
    }

    let imageUrl = "/images/products/pcb-motherboards.jpg";
    try {
      const parsed = JSON.parse(p.images);
      if (Array.isArray(parsed) && parsed[0]) imageUrl = parsed[0];
    } catch {}

    return {
      id: p.id,
      slug: p.slug,
      title,
      categoryName,
      shortDesc,
      grade: p.grade,
      origin: p.origin,
      packaging: p.packaging,
      moq: p.minOrderQuantity,
      status: p.status,
      imageUrl,
      pricePerKg: p.pricePerKg,
      priceUnit: p.priceUnit,
      videoUrl: p.videoUrl,
    };
  });

  const mstHasGallery = mstGalleryItems.length > 0;

  return (
    <HomeView
      localizedProducts={localizedProducts}
      isMst={isMst}
      mstHasGallery={mstHasGallery}
      mstReelItems={mstReelItems}
      heroBannerUrl={heroBannerUrl}
      whatsappUrl={profile.whatsappUrl}
      brandName={profile.brandName}
    />
  );
}

function HomeView({
  localizedProducts,
  isMst,
  mstHasGallery,
  mstReelItems,
  heroBannerUrl,
  whatsappUrl,
  brandName,
}: {
  localizedProducts: ProductCardData[];
  isMst: boolean;
  mstHasGallery: boolean;
  mstReelItems: ReelItem[];
  heroBannerUrl: string;
  whatsappUrl: string;
  brandName: string;
}) {
  const tHero = useTranslations("hero");
  const tStats = useTranslations("stats");
  const tProducts = useTranslations("products");
  const tProcess = useTranslations("process");
  const tNav = useTranslations("nav");
  const pricedLots: PricedLotOption[] = localizedProducts
    .filter((p): p is ProductCardData & { pricePerKg: number } => typeof p.pricePerKg === "number" && p.pricePerKg > 0)
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      pricePerKg: p.pricePerKg,
      priceUnit: p.priceUnit,
    }));

  return (
    <div className="space-y-16 lg:space-y-24 pb-20">
      {/* 1. HERO SECTION (Distinct Forest & Eco-Lime Layout for MST vs Classic Editorial for EWC) */}
      <section
        className={`relative overflow-hidden pt-8 pb-16 lg:pt-16 lg:pb-24 border-b border-slate-200/80 dark:border-slate-800/80 ${
          isMst
            ? "bg-gradient-to-br from-lime-50/70 via-white to-green-50/50 dark:from-slate-950 dark:via-[#07150c] dark:to-slate-950"
            : "bg-slate-50/50 dark:bg-slate-950/60"
        }`}
      >
        {isMst && (
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-lime-400/15 blur-3xl pointer-events-none" />
        )}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left Column (55% on Desktop - 7 of 12 cols) */}
            <div className="lg:col-span-7 space-y-6 text-left">
              {/* Business Category Label */}
              <div
                className={`animate-hero-eyebrow text-xs font-bold tracking-widest uppercase inline-flex items-center gap-2 ${
                  isMst
                    ? "px-3.5 py-1.5 rounded-full bg-lime-100/80 dark:bg-lime-950/60 text-green-900 dark:text-lime-300 border border-lime-300/80 dark:border-lime-800/60"
                    : "text-emerald-800 dark:text-emerald-400"
                }`}
              >
                {isMst && <Recycle className="w-3.5 h-3.5 text-lime-700 dark:text-lime-400" />}
                <span>{tHero("signatureTagline")}</span>
              </div>

              {/* Authoritative Editorial Headline */}
              <h1 className="animate-hero-headline text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.15] whitespace-pre-line">
                {tHero("signatureHeadline")}
              </h1>

              {/* Concise Supporting Copy */}
              <p className="animate-hero-subtitle text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl font-normal">
                {tHero("subtitle")}
              </p>

              {/* CTAs */}
              <div className="animate-hero-ctas flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/products"
                  className={`group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg active:scale-[0.98] text-white font-semibold text-sm shadow-sm hover:shadow transition-all duration-200 focus:outline-none focus:ring-2 ${
                    isMst
                      ? "bg-green-800 hover:bg-green-900 focus:ring-lime-500"
                      : "bg-emerald-700 hover:bg-emerald-800 focus:ring-emerald-500"
                  }`}
                >
                  <span>{tHero("ctaPrimary")}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>

                <Link
                  href="/inquiry"
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 active:scale-[0.98] font-semibold text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-slate-400"
                >
                  <span>{tHero("ctaSecondary")}</span>
                  <ArrowUpRight
                    className={`w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                      isMst
                        ? "text-lime-700 dark:text-lime-400"
                        : "text-emerald-700 dark:text-emerald-400"
                    }`}
                  />
                </Link>
              </div>

              {/* Trust & Verifiability Line */}
              <div className="animate-hero-trust pt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800/80">
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    isMst
                      ? "text-lime-700 dark:text-lime-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  }`}
                />
                <span>{tHero("verifiedNotice")}</span>
              </div>
            </div>

            {/* Right Column (45% on Desktop - 5 of 12 cols) */}
            <div className="lg:col-span-5 relative animate-hero-image">
              <div
                className={`relative rounded-2xl overflow-hidden border bg-white dark:bg-slate-900 shadow-sm aspect-[4/3] group transition-all duration-500 hover:shadow-xl ${
                  isMst
                    ? "border-lime-300/80 dark:border-lime-900/60"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <Image
                  src={
                    isMst
                      ? heroBannerUrl
                      : "/images/products/pcb-motherboards.jpg"
                  }
                  alt={
                    isMst
                      ? "MST E Waste Recycling Verified Yard Stock & Electronics Dismantling"
                      : "Industrial Electronic Circuit Scrap Sorting in Chittagong"
                  }
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  unoptimized={isMst && heroBannerUrl.startsWith("http")}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent pointer-events-none" />

                {isMst && (
                  <div className="absolute top-3 right-3 p-1.5 rounded-full bg-white/95 shadow-lg border border-lime-300">
                    <Image
                      src="/brand/mst-logo.png"
                      alt="MST E Waste Recycling Emblem"
                      width={52}
                      height={52}
                      className="rounded-full object-contain"
                    />
                  </div>
                )}

                {/* Minimalist Authentic Caption Strip */}
                <div className="absolute bottom-3 left-3 right-3 px-3.5 py-2 rounded-lg bg-slate-950/80 backdrop-blur-md border border-white/10 text-white flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200 truncate">
                    {tHero("taglineMechanical")}
                  </span>
                  <span
                    className={`text-[11px] font-mono shrink-0 pl-2 ${
                      isMst ? "text-lime-400" : "text-emerald-400"
                    }`}
                  >
                    {isMst ? "MST Circular Hub" : "Chittagong"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FOUR PILLARS / STRATEGIC METRICS STRIP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <ScrollReveal delayMs={0}>
            <div className="p-6 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 ease-out space-y-3 h-full">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {tStats("sortingTitle")}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {tStats("sortingDesc")}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={80}>
            <div className="p-6 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 ease-out space-y-3 h-full">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                <Cpu className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {tStats("recoveryTitle")}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {tStats("recoveryDesc")}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={160}>
            <div className="p-6 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 ease-out space-y-3 h-full">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {tStats("b2bTitle")}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {tStats("b2bDesc")}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={240}>
            <div className="p-6 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 ease-out space-y-3 h-full">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                <Ship className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {tStats("portTitle")}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {tStats("portDesc")}
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 3. CURATED INDUSTRIAL PRODUCT CATALOGUE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <SectionHeading
              badge={tProducts("verifiedInventoryBadge")}
              title={tProducts("title")}
              subtitle={tProducts("subtitle")}
            />
            <Link
              href="/products"
              className="group inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
            >
              <span>{tProducts("viewFullCatalogue")}</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {localizedProducts.map((p, idx) => (
            <ScrollReveal key={p.id} delayMs={idx * 100}>
              <ProductCard product={p} />
            </ScrollReveal>
          ))}
        </div>

        {pricedLots.length > 0 && (
          <ScrollReveal delayMs={120}>
            <BulkRateCalculator items={pricedLots} />
          </ScrollReveal>
        )}
      </section>

      {/* 4. LIVE OPERATIONS VIDEO REEL (EWC uses its verified reel; MST showcases its real warehouse video reels once uploaded) */}
      {!isMst ? (
        <ScrollReveal delayMs={60}>
          <OperationsReel />
        </ScrollReveal>
      ) : mstReelItems.length > 0 ? (
        <ScrollReveal delayMs={60}>
          <OperationsReel items={mstReelItems} />
        </ScrollReveal>
      ) : (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal delayMs={60}>
            <div className="rounded-2xl border border-lime-300/70 dark:border-lime-900/60 bg-gradient-to-br from-green-950 via-slate-950 to-green-950 text-white p-8 sm:p-10 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-lime-500/15 text-lime-300 border border-lime-500/30">
                  <Video className="w-3.5 h-3.5" />
                  <span>{mstHasGallery ? "MST Facility Documentation Ready" : "Live Facility Verification"}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {brandName} — Transparent Material Grading & Video Walkthrough
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {mstHasGallery
                    ? "Explore verified photographs and operational clips uploaded directly by the MST E Waste Recycling team."
                    : "Request a real-time WhatsApp video tour of our desktop, laptop, mobile board, and PCB sorting floor before placing your trial container order."}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                <Link
                  href="/gallery"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-lime-500 hover:bg-lime-400 text-slate-950 font-bold text-xs sm:text-sm transition"
                >
                  <span>{tNav("gallery")}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href={`${whatsappUrl}?text=${encodeURIComponent(`Hello ${brandName}, I would like to schedule a live WhatsApp video inspection of your available stock.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-xs sm:text-sm transition"
                >
                  <MessageSquare className="w-4 h-4 text-lime-400" />
                  <span>Live WhatsApp Inspection</span>
                </a>
              </div>
            </div>
          </ScrollReveal>
        </section>
      )}

      {/* 5. CONNECTED COMPLIANT RECYCLING WORKFLOW */}
      <section className="bg-slate-50/80 dark:bg-slate-900/60 py-20 border-y border-slate-200/80 dark:border-slate-800 relative overflow-hidden">
        {/* Subtle grid background */}
        <div className="absolute inset-0 bg-grid-tech mask-radial pointer-events-none opacity-40 dark:opacity-60" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <ScrollReveal>
            <SectionHeading
              centered
              badge={tProcess("operationalStandardsBadge")}
              title={tProcess("title")}
              subtitle={tProcess("subtitle")}
            />
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {/* Step 1 */}
            <ScrollReveal delayMs={0}>
              <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 ease-out space-y-3 relative z-10 h-full">
                <span className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-mono font-bold text-sm flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                  01
                </span>
                <h4 className="font-bold text-base text-slate-900 dark:text-white pt-1">
                  {tProcess("step1Title")}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tProcess("step1Desc")}
                </p>
              </div>
            </ScrollReveal>

            {/* Step 2 */}
            <ScrollReveal delayMs={80}>
              <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 ease-out space-y-3 relative z-10 h-full">
                <span className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-mono font-bold text-sm flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                  02
                </span>
                <h4 className="font-bold text-base text-slate-900 dark:text-white pt-1">
                  {tProcess("step2Title")}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tProcess("step2Desc")}
                </p>
              </div>
            </ScrollReveal>

            {/* Step 3 */}
            <ScrollReveal delayMs={160}>
              <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 ease-out space-y-3 relative z-10 h-full">
                <span className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-mono font-bold text-sm flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                  03
                </span>
                <h4 className="font-bold text-base text-slate-900 dark:text-white pt-1">
                  {tProcess("step3Title")}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tProcess("step3Desc")}
                </p>
              </div>
            </ScrollReveal>

            {/* Step 4 */}
            <ScrollReveal delayMs={240}>
              <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-1 transition-all duration-300 ease-out space-y-3 relative z-10 h-full">
                <span className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-mono font-bold text-sm flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                  04
                </span>
                <h4 className="font-bold text-base text-slate-900 dark:text-white pt-1">
                  {tProcess("step4Title")}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tProcess("step4Desc")}
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 6. DEDICATED INTERNATIONAL RFQ PROMPT BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="relative overflow-hidden rounded-2xl bg-slate-900 text-white p-8 sm:p-12 shadow-sm border border-slate-800 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="relative space-y-2 max-w-2xl text-center lg:text-left">
              <div className="text-xs font-bold tracking-widest uppercase text-emerald-400">
                International Procurement
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {tHero("ctaBannerTitle")}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl font-normal">
                {tHero("ctaBannerDesc")}
              </p>
            </div>

            <div className="relative flex flex-col sm:flex-row gap-3 shrink-0">
              <Link
                href="/inquiry"
                className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-sm shadow-sm transition-all duration-200"
              >
                <span>{tNav("rfq")}</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 active:scale-[0.98] text-slate-200 font-semibold text-sm transition-all duration-200"
              >
                <span>{tNav("contact")}</span>
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
