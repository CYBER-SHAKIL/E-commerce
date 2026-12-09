"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
type Category={id:string;name:string;slug:string};
export default function StoreChrome({cartCount=0,onCart}:{cartCount?:number;onCart?:()=>void}){
 const [open,setOpen]=useState(false),[search,setSearch]=useState(false),[term,setTerm]=useState(""),[cats,setCats]=useState<Category[]>([]),[activeNav,setActiveNav]=useState("home"),[activeCategory,setActiveCategory]=useState("all");
 const path=usePathname(),router=useRouter();
 useEffect(()=>{if(path==="/account"||path==="/auth")setActiveNav("account");else if(path==="/")setActiveNav(window.location.hash==="#shop"||window.location.hash==="#offers"?"offers":"home");else setActiveNav("");if(path==="/"){const selected=new URLSearchParams(window.location.search).get("category");setActiveCategory(selected||"all")}},[path]);
 useEffect(()=>{createClient().from("categories").select("id,name,slug").eq("is_active",true).order("sort_order").then(({data})=>setCats((data||[]) as Category[]))},[]);
 useEffect(()=>{document.body.classList.toggle("category-menu-open",open);return()=>document.body.classList.remove("category-menu-open")},[open]);
 const menuCats=useMemo(()=>cats.map(category=>({group:category.name,category})),[cats]);
 const go=(href:string)=>{setOpen(false);router.push(href)};
 const chooseCategory=(key:string,href:string)=>{setActiveCategory(key);setOpen(false);router.push(href)};
 return <>
 <div className="site-header-shell"><div className="topline">WELCOME TO <b>SHAKIL STORE</b> · Smart Shopping, সারা বাংলাদেশে হোম ডেলিভারি</div>
 <header className="header"><div className="wrap headrow">
 <button type="button" className={"menu-toggle "+(open?"is-open":"")} aria-label={open?"Close menu":"Open categories"} aria-expanded={open} onClick={()=>setOpen(v=>!v)}><span></span><span></span><span></span></button>
 <Link className="logo" href="/" aria-label="SHAKIL STORE home"><span>SHAKIL <em>STORE</em></span></Link>
 <nav className="navlinks"><a href="/#shop">Shop</a><Link href="/tracking">Track Order</Link></nav>
 <div className="search"><form onSubmit={e=>{e.preventDefault();go("/?q="+encodeURIComponent(term)+"#shop")}}><input aria-label="Search products" placeholder="Search products..." value={term} onChange={e=>setTerm(e.target.value)}/></form></div>
 <Link className="headbtn account-headbtn" href="/account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21c.5-4.1 3.1-6.3 7.5-6.3s7 2.2 7.5 6.3"/></svg>Account</Link><button className="primary cart-headbtn" onClick={()=>onCart?onCart():go("/?openCart=1")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5L22 8H6"/><circle cx="10" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg>Cart ({cartCount})</button>
 <div className="mobile-head-actions"><button aria-label="Search products" onClick={()=>setSearch(v=>!v)}><svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg></button><Link href="/account" aria-label="Account"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21c.5-4.1 3.1-6.3 7.5-6.3s7 2.2 7.5 6.3"/></svg></Link><button aria-label="Open cart" onClick={()=>onCart?onCart():go("/?openCart=1")}><svg viewBox="0 0 24 24"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5L22 8H6"/><circle cx="10" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg><i>{cartCount}</i></button></div>
 </div></header></div>
 {search&&<div className="mobile-search-panel"><form onSubmit={e=>{e.preventDefault();setSearch(false);go("/?q="+encodeURIComponent(term)+"#shop")}}><input autoFocus type="search" placeholder="Search products..." value={term} onChange={e=>setTerm(e.target.value)}/><button type="submit">Search</button><button type="button" aria-label="Close search" onClick={()=>setSearch(false)}>×</button></form></div>}
 {open&&<div className="drawerback category-side-backdrop" onClick={()=>setOpen(false)}><aside className="drawer category-side-drawer" onClick={e=>e.stopPropagation()}><div className="row" style={{marginBottom:18}}><h2 style={{margin:0,fontSize:20}}>Shop by Category</h2><button className="smallbtn" aria-label="Close categories" onClick={()=>setOpen(false)}>Close ×</button></div><button className={"category-drawer-item "+(activeCategory==="all"?"is-selected":"")} onClick={()=>chooseCategory("all","/#shop")}>All Products <span>›</span></button>{menuCats.map(({group,category})=>{const key=String(category.slug||category.id);return <button className={"category-drawer-item "+(activeCategory===key?"is-selected":"")} key={group} onClick={()=>chooseCategory(key,"/?category="+encodeURIComponent(category.slug||category.id)+"#shop")}>{group}<span>›</span></button>})}</aside></div>}
 <nav className="mobile-bottom-nav" aria-label="Store navigation">
 <Link onClick={e=>{setActiveNav("home");if(path==="/"){e.preventDefault();window.history.replaceState(null,"", "/");window.scrollTo({top:0,behavior:"smooth"});setOpen(false)}}} className={activeNav==="home"&&path==="/"?"active":""} href="/"><svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v11h-6v-7H9v7H3Z"/></svg><small>HOME</small></Link>
 <a onClick={()=>setActiveNav("phone")} className={activeNav==="phone"?"active":""} href="tel:+8801602892579"><svg viewBox="0 0 24 24"><path d="M6.6 2.8 9.4 2l2 4.8-2.1 1.5a15 15 0 0 0 6.4 6.4l1.5-2.1 4.8 2-.8 2.8a3 3 0 0 1-3.3 2.2A17.8 17.8 0 0 1 4.4 6.1a3 3 0 0 1 2.2-3.3Z"/></svg><small>01602892579</small></a>
 <Link onClick={e=>{setActiveNav("offers");if(path==="/"){e.preventDefault();setOpen(false);document.getElementById("shop")?.scrollIntoView({behavior:"smooth",block:"start"});window.history.replaceState(null,"","#shop")}}} className={activeNav==="offers"?"active":""} href="/#shop"><svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 10-13h-7l1-7Z"/></svg><small>OFFERS</small></Link>
 <a onClick={()=>setActiveNav("whatsapp")} className={"whatsapp-link "+(activeNav==="whatsapp"?"active":"")} href="https://wa.me/8801602892579" target="_blank" rel="noreferrer"><svg className="whatsapp-icon" viewBox="0 0 32 32"><circle cx="16" cy="15" r="12"/><path d="M7 26l2-5"/><path d="M12 10c1-1 2 2 2 3l-1 1c1 2 2 3 4 4l1-1c1-1 3 1 3 2-1 3-4 3-7 1-4-2-7-6-6-9z"/></svg><small>WHATSAPP</small></a>
 <Link onClick={()=>setActiveNav("account")} className={activeNav==="account"||path==="/account"||path==="/auth"?"active":""} href="/account"><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21c0-4.2 3.2-7 8-7s8 2.8 8 7"/></svg><small>ACCOUNT</small></Link>
 </nav></>;
}