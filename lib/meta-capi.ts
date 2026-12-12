import crypto from "crypto";
import type { NextRequest } from "next/server";
import { DEFAULT_META_PIXEL_ID } from "@/lib/meta-pixel";

function sha256(value?: string | null): string | undefined {
  const normalized = String(value || "").trim().toLowerCase();
  if (!normalized) return undefined;
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

function normalizePhone(value?: string | null): string | undefined {
  const digits = String(value || "").replace(/\D+/g, "");
  return digits.length >= 6 ? digits : undefined;
}

export interface LeadCapiPayload {
  referenceNo: string;
  name?: string | null;
  email?: string | null;
  phoneOrWhatsApp?: string | null;
  country?: string | null;
  interestedCategory?: string | null;
  clientIp?: string;
  pixelId?: string;
  accessToken?: string;
  fallbackSiteUrl?: string;
}

/**
 * Dispatches a server-side Meta Conversions API Lead event with event_id deduplication.
 * Never throws so public inquiry submission cannot be blocked by analytics network errors.
 */
export async function sendMetaLeadCapiEvent(
  req: NextRequest,
  payload: LeadCapiPayload
): Promise<void> {
  const accessToken = payload.accessToken?.trim();
  const pixelId = payload.pixelId?.trim();

  if (!accessToken || !pixelId) return;

  const firstName = String(payload.name || "").trim().split(/\s+/)[0];
  const phoneDigits = normalizePhone(payload.phoneOrWhatsApp);
  const fbp = req.cookies.get("_fbp")?.value;
  const fbc = req.cookies.get("_fbc")?.value;
  const userAgent = req.headers.get("user-agent") || undefined;
  const sourceUrl =
    req.headers.get("referer") ||
    `${(payload.fallbackSiteUrl || "https://www.ewastechittagong.com").replace(/\/+$/, "")}/en/inquiry`;

  const userData: Record<string, unknown> = {
    ...(payload.clientIp ? { client_ip_address: payload.clientIp } : {}),
    ...(userAgent ? { client_user_agent: userAgent } : {}),
    ...(fbp ? { fbp } : {}),
    ...(fbc ? { fbc } : {}),
    ...(sha256(payload.email) ? { em: [sha256(payload.email)] } : {}),
    ...(sha256(phoneDigits) ? { ph: [sha256(phoneDigits)] } : {}),
    ...(sha256(firstName) ? { fn: [sha256(firstName)] } : {}),
    ...(sha256(payload.country) ? { country: [sha256(payload.country)] } : {}),
  };

  const body = {
    data: [
      {
        event_name: "Lead",
        event_time: Math.floor(Date.now() / 1000),
        event_id: `lead_${payload.referenceNo}`,
        action_source: "website",
        event_source_url: sourceUrl,
        user_data: userData,
        custom_data: {
          content_name: payload.interestedCategory || "General Commercial RFQ",
          content_category: "E-Waste B2B Sourcing",
          currency: "USD",
          reference_no: payload.referenceNo,
        },
      },
    ],
  };

  const res = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.warn("[Meta CAPI Lead Warning]:", res.status, errText);
  }
}
