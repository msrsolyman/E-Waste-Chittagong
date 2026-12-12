import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDefaultTenantProfile } from "@/lib/tenant";
import { getTenantId } from "@/lib/tenant-server";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { url, publicId, fileName, resourceType, bytes, format, folder } = body;

    if (!url) {
      return NextResponse.json({ error: "Missing URL" }, { status: 400 });
    }

    const tenantId = await getTenantId();
    const rootFolder = getDefaultTenantProfile(tenantId).cloudinaryFolder;

    // Log the media upload
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "MEDIA_UPLOADED",
        details: JSON.stringify({
          fileName: fileName || "direct-upload",
          resourceType: resourceType || "image",
          bytes: bytes || 0,
          format: format || "unknown",
          publicId: publicId || "",
          secureUrl: url,
          folder: folder || rootFolder,
          directUpload: true,
        }),
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[Record Upload Error]:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
