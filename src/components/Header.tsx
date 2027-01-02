"use client";
import { CurrencySwitch } from "@/components/Currency";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const LINKS = [["/rooms", "Rooms"], ["/#dining", "Dining"], ["/#offers", "Offers"], ["/#contact", "Contact"], ["/gallery", "Gallery"], ["/my-stay", "My stay"]];

export default function Header() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <>
      <div className="stripe" />
      <div className="nav top-nav" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
        <Link href="/" className="logo" aria-label="Sadis home"><b>፮</b><span>SADIS</span></Link>
        <nav id="menu" className={open ? "links open" : "links"}>{LINKS.map(([href, t]) => <Link key={href} href={href} onClick={() => setOpen(false)}>{t}</Link>)}<CurrencySwitch /></nav>
        <Link href="/book" className="btn cta">Book now</Link>
        <button type="button" className="burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d={open ? "M5 5l12 12M17 5L5 17" : "M3 6h16M3 11h16M3 16h16"} /></svg></button>
      </div>
    </>
  );
}
