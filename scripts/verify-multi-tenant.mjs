import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function buildTenantDbUrl(rawUrl, targetDbName) {
  const url = new URL(rawUrl);
  url.pathname = `/${targetDbName}`;
  return url.toString();
}

async function verifyDatabases() {
  loadEnvLocal();
  const baseUrl = process.env.DATABASE_URL;
  const mstUrl = buildTenantDbUrl(baseUrl, "mst_ewaste_db");

  const ewc = new PrismaClient({ datasources: { db: { url: baseUrl } } });
  const mst = new PrismaClient({ datasources: { db: { url: mstUrl } } });

  try {
    const [ewcInq, ewcGal, ewcProd, ewcUsers] = await Promise.all([
      ewc.inquiry.count(),
      ewc.galleryItem.count(),
      ewc.product.count(),
      ewc.user.findMany({ select: { email: true, role: true } }),
    ]);

    const [mstInq, mstGal, mstProd, mstPublishedProd, mstUsers] = await Promise.all([
      mst.inquiry.count(),
      mst.galleryItem.count(),
      mst.product.count(),
      mst.product.count({ where: { status: "PUBLISHED" } }),
      mst.user.findMany({ select: { email: true, role: true } }),
    ]);

    console.log("DB1 (neondb / EWC):", { ewcInq, ewcGal, ewcProd, ewcUsers });
    console.log("DB2 (mst_ewaste_db / MST):", {
      mstInq,
      mstGal,
      mstProd,
      mstPublishedProd,
      mstUsers,
    });

    if (ewcInq < 204 || ewcGal !== 63) {
      throw new Error(`EWC data count check failed — unexpected loss! ewcInq=${ewcInq}, ewcGal=${ewcGal}`);
    }
    if (mstInq !== 0 || mstGal !== 18 || mstPublishedProd !== 3) {
      throw new Error(
        `MST DB isolation/media check failed! mstInq=${mstInq}, mstGal=${mstGal}, mstPublishedProd=${mstPublishedProd}`
      );
    }
    console.log("✅ Database Isolation, 3 MST Priced Products, and 18 Verified Gallery Items Check PASSED.");
  } finally {
    await ewc.$disconnect();
    await mst.$disconnect();
  }
}

