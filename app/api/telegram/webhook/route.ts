import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const api = () => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  return `https://api.telegram.org/bot${token}`;
};
const db = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Server-side Supabase service key is not configured");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
};
async function tg(method: string, body: Record<string, unknown>) {
  const response = await fetch(`${api()}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    cache: "no-store",
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.description || "Telegram API request failed");
  return result;
}
const keyboard = (rows: Array<Array<{ text: string; callback_data: string }>>) => ({ inline_keyboard: rows });
async function send(chatId: number, text: string, rows: Array<Array<{text:string;callback_data:string}>> = []) {
  return tg("sendMessage", { chat_id: chatId, text, reply_markup: keyboard(rows), disable_web_page_preview: true });
}
const home = [
  [{text:"📦 Orders",callback_data:"menu:orders"},{text:"🛍 Products",callback_data:"menu:products"}],
  [{text:"🗂 Categories",callback_data:"menu:categories"},{text:"💳 Payments",callback_data:"menu:payments"}],
  [{text:"👥 Customers",callback_data:"menu:customers"},{text:"🎟 Coupons",callback_data:"menu:coupons"}],
  [{text:"⭐ Reviews",callback_data:"menu:reviews"},{text:"🖼 Banners",callback_data:"menu:banners"}],
  [{text:"🚚 Delivery",callback_data:"menu:delivery"},{text:"📊 Reports",callback_data:"menu:reports"}],
  [{text:"⚙️ Settings",callback_data:"menu:settings"}],
];
const money=(n:unknown)=>"৳"+Number(n||0).toLocaleString("en-BD");
async function view(chat:number,section:string) {
 const s=db();
 if(section==="home") return send(chat,"🛡 SHAKIL STORE ADMIN\nএকই Supabase database থেকে পরিচালনা করুন।",home);
 if(section==="orders"){
  const {data,error}=await s.from("orders").select("id,order_number,status,customer_name,customer_phone,grand_total,created_at").order("created_at",{ascending:false}).limit(8);
  if(error) throw error;
  return send(chat,(data||[]).length?(data||[]).map((o:any)=>`#${o.order_number}\n${o.customer_name} · ${o.customer_phone}\n${money(o.grand_total)} · ${o.status}`).join("\n\n"):"এখনো কোনো Order নেই।",[[{text:"🔄 Refresh",callback_data:"menu:orders"},{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 if(section==="products"){
  const {data,error}=await s.from("products").select("id,name,regular_price,sale_price,stock_quantity,status").order("created_at",{ascending:false}).limit(10);if(error)throw error;
  return send(chat,(data||[]).map((p:any)=>`${p.name}\n${money(p.sale_price??p.regular_price)} · Stock ${p.stock_quantity} · ${p.status}`).join("\n\n")||"কোনো Product নেই।",[[{text:"🔄 Refresh",callback_data:"menu:products"},{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 if(section==="categories"){
  const {data,error}=await s.from("categories").select("id,name,slug,is_active").order("sort_order");if(error)throw error;
  return send(chat,(data||[]).map((c:any)=>`${c.name} (${c.is_active?"Active":"Hidden"})\n${c.slug}`).join("\n\n")||"কোনো Category নেই।",[[{text:"🔄 Refresh",callback_data:"menu:categories"},{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 if(section==="payments"){
  const {data,error}=await s.from("payments").select("id,order_id,method,status,amount,transaction_id,sender_phone,created_at").order("created_at",{ascending:false}).limit(8);if(error)throw error;
  return send(chat,(data||[]).map((p:any)=>`Payment ${p.id}\n${p.method} · ${money(p.amount)} · ${p.status}\nTxn: ${p.transaction_id||"—"}`).join("\n\n")||"কোনো Payment নেই।",[[{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 if(section==="customers"){
  const {data,error}=await s.from("profiles").select("id,full_name,phone,created_at").order("created_at",{ascending:false}).limit(10);if(error)throw error;
  return send(chat,(data||[]).map((u:any)=>`${u.full_name||"Customer"} · ${u.phone||"No phone"}\n${u.id}`).join("\n\n")||"কোনো Customer নেই।",[[{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 if(section==="coupons"){
  const {data,error}=await s.from("coupons").select("code,discount_type,discount_value,is_active,usage_count").order("created_at",{ascending:false}).limit(15);if(error)throw error;
  return send(chat,(data||[]).map((c:any)=>`${c.code} · ${c.discount_type} ${c.discount_value} · Used ${c.usage_count} · ${c.is_active?"Active":"Off"}`).join("\n")||"কোনো Coupon নেই।",[[{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 if(section==="reviews"){
  const {data,error}=await s.from("reviews").select("id,rating,title,body,is_approved").order("created_at",{ascending:false}).limit(8);if(error)throw error;
  for(const r of data||[]) await send(chat,`⭐ ${r.rating}/5 · ${r.title||"Review"}\n${r.body||""}\nStatus: ${r.is_approved?"Approved":"Pending"}`,[[{text:r.is_approved?"Hide":"Approve",callback_data:`review:${r.id}:${r.is_approved?"hide":"approve"}`}]]);
  if(!data?.length) await send(chat,"কোনো Review নেই।");
  return;
 }
 if(section==="banners"){
  const {data,error}=await s.from("banners").select("id,title,placement,is_active").order("sort_order");if(error)throw error;
  return send(chat,(data||[]).map((b:any)=>`${b.title} · ${b.placement} · ${b.is_active?"Active":"Hidden"}`).join("\n")||"কোনো Banner নেই।",[[{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 if(section==="delivery"){
  const {data,error}=await s.from("deliveries").select("id,order_id,courier,tracking_number,delivery_status,shipped_at").order("created_at",{ascending:false}).limit(10);if(error)throw error;
  return send(chat,(data||[]).map((d:any)=>`${d.courier||"Courier"} · ${d.delivery_status}\nTracking: ${d.tracking_number||"—"}\nOrder: ${d.order_id}`).join("\n\n")||"কোনো Delivery record নেই।",[[{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 if(section==="reports"){
  const [o,p]=await Promise.all([s.from("orders").select("grand_total,status"),s.from("products").select("id,stock_quantity,status")]);
  if(o.error)throw o.error;if(p.error)throw p.error;
  const orders=o.data||[],products=p.data||[];
  const sales=orders.filter((x:any)=>x.status==="delivered").reduce((n:number,x:any)=>n+Number(x.grand_total||0),0);
  return send(chat,`📊 STORE REPORT\nOrders: ${orders.length}\nDelivered sales: ${money(sales)}\nProducts: ${products.length}\nLow stock (≤5): ${products.filter((x:any)=>x.stock_quantity<=5).length}\nOut of stock: ${products.filter((x:any)=>x.stock_quantity===0).length}`,[[{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 if(section==="settings"){
  const {data,error}=await s.from("website_settings").select("key,value").order("key");if(error)throw error;
  return send(chat,"⚙️ Settings\n"+(data||[]).map((x:any)=>`${x.key}: ${JSON.stringify(x.value)}`).join("\n").slice(0,3500)+"\n\nDelivery charge বদলাতে লিখুন: /delivery 80",[[{text:"🏠 Menu",callback_data:"menu:home"}]]);
 }
 return view(chat,"home");
}
async function handleText(chat:number,text:string){
 const s=db();
 if(text==="/start"||text==="/menu"||text==="/help") return view(chat,"home");
 let m=text.match(/^\/status\s+([\w-]+)\s+(new|confirmed|processing|ready_to_ship|shipped|delivered|cancelled|returned)$/i);
 if(m){const {data:order,error}=await s.from("orders").select("id,status").eq("order_number",m[1]).maybeSingle();if(error)throw error;if(!order)return send(chat,"Order পাওয়া যায়নি।");const {error:up}=await s.from("orders").update({status:m[2].toLowerCase(),updated_at:new Date().toISOString()}).eq("id",order.id);if(up)throw up;return send(chat,"Order status আপডেট হয়েছে।",[[{text:"Orders",callback_data:"menu:orders"},{text:"Menu",callback_data:"menu:home"}]])}
 m=text.match(/^\/stock\s+([\w-]+)\s+(\d+)$/i);
 if(m){const {data,error}=await s.from("products").update({stock_quantity:Number(m[2]),updated_at:new Date().toISOString()}).eq("id",m[1]).select("name,stock_quantity").maybeSingle();if(error)throw error;if(!data)return send(chat,"Product ID পাওয়া যায়নি।");return send(chat,`Stock updated: ${data.name} = ${data.stock_quantity}`)}
 m=text.match(/^\/price\s+([\w-]+)\s+(\d+(?:\.\d{1,2})?)$/i);
 if(m){const {data,error}=await s.from("products").update({regular_price:Number(m[2]),updated_at:new Date().toISOString()}).eq("id",m[1]).select("name,regular_price").maybeSingle();if(error)throw error;if(!data)return send(chat,"Product ID পাওয়া যায়নি।");return send(chat,`Price updated: ${data.name} = ${money(data.regular_price)}`)}
 m=text.match(/^\/delivery\s+(\d+(?:\.\d{1,2})?)$/i);
 if(m){const {error}=await s.from("website_settings").upsert({key:"delivery_charge_default",value:{amount:Number(m[1])},is_public:true},{onConflict:"key"});if(error)throw error;return send(chat,"Default delivery charge saved: "+money(m[1]))}
 m=text.match(/^\/category\s+([^|]{2,60})\s*\|\s*([a-z0-9-]{2,60})$/i);
 if(m){const {error}=await s.from("categories").insert({name:m[1].trim(),slug:m[2].toLowerCase(),is_active:true});if(error)throw error;return send(chat,"Category created: "+m[1])}
 m=text.match(/^\/coupon\s+([A-Z0-9_-]{3,30})\s*\|\s*(fixed|percentage)\s*\|\s*(\d+(?:\.\d{1,2})?)$/i);
 if(m){const {error}=await s.from("coupons").insert({code:m[1].toUpperCase(),discount_type:m[2].toLowerCase(),discount_value:Number(m[3]),is_active:true});if(error)throw error;return send(chat,"Coupon created: "+m[1])}
 m=text.match(/^\/pay\s+([\w-]+)\s+(paid|failed|refunded)$/i);
 if(m){const {data,error}=await s.from("payments").update({status:m[2].toLowerCase(),verified_at:new Date().toISOString()}).eq("id",m[1]).select("id,status").maybeSingle();if(error)throw error;if(!data)return send(chat,"Payment পাওয়া যায়নি।");return send(chat,"Payment status updated: "+data.status)}
 return send(chat,"Command বুঝতে পারিনি। /menu লিখুন।\n\n/stock PRODUCT_UUID 20\n/price PRODUCT_UUID 2500\n/status ORDER_NUMBER processing\n/delivery 80\n/category Name | slug\n/coupon CODE | percentage | 10\n/pay PAYMENT_UUID paid");
}
export async function POST(req:NextRequest){
 const secret=process.env.TELEGRAM_WEBHOOK_SECRET;
 if(!secret||req.headers.get("x-telegram-bot-api-secret-token")!==secret) return NextResponse.json({ok:false},{status:401});
 try{
  const update=await req.json();
  const adminId=String(process.env.TELEGRAM_ADMIN_ID||"");
  const message=update.message;
  const callback=update.callback_query;
  const chatId=Number(message?.chat?.id ?? callback?.message?.chat?.id);
  const fromId=String(message?.from?.id ?? callback?.from?.id ?? "");
  if(!adminId||fromId!==adminId||!Number.isFinite(chatId)) return NextResponse.json({ok:true});
  if(callback){
   await tg("answerCallbackQuery",{callback_query_id:callback.id});
   const [kind,id,action]=String(callback.data||"").split(":");
   if(kind==="menu") await view(chatId,id);
   else if(kind==="review"){const {error}=await db().from("reviews").update({is_approved:action==="approve"}).eq("id",id);if(error)throw error;await send(chatId,"Review moderation updated.",[[{text:"Reviews",callback_data:"menu:reviews"},{text:"Menu",callback_data:"menu:home"}]])}
   else await view(chatId,"home");
  }else if(message?.text){await handleText(chatId,String(message.text).slice(0,1000))}
  return NextResponse.json({ok:true});
 }catch(error){
  console.error("Telegram admin webhook error",error);
  return NextResponse.json({ok:false,error:"Webhook processing failed"},{status:500});
 }
}
