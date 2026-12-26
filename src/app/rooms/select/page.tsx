"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import { etb, stay } from "@/lib/fmt";
import { PHOTOS } from "@/lib/photos";

type R = { maxGuests: number; photo: string | null; totalNoBf: number; totalBf: number; offers: string[]; bfOffers: string[]; freeBfGuests: number; slug: string; name: string; blurb: string; bedChoice: boolean; breakfastRate: number; nights: number; roomsTotal: number; avgRate: number; available: boolean };
type Opt = { bed: "king" | "twin"; bf: boolean };

function Select() {
  const router = useRouter();
  const q = useSearchParams();
  const [from, to, guests] = [q.get("in") ?? "", q.get("out") ?? "", Number(q.get("guests")) || 2];
  const [rooms, setRooms] = useState<R[]>();
  const [taxRate, setTaxRate] = useState(0.18);
  const [err, setErr] = useState("");
  const [opts, setOpts] = useState<Record<string, Opt>>({});
  const [sel, setSel] = useState<string | undefined>(q.get("room") ?? undefined);

  useEffect(() => {
    fetch(`/api/rooms?in=${from}&out=${to}&guests=${guests}`).then((r) => r.json()).then((j) => (j.error ? setErr(j.error) : (setRooms(j.rooms), setTaxRate(j.taxRate))));
  }, [from, to, guests]);

  const get = (s: string): Opt => opts[s] ?? { bed: "king", bf: false };
  const set = (s: string, p: Partial<Opt>) => { setOpts({ ...opts, [s]: { ...get(s), ...p } }); };
  const chosen = rooms?.find((r) => r.slug === sel && r.available);
  const o = chosen ? get(chosen.slug) : undefined;
  const total = chosen ? (o?.bf ? chosen.totalBf : chosen.totalNoBf) : 0; // offers already applied by the server
  const nights = rooms?.[0]?.nights ?? 0;

  return (
    <>
      <Header />
      <main className="wrap">
        <div className="eyebrow">STEP 2 · ROOM</div>
        <h1>Rooms &amp; suites</h1>
        <div className="card" style={{ marginTop: 20, padding: "14px 20px", flexDirection: "row", justifyContent: "space-between", alignItems: "center", fontSize: 15 }}>
          <span><b style={{ fontWeight: 500 }}>{from && to && stay(from, to)}</b> · {nights} {nights === 1 ? "night" : "nights"} · {guests} {guests === 1 ? "guest" : "guests"}</span>
          <a href="/book" style={{ color: "var(--terra)", fontWeight: 500 }}>Change dates</a>
        </div>
        <div className="note" style={{ marginTop: 8 }}>Rates are per night. Taxes &amp; fees ({Math.round(taxRate * 100)}%) are added at checkout.</div>
        {err && <div className="err" role="alert" style={{ marginTop: 16 }}>{err}</div>}
        {!rooms && !err && <p className="note">Loading rooms…</p>}
        <div className="rg">
          {rooms?.map((r, i) => {
            const on = sel === r.slug, op = get(r.slug);
            return (
              <article key={r.slug} className={`rc${on ? " on" : ""}`}>
                <div className="pic">{(r.photo || PHOTOS[r.slug]) && <img src={r.photo ?? PHOTOS[r.slug].src} alt={r.photo ? r.name : PHOTOS[r.slug].alt} loading={i < 2 ? "eager" : "lazy"} />}</div>
                <div className="rb">
                  <h2 style={{ fontSize: 22 }}>{r.name}</h2>
                  {r.blurb && <div style={{ fontSize: 14, color: "#4a3b30", lineHeight: 1.4 }}>{r.blurb}</div>}
                  {r.offers.length > 0 && <div className="note good">Offer applied: {r.offers.join(", ")}</div>}
                  <div className="seg" role="group" aria-label={`Bed type, ${r.name}`}>BED&nbsp;
                    {r.bedChoice ? (["king", "twin"] as const).map((b) => <button key={b} aria-pressed={op.bed === b} onClick={() => set(r.slug, { bed: b })}>{b === "king" ? "King" : "Twin"}</button>)
                      : <span style={{ color: "var(--ink)", fontSize: 14, letterSpacing: 0 }}>King</span>}
                  </div>
                  {r.breakfastRate > 0 && (<><label className="ck"><input type="checkbox" checked={op.bf} onChange={(e) => set(r.slug, { bf: e.target.checked })} />Add breakfast <span className="note" style={{ fontSize: 14 }}>+{etb(r.breakfastRate)} / guest / night</span></label>{r.freeBfGuests > 0 && <div className="note good">Free for up to {r.freeBfGuests} guests with your weekend stay.</div>}</>)}
                  <div className="row" style={{ alignItems: "flex-end", marginTop: "auto" }}>
                    <div><div className="w">{r.available ? "FROM" : guests > r.maxGuests ? `FITS UP TO ${r.maxGuests} GUESTS` : "SOLD OUT FOR THESE DATES"}</div>{r.available && <div style={{ font: "400 20px Fraunces,serif" }}>{r.avgRate.toLocaleString("en-US")} <span className="note">ETB / night</span></div>}</div>
                    <button className="pick" disabled={!r.available} onClick={() => setSel(r.slug)}>{on ? "Selected ✓" : "Select"}</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
      {chosen && o && (
        <div className="bar" role="region" aria-label="Your selection">
          <div style={{ fontSize: 15 }}>{chosen.name}{chosen.bedChoice ? ` · ${o.bed === "king" ? "King" : "Twin"} bed` : ""}{o.bf ? " · Breakfast included" : ""}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <span style={{ font: "400 22px Fraunces,serif" }}>{etb(total)}</span>
            <button className="btn" onClick={() => router.push(`/checkout?room=${chosen.slug}&in=${from}&out=${to}&guests=${guests}&bed=${o.bed}&bf=${o.bf ? 1 : 0}`)}>Continue to details</button>
          </div>
        </div>
      )}
    </>
  );
}
export default function Page() { return <Suspense><Select /></Suspense>; }
