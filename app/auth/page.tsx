"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
import StoreChrome from "@/components/StoreChrome";
import {reportWebsiteIssue} from "@/lib/monitoring-client";
export default function Auth(){
 const sb=createClient();
 const [kind,setKind]=useState<"signin"|"signup">("signin");
 const [identity,setIdentity]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[name,setName]=useState(""),[address,setAddress]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[showPassword,setShowPassword]=useState(false),[showRegisterPassword,setShowRegisterPassword]=useState(false),[showConfirm,setShowConfirm]=useState(false),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false),[success,setSuccess]=useState(false);
 useEffect(()=>{const params=new URLSearchParams(window.location.search);if(params.get("mode")==="signup")setKind("signup");const initial=params.get("email");if(initial){setIdentity(initial);setEmail(initial)}},[]);
 
 async function submit(e:React.FormEvent){e.preventDefault();setMsg("");if(password.length<6){setMsg("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");return}if(kind==="signup"&&password!==confirm){setMsg("দুইটি পাসওয়ার্ড মিলছে না।");return}setBusy(true);
 if(kind==="signup"){
  if(!email.trim()){setBusy(false);setMsg("একটি সচল ইমেইল ঠিকানা দিতে হবে।");return}
  const {data,error}=await sb.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim(),phone:phone.trim(),address:address.trim()},emailRedirectTo:location.origin+"/auth/callback?next=%2Faccount"}});
  setBusy(false);
  if(error){void reportWebsiteIssue({feature:"Account / Register",message:error.message});setMsg(error.message);return}
  if(!data.user){setMsg("রেজিস্ট্রেশন সম্পন্ন হয়নি। আবার চেষ্টা করুন।");return}
  if(data.user.identities?.length===0){setMsg("এই ইমেইল দিয়ে আগে থেকেই account আছে। Login করুন অথবা password reset ব্যবহার করুন।");return}
  setSuccess(true);setMsg("রেজিস্ট্রেশন সম্পন্ন। Login করার আগে আপনার ইমেইল inbox থেকে verification link-এ click করুন।");
 }else{
  const value=identity.trim();if(!value.includes("@")){setBusy(false);setMsg("Login করার জন্য আপনার রেজিস্টার করা Gmail/ইমেইল লিখুন।");return}
  const {data,error}=await sb.auth.signInWithPassword({email:value,password});setBusy(false);
  if(error){void reportWebsiteIssue({feature:"Account / Login",message:error.message});setMsg(error.message);return}
  const {data:admin}=await sb.from("admins").select("is_active").eq("user_id",data.user.id).maybeSingle();
  const params=new URLSearchParams(location.search),requested=params.get("next")||"/account";
  const safeNext=requested.startsWith("/")&&!requested.startsWith("//")?requested:"/account";
  location.href=admin?.is_active?"/admin":safeNext;
 }
 }
 async function forgot(){const value=identity.trim();if(!value.includes("@")){setMsg("Password reset-এর জন্য account email লিখুন।");return}const {error}=await sb.auth.resetPasswordForEmail(value,{redirectTo:location.origin+"/auth"});if(error)void reportWebsiteIssue({feature:"Account / Password Reset",message:error.message});setMsg(error?error.message:"Password reset link ইমেইলে পাঠানো হয়েছে।")}
 return <><StoreChrome/><main className="auth-page"><div className="auth-crumb"><Link href="/">⌂</Link><span>/</span>{kind==="signin"?"Login":"Register"}</div><section className="auth-card"><h1>{kind==="signin"?"Account Login":"Register Account"}</h1>
 {kind==="signin"?<form onSubmit={submit}>
 <label className="auth-label">Email (আপনার ইমেইল)<input required type="email" value={identity} onChange={e=>setIdentity(e.target.value)} placeholder="Email address" autoComplete="username"/></label>
 <div className="auth-label-row"><label>Password (পাসওয়ার্ড)</label></div><div className="password-wrap"><input className="auth-input" required type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" autoComplete="current-password"/><button type="button" className="password-toggle" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>:<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div>
 <div className="forgot-row"><button type="button" className="auth-link" onClick={forgot}>Forgotten Password?</button></div>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Login"}</button>
 <div className="auth-divider">Don't have an account?</div><button type="button" className="auth-outline" onClick={()=>{setKind("signup");setMsg("")}}>Create Your Account</button>
 </form>:<form onSubmit={submit}>
 <label className="auth-label">Name (আপনার নাম) *<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Name" autoComplete="name"/></label>
 <label className="auth-label">Email (আপনার ইমেইল) *<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" autoComplete="email"/></label>
 <label className="auth-label">Phone (আপনার ফোন নম্বর) *<input required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+8801XXXXXXXXX" autoComplete="tel"/></label>
 <label className="auth-label">Address (আপনার ঠিকানা) *<textarea required value={address} onChange={e=>setAddress(e.target.value)} placeholder="Address"/></label>
 <label className="auth-label">Password (পাসওয়ার্ড) *<div className="password-wrap"><input required minLength={6} type={showRegisterPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Min 6 characters" autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setShowRegisterPassword(!showRegisterPassword)} aria-label="Toggle password visibility">{showRegisterPassword?<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>:<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div></label>
 <label className="auth-label">Confirm Password (কনফার্ম পাসওয়ার্ড) *<div className="password-wrap"><input required type={showConfirm?"text":"password"} value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Confirm Password" autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setShowConfirm(!showConfirm)} aria-label="Toggle confirm password visibility">{showConfirm?<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>:<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div></label>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Register"}</button><div className="auth-divider">Already have an account?</div><button type="button" className="auth-outline" onClick={()=>{setKind("signin");setMsg("")}}>Login</button>
 </form>}{msg&&<p className="auth-message" role="status">{msg}</p>}</section></main>
 {success&&<div className="success-backdrop"><section className="success-card auth-success-card" role="dialog" aria-modal="true" aria-labelledby="register-success-title"><div className="success-icon">✓</div><h2 id="register-success-title">Account Created Successfully!</h2><p>আপনার account তৈরি হয়েছে। Login করার আগে <b>{email}</b> inbox থেকে verification link-এ click করে email verify করুন।</p><p className="muted">Inbox-এ না পেলে Spam/Junk folder-ও দেখুন। Verify করার পর Login করুন।</p><button className="primary" onClick={()=>{setSuccess(false);setKind("signin");setIdentity(email.trim());setPassword("");setConfirm("");window.history.replaceState(null,"","/auth?mode=signin&email="+encodeURIComponent(email.trim()))}}>Go to Login</button></section></div>}
 </>;
}