import { NextRequest, NextResponse } from "next/server";
import { sendWebsiteAlert } from "@/lib/telegram-monitor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedFeatures = new Set([
  "Account / Login", "Account / Register", "Account / Password Reset",
  "Order Tracking", "Checkout", "Order Placement", "Payment", "Cart", "Product Loading", "Admin Dashboard",
  "Website JavaScript", "API Request",
]);
const recentByIp = new Map<string, number>();

export async function POST(request: NextRequest) {
  try {
    const raw = await request.text();
    if (raw.length > 3500) return NextResponse.json({ ok: false }, { status: 413 });
    const body = JSON.parse(raw) as Record<string, unknown>;
    const feature = String(body.feature || "");
    if (!allowedFeatures.has(feature)) return NextResponse.json({ ok: false }, { status: 400 });

    const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
    const now = Date.now();
    const last = recentByIp.get(ip) || 0;
    if (now - last < 2500) return NextResponse.json({ ok: true, throttled: true });
    recentByIp.set(ip, now);
    for (const [key, time] of recentByIp) if (now - time > 60_000) recentByIp.delete(key);

    const path = String(body.path || "/").split("?")[0].slice(0, 180);
    const message = String(body.message || "Client-side operation failed").slice(0, 350);
    await sendWebsiteAlert({
      source: "client",
      feature,
      path,
      method: String(body.method || "CLIENT").slice(0, 12),
      message,
      status: Number.isFinite(Number(body.status)) && body.status ? Number(body.status) : undefined,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
