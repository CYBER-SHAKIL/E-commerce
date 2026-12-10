"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
import StoreChrome from "@/components/StoreChrome";
import {reportWebsiteIssue} from "@/lib/monitoring-client";

function normalizePhone(value:string){
 const raw=value.trim().replace(/[\s()-]/g,"");
 if(/^01[3-9]\d{8}$/.test(raw)) return "+88"+raw;
 if(/^8801[3-9]\d{8}$/.test(raw)) return "+"+raw;
 return raw;
}
function isValidPhone(value:string){
 return /^\+[1-9]\d{7,14}$/.test(value);
}

export default function Auth(){
 const sb=createClient();
 const [kind,setKind]=useState<"signin"|"signup">("signin");
 const [identity,setIdentity]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[name,setName]=useState(""),[address,setAddress]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[showPassword,setShowPassword]=useState(false),[showRegisterPassword,setShowRegisterPassword]=useState(false),[showConfirm,setShowConfirm]=useState(false),[resetMode,setResetMode]=useState(false),[resetStep,setResetStep]=useState<"identity"|"password">("identity"),[resetIdentity,setResetIdentity]=useState(""),[pendingConfirmationEmail,setPendingConfirmationEmail]=useState(""),[newPassword,setNewPassword]=useState(""),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  if(params.get("mode")==="signup")setKind("signup");
  const initial=params.get("identifier")||params.get("email");if(initial)setIdentity(initial);
  const {data:{subscription}}=sb.auth.onAuthStateChange((event)=>{
   if(event==="PASSWORD_RECOVERY"){setResetMode(true);setResetStep("password");setMsg("Email-এর Reset Password Link যাচাই হয়েছে। এখন নতুন Password সেট করুন।");}
  });
  if(params.get("mode")==="recovery"){setResetMode(true);setResetStep("password");setMsg("Reset link খুলেছে। এখন নতুন Password সেট করুন।");}
  return ()=>subscription.unsubscribe();
 },[]);

 async function submit(e:React.FormEvent){
  e.preventDefault();setMsg("");
  if(password.length<6){setMsg("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");return}
  if(kind==="signup"&&password!==confirm){setMsg("দুইটি পাসওয়ার্ড মিলছে না।");return}
  setBusy(true);
  if(kind==="signup"){
   const normalizedPhone=normalizePhone(phone);
   if(!isValidPhone(normalizedPhone)){setBusy(false);setMsg("সঠিক বাংলাদেশি মোবাইল নম্বর দিন। উদাহরণ: 01XXXXXXXXX");return}
   const requiredEmail=email.trim().toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requiredEmail)){setBusy(false);setMsg("সঠিক Email address লিখুন।");return}
   // Register with email/password only. Keep phone as customer contact metadata;
   // this does not require Supabase Phone Auth or SMS signup to be enabled.
   const {data,error}=await sb.auth.signUp({
    email:requiredEmail,
    password,
    options:{data:{
     full_name:name.trim(),
     phone:normalizedPhone,
     phone_number:phone.trim(),
     address:address.trim()
    },emailRedirectTo:"https://shakil-ecommerce-bd.vercel.app/auth"}
   });
   setBusy(false);
   if(error){void reportWebsiteIssue({feature:"Account / Register",message:error.message});setMsg(error.message);return}
   if(!data.user){setMsg("Account তৈরি করা যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।");return}
   setKind("signin");setIdentity(requiredEmail);setPassword("");setConfirm("");
   if(!data.session){
    setPendingConfirmationEmail(requiredEmail);
    if(data.user.identities?.length===0){
     setMsg("এই Email দিয়ে Account আগে থেকেই আছে। Login করুন অথবা Password ভুলে গেলে Forgotten Password ব্যবহার করুন। Confirmation pending থাকলে নিচের Resend Confirmation Link চাপুন।");
    }else{
     setMsg("Registration request গ্রহণ করা হয়েছে। Email confirmation প্রয়োজন। Inbox/Spam-এ না পেলে নিচের Resend Confirmation Link চাপুন।");
    }
   }else{
    setPendingConfirmationEmail("");
    setMsg("Account সফলভাবে তৈরি হয়েছে। এখন Email ও Password দিয়ে Login করতে পারবেন।");
   }
   window.history.replaceState(null,"","/auth?identifier="+encodeURIComponent(requiredEmail));
  }else{
   const value=identity.trim().toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)){setBusy(false);setMsg("সঠিক Email address লিখুন।");return}
   const credentials={email:value,password};
   const {data,error}=await sb.auth.signInWithPassword(credentials);
   setBusy(false);
   if(error){void reportWebsiteIssue({feature:"Account / Login",message:error.message});setMsg(error.message);return}
   const {data:admin}=await sb.from("admins").select("is_active").eq("user_id",data.user.id).maybeSingle();
   const params=new URLSearchParams(location.search),requested=params.get("next")||"/account";
   const safeNext=requested.startsWith("/")&&!requested.startsWith("//")?requested:"/account";
   location.href=admin?.is_active?"/admin":safeNext;
  }
 }
 async function resendConfirmation(){
  if(!pendingConfirmationEmail)return;
  setBusy(true);
  const {error}=await sb.auth.resend({type:"signup",email:pendingConfirmationEmail,options:{emailRedirectTo:"https://shakil-ecommerce-bd.vercel.app/auth"}});
  setBusy(false);
  if(error){
   void reportWebsiteIssue({feature:"Account / Resend Confirmation",message:error.message});
   setMsg(/already confirmed/i.test(error.message)?"এই Email ইতিমধ্যে confirm করা হয়েছে। সরাসরি Login করুন।":"Confirmation email পাঠানো যায়নি: "+error.message);
   return;
  }
  setMsg("Confirmation link পাঠানোর অনুরোধ সফল হয়েছে। Inbox ও Spam Folder দেখুন।");
 }
 async function forgot(){setResetMode(true);setResetStep("identity");setResetIdentity(identity.trim());setNewPassword("");setMsg("");}
 async function sendResetLink(e:React.FormEvent){
  e.preventDefault();setMsg("");const value=resetIdentity.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)){setMsg("সঠিক Email address লিখুন।");return}
  setBusy(true);
  const result=await sb.auth.resetPasswordForEmail(value,{redirectTo:`${window.location.origin}/auth?mode=recovery`});
  setBusy(false);
  if(result.error){void reportWebsiteIssue({feature:"Account / Password Reset",message:result.error.message});setMsg("Password reset link পাঠানো যায়নি। Email address যাচাই করে আবার চেষ্টা করুন।");return}
  setResetIdentity(value);setMsg("আপনার Email-এ Password Reset Link পাঠানো হয়েছে। Inbox অথবা Spam Folder দেখুন।");
 }
 async function saveNewPassword(e:React.FormEvent){
  e.preventDefault();if(newPassword.length<6){setMsg("নতুন Password কমপক্ষে ৬ অক্ষরের হতে হবে।");return}setBusy(true);const {error}=await sb.auth.updateUser({password:newPassword});setBusy(false);
  if(error){void reportWebsiteIssue({feature:"Account / Password Update",message:error.message});setMsg(error.message);return}await sb.auth.signOut();setResetMode(false);setResetStep("identity");setIdentity(resetIdentity);setPassword("");setNewPassword("");
  window.history.replaceState(null,"","/auth?identifier="+encodeURIComponent(resetIdentity));setMsg("Password সফলভাবে পরিবর্তন হয়েছে। নতুন Password দিয়ে Login করুন।");
 }
 return <><StoreChrome/><main className="auth-page"><div className="auth-crumb"><Link href="/">⌂</Link><span>/</span>{resetMode?"Reset Password":kind==="signin"?"Login":"Register"}</div><section className="auth-card"><h1>{resetMode?"Reset Password":kind==="signin"?"Account Login":"Register Account"}</h1>
 {resetMode?(resetStep==="identity"?<form onSubmit={sendResetLink}><label className="auth-label">Account Email<input required type="email" value={resetIdentity} onChange={e=>setResetIdentity(e.target.value)} placeholder="Enter your registered email" autoComplete="email"/></label><button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Send Reset Link"}</button><button type="button" className="auth-outline" onClick={()=>{setResetMode(false);setMsg("")}}>Back to Login</button></form>:<form onSubmit={saveNewPassword}><label className="auth-label">New Password<input required minLength={6} type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 6 characters" autoComplete="new-password"/></label><button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Update Password"}</button></form>):kind==="signin"?<form onSubmit={submit}>
 <label className="auth-label">Email Address (ইমেইল)<input required type="email" value={identity} onChange={e=>setIdentity(e.target.value)} placeholder="Enter your email address" autoComplete="email"/></label>
 <div className="auth-label-row"><label>Password (পাসওয়ার্ড)</label></div><div className="password-wrap"><input className="auth-input" required type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" autoComplete="current-password"/><button type="button" className="password-toggle" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11.8 11.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.9"/><path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1.2 0 2.3-.2 3.3-.6"/></svg>:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div>
 <div className="forgot-row"><button type="button" className="auth-link" onClick={forgot}>Forgotten Password?</button></div>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Login"}</button>
 <div className="auth-divider">Don't have an account?</div><button type="button" className="auth-outline" onClick={()=>{setKind("signup");setMsg("")}}>Create Your Account</button>
 </form>:<form onSubmit={submit}>
 <label className="auth-label">Name (আপনার নাম) *<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Name" autoComplete="name"/></label>
 <label className="auth-label">Phone Number (ফোন নম্বর) *<input required type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="01XXXXXXXXX" autoComplete="tel"/></label>
 <label className="auth-label">Email (আপনার ইমেইল) *<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" autoComplete="email"/></label>
 <label className="auth-label">Address (আপনার ঠিকানা) *<textarea required value={address} onChange={e=>setAddress(e.target.value)} placeholder="Address"/></label>
 <label className="auth-label">Password (পাসওয়ার্ড) *<div className="password-wrap"><input required minLength={6} type={showRegisterPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Min 6 characters" autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setShowRegisterPassword(!showRegisterPassword)} aria-label="Toggle password visibility">{showRegisterPassword?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11.8 11.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.9"/><path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1.2 0 2.3-.2 3.3-.6"/></svg>:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div></label>
 <label className="auth-label">Confirm Password (কনফার্ম পাসওয়ার্ড) *<div className="password-wrap"><input required type={showConfirm?"text":"password"} value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Confirm Password" autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setShowConfirm(!showConfirm)} aria-label="Toggle confirm password visibility">{showConfirm?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11.8 11.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.9"/><path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1.2 0 2.3-.2 3.3-.6"/></svg>:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div></label>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Register"}</button><div className="auth-divider">Already have an account?</div><button type="button" className="auth-outline" onClick={()=>{setKind("signin");setMsg("")}}>Login</button>
 </form>}{msg&&<p className="auth-message" role="status">{msg}</p>}{pendingConfirmationEmail&&!resetMode&&<button type="button" className="auth-outline" disabled={busy} onClick={resendConfirmation}>{busy?"Please wait...":"Resend Confirmation Link"}</button>}</section></main></>;
}
