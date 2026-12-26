import Link from "next/link";
import Header from "@/components/Header";
import Slider from "@/components/Slider";
import { GALLERY, DINING, PHOTOS } from "@/lib/photos";
import { db } from "@/db";
import { loadOffers } from "@/lib/data";
import { describe } from "@/lib/offers";

export const dynamic = "force-dynamic"; // offers follow the dashboard

export default async function Home() {
  const offers = await loadOffers(db).catch((e) => { console.error("offers query failed:", e); return []; });
  return (
    <>
      <Header />
      <main>
        <div className="hero">
          <div className="hcopy">
            <div className="eyebrow">SADIS · LUXURY HOTEL</div>
            <h1>A quiet place to <em>stay.</em></h1>
            <p>Rooms and suites designed for rest. Choose your dates and book in minutes.</p>
            <Link href="/book" className="btn">Check availability</Link>
          </div>
          <div className="arch"><img src={PHOTOS.lobby.src} alt={PHOTOS.lobby.alt} width={600} height={900} /></div>
        </div>
        <div className="center pad">
          <h2>Welcome to Sadis</h2>
          <p>Warm Ethiopian hospitality, calm rooms and unhurried mornings.</p>
        </div>
        <section className="split">
          <Slider photos={[GALLERY.deluxe[0], GALLERY["executive-suite"][0], GALLERY.premier[0]]} />
          <div className="copy">
            <h2>Rooms &amp; suites</h2>
            <p>Rooms and suites for every kind of stay, from the Classic Room to the Presidential Suite.</p>
            <Link href="/rooms" className="btn">View rooms</Link>
          </div>
        </section>
        <section className="split flip" id="dining">
          <Slider photos={DINING} />
          <div className="copy">
            <h2>Dining</h2>
            <p>Breakfast from 6:30 to 10:30, lunch and dinner through the day, and a traditional coffee ceremony each afternoon.</p>
          </div>
        </section>
        {offers.length > 0 && (
          <div className="center pad" id="offers">
            <h2>Offers</h2>
            <div className="offers">{offers.map((o) => <div className="card" key={o.id}><h3>{o.title}</h3><p>{describe(o)}</p></div>)}</div>
            <p className="note">Offers are applied automatically at checkout.</p>
          </div>
        )}
      </main>
      <footer className="foot" id="contact">
        <h2>Contact</h2>
        <p>Bole Road, Addis Ababa<br />+251 11 000 0000<br />reservations@example.com</p>
      </footer>
    </>
  );
}
