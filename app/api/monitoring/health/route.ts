import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendWebsiteAlert } from "@/lib/telegram-monitor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    await sendWebsiteAlert({
      source: "server",
      feature: "Database",
      path: "/api/monitoring/health",
      method: "GET",
      message: "Supabase environment configuration is missing",
      status: 503,
    });
    return NextResponse.json({ status: "degraded", checks: { database: "not_configured" } }, { status: 503 });
  }

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await supabase.from("products").select("id", { head: true, count: "exact" }).limit(1);
    if (error) {
      await sendWebsiteAlert({
        source: "server",
        feature: "Database",
        path: "/api/monitoring/health",
        method: "GET",
        message: error.message,
        status: 503,
      });
      return NextResponse.json({ status: "degraded", checks: { database: "error" } }, { status: 503 });
    }
    return NextResponse.json({
      status: "ok",
      checks: { website: "ok", database: "ok" },
      timestamp: new Date().toISOString(),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await sendWebsiteAlert({
      source: "server",
      feature: "Database",
      path: "/api/monitoring/health",
      method: "GET",
      message: error instanceof Error ? error.message : "Unknown health check failure",
      status: 503,
    });
    return NextResponse.json({ status: "degraded", checks: { database: "error" } }, { status: 503 });
  }
}
