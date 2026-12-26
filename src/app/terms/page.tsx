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
        <h2 style={{ marginTop: 32 }}>Common questions</h2>
        {FAQ.map(([q, a]) => <details className="card" key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </main>
      <Footer />
    </>
  );
}
