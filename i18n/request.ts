import { getRequestConfig } from "next-intl/server";
import { routing, Locale } from "./routing";
import { getTenantId } from "@/lib/tenant-context";

function deepMerge(
  base: Record<string, unknown>,
  override: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...base };
  for (const key of Object.keys(override)) {
    const baseVal = result[key];
    const overrideVal = override[key];
    if (
      baseVal &&
      overrideVal &&
      typeof baseVal === "object" &&
      typeof overrideVal === "object" &&
      !Array.isArray(baseVal) &&
      !Array.isArray(overrideVal)
    ) {
      result[key] = deepMerge(
        baseVal as Record<string, unknown>,
        overrideVal as Record<string, unknown>
      );
    } else if (overrideVal !== undefined) {
      result[key] = overrideVal;
    }
  }
  return result;
}

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  if (!locale || !routing.locales.includes(locale as Locale)) {
    locale = routing.defaultLocale;
  }

  const baseMessages = (await import(`../messages/${locale}.json`)).default;
  const tenantId = await getTenantId();

  if (tenantId === "mst") {
    try {
      const mstOverride = (await import(`../messages/mst/${locale}.json`)).default;
      return {
        locale,
        messages: deepMerge(baseMessages, mstOverride),
      };
    } catch {
      return { locale, messages: baseMessages };
    }
  }

  return {
    locale,
    messages: baseMessages,
  };
});
