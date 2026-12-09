import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
 const secret=process.env.TELEGRAM_WEBHOOK_SECRET;
 if(!secret || req.headers.get("x-setup-secret")!==secret) return NextResponse.json({ok:false},{status:401});
 const token=process.env.TELEGRAM_BOT_TOKEN;
 const domain=process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
 if(!token||!domain) return NextResponse.json({ok:false,error:"Set TELEGRAM_BOT_TOKEN and NEXT_PUBLIC_SITE_URL first."},{status:503});
 const base=domain.startsWith("http")?domain:`https://${domain}`;
 const result=await fetch(`https://api.telegram.org/bot${token}/setWebhook`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({url:`${base}/api/telegram/webhook`,secret_token:secret,allowed_updates:["message","callback_query"],drop_pending_updates:false}),cache:"no-store"});
 const data=await result.json();
 return NextResponse.json(data,{status:result.ok?200:502});
}