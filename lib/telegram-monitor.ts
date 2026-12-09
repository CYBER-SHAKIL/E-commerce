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
    .replace(/https?:\\/\\/[^\\s]+/gi, "[লিংক গোপন]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/gi, "[ইমেইল গোপন]")
    .replace(/\\b(?:Bearer|Basic)\\s+\\S+/gi, "[গোপন তথ্য]")
    .replace(/(?:password|token|secret|authorization)\\s*[:=]\\s*[^\\s,;]+/gi, "[গোপন তথ্য]")
    .replace(/[\\r\\n\\t]+/g, " ")
    .slice(0, max);
}

function featureLabel(feature: string): string {
  const key = feature.toLowerCase();
  if (key.includes("register")) return "অ্যাকাউন্ট তৈরি / Register";
  if (key.includes("login") || key.includes("authentication")) return "অ্যাকাউন্টে প্রবেশ / Login";
  if (key.includes("password")) return "পাসওয়ার্ড পরিবর্তন / Reset";
  if (key.includes("tracking")) return "অর্ডার ট্র্যাকিং";
  if (key.includes("checkout") || key.includes("order placement")) return "অর্ডার সম্পন্ন / Checkout";
  if (key.includes("payment")) return "পেমেন্ট ব্যবস্থা";
  if (key.includes("cart")) return "শপিং কার্ট";
  if (key.includes("product")) return "পণ্য দেখা ও লোড করা";
  if (key.includes("admin")) return "অ্যাডমিন ড্যাশবোর্ড";
  if (key.includes("database") || key.includes("supabase")) return "ডেটাবেজ সংযোগ";
  if (key.includes("api")) return "ওয়েবসাইট API";
  return "ওয়েবসাইট / সার্ভার";
}

function explainError(message: string): string {
  const value = message.toLowerCase();
  if (value.includes("fetch failed") || value.includes("failed to fetch") || value.includes("network")) return "ওয়েবসাইট প্রয়োজনীয় সার্ভিসের সঙ্গে সংযোগ করতে পারছে না। ইন্টারনেট, সার্ভার বা API সংযোগ পরীক্ষা করা প্রয়োজন।";
  if (value.includes("timeout") || value.includes("timed out")) return "নির্ধারিত সময়ের মধ্যে সার্ভিস থেকে উত্তর পাওয়া যায়নি। সার্ভার বা ডেটাবেজ ধীর/অপ্রাপ্য হতে পারে।";
  if (value.includes("permission") || value.includes("row-level security") || value.includes("rls")) return "ডেটাবেজে প্রয়োজনীয় অনুমতি পাওয়া যায়নি। Supabase-এর Access Policy ও ব্যবহারকারীর অনুমতি পরীক্ষা করা প্রয়োজন।";
  if (value.includes("relation") && value.includes("does not exist")) return "ডেটাবেজে প্রয়োজনীয় Table পাওয়া যাচ্ছে না। Database schema বা migration পরীক্ষা করা প্রয়োজন।";
  if (value.includes("invalid login credentials")) return "দেওয়া Login তথ্য সঠিক নয়। এটি সাধারণত গ্রাহকের ভুল ইমেইল/পাসওয়ার্ড; একে ওয়েবসাইটের সার্ভার ত্রুটি হিসেবে গণ্য করা হবে না।";
  return "সিস্টেম একটি ত্রুটি জানিয়েছে: " + clean(message, 260);
}

function customerImpact(feature: string): string {
  const key = feature.toLowerCase();
  if (key.includes("login") || key.includes("authentication")) return "গ্রাহক নিজের অ্যাকাউন্টে প্রবেশ করতে সমস্যায় পড়তে পারেন।";
  if (key.includes("register")) return "নতুন গ্রাহক অ্যাকাউন্ট খুলতে সমস্যায় পড়তে পারেন।";
  if (key.includes("tracking")) return "গ্রাহক নিজের অর্ডারের বর্তমান অবস্থা দেখতে নাও পারেন।";
  if (key.includes("checkout") || key.includes("order")) return "গ্রাহক অর্ডার সম্পন্ন করতে নাও পারেন।";
  if (key.includes("payment")) return "গ্রাহকের পেমেন্ট যাচাই বা পেমেন্ট-সংক্রান্ত কাজ আটকে যেতে পারে।";
  if (key.includes("cart")) return "গ্রাহক পণ্য কার্টে যোগ বা পরিমাণ পরিবর্তন করতে সমস্যায় পড়তে পারেন।";
  if (key.includes("product")) return "গ্রাহক পণ্য দেখতে বা পণ্যের বিস্তারিত খুলতে সমস্যায় পড়তে পারেন।";
  if (key.includes("admin")) return "অ্যাডমিন পণ্য, অর্ডার বা স্টোর পরিচালনায় সমস্যায় পড়তে পারেন।";
  return "ওয়েবসাইটের কোনো একটি কাজ ব্যাহত হতে পারে; সংশ্লিষ্ট পেজ পরীক্ষা করা প্রয়োজন।";
}

function nextStep(feature: string): string {
  const key = feature.toLowerCase();
  if (key.includes("login") || key.includes("register") || key.includes("authentication") || key.includes("password")) return "Supabase Authentication, API response এবং Vercel Runtime Logs পরীক্ষা করুন।";
  if (key.includes("tracking")) return "Order Tracking API, public_order_tracking RPC এবং Supabase Database পরীক্ষা করুন।";
  if (key.includes("checkout") || key.includes("order")) return "Checkout request, stock validation, order creation এবং database transaction পরীক্ষা করুন।";
  if (key.includes("payment")) return "Payment record, verification flow এবং সংশ্লিষ্ট payment API পরীক্ষা করুন।";
  if (key.includes("product") || key.includes("cart")) return "Products/Cart API, Supabase query এবং Storage access পরীক্ষা করুন।";
  if (key.includes("admin")) return "Admin authentication, admin permission এবং সংশ্লিষ্ট API পরীক্ষা করুন।";
  return "Vercel Runtime Logs এবং Supabase Logs দেখে সমস্যার উৎস শনাক্ত করুন।";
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
    "🚨 আপনার SHAKIL STORE ওয়েবসাইটে সমস্যা শনাক্ত হয়েছে",
    "━━━━━━━━━━━━━━━━━━",
    "📍 কোন জায়গায়: " + featureLabel(feature),
    "🌐 পেজ / API: " + path,
    "⚠️ কী সমস্যা: " + explainError(message),
    "👥 গ্রাহকের ওপর প্রভাব: " + customerImpact(feature),
    input.status ? "🔢 সার্ভার স্ট্যাটাস: HTTP " + input.status : "",
    input.method ? "🔧 অনুরোধের ধরন: " + clean(input.method, 12) : "",
    "🖥️ সমস্যার উৎস: " + (input.source === "client" ? "গ্রাহকের ব্রাউজার" : "ওয়েবসাইটের সার্ভার"),
    input.routeType ? "🧩 সিস্টেম অংশ: " + clean(input.routeType, 40) : "",
    input.digest ? "🆔 Request ID: " + clean(input.digest, 100) : "",
    "🕒 সময়: " + new Date().toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", hour12: true }) + " (বাংলাদেশ সময়)",
    "",
    "🛠️ কী পরীক্ষা করবেন:",
    nextStep(feature),
    "",
    "ℹ️ একই ধরনের পুনরাবৃত্ত Alert ৫ মিনিটের মধ্যে একত্র করা হয়।",
    "Shakil Store — স্বয়ংক্রিয় ওয়েবসাইট পর্যবেক্ষণ ব্যবস্থা",
  ].filter(Boolean).join("\\n");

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
