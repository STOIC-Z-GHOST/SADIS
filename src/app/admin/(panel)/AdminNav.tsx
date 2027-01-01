"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function AdminNav() {
  const path = usePathname(), router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const link = (href: string, t: string) => <Link href={href} className={path === href ? "on" : ""}>{t}</Link>;
  return (
    <>
    <button type="button" className="aburger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="staff-menu" onClick={() => setOpen(!open)}>{open ? "×" : "☰"}</button>
    <nav id="staff-menu" className={open ? "anav open" : "anav"} aria-label="Staff">
      {link("/admin", "Reservations")}{link("/admin/rates", "Rates & rooms")}{link("/admin/offers", "Offers")}{link("/admin/requests", "Requests")}{link("/admin/orders", "Orders")}{link("/admin/waitlist", "Waitlist")}{link("/admin/trash", "Trash")}
      <button onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); router.push("/admin/login"); router.refresh(); }}>Sign out</button>
    </nav>
    </>
  );
}
