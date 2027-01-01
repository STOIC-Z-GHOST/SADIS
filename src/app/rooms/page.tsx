import { Estimate } from "@/components/Currency";
import Link from "next/link";
import Compare from "@/components/Compare";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Slider from "@/components/Slider";
import { galleryFor } from "@/lib/photos";
import { db } from "@/db";
import { orderedRoomTypes } from "@/lib/data";
import { etb } from "@/lib/fmt";

export const dynamic = "force-dynamic"; // names, descriptions and prices follow the dashboard

export const metadata = { title: "Rooms and suites · Sadis" };
export default async function Rooms() {
  // If the database is unreachable the page still loads, just without rooms.
  let failed = false;
  const rooms = await orderedRoomTypes(db).catch((e) => { console.error("rooms query failed:", e); failed = true; return []; });
  return (
    <>
      <Header />
      <main>
        <h1 className="center">Rooms &amp; suites</h1>
        {rooms.map((r, i) => (
          <section className={`split${i % 2 ? " flip" : ""}`} key={r.slug}>
            <Slider photos={galleryFor(r.slug, r.name, r.photo)} />
            <div className="copy">
              <h2>{r.name}</h2>
              {r.blurb && <p>{r.blurb}</p>}
              <p className="note">{r.bedChoice ? "King or Twin" : "King"}</p>
              <p><b className="price">From {etb(r.baseRate)}</b> / night<br /><span className="note">Before taxes and fees.</span><Estimate etb={r.baseRate} /></p>
              <Link href={`/book?room=${r.slug}`} className="btn">Check availability</Link>{" "}
              <Link href={`/rooms/${r.slug}`} className="more">Room details</Link>
            </div>
          </section>
        ))}
        {!rooms.length && <p className="center pad note">{failed ? "We could not load the rooms right now. Please try again in a moment." : "No rooms are published yet."}</p>}
      </main>
      {rooms.length > 0 && <Compare rooms={rooms} />}
      <Footer />
    </>
  );
}
