"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
import StoreChrome from "@/components/StoreChrome";
import {reportWebsiteIssue} from "@/lib/monitoring-client";

function normalizePhone(value:string){
 const raw=value.trim().replace(/[\\s()-]/g,"");
 if(/^01[3-9]\\d{8}$/.test(raw)) return "+88"+raw;
 if(/^8801[3-9]\\d{8}$/.test(raw)) return "+"+raw;
 return raw;
}
function isValidPhone(value:string){
 return /^\\+[1-9]\\d{7,14}$/.test(value);
}

export default function Auth(){
 const sb=createClient();
 const [kind,setKind]=useState<"signin"|"signup">("signin");
 const [identity,setIdentity]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[name,setName]=useState(""),[address,setAddress]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[showPassword,setShowPassword]=useState(false),[showRegisterPassword,setShowRegisterPassword]=useState(false),[showConfirm,setShowConfirm]=useState(false),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{const params=new URLSearchParams(window.location.search);if(params.get("mode")==="signup")setKind("signup");const initial=params.get("identifier")||params.get("email");if(initial)setIdentity(initial)},[]);

 async function submit(e:React.FormEvent){
  e.preventDefault();setMsg("");
  if(password.length<6){setMsg("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");return}
  if(kind==="signup"&&password!==confirm){setMsg("দুইটি পাসওয়ার্ড মিলছে না।");return}
  setBusy(true);
  if(kind==="signup"){
   const normalizedPhone=normalizePhone(phone);
   if(!isValidPhone(normalizedPhone)){setBusy(false);setMsg("সঠিক বাংলাদেশি মোবাইল নম্বর দিন। উদাহরণ: 01XXXXXXXXX");return}
   const optionalEmail=email.trim();
   if(optionalEmail&&!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(optionalEmail)){setBusy(false);setMsg("সঠিক Email address লিখুন অথবা ফাঁকা রাখুন।");return}
   const payload=optionalEmail
    ? {email:optionalEmail,password,options:{data:{full_name:name.trim(),phone:normalizedPhone,address:address.trim()}}}
    : {phone:normalizedPhone,password,options:{data:{full_name:name.trim(),email:optionalEmail||null,address:address.trim()}}};
   const {data,error}=await sb.auth.signUp(payload as Parameters<typeof sb.auth.signUp>[0]);
   setBusy(false);
   if(error){void reportWebsiteIssue({feature:"Account / Register",message:error.message});setMsg(error.message);return}
   if(!data.user||!data.session){
    setMsg("Account তৈরি করার জন্য Supabase Auth-এ Phone provider চালু এবং Phone/Email confirmation বন্ধ করতে হবে। সেটিংস চালু না থাকায় এখনই Login করা যাচ্ছে না।");
    return;
   }
   const loginId=optionalEmail||normalizedPhone;
   setKind("signin");setIdentity(loginId);setPassword("");setConfirm("");
   setMsg("Account তৈরি হয়েছে। এখন আপনার Password দিয়ে Login করুন।");
   window.history.replaceState(null,"","/auth?identifier="+encodeURIComponent(loginId));
  }else{
   const value=identity.trim();
   const normalizedPhone=normalizePhone(value);
   const credentials=value.includes("@")?{email:value,password}:{phone:normalizedPhone,password};
   if(!value.includes("@")&&!isValidPhone(normalizedPhone)){setBusy(false);setMsg("আপনার রেজিস্টার করা Email অথবা সঠিক Phone number লিখুন।");return}
   const {data,error}=await sb.auth.signInWithPassword(credentials);
   setBusy(false);
   if(error){void reportWebsiteIssue({feature:"Account / Login",message:error.message});setMsg(error.message);return}
   const {data:admin}=await sb.from("admins").select("is_active").eq("user_id",data.user.id).maybeSingle();
   const params=new URLSearchParams(location.search),requested=params.get("next")||"/account";
   const safeNext=requested.startsWith("/")&&!requested.startsWith("//")?requested:"/account";
   location.href=admin?.is_active?"/admin":safeNext;
  }
 }
 async function forgot(){
  const value=identity.trim();
  if(!value.includes("@")){setMsg("Password reset-এর জন্য account-এর Email address প্রয়োজন।");return}
  const {error}=await sb.auth.resetPasswordForEmail(value,{redirectTo:location.origin+"/auth"});
  if(error)void reportWebsiteIssue({feature:"Account / Password Reset",message:error.message});
  setMsg(error?error.message:"Password reset link ইমেইলে পাঠানো হয়েছে।");
 }
 return <><StoreChrome/><main className="auth-page"><div className="auth-crumb"><Link href="/">⌂</Link><span>/</span>{kind==="signin"?"Login":"Register"}</div><section className="auth-card"><h1>{kind==="signin"?"Account Login":"Register Account"}</h1>
 {kind==="signin"?<form onSubmit={submit}>
 <label className="auth-label">Email অথবা Phone Number<input required type="text" value={identity} onChange={e=>setIdentity(e.target.value)} placeholder="Email / 01XXXXXXXXX" autoComplete="username"/></label>
 <div className="auth-label-row"><label>Password (পাসওয়ার্ড)</label></div><div className="password-wrap"><input className="auth-input" required type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" autoComplete="current-password"/><button type="button" className="password-toggle" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>:<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div>
 <div className="forgot-row"><button type="button" className="auth-link" onClick={forgot}>Forgotten Password?</button></div>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Login"}</button>
 <div className="auth-divider">Don't have an account?</div><button type="button" className="auth-outline" onClick={()=>{setKind("signup");setMsg("")}}>Create Your Account</button>
 </form>:<form onSubmit={submit}>
 <label className="auth-label">Name (আপনার নাম) *<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Name" autoComplete="name"/></label>
 <label className="auth-label">Phone Number (ফোন নম্বর) *<input required type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="01XXXXXXXXX" autoComplete="tel"/></label>
 <label className="auth-label">Email (ঐচ্ছিক)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address (optional)" autoComplete="email"/></label>
 <label className="auth-label">Address (আপনার ঠিকানা) *<textarea required value={address} onChange={e=>setAddress(e.target.value)} placeholder="Address"/></label>
 <label className="auth-label">Password (পাসওয়ার্ড) *<div className="password-wrap"><input required minLength={6} type={showRegisterPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Min 6 characters" autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setShowRegisterPassword(!showRegisterPassword)} aria-label="Toggle password visibility">{showRegisterPassword?<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>:<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div></label>
 <label className="auth-label">Confirm Password (কনফার্ম পাসওয়ার্ড) *<div className="password-wrap"><input required type={showConfirm?"text":"password"} value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Confirm Password" autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setShowConfirm(!showConfirm)} aria-label="Toggle confirm password visibility">{showConfirm?<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>:<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div></label>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Register"}</button><div className="auth-divider">Already have an account?</div><button type="button" className="auth-outline" onClick={()=>{setKind("signin");setMsg("")}}>Login</button>
 </form>}{msg&&<p className="auth-message" role="status">{msg}</p>}</section></main></>;
}
