import { CONTACT } from "@/lib/policy";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="foot" id="contact">
      <div><b>፮ SADIS</b><br />Bole Road, Addis Ababa</div>
      <div><Link href="/rooms">Rooms</Link><Link href="/gallery">Gallery</Link><Link href="/#dining">Dining</Link><Link href="/#offers">Offers</Link></div>
      <div><Link href="/#about">About</Link><Link href="/#know">Good to know</Link><Link href="/#location">Location</Link><Link href="/terms">Terms and FAQ</Link><Link href="/privacy">Privacy</Link></div>
      <div>+251 11 000 0000<br /><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></div>
    </footer>
  );
}
