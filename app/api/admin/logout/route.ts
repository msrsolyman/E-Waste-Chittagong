import { NextResponse } from "next/server";
import { getAdminCookieName } from "@/lib/tenant";
import { getTenantId } from "@/lib/tenant-server";

export async function POST() {
  const tenantId = await getTenantId();
  const cookieName = getAdminCookieName(tenantId);
  const response = NextResponse.json({ success: true, message: "Logged out" });
  response.cookies.delete(cookieName);
  return response;
}
