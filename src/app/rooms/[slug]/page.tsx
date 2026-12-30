import Link from "next/link";
import { notFound } from "next/navigation";
import { tierOf } from "@/lib/tier";
import PerkTable from "@/components/PerkTable";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { db } from "@/db";
import { orderedRoomTypes } from "@/lib/data";
import { etb } from "@/lib/fmt";
import { galleryFor } from "@/lib/photos";
import { limitText, roomInfo } from "@/lib/room-info";

export const dynamic = "force-dynamic";

export default async function Room({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = (await orderedRoomTypes(db)).find((x) => x.slug === slug);
  if (!r) notFound();
  const info = roomInfo(r.slug);
  // The gallery order matters: the first photo matches what the description leads with.
  const photos = galleryFor(r.slug, r.name, r.photo);
  return (
    <>
      <Header />
      <main className="wrap pad">
        <a className="back" href="/rooms">← Back to all rooms</a>
        <div className="shots">{photos.map((p) => <img key={p.src} src={p.src} alt={p.alt} />)}</div>
        <div className="detail">
          <div>
            <h1>{r.name}</h1>
            <p>{r.blurb}</p>
            <p>{info.size > 0 && `${info.size} m² · `}{r.bedChoice ? "King or Twin" : "King bed"} · {limitText(r.slug)}</p>
            <div className="groups">{([
              ["Beds", [r.bedChoice ? "King or Twin" : "King bed", "Crib on request"]],
              ["Bathroom", info.features.filter((x) => /shower|Bathtub/.test(x))],
              ["Food and drink", ["Free breakfast", ...info.features.filter((x) => x === "Kitchenette")]],
              ["Internet and TV", info.features.filter((x) => /Wi-Fi|TV/.test(x))],
              ["In the room", info.features.filter((x) => !/shower|Bathtub|Kitchenette|Wi-Fi|TV/.test(x))],
            ] as [string, string[]][]).filter(([, l]) => l.length).map(([t, l]) => <div key={t}><h3>{t}</h3><ul>{l.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div>
          </div>
          <div className="card">
            <p><b className="price">From {etb(r.baseRate)}</b> / night<br /><span className="note">Before taxes and fees.</span></p>
            <Link href={`/book?room=${r.slug}`} className="btn">Check availability</Link>
          </div>
        </div>
        <PerkTable tier={tierOf(r)} />
      </main>
      <Footer />
    </>
  );
}
