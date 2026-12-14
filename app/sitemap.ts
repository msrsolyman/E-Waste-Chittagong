import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { routing } from "@/i18n/routing";
import { getTenantProfile } from "@/lib/tenant-server";

export const dynamic = "force-dynamic";

function buildLanguageAlternates(baseUrl: string, route: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const loc of routing.locales) {
    languages[loc] = `${baseUrl}/${loc}${route}`;
  }
  return languages;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const profile = await getTenantProfile();
  const baseUrl = profile.siteUrl.replace(/\/+$/, "");

  const staticRoutes = [
    "",
    "/about",
    "/categories",
    "/products",
    "/services",
    "/process",
    "/gallery",
    "/inquiry",
    "/contact",
    "/track",
    "/privacy",
  ];

  const entries: MetadataRoute.Sitemap = [];
  const now = new Date();

  for (const route of staticRoutes) {
    const languages = buildLanguageAlternates(baseUrl, route);
    for (const locale of routing.locales) {
      entries.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: now,
        changeFrequency: route === "" || route === "/products" ? "daily" : "weekly",
        priority: route === "" ? 1.0 : route === "/products" ? 0.9 : 0.8,
        alternates: { languages },
      });
    }
  }

  try {
    const products = await prisma.product.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, updatedAt: true },
    });

    for (const product of products) {
      const route = `/products/${product.slug}`;
      const languages = buildLanguageAlternates(baseUrl, route);
      for (const locale of routing.locales) {
        entries.push({
          url: `${baseUrl}/${locale}${route}`,
          lastModified: product.updatedAt,
          changeFrequency: "weekly",
          priority: 0.85,
          alternates: { languages },
        });
      }
    }
  } catch (e) {
    console.error("Sitemap product fetch error:", e);
  }

  return entries;
}
