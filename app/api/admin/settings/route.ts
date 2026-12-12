import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized: Admin session required" }, { status: 401 });
    }

    const settings = await prisma.companySetting.findMany();
    const settingsMap: Record<string, unknown> = {};

    for (const s of settings) {
      try {
        settingsMap[s.key] = JSON.parse(s.value);
      } catch {
        settingsMap[s.key] = s.value;
      }
    }

    return NextResponse.json({
      success: true,
      settings: settingsMap,
    });
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized: Admin session required" }, { status: 401 });
    }

    const body = await req.json();
    const { key, value } = body;

    if (!key || value === undefined) {
      return NextResponse.json({ error: "Key and value are required" }, { status: 400 });
    }

    let finalValue = value;
    if (key === "company_profile" && typeof value === "object" && value !== null) {
      const existing = await prisma.companySetting.findUnique({ where: { key } });
      let prevToken = "";
      if (existing?.value) {
        try {
          const parsedPrev = JSON.parse(existing.value);
          prevToken = parsedPrev.metaCapiAccessToken || "";
        } catch {}
      }
      const nextProfile = { ...(value as Record<string, unknown>) };
      delete nextProfile.hasMetaCapiToken;
      if (!String(nextProfile.metaCapiAccessToken || "").trim() && prevToken) {
        nextProfile.metaCapiAccessToken = prevToken;
      }
      finalValue = nextProfile;
    }

    const stringifiedValue = typeof finalValue === "string" ? finalValue : JSON.stringify(finalValue);

    const updated = await prisma.companySetting.upsert({
      where: { key },
      update: {
        value: stringifiedValue,
      },
      create: {
        key,
        value: stringifiedValue,
      },
    });

    // Record audit log (redact secret CAPI token from audit payload)
    const auditSafeValue =
      key === "company_profile" && typeof finalValue === "object" && finalValue !== null
        ? { ...(finalValue as Record<string, unknown>), metaCapiAccessToken: (finalValue as Record<string, unknown>).metaCapiAccessToken ? "[REDACTED]" : "" }
        : finalValue;

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "SETTING_UPDATED",
        details: JSON.stringify({
          key,
          value: auditSafeValue,
          updatedAt: updated.updatedAt,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Setting ${key} updated successfully`,
      data: updated,
    });
  } catch (error) {
    console.error("Error updating setting:", error);
    return NextResponse.json({ error: "Failed to update setting" }, { status: 500 });
  }
}
