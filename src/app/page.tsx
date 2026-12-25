import Link from "next/link";
import Header from "@/components/Header";
import Slider from "@/components/Slider";
import { GALLERY, DINING, PHOTOS } from "@/lib/photos";

// Sample text: replace the dining, offer and contact details with the hotel's real ones.
const OFFERS = [
  ["Stay longer", "10% off stays of four nights or more."],
  ["Early booking", "Book 30 days ahead and save 8%."],
  ["Weekend breakfast", "Breakfast for two with a weekend stay."],
];

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <div className="top">
          <img src={PHOTOS.lobby.src} alt={PHOTOS.lobby.alt} />
          <div>
            <h1>A quiet place to stay.</h1>
            <p>Rooms and suites designed for rest.</p>
            <Link href="/book" className="btn">Check availability</Link>
          </div>
        </div>
        <div className="center pad">
          <h2>Welcome to Sadis</h2>
          <p>Warm Ethiopian hospitality, calm rooms and unhurried mornings.</p>
        </div>
        <section className="split">
          <Slider photos={[GALLERY.deluxe[0], GALLERY["executive-suite"][0], GALLERY.premier[0]]} />
          <div className="copy">
            <h2>Rooms &amp; suites</h2>
            <p>Seven ways to stay, from the Classic Room to the Presidential Suite.</p>
            <Link href="/rooms" className="btn">View rooms</Link>
          </div>
        </section>
        <section className="split flip" id="dining">
          <Slider photos={DINING} />
          <div className="copy">
            <h2>Dining</h2>
            <p>Breakfast from 6:30 to 10:30, lunch and dinner through the day, and a traditional coffee ceremony each afternoon.</p>
            <p className="note">Sample hours and details.</p>
          </div>
        </section>
        <div className="center pad" id="offers">
          <h2>Offers</h2>
          <div className="offers">{OFFERS.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
          <p className="note">Sample offers, not yet applied at checkout.</p>
        </div>
      </main>
      <footer className="foot" id="contact">
        <h2>Contact</h2>
        <p>Bole Road, Addis Ababa<br />+251 11 000 0000<br />reservations@example.com</p>
        <p className="note">Sample contact details.</p>
      </footer>
    </>
  );
}
