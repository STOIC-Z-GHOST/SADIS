import Link from "next/link";
import Conditions from "@/components/Conditions";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { FAQ } from "@/lib/faq";

export const metadata = { title: "Terms and FAQ · Sadis" };

export default function Terms() {
  return (
    <>
      <Header />
      <main className="wrap pad">
        <h1>Terms and FAQ</h1>
        <div className="card"><h2>Booking conditions</h2><Conditions /></div>
        <div className="card cond" style={{ marginTop: 20 }}>
          <div><h3>If we cannot give you your room</h3><p>We email you a choice: a full refund, whatever rate you booked, or another room at 15% off its price with tax, paying or receiving only the difference. The link works once, for that booking only, and expires after 7 days. If a cheaper room does not include meals, you receive a voucher for lunch and dinner on up to 2 days, excluding alcohol and room service.</p></div>
        </div>
        <p><Link className="back" href="/privacy">Privacy policy</Link></p>
        <h2 style={{ marginTop: 32 }}>Common questions</h2>
        {FAQ.map(([q, a]) => <details className="card" key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </main>
      <Footer />
    </>
  );
}
