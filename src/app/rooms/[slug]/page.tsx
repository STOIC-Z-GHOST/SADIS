import { Estimate } from "@/components/Currency";
import Carousel from "@/components/Carousel";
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
import { infoOf, limitText } from "@/lib/room-info";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = (await orderedRoomTypes(db)).find((x) => x.slug === slug);
  return { title: `${r?.name ?? "Room"} · Sadis` };
}

export default async function Room({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = (await orderedRoomTypes(db)).find((x) => x.slug === slug);
  if (!r) notFound();
  const info = infoOf(r);
  // The gallery order matters: the first photo matches what the description leads with.
  const photos = galleryFor(r.slug, r.name, r.photo);
  return (
    <>
      <Header />
      <main className="wrap pad">
        <a className="back" href="/rooms">← Back to all rooms</a>
        <Carousel photos={photos} />
        <div className="detail">
          <div>
            <h1>{r.name}</h1>
            <p>{r.blurb}</p>
            <p>{info.size > 0 && `${info.size} m² · `}{r.bedChoice ? "King or Twin" : "King bed"} · {limitText(info)}</p>
            <div className="groups">{([
              ["Beds", [r.bedChoice ? "King or Twin" : "King bed", "Crib for a baby under 2"]],
              ["Bathroom", info.features.filter((x) => /shower|Bathtub/.test(x))],
              ["Food and drink", ["Free breakfast", ...info.features.filter((x) => x === "Kitchenette")]],
              ["Internet and TV", info.features.filter((x) => /Wi-Fi|TV/.test(x))],
              ["In the room", info.features.filter((x) => !/shower|Bathtub|Kitchenette|Wi-Fi|TV/.test(x))],
            ] as [string, string[]][]).filter(([, l]) => l.length).map(([t, l]) => <div key={t}><h3>{t}</h3><ul>{l.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div>
          </div>
          <div className="card">
            <p><b className="price">From {etb(r.baseRate)}</b> / night<br /><span className="note">Before taxes and fees.</span><Estimate etb={r.baseRate} /></p>
            <Link href={`/book?room=${r.slug}`} className="btn">Check availability</Link>
          </div>
        </div>
        <PerkTable tier={tierOf(r)} />
      </main>
      <Footer />
    </>
  );
}
