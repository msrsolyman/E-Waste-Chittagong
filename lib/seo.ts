import type { Metadata } from "next";
import { getTenantProfile } from "@/lib/tenant-server";
import { routing } from "@/i18n/routing";

export interface BuildSeoInput {
  locale: string;
  path?: string; // e.g. "" for home, "/about", "/products", "/products/slug"
  title: string;
  description: string;
  keywords?: string[];
  imageUrl?: string;
  absoluteTitle?: boolean;
  noIndex?: boolean;
}

function getOgLocale(locale: string): string {
  switch (locale) {
    case "zh-CN":
      return "zh_CN";
    case "ja":
      return "ja_JP";
    case "bn":
      return "bn_BD";
    default:
      return "en_US";
  }
}

export async function buildPageMetadata({
  locale,
  path = "",
  title,
  description,
  keywords,
  imageUrl,
  absoluteTitle = false,
  noIndex = false,
}: BuildSeoInput): Promise<Metadata> {
  const profile = await getTenantProfile();
  const baseUrl = profile.siteUrl.replace(/\/+$/, "");
  const cleanPath = path ? (path.startsWith("/") ? path : `/${path}`) : "";
  const canonicalUrl = `${baseUrl}/${locale}${cleanPath}`;

  const defaultOgImage =
    profile.tenantId === "mst"
      ? `${baseUrl}/brand/mst-og.jpg`
      : `${baseUrl}/images/concepts/circular-hero.jpg`;

  const resolvedImage = imageUrl
    ? imageUrl.startsWith("http")
      ? imageUrl
      : `${baseUrl}${imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`}`
    : defaultOgImage;

  const languages: Record<string, string> = {};
  for (const loc of routing.locales) {
    languages[loc] = `${baseUrl}/${loc}${cleanPath}`;
  }
  languages["x-default"] = `${baseUrl}/en${cleanPath}`;

  const shouldNoIndex = Boolean(noIndex || profile.isPreviewOverride);
  const alreadyHasBrand = title.toLowerCase().includes(profile.brandName.toLowerCase());
  const useAbsoluteTitle = absoluteTitle || alreadyHasBrand;
  const socialTitle = useAbsoluteTitle ? title : `${title} | ${profile.brandName}`;

  return {
    title: useAbsoluteTitle ? { absolute: title } : title,
    description,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    metadataBase: new URL(baseUrl),
    alternates: {
      canonical: canonicalUrl,
      languages,
    },
    robots: shouldNoIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph: {
      title: socialTitle,
      description,
      url: canonicalUrl,
      siteName: profile.brandName,
      images: [
        {
          url: resolvedImage,
          width: 1200,
          height: 630,
          alt: `${title} — ${profile.brandName}`,
        },
      ],
      locale: getOgLocale(locale),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [resolvedImage],
    },
  };
}
