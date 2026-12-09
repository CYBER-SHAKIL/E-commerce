import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const supabase = await createClient();
  if (code) await supabase.auth.exchangeCodeForSession(code);
  const { data: { user } } = await supabase.auth.getUser();
  let destination = "/account";
  if (user) {
    const { data: admin } = await supabase.from("admins").select("is_active").eq("user_id", user.id).maybeSingle();
    if (admin?.is_active) destination = "/admin";
    else {
      const requested = url.searchParams.get("next") || "/account";
      if (requested.startsWith("/") && !requested.startsWith("//")) destination = requested;
    }
  }
  return NextResponse.redirect(new URL(destination, url.origin));
}
