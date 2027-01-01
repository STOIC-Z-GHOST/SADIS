import Link from "next/link";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { CONTACT } from "@/lib/policy";

export const metadata = { title: "Privacy · Sadis" };

// DRAFT: have it checked against Ethiopia's data protection law before real guests use the site.
const SECTIONS: [string, string][] = [
  ["What we collect", "Your name, email and phone number, your dates and room, anything you write in special requests, children's ages, a crib request, flight details for airport pickup, your room number and food orders, and your booking history."],
  ["Why we use it", "To make and manage your booking, take payment, send confirmations and codes, arrange cars and meals, check returning-guest perks and keep accounts."],
  ["Who handles it for us", "Chapa processes payments; we do not receive or store your card or mobile money details. Resend delivers our emails. Vercel hosts the website and Neon stores the database. These services may process data outside Ethiopia."],
  ["Maps and cookies", "The homepage shows a Google map, so Google receives your visit to that page. We use a sign-in cookie for My stay that lasts one hour, and one for staff. We do not use advertising cookies. If you choose a currency, your browser remembers it."],
  ["How long we keep it", "For as long as we need it for your stay, and longer where accounting or legal rules require."],
  ["Your choices", "You can ask to see, correct or delete your information. We may need to keep some records that the law requires."],
];

export default function Privacy() {
  return (
    <>
      <Header />
      <main className="wrap pad">
        <h1>Privacy policy</h1>
        <p className="note">Draft for a demonstration website.</p>
        <div className="card cond">
          {SECTIONS.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}
          <div><h3>Contact</h3><p><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> · {CONTACT.phone}</p></div>
        </div>
        <p><Link className="back" href="/terms">Booking terms and FAQ</Link></p>
      </main>
      <Footer />
    </>
  );
}