async function verifyHttp(baseHttpUrl) {
  console.log(`\nTesting live Next.js server at ${baseHttpUrl}...`);

  const ewcPixel = process.env.NEXT_PUBLIC_META_PIXEL_ID || "1703211121465433";

  // 1. EWC host
  const ewcRes = await fetch(`${baseHttpUrl}/en`, {
    headers: { "x-forwarded-host": "www.ewastechittagong.com" },
  });
  const ewcHtml = await ewcRes.text();
  if (
    !ewcHtml.includes('data-tenant="ewc"') ||
    !ewcHtml.includes("E-Waste Chittagong") ||
    !ewcHtml.includes(ewcPixel) ||
    !ewcHtml.includes("/brand/logo.png") ||
    !ewcHtml.includes("8801352328093") ||
    ewcHtml.includes("8801352328094") ||
    ewcHtml.includes("$2.86") ||
    ewcHtml.includes("metaCapiAccessToken")
  ) {
    throw new Error("EWC host verification, phone isolation, or secret-redaction check failed!");
  }
  console.log(`✅ EWC host (/en) renders E-Waste Chittagong + phone +8801352328093 + EWC Pixel (${ewcPixel}) + zero MST leakage.`);

  // 2. MST host (mstewaste.com & www.mstewaste.com)
  const mstRes = await fetch(`${baseHttpUrl}/en`, {
    headers: { "x-forwarded-host": "www.mstewaste.com" },
  });
  const mstHtml = await mstRes.text();
  if (
    !mstHtml.includes('data-tenant="mst"') ||
    !mstHtml.includes("MST E Waste Recycling") ||
    !mstHtml.includes("/brand/mst-logo.png") ||
    !mstHtml.includes("https://www.mstewaste.com") ||
    !mstHtml.includes("8801352328094") ||
    !mstHtml.includes("$2.86") ||
    mstHtml.includes("8801352328093") ||
    mstHtml.includes(ewcPixel) ||
    mstHtml.includes("2420576645414960") ||
    mstHtml.includes("metaCapiAccessToken")
  ) {
    throw new Error(
      `MST host verification failed! hasTenant=${mstHtml.includes('data-tenant="mst"')}, hasBrand=${mstHtml.includes("MST E Waste Recycling")}, hasLogo=${mstHtml.includes("/brand/mst-logo.png")}, hasPhone=${mstHtml.includes("8801352328094")}, hasPrice=${mstHtml.includes("$2.86")}, leakedEwcPhone=${mstHtml.includes("8801352328093")}, leakedPixel=${mstHtml.includes(ewcPixel)}`
    );
  }
  console.log("✅ MST host (www.mstewaste.com/en) renders MST E Waste Recycling + +8801352328094 + $2.86/kg pricing + MST logo + NO EWC leak.");

  // 3. Preview query ?site=mst on EWC host
  const previewRes = await fetch(`${baseHttpUrl}/en?site=mst`, {
    headers: { "x-forwarded-host": "www.ewastechittagong.com" },
  });
  const previewHtml = await previewRes.text();
  const setCookie = previewRes.headers.get("set-cookie") || "";
  if (
    !previewHtml.includes('data-tenant="mst"') ||
    !previewHtml.includes("MST E Waste Recycling") ||
    !setCookie.includes("site_tenant_preview=mst")
  ) {
    throw new Error("Preview ?site=mst verification failed!");
  }
  console.log("✅ Preview override (?site=mst) works cleanly and sets preview cookie.");

  // 4. Cross-Tenant Admin Auth Isolation
  const ewcLogin = await fetch(`${baseHttpUrl}/api/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-host": "www.ewastechittagong.com",
    },
    body: JSON.stringify({
      email: "admin@ewastechittagong.com",
      password: process.env.SEED_ADMIN_PASSWORD || "Admin@EWC2026!",
    }),
  });
  if (!ewcLogin.ok) throw new Error(`EWC admin login failed: ${ewcLogin.status}`);
  const ewcCookie = ewcLogin.headers.get("set-cookie")?.split(";")[0] || "";

  const mstLogin = await fetch(`${baseHttpUrl}/api/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-host": "www.mstewaste.com",
    },
    body: JSON.stringify({
      email: "admin@mstewaste.com",
      password: process.env.MST_ADMIN_PASSWORD || "MST@Admin2026!",
    }),
  });
  if (!mstLogin.ok) throw new Error(`MST admin login failed: ${mstLogin.status}`);
  const mstCookie = mstLogin.headers.get("set-cookie")?.split(";")[0] || "";

  // Same-tenant passes
  const ewcInqOk = await fetch(`${baseHttpUrl}/api/admin/inquiries`, {
    headers: { "x-forwarded-host": "www.ewastechittagong.com", Cookie: ewcCookie },
  });
  const mstInqOk = await fetch(`${baseHttpUrl}/api/admin/inquiries`, {
    headers: { "x-forwarded-host": "www.mstewaste.com", Cookie: mstCookie },
  });
  if (!ewcInqOk.ok || !mstInqOk.ok) {
    throw new Error(`Same-tenant admin API failed: EWC=${ewcInqOk.status}, MST=${mstInqOk.status}`);
  }
  const ewcInqData = await ewcInqOk.json();
  const mstInqData = await mstInqOk.json();
  console.log(
    `✅ Same-tenant Admin API passed: EWC inquiries=${ewcInqData.inquiries?.length}, MST inquiries=${mstInqData.inquiries?.length}`
  );

  // Cross-tenant MUST fail with 401
  const cross1 = await fetch(`${baseHttpUrl}/api/admin/inquiries`, {
    headers: { "x-forwarded-host": "www.mstewaste.com", Cookie: ewcCookie },
  });
  const cross2 = await fetch(`${baseHttpUrl}/api/admin/inquiries`, {
    headers: { "x-forwarded-host": "www.ewastechittagong.com", Cookie: mstCookie },
  });
  if (cross1.status !== 401 || cross2.status !== 401) {
    throw new Error(`Cross-tenant auth leak! cross1=${cross1.status}, cross2=${cross2.status}`);
  }
  console.log("✅ Cross-tenant Admin Auth isolation verified (both rejected with 401).");
}

async function main() {
  await verifyDatabases();
  const serverUrl = process.argv[2];
  if (serverUrl) {
    await verifyHttp(serverUrl);
  }
}

main().catch((err) => {
  console.error("❌ VERIFICATION FAILED:", err);
  process.exit(1);
});
