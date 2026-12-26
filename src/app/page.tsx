import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Slider from "@/components/Slider";
import { GALLERY, DINING, PHOTOS } from "@/lib/photos";
import { db } from "@/db";
import { loadOffers } from "@/lib/data";
import { describe } from "@/lib/offers";

export const dynamic = "force-dynamic"; // offers follow the dashboard

// SAMPLE details: keep only what the hotel really offers.
const AMENITIES = [["Wi-Fi", "Free in all rooms"], ["Breakfast", "Free, 6:30 – 10:30"], ["Airport transfer", "Free on 3+ nights and in suites"], ["Parking", "Free for guests"], ["Fitness room", "Open daily"], ["Front desk", "24 hours"], ["Laundry", "Same-day"], ["Meeting room", "Up to 10 people"]];
const KNOW = [["Check-in and check-out", "Check in from 2:00 PM. Check out by 12:00 noon."], ["Cancellation", "Free up to 48 hours before arrival."], ["Payment", "Pay with Chapa: mobile money, bank or card."], ["Children", "Children under the age of 5 eat free, and ages 5–11 pay half price."]];
const FAQ = [["Can I arrive late at night?", "Yes, the front desk is open 24 hours."], ["Can you collect me from the airport?", "Yes. It is free on stays of three nights or more and in suites. Add your flight number at checkout."], ["How do I change a booking?", "Contact reservations with your booking code."]];

export default async function Home() {
  const offers = await loadOffers(db).then((all) => all.filter((o) => o.kind !== "weekend_breakfast")).catch((e) => { console.error("offers query failed:", e); return []; });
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
        {(
          <div className="center pad" id="offers">
            <h2>Offers</h2>
            <div className="offers">{offers.map((o) => <div className="card" key={o.id}><h3>{o.title}</h3><p>{describe(o)}</p></div>)}<div className="card"><h3>Weekend brunch and late checkout</h3><p>Brunch until 2 PM, and Sunday checkout at 3 PM, subject to availability.</p></div></div>
            <p className="note">Discounts are applied automatically at checkout.</p>
          </div>
        )}
        <section className="pad wrap" id="amenities">
          <h2 className="center">At the hotel</h2>
          <div className="grid4">{AMENITIES.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
          <img className="band" src="/photos/fitness.webp" alt="Fitness room with treadmills" loading="lazy" />
        </section>
        <section className="pad wrap two" id="location">
          <div>
            <h2>Find us</h2>
            <p>Bole Road, Addis Ababa<br />Close to Bole International Airport, cafés, shops and offices.</p>
            <a className="btn" href="https://www.google.com/maps/search/?api=1&query=Bole+Road,+Addis+Ababa" target="_blank" rel="noreferrer">Get directions</a>
            <img className="shot" src="/photos/addis-view.webp" alt="Addis Ababa skyline at sunset" loading="lazy" />
          </div>
          <iframe title="Map of the Bole Road area" src="https://www.google.com/maps?q=Bole+Road,+Addis+Ababa&output=embed" loading="lazy" />
        </section>
        <section className="pad wrap" id="know">
          <h2 className="center">Good to know</h2>
          <div className="grid2">{KNOW.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
          {FAQ.map(([q, a]) => <details className="card" key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </section>
        <section className="pad wrap two" id="about">
          <img className="tall" src="/photos/hotel-exterior.webp" alt="Hotel windows lit at dusk" loading="lazy" />
          <div>
            <h2>Why “Sadis”</h2>
            <p>Our mark is ፮, the Ethiopic numeral six. It stands for a welcome that is unhurried and looked after in every detail.</p>
            <p>Fresh linen every day, and same-day laundry for your own clothes.</p>
            <img className="shot" src="/photos/towels.webp" alt="Folded towels" loading="lazy" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
