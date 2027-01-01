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
        <button type="button" className="burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? "×" : "☰"}</button>
      </div>
    </>
  );
}
