export type TenantId = "ewc" | "mst";

export const PREVIEW_COOKIE_NAME = "site_tenant_preview";

export interface PublicTenantProfile {
  tenantId: TenantId;
  brandName: string;
  brandPrimaryWord: string;
  brandSecondaryWord: string;
  tagline: string;
  shortSubtitle: string;
  logoUrl: string;
  cloudinaryFolder: string;
  refPrefix: string;
  officialEmail: string;
  phoneDisplay: string;
  phoneRaw: string;
  whatsappUrl: string;
  streetAddress: string;
  operatingHours: string;
  siteUrl: string;
  metaPixelId: string;
  isPreviewOverride?: boolean;
}

export interface TenantProfile extends PublicTenantProfile {
  adminCookieName: string;
  metaCapiPixelId: string;
  metaCapiAccessToken: string;
}

export function toPublicTenantProfile(profile: TenantProfile): PublicTenantProfile {
  return {
    tenantId: profile.tenantId,
    brandName: profile.brandName,
    brandPrimaryWord: profile.brandPrimaryWord,
    brandSecondaryWord: profile.brandSecondaryWord,
    tagline: profile.tagline,
    shortSubtitle: profile.shortSubtitle,
    logoUrl: profile.logoUrl,
    cloudinaryFolder: profile.cloudinaryFolder,
    refPrefix: profile.refPrefix,
    officialEmail: profile.officialEmail,
    phoneDisplay: profile.phoneDisplay,
    phoneRaw: profile.phoneRaw,
    whatsappUrl: profile.whatsappUrl,
    streetAddress: profile.streetAddress,
    operatingHours: profile.operatingHours,
    siteUrl: profile.siteUrl,
    metaPixelId: profile.metaPixelId,
    isPreviewOverride: profile.isPreviewOverride,
  };
}

export function getAdminCookieName(tenantId: TenantId): string {
  return tenantId === "mst" ? "mst_admin_session" : "ewc_admin_session";
}

export function resolveTenantFromHost(
  host: string,
  previewCookie?: string,
  siteQueryParam?: string | null
): { tenantId: TenantId; isPreviewOverride: boolean } {
  const cleanHost = (host || "").toLowerCase().split(":")[0].trim();

  // Explicit MST domains are always locked to MST
  const isExplicitMstHost =
    cleanHost === "mstewaste.com" ||
    cleanHost === "www.mstewaste.com" ||
    cleanHost.endsWith(".mstewaste.com");

  if (isExplicitMstHost) {
    return { tenantId: "mst", isPreviewOverride: false };
  }

  const isNaturalEwcHost =
    !cleanHost ||
    cleanHost === "ewastechittagong.com" ||
    cleanHost === "www.ewastechittagong.com" ||
    cleanHost === "localhost" ||
    cleanHost === "127.0.0.1" ||
    (cleanHost.endsWith(".vercel.app") && !cleanHost.includes("mst"));

  const naturalTenant: TenantId = isNaturalEwcHost ? "ewc" : "mst";

  if (siteQueryParam === "mst") {
    return {
      tenantId: "mst",
      isPreviewOverride: naturalTenant !== "mst",
    };
  }
  if (siteQueryParam === "ewc" || siteQueryParam === "exit") {
    return {
      tenantId: "ewc",
      isPreviewOverride: false,
    };
  }

  if (previewCookie === "mst" && naturalTenant === "ewc") {
    return { tenantId: "mst", isPreviewOverride: true };
  }
  if (previewCookie === "ewc" && naturalTenant === "ewc") {
    return { tenantId: "ewc", isPreviewOverride: false };
  }

  return { tenantId: naturalTenant, isPreviewOverride: false };
}

export function buildWhatsappUrl(phoneRaw: string, prefillText?: string): string {
  const digits = (phoneRaw || "+8801352328093").replace(/[^0-9]/g, "");
  if (!prefillText) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(prefillText)}`;
}

export function getDefaultTenantProfile(tenantId: TenantId, currentOrigin?: string): TenantProfile {
  if (tenantId === "mst") {
    return {
      tenantId: "mst",
      brandName: "MST E Waste Recycling",
      brandPrimaryWord: "MST",
      brandSecondaryWord: "E Waste Recycling",
      tagline: "Circular Electronics Recovery & Responsible B2B Scrap Export",
      shortSubtitle: "Circular E-Waste Recovery",
      logoUrl: "/brand/mst-logo.png",
      cloudinaryFolder: "mst-ewaste",
      refPrefix: "MST",
      adminCookieName: getAdminCookieName("mst"),
      officialEmail: "contact@mstewaste.com",
      phoneDisplay: "+880 1352-328093",
      phoneRaw: "+8801352328093",
      whatsappUrl: "https://wa.me/8801352328093",
      streetAddress: "Chittagong Industrial Recycling Zone, Chittagong, Bangladesh",
      operatingHours: "Saturday – Thursday: 9:00 AM – 6:00 PM (GMT+6)",
      siteUrl: currentOrigin || "https://www.mstewaste.com",
      metaPixelId: process.env.NEXT_PUBLIC_MST_META_PIXEL_ID || "",
      metaCapiPixelId: process.env.MST_META_CAPI_PIXEL_ID || "",
      metaCapiAccessToken: process.env.MST_META_CAPI_ACCESS_TOKEN || "",
    };
  }

  return {
    tenantId: "ewc",
    brandName: "E-Waste Chittagong",
    brandPrimaryWord: "E-Waste",
    brandSecondaryWord: "Chittagong",
    tagline: "Sustainable Electronics Recycling & Material Recovery",
    shortSubtitle: "B2B Material Recovery",
    logoUrl: "/brand/logo.png",
    cloudinaryFolder: "ewaste-chittagong",
    refPrefix: "EWC",
    adminCookieName: getAdminCookieName("ewc"),
    officialEmail: "ewastechittagong4@gmail.com",
    phoneDisplay: "+880 1352-328093",
    phoneRaw: "+8801352328093",
    whatsappUrl: "https://wa.me/8801352328093",
    streetAddress: "Mir Aulia Road, NR Steel City Gate, Akbarshah, Chittagong, Bangladesh",
    operatingHours: "Saturday – Thursday: 9:00 AM – 6:00 PM (GMT+6)",
    siteUrl:
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      currentOrigin ||
      "https://www.ewastechittagong.com",
    metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || "2420576645414960",
    metaCapiPixelId:
      process.env.META_CAPI_PIXEL_ID ||
      process.env.NEXT_PUBLIC_META_PIXEL_ID ||
      "2420576645414960",
    metaCapiAccessToken: process.env.META_CAPI_ACCESS_TOKEN || "",
  };
}
