import {
  TenantProfile,
  getDefaultTenantProfile,
  buildWhatsappUrl,
} from "@/lib/tenant";
import { getRequestTenantContext, getTenantId } from "@/lib/tenant-context";
import { getPrismaClientForTenant } from "@/lib/prisma";

export { getRequestTenantContext, getTenantId };

export async function getTenantProfile(): Promise<TenantProfile> {
  const ctx = await getRequestTenantContext();
  const base = getDefaultTenantProfile(ctx.tenantId, ctx.origin);
  base.isPreviewOverride = ctx.isPreviewOverride;

  try {
    const client = getPrismaClientForTenant(ctx.tenantId);
    const setting = await client.companySetting.findUnique({
      where: { key: "company_profile" },
    });

    if (setting?.value) {
      const parsed = JSON.parse(setting.value) as Partial<{
        brandName: string;
        tagline: string;
        officialEmail: string;
        phoneDisplay: string;
        phoneRaw: string;
        streetAddress: string;
        operatingHours: string;
        siteUrl: string;
        metaPixelId: string;
        metaCapiPixelId: string;
        metaCapiAccessToken: string;
      }>;

      const phoneRaw = parsed.phoneRaw?.trim() || base.phoneRaw;

      return {
        ...base,
        brandName: parsed.brandName?.trim() || base.brandName,
        tagline: parsed.tagline?.trim() || base.tagline,
        officialEmail: parsed.officialEmail?.trim() || base.officialEmail,
        phoneDisplay: parsed.phoneDisplay?.trim() || base.phoneDisplay,
        phoneRaw,
        whatsappUrl: buildWhatsappUrl(phoneRaw),
        streetAddress: parsed.streetAddress?.trim() || base.streetAddress,
        operatingHours: parsed.operatingHours?.trim() || base.operatingHours,
        siteUrl:
          parsed.siteUrl?.trim() && !ctx.isPreviewOverride
            ? parsed.siteUrl.trim().replace(/\/+$/, "")
            : base.siteUrl,
        metaPixelId:
          parsed.metaPixelId !== undefined
            ? parsed.metaPixelId.trim()
            : base.metaPixelId,
        metaCapiPixelId:
          parsed.metaCapiPixelId !== undefined
            ? parsed.metaCapiPixelId.trim()
            : parsed.metaPixelId !== undefined
            ? parsed.metaPixelId.trim()
            : base.metaCapiPixelId,
        metaCapiAccessToken:
          parsed.metaCapiAccessToken !== undefined
            ? parsed.metaCapiAccessToken.trim()
            : base.metaCapiAccessToken,
      };
    }
  } catch (err) {
    console.warn("[Tenant Profile Fallback]:", err);
  }

  return base;
}
