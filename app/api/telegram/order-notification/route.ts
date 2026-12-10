import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const money = (value: unknown) => "৳" + Number(value || 0).toLocaleString("en-BD");

export async function POST(request: NextRequest) {
  try {
    const sessionClient = await createClient();
    const { data: { user }, error: authError } = await sessionClient.auth.getUser();
    if (authError) return NextResponse.json({ ok: false, error: "Could not verify session" }, { status: 401 });

    const { orderId, phone } = await request.json();
    const guestPhone = typeof phone === "string" ? phone.replace(/\D/g, "") : "";
    if (!user && !/^01[3-9][0-9]{8}$/.test(guestPhone)) {
      return NextResponse.json({ ok: false, error: "Valid guest phone is required" }, { status: 401 });
    }
    if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderId)) {
      return NextResponse.json({ ok: false, error: "Invalid order ID" }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const adminChatId = process.env.TELEGRAM_ADMIN_ID;
    if (!supabaseUrl || !serviceKey || !botToken || !adminChatId) {
      return NextResponse.json({ ok: false, error: "Telegram server configuration is incomplete" }, { status: 503 });
    }

    const admin = createAdminClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    let orderQuery = admin
      .from("orders")
      .select("id,order_number,user_id,status,customer_name,customer_email,customer_phone,district,upazila,delivery_address,postal_code,order_notes,subtotal,discount_total,delivery_charge,grand_total,coupon_code,order_items(product_name,quantity,unit_price,line_total),payments(method,status,amount,transaction_id,sender_phone)")
      .eq("id", orderId);
    orderQuery = user ? orderQuery.eq("user_id", user.id) : orderQuery.is("user_id", null).eq("customer_phone", guestPhone);
    const { data: order, error } = await orderQuery.maybeSingle();

    if (error) throw error;
    if (!order) return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });

    const payment = Array.isArray(order.payments) ? order.payments[0] : order.payments && typeof order.payments === "object" ? order.payments : null;
    const items = Array.isArray(order.order_items) ? order.order_items : [];
    const lines = [
      "🛍️ SHAKIL STORE — NEW ORDER",
      "━━━━━━━━━━━━━━━━━━",
      "Order ID: " + order.order_number,
      "Status: " + order.status,
      "",
      "CUSTOMER",
      "Name: " + (order.customer_name || "—"),
      "Mobile: " + (order.customer_phone || "—"),
      "Email: " + (order.customer_email || "—"),
      "Address: " + [order.delivery_address, order.upazila, order.district, order.postal_code].filter(Boolean).join(", "),
      "",
      "PRODUCTS",
      ...items.map((item: any) => "• " + item.product_name + " × " + item.quantity + " — " + money(item.line_total)),
      "",
      "Subtotal: " + money(order.subtotal),
      "Coupon: " + (order.coupon_code || "—"),
      "Discount: " + money(order.discount_total),
      "Delivery: " + money(order.delivery_charge),
      "TOTAL: " + money(order.grand_total),
      "",
      "PAYMENT",
      "Method: " + (payment?.method || "—"),
      "Status: " + (payment?.status || "—"),
      "Transaction ID: " + (payment?.transaction_id || "—"),
      "Sender last digits: " + (payment?.sender_phone || "—"),
      "Notes: " + (order.order_notes || "—"),
    ];

    const telegramResponse = await fetch("https://api.telegram.org/bot" + botToken + "/sendMessage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: adminChatId,
        text: lines.join("\n").slice(0, 3900),
        disable_web_page_preview: true,
      }),
      cache: "no-store",
    });
    const telegramResult = await telegramResponse.json();
    if (!telegramResponse.ok || !telegramResult.ok) {
      console.error("Telegram order notification failed", telegramResult.description || telegramResponse.status);
      return NextResponse.json({ ok: false, error: "Telegram delivery failed" }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Order notification error", error);
    return NextResponse.json({ ok: false, error: "Could not send order notification" }, { status: 500 });
  }
}
