import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { TenantId, getAdminCookieName } from "@/lib/tenant";
import { getTenantId } from "@/lib/tenant-context";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "FATAL SECURITY ERROR: JWT_SECRET environment variable must be set in production!"
      );
    }
    return new TextEncoder().encode(
      "ewc_chittagong_dev_jwt_secret_key_secure_2026_xyz"
    );
  }
  return new TextEncoder().encode(secret);
}

// Legacy export maintained for compatibility
export const COOKIE_NAME = "ewc_admin_session";

export interface SessionPayload {
  id: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "CONTENT_MANAGER";
  tenant?: TenantId;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionPayload | null> {
  try {
    const tenantId = await getTenantId();
    const cookieName = getAdminCookieName(tenantId);
    const cookieStore = await cookies();
    const token = cookieStore.get(cookieName)?.value;
    if (!token) return null;

    const session = await verifySessionToken(token);
    if (!session) return null;

    // Strictly enforce tenant boundary so EWC session cannot access MST & vice versa
    const tokenTenant: TenantId = session.tenant || "ewc";
    if (tokenTenant !== tenantId) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}
