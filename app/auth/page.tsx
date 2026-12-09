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
  e.preventDefault();if(!/^\\d{6}$/.test(otp.trim())){setMsg("৬ সংখ্যার OTP লিখুন।");return}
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
