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
function isValidPhone(value:string){return /^\+[1-9]\d{7,14}$/.test(value)}

export default function Auth(){
 const sb=createClient();
 const [kind,setKind]=useState<"signin"|"signup">("signin");
 const [identity,setIdentity]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[name,setName]=useState(""),[address,setAddress]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[otp,setOtp]=useState(""),[pendingPhone,setPendingPhone]=useState(""),[otpStep,setOtpStep]=useState(false),[resetMode,setResetMode]=useState(false),[resetStep,setResetStep]=useState<"identity"|"otp"|"password">("identity"),[resetIdentity,setResetIdentity]=useState(""),[newPassword,setNewPassword]=useState(""),[passwordWrong,setPasswordWrong]=useState(false),[showPassword,setShowPassword]=useState(false),[showRegisterPassword,setShowRegisterPassword]=useState(false),[showConfirm,setShowConfirm]=useState(false),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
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
   if(optionalEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(optionalEmail)){setBusy(false);setMsg("সঠিক Email address লিখুন অথবা ফাঁকা রাখুন।");return}
   // Phone is the primary Supabase Auth identity; email is optional profile metadata.
   const {data,error}=await sb.auth.signUp({phone:normalizedPhone,password,options:{data:{full_name:name.trim(),email:optionalEmail||null,address:address.trim()}}});
   setBusy(false);
   if(error){void reportWebsiteIssue({feature:"Account / Register",message:error.message});setMsg(error.message);return}
   if(!data.user){setMsg("Account তৈরি করা যায়নি। আবার চেষ্টা করুন।");return}
   if(data.session){
    await sb.auth.signOut();
    setIdentity(normalizedPhone);setKind("signin");setPassword("");setConfirm("");
    setMsg("Account তৈরি হয়েছে। এখন ফোন নম্বর ও Password দিয়ে Login করুন।");
    window.history.replaceState(null,"","/auth?identifier="+encodeURIComponent(normalizedPhone));
   }else{
    setPendingPhone(normalizedPhone);setOtp("");setOtpStep(true);
    setMsg("আপনার ফোনে ৬ সংখ্যার SMS OTP পাঠানো হয়েছে। OTP দিয়ে নম্বর Verify করুন।");
   }
  }else{
   const value=identity.trim(),normalizedPhone=normalizePhone(value);
   if(!value.includes("@")&&!isValidPhone(normalizedPhone)){setBusy(false);setMsg("আপনার রেজিস্টার করা Phone number লিখুন।");return}
   // Phone-based accounts authenticate with the verified phone number.
   const credentials=value.includes("@")?{email:value,password}:{phone:normalizedPhone,password};
   const {data,error}=await sb.auth.signInWithPassword(credentials);
   setBusy(false);
   if(error){const invalid=/invalid login credentials|invalid email or password/i.test(error.message);setPasswordWrong(invalid);void reportWebsiteIssue({feature:"Account / Login",message:error.message});setMsg(invalid?"Password ভুল হয়েছে। আবার চেষ্টা করুন।":error.message);return} setPasswordWrong(false);
   const {data:admin}=await sb.from("admins").select("is_active").eq("user_id",data.user.id).maybeSingle();
   const params=new URLSearchParams(location.search),requested=params.get("next")||"/account";
   const safeNext=requested.startsWith("/")&&!requested.startsWith("//")?requested:"/account";
   location.href=admin?.is_active?"/admin":safeNext;
  }
 }
 async function verifyPhone(e:React.FormEvent){
  e.preventDefault();setMsg("");
  if(!/^\d{6}$/.test(otp.trim())){setMsg("৬ সংখ্যার OTP লিখুন।");return}
  setBusy(true);
  const {error}=await sb.auth.verifyOtp({phone:pendingPhone,token:otp.trim(),type:"sms"});
  setBusy(false);
  if(error){void reportWebsiteIssue({feature:"Account / Phone Verification",message:error.message});setMsg(error.message);return}
  await sb.auth.signOut();
  setOtpStep(false);setKind("signin");setIdentity(pendingPhone);setPassword("");
  window.history.replaceState(null,"","/auth?identifier="+encodeURIComponent(pendingPhone));
  setMsg("ফোন নম্বর Verify হয়েছে এবং Account তৈরি সম্পন্ন। এখন শুধু Password দিয়ে Login করুন।");
 }
 async function resendOtp(){
  if(!pendingPhone)return;
  setBusy(true);setMsg("");
  const {error}=await sb.auth.resend({type:"sms",phone:pendingPhone});
  setBusy(false);
  if(error){void reportWebsiteIssue({feature:"Account / OTP Resend",message:error.message});setMsg(error.message);return}
  setMsg("নতুন OTP SMS পাঠানো হয়েছে।");
 }
 async function forgot(){
  setResetIdentity(identity.trim());setResetMode(true);setResetStep("identity");setOtp("");setNewPassword("");setMsg("");
 }
 async function sendResetOtp(e:React.FormEvent){
  e.preventDefault();setMsg("");
  const value=resetIdentity.trim(),phoneValue=normalizePhone(value);
  if(!value.includes("@")&&!isValidPhone(phoneValue)){setMsg("সঠিক Email অথবা Phone number লিখুন।");return}
  setBusy(true);
  const result=value.includes("@")
   ? await sb.auth.resetPasswordForEmail(value)
   : await sb.auth.signInWithOtp({phone:phoneValue,options:{shouldCreateUser:false}});
  setBusy(false);
  if(result.error){void reportWebsiteIssue({feature:"Account / Password Reset",message:result.error.message});setMsg("OTP পাঠানো যায়নি। নম্বর/Email যাচাই করে আবার চেষ্টা করুন।");return}
  setResetIdentity(value.includes("@")?value:phoneValue);setResetStep("otp");
  setMsg(value.includes("@")?"আপনার Email-এ Password Reset OTP পাঠানো হয়েছে।":"আপনার ফোনে Password Reset SMS OTP পাঠানো হয়েছে।");
 }
 async function verifyResetOtp(e:React.FormEvent){
  e.preventDefault();if(!/^\d{6}$/.test(otp.trim())){setMsg("৬ সংখ্যার OTP লিখুন।");return}
  setBusy(true);
  const emailMode=resetIdentity.includes("@");
  const result=emailMode
   ? await sb.auth.verifyOtp({email:resetIdentity,token:otp.trim(),type:"recovery"})
   : await sb.auth.verifyOtp({phone:resetIdentity,token:otp.trim(),type:"sms"});
  setBusy(false);
  if(result.error){void reportWebsiteIssue({feature:"Account / Password Reset OTP",message:result.error.message});setMsg("OTP সঠিক নয় অথবা মেয়াদ শেষ হয়েছে। আবার চেষ্টা করুন।");return}
  setResetStep("password");setMsg("OTP Verify হয়েছে। এখন নতুন Password সেট করুন।");
 }
 async function saveNewPassword(e:React.FormEvent){
  e.preventDefault();if(newPassword.length<6){setMsg("নতুন Password কমপক্ষে ৬ অক্ষরের হতে হবে।");return}
  setBusy(true);const {error}=await sb.auth.updateUser({password:newPassword});setBusy(false);
  if(error){void reportWebsiteIssue({feature:"Account / Password Update",message:error.message});setMsg(error.message);return}
  await sb.auth.signOut();setResetMode(false);setResetStep("identity");setIdentity(resetIdentity);setPassword("");setNewPassword("");setOtp("");
  window.history.replaceState(null,"","/auth?identifier="+encodeURIComponent(resetIdentity));
  setMsg("Password সফলভাবে পরিবর্তন হয়েছে। নতুন Password দিয়ে Login করুন।");
 }

 return <><StoreChrome/><main className="auth-page"><div className="auth-crumb"><Link href="/">⌂</Link><span>/</span>{resetMode?"Reset Password":otpStep?"Phone Verification":kind==="signin"?"Login":"Register"}</div><section className="auth-card"><h1>{resetMode?"Reset Password":otpStep?"Verify Phone Number":kind==="signin"?"Account Login":"Register Account"}</h1>
 {resetMode?(resetStep==="identity"?<form onSubmit={sendResetOtp}>
 <label className="auth-label">Account Email অথবা Phone Number<input required value={resetIdentity} onChange={e=>setResetIdentity(e.target.value)} placeholder="Email / 01XXXXXXXXX"/></label>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Send OTP"}</button>
 <button type="button" className="auth-outline" onClick={()=>{setResetMode(false);setMsg("")}}>Back to Login</button>
 </form>:resetStep==="otp"?<form onSubmit={verifyResetOtp}>
 <label className="auth-label">৬ সংখ্যার OTP<input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="Enter OTP"/></label>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Verify OTP"}</button>
 <button type="button" className="auth-outline" onClick={()=>setResetStep("identity")}>Change Email / Phone</button>
 </form>:<form onSubmit={saveNewPassword}>
 <label className="auth-label">New Password<input required minLength={6} type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 6 characters"/></label>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Update Password"}</button>
 </form>):otpStep?<form onSubmit={verifyPhone}>
 <p className="auth-message">আমরা {pendingPhone} নম্বরে ৬ সংখ্যার OTP পাঠিয়েছি। SMS থেকে কোডটি লিখুন।</p>
 <label className="auth-label">SMS Verification Code<input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="৬ সংখ্যার OTP"/></label>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Verify & Continue"}</button>
 <button type="button" className="auth-outline" disabled={busy} onClick={resendOtp}>Resend OTP</button>
 </form>:kind==="signin"?<form onSubmit={submit}>
 <label className="auth-label">Phone Number<input required type="text" value={identity} onChange={e=>setIdentity(e.target.value)} placeholder="01XXXXXXXXX" autoComplete="username"/></label>
 <div className="auth-label-row"><label>Password (পাসওয়ার্ড)</label></div>
 <div className="password-wrap"><input className={"auth-input"+(passwordWrong?" auth-password-wrong":"")} required type={showPassword?"text":"password"} value={password} onChange={e=>{setPassword(e.target.value);setPasswordWrong(false)}} placeholder="Password" autoComplete="current-password"/><button type="button" className="password-toggle" onClick={()=>setShowPassword(!showPassword)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>:<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div>
 <div className="forgot-row"><button type="button" className="auth-link" onClick={forgot}>Forgotten Password?</button></div>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Login"}</button>
 <div className="auth-divider">Don't have an account?</div><button type="button" className="auth-outline" onClick={()=>{setKind("signup");setMsg("")}}>Create Your Account</button>
 </form>:<form onSubmit={submit}>
 <label className="auth-label">Name (আপনার নাম) *<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Name" autoComplete="name"/></label>
 <label className="auth-label">Phone Number (ফোন নম্বর) *<input required type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="01XXXXXXXXX" autoComplete="tel"/></label>
 <label className="auth-label">Email (ঐচ্ছিক)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address (optional)" autoComplete="email"/></label>
 <label className="auth-label">Address (আপনার ঠিকানা) *<textarea required value={address} onChange={e=>setAddress(e.target.value)} placeholder="Address"/></label>
 <label className="auth-label">Password (পাসওয়ার্ড) *<div className="password-wrap"><input required minLength={6} type={showRegisterPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Min 6 characters" autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setShowRegisterPassword(!showRegisterPassword)} aria-label="Toggle password visibility">{showRegisterPassword?<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>:<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div></label>
 <label className="auth-label">Confirm Password (কনফার্ম পাসওয়ার্ড) *<div className="password-wrap"><input required type={showConfirm?"text":"password"} value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Confirm Password" autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setShowConfirm(!showConfirm)} aria-label="Toggle confirm password visibility">{showConfirm?<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="m3 3 18 18"/></svg>:<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div></label>
 <button className="auth-submit" disabled={busy}>{busy?"Please wait...":"Register"}</button><div className="auth-divider">Already have an account?</div><button type="button" className="auth-outline" onClick={()=>{setKind("signin");setMsg("")}}>Login</button>
 </form>}{msg&&<p className="auth-message" role="status">{msg}</p>}</section></main></>;
}
