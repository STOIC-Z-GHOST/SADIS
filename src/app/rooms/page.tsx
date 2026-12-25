import Link from "next/link";
import Header from "@/components/Header";
import Slider from "@/components/Slider";
import { GALLERY } from "@/lib/photos";
import { db } from "@/db";
import { roomTypes } from "@/db/schema";
import { etb } from "@/lib/fmt";
import { ROOM_DEFS } from "../../../scripts/rooms";

export const dynamic = "force-dynamic"; // prices follow the dashboard

export default async function Rooms() {
  // If the database is unreachable the page still shows, just without prices.
  const rows = await db.select({ slug: roomTypes.slug, rate: roomTypes.baseRate }).from(roomTypes).catch(() => []);
  const rates = new Map(rows.map((x) => [x.slug, x.rate]));
  return (
    <>
      <Header />
      <main>
        <h1 className="center">Rooms &amp; suites</h1>
        {ROOM_DEFS.map((r, i) => (
          <section className={`split${i % 2 ? " flip" : ""}`} key={r.slug}>
            <Slider photos={GALLERY[r.slug]} />
            <div className="copy">
              <h2>{r.name}</h2>
              <p>{r.blurb}</p>
              <p className="note">{r.bedChoice ? "King or Twin" : "King"}</p>
              {rates.has(r.slug) && <p><b className="price">From {etb(rates.get(r.slug)!)}</b> / night<br /><span className="note">Before taxes and fees.</span></p>}
              <Link href={`/book?room=${r.slug}`} className="btn">Check availability</Link>
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
