type MonitorContext = {
  source: "server" | "client";
  feature: string;
  path: string;
  method?: string;
  message: string;
  digest?: string;
  routeType?: string;
  status?: number;
};

const recent = new Map<string, number>();
const WINDOW_MS = 5 * 60 * 1000;

function clean(value: unknown, max = 500): string {
  return String(value ?? "")
    .replace(/https?:\/\/[^\s]+/gi, "[url]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\b(?:Bearer|Basic)\s+\S+/gi, "[credential]")
    .replace(/(?:password|token|secret|authorization)\s*[:=]\s*[^\s,;]+/gi, "$1=[redacted]")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, max);
}

export async function sendWebsiteAlert(input: MonitorContext): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_ID;
  if (!token || !chatId) {
    console.error("[monitor] Telegram alert is not configured");
    return;
  }

  const path = clean(input.path, 180).split("?")[0];
  const feature = clean(input.feature, 80);
  const message = clean(input.message, 350);
  const fingerprint = [input.source, feature, path, message].join("|");
  const now = Date.now();
  const last = recent.get(fingerprint) || 0;
  if (now - last < WINDOW_MS) return;
  recent.set(fingerprint, now);
  for (const [key, time] of recent) if (now - time > WINDOW_MS * 2) recent.delete(key);

  const lines = [
    "🚨 SHAKIL STORE — WEBSITE ALERT",
    "",
    "Feature: " + feature,
    "Source: " + input.source.toUpperCase(),
    "Page/API: " + path,
    input.method ? "Method: " + clean(input.method, 12) : "",
    input.status ? "HTTP: " + input.status : "",
    input.routeType ? "Context: " + clean(input.routeType, 40) : "",
    "Error: " + message,
    input.digest ? "Request ID: " + clean(input.digest, 100) : "",
    "Time: " + new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka", hour12: true }) + " (Asia/Dhaka)",
    "",
    "Repeated identical alerts are grouped for 5 minutes.",
  ].filter(Boolean).join("\n");

  try {
    const response = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: lines, disable_web_page_preview: true }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error("[monitor] Telegram delivery failed:", response.status);
  } catch (error) {
    console.error("[monitor] Telegram delivery failed:", error instanceof Error ? error.message : "unknown");
  }
}
