import { PrismaClient } from "@prisma/client";
import { headers, cookies } from "next/headers";
import {
  TenantId,
  PREVIEW_COOKIE_NAME,
  resolveTenantFromHost,
} from "@/lib/tenant";

const globalForPrisma = globalThis as unknown as {
  prismaEwc: PrismaClient | undefined;
  prismaMst: PrismaClient | undefined;
};

function deriveMstDatabaseUrl(baseUrl?: string): string {
  if (process.env.MST_DATABASE_URL) {
    return process.env.MST_DATABASE_URL;
  }
  if (!baseUrl) return "";
  try {
    const parsed = new URL(baseUrl);
    parsed.pathname = "/mst_ewaste_db";
    return parsed.toString();
  } catch {
    return baseUrl.replace(/\/neondb(\?|$)/, "/mst_ewaste_db$1");
  }
}

export function getPrismaClientForTenant(tenantId: TenantId): PrismaClient {
  if (tenantId === "mst") {
    if (!globalForPrisma.prismaMst) {
      const mstUrl = deriveMstDatabaseUrl(process.env.DATABASE_URL);
      globalForPrisma.prismaMst = new PrismaClient({
        datasources: mstUrl ? { db: { url: mstUrl } } : undefined,
        log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
      });
    }
    return globalForPrisma.prismaMst;
  }

  if (!globalForPrisma.prismaEwc) {
    globalForPrisma.prismaEwc = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }
  return globalForPrisma.prismaEwc;
}

async function resolveActiveTenantForPrisma(): Promise<TenantId> {
  try {
    const headerList = await headers();
    const headerTenant = headerList.get("x-tenant-id");
    if (headerTenant === "mst" || headerTenant === "ewc") {
      return headerTenant;
    }

    const host =
      headerList.get("x-forwarded-host") ||
      headerList.get("host") ||
      "";
    const cookieStore = await cookies();
    const previewCookie = cookieStore.get(PREVIEW_COOKIE_NAME)?.value;
    return resolveTenantFromHost(host, previewCookie).tenantId;
  } catch {
    return "ewc";
  }
}

const modelProxyCache = new Map<string, Record<string, unknown>>();

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, modelProp) {
    if (modelProp === "then" || typeof modelProp === "symbol") {
      return undefined;
    }

    const propKey = String(modelProp);

    if (propKey.startsWith("$")) {
      return async (...args: unknown[]) => {
        const tenantId = await resolveActiveTenantForPrisma();
        const client = getPrismaClientForTenant(tenantId) as unknown as Record<
          string,
          (...fnArgs: unknown[]) => unknown
        >;
        return client[propKey](...args);
      };
    }

    if (!modelProxyCache.has(propKey)) {
      const delegateProxy = new Proxy(
        {},
        {
          get(_mTarget, methodProp) {
            if (methodProp === "then" || typeof methodProp === "symbol") {
              return undefined;
            }
            const methodKey = String(methodProp);
            return async (...args: unknown[]) => {
              const tenantId = await resolveActiveTenantForPrisma();
              const client = getPrismaClientForTenant(tenantId) as unknown as Record<
                string,
                Record<string, (...fnArgs: unknown[]) => unknown>
              >;
              const delegate = client[propKey];
              return delegate[methodKey](...args);
            };
          },
        }
      );
      modelProxyCache.set(propKey, delegateProxy);
    }

    return modelProxyCache.get(propKey);
  },
});
