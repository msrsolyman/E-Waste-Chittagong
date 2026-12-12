import { headers, cookies } from "next/headers";
import {
  TenantId,
  PREVIEW_COOKIE_NAME,
  resolveTenantFromHost,
} from "@/lib/tenant";

export async function getRequestTenantContext(): Promise<{
  tenantId: TenantId;
  isPreviewOverride: boolean;
  host: string;
  origin: string;
}> {
  try {
    const headerList = await headers();
    const cookieStore = await cookies();

    const host =
      headerList.get("x-forwarded-host") ||
      headerList.get("host") ||
      "";
    const proto = headerList.get("x-forwarded-proto") || "https";
    const origin = host ? `${proto}://${host}` : "https://www.ewastechittagong.com";

    const headerTenant = headerList.get("x-tenant-id");
    const headerPreview = headerList.get("x-tenant-preview");
    if (headerTenant === "mst" || headerTenant === "ewc") {
      return {
        tenantId: headerTenant,
        isPreviewOverride: headerPreview === "1",
        host,
        origin,
      };
    }

    const previewCookie = cookieStore.get(PREVIEW_COOKIE_NAME)?.value;
    const resolved = resolveTenantFromHost(host, previewCookie);

    return {
      tenantId: resolved.tenantId,
      isPreviewOverride: resolved.isPreviewOverride,
      host,
      origin,
    };
  } catch {
    return {
      tenantId: "ewc",
      isPreviewOverride: false,
      host: "www.ewastechittagong.com",
      origin: "https://www.ewastechittagong.com",
    };
  }
}

export async function getTenantId(): Promise<TenantId> {
  const ctx = await getRequestTenantContext();
  return ctx.tenantId;
}
