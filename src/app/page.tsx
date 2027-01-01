import { Estimate } from "@/components/Currency";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/Header";
import ArrivalForm from "@/components/ArrivalForm";
import Footer from "@/components/Footer";
import { FAQ } from "@/lib/faq";
import Slider from "@/components/Slider";
import { GALLERY, DINING, PHOTOS } from "@/lib/photos";
import { db } from "@/db";
import { loadOffers, orderedRoomTypes } from "@/lib/data";
import { etb } from "@/lib/fmt";
import { describe } from "@/lib/offers";

export const dynamic = "force-dynamic"; // offers and prices follow the dashboard

// SAMPLE details: keep only what the hotel really offers.
const AMENITIES = [["Wi-Fi", "Free in all rooms"], ["Breakfast", "Free, 6:30 – 10:30"], ["Airport transfer", "Free on 3+ nights and in suites"], ["Parking", "Free for guests"], ["Fitness room", "Open daily"], ["Front desk", "24 hours"], ["Laundry", "Same-day"], ["Meeting room", "Up to 10 people"]];
const KNOW = [["Check-in and check-out", "Check in from 2:00 PM. Check out by 12:00 noon."], ["Cancellation", "Free up to 48 hours before check-in; holiday dates have their own rule. Cancel under My stay."], ["Payment", "Pay with Chapa: mobile money, bank or card."], ["Children", "Children under the age of 5 eat free, and ages 5–11 pay half price."]];

export const metadata = { title: "Hotel in Addis Ababa · Sadis" };
export default async function Home() {
  const offers = await loadOffers(db).then((all) => all.filter((o) => o.kind !== "weekend_breakfast")).catch((e) => { console.error("offers query failed:", e); return []; });
  // Lowest nightly rate among the rooms guests can see. No line if it cannot be loaded.
  const fromRate = await orderedRoomTypes(db).then((rooms) => (rooms.length ? Math.min(...rooms.map((r) => r.baseRate)) : null)).catch((e) => { console.error("rooms query failed:", e); return null; });
  return (
    <>
      <Header />
      <main>
        <section className="lead" aria-label="Find a room">
          <Image src="/photos/hero-lounge.webp" alt="Lounge with a fire table under a curved wooden ceiling" fill sizes="(max-width: 1200px) 100vw, 1150px" priority />
          <div>
            <h1>A quiet place to <em>stay.</em></h1>
            <p>Rooms and suites designed for rest. Choose your dates and book in minutes.</p>
            <ArrivalForm />
          </div>
        </section>
        <div className="center pad">
          <h2>Welcome to Sadis</h2>
          <p>Warm Ethiopian hospitality, calm rooms and unhurried mornings.</p>
        </div>
        <section className="arrive" id="offers" aria-labelledby="arrive-title">
          <Image src="/photos/arrival-lobby.webp" alt="Lobby with lifts, wood panelling and a curved counter" fill sizes="(max-width: 1200px) 100vw, 1150px" />
          <div className="glass">
            <h2 id="arrive-title">Arrival and offers</h2>
            <p>Front desk open 24 hours.<br />Check in from 2:00 PM, out by noon.</p>
            <div className="deals">
              {offers.map((o) => <div key={o.id}><h3>{o.title}</h3><p>{describe(o)}</p></div>)}
              <div><h3>Weekend brunch</h3><p>Brunch until 2 PM. 3 PM Sunday checkout for suites, 3+ nights and returning guests.</p></div>
              <div><h3>Returning guests</h3><p>After three stays, your cheapest night in every five is free. Claim it at checkout with your email.</p></div>
            </div>
            <p className="small">Room offers apply automatically.</p>
          </div>
        </section>
        <section className="split">
          <Slider photos={[GALLERY.deluxe[0], GALLERY["executive-suite"][0], GALLERY.premier[0]]} />
          <div className="copy">
            <h2>Rooms &amp; suites</h2>
            <p>Rooms and suites for every kind of stay, from the Classic Room to the Presidential Suite.</p>
            {fromRate !== null && <p>Rooms from <b>{etb(fromRate)}</b> / night, before taxes.<Estimate etb={fromRate} /></p>}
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
        <section className="pad wrap" id="amenities">
          <h2 className="center">At the hotel</h2>
          <div className="grid4 amen">{AMENITIES.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
          <img className="band" src="/photos/fitness.webp" alt="Fitness room with treadmills and weight machines" loading="lazy" />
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
