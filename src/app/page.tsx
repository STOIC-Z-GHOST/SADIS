import Link from "next/link";
import Header from "@/components/Header";
import { PHOTOS } from "@/lib/photos";

export default function Home() {
  return (
    <>
      <Header />
      <main className="hero">
        <div className="hcopy">
          <div className="eyebrow">SADIS · LUXURY HOTEL</div>
          <h1>Warm welcomes, <em>quietly</em> luxurious.</h1>
          <p>Rooms and suites designed for rest. Choose your dates and book in minutes.</p>
          <Link href="/rooms" className="btn">Check availability</Link>
        </div>
        <div className="arch"><img src={PHOTOS.lobby.src} alt={PHOTOS.lobby.alt} /></div>
      </main>
    </>
  );
}
