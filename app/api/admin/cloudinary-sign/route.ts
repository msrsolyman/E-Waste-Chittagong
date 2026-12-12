import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDefaultTenantProfile } from "@/lib/tenant";
import { getTenantId } from "@/lib/tenant-server";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized: Admin session required" }, { status: 401 });
    }

    const tenantId = await getTenantId();
    const rootFolder = getDefaultTenantProfile(tenantId).cloudinaryFolder;

    const body = await req.json().catch(() => ({}));
    const targetFolder = body.folder || "general";
    const resourceType = body.resourceType === "video" ? "video" : "image";

    const timestamp = Math.round(new Date().getTime() / 1000);
    const safeFolder = `${rootFolder}/${String(targetFolder).replace(/[^a-zA-Z0-9_-]/g, "")}`;

    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;

    if (!apiSecret || !apiKey || !cloudName) {
      return NextResponse.json(
        { error: "Cloudinary credentials are not configured on the server." },
        { status: 500 }
      );
    }

    // Parameters to sign
    const paramsToSign: Record<string, string | number> = {
      folder: safeFolder,
      timestamp,
    };

    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

    return NextResponse.json({
      success: true,
      signature,
      timestamp,
      apiKey,
      cloudName,
      folder: safeFolder,
      resourceType,
    });
  } catch (error) {
    console.error("[Cloudinary Sign Error]:", error);
    return NextResponse.json(
      { error: "Failed to generate upload signature" },
      { status: 500 }
    );
  }
}
