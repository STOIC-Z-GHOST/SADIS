"use client";
import { Estimate } from "@/components/Currency";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import { etb, stay } from "@/lib/fmt";
import { before } from "@/lib/rates";
import More from "@/components/More";
import { PHOTOS } from "@/lib/photos";

type R = { open: boolean; why: string; photo: string | null; totalNoBf: number; totalBf: number; offers: string[]; bfOffers: string[]; freeBfGuests: number; tooSmall: boolean; slug: string; name: string; blurb: string; bedChoice: boolean; breakfastRate: number; nights: number; roomsTotal: number; avgRate: number; available: boolean };
type Pair = { a: string; b: string; perNight: number; total: number };
type Opt = { bed: "king" | "twin"; bf: boolean };

function Select() {
  const router = useRouter();
  const q = useSearchParams();
  const [from, to, guests] = [q.get("in") ?? "", q.get("out") ?? "", Number(q.get("guests")) || 2];
  useEffect(() => { if (guests > 8) router.replace(`/group?in=${from}&out=${to}&adults=${guests - (q.get("ages")?.split(",").length ?? 0)}&ages=${q.get("ages") ?? ""}`); }, [guests, from, to, q, router]);
  const [rooms, setRooms] = useState<R[]>();
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [waitFor, setWaitFor] = useState<string>();
  const [connect, setConnect] = useState<string>(); // only one pair can carry the request
  const ages = q.get("ages") ?? "";
  const [taxRate, setTaxRate] = useState(0.18);
  const [err, setErr] = useState("");
  const [opts, setOpts] = useState<Record<string, Opt>>({});
  const [sel, setSel] = useState<string | undefined>(q.get("room") ?? undefined);

  useEffect(() => {
    fetch(`/api/rooms?in=${from}&out=${to}&guests=${guests}&ages=${ages}`).then((r) => r.json()).then((j) => (j.error ? setErr(j.error) : (setRooms(j.rooms), setPairs(j.pairs), setTaxRate(j.taxRate))));
  }, [from, to, guests, ages]);

  const get = (s: string): Opt => opts[s] ?? { bed: "king", bf: false };
  const set = (s: string, p: Partial<Opt>) => { setOpts({ ...opts, [s]: { ...get(s), ...p } }); };
  const chosen = rooms?.find((r) => r.slug === sel && r.available);
  const o = chosen ? get(chosen.slug) : undefined;
  const total = chosen ? chosen.totalNoBf : 0; // offers already applied by the server
  const nights = rooms?.[0]?.nights ?? 0;
  const pair = pairs.find((p) => `${p.a}+${p.b}` === sel);
  const room = (s: string) => rooms!.find((r) => r.slug === s)!;
  const img = (r: R) => (r.photo || PHOTOS[r.slug]) && <img src={r.photo ?? PHOTOS[r.slug].src} alt={r.photo ? r.name : PHOTOS[r.slug].alt} loading="lazy" />;
  const pairName = (p: Pair) => (p.a === p.b ? `2 × ${room(p.a).name}` : `${room(p.a).name} + ${room(p.b).name}`);

  return (
    <>
      <Header />
      <main className="wrap">
        <a className="back" href="/book">← Back to dates</a>
        <div className="eyebrow">STEP 2 · ROOM</div>
        <h1>Rooms &amp; suites</h1>
        <div className="card" style={{ marginTop: 20, padding: "14px 20px", flexDirection: "row", justifyContent: "space-between", alignItems: "center", fontSize: 15 }}>
          <span><b style={{ fontWeight: 500 }}>{from && to && stay(from, to)}</b> · {nights} {nights === 1 ? "night" : "nights"} · {guests} {guests === 1 ? "guest" : "guests"}</span>
          <a href="/book" style={{ color: "var(--terra)", fontWeight: 500 }}>Change dates</a>
        </div>
        <div className="note" style={{ marginTop: 8 }}>Rates are per night. Taxes &amp; fees ({Math.round(taxRate * 100)}%) are added at checkout.</div>
        {err && <div className="err" role="alert" style={{ marginTop: 16 }}>{err}</div>}
        {rooms && !rooms.some((r) => r.available) && !pairs.length && <div className="jump" role="alert"><b>No rooms for these dates and guests.</b> <a href="/book" className="tl">Change dates</a> or <a href={`/group?in=${from}&out=${to}&adults=${Math.max(1, guests - (ages ? ages.split(",").length : 0))}&ages=${ages}`} className="tl">try a group booking</a>.</div>}
        {!rooms && !err && <p className="note">Loading rooms…</p>}
        {pairs.length > 0 && (guests > 4 || rooms?.some((r) => r.tooSmall)) && <a className="jump" href="#two-rooms">Traveling with a larger group? Jump to 2-room combinations ↓</a>}
        {waitFor && <div className="jump" role="status">Waitlist for {rooms?.find((r) => r.slug === waitFor)?.name}: now pick a backup room to pay for today. <button className="linkbtn" onClick={() => setWaitFor(undefined)}>Remove</button></div>}
        <div className="rg">
          {rooms && [...rooms].sort((a, z) => Number(a.tooSmall) - Number(z.tooSmall)).map((r, i) => {
            const on = r.available && sel === r.slug, op = get(r.slug);
            return (
              <article key={r.slug} className={`rc${on ? " on" : ""}`}>
                <div className="pic">{(r.photo || PHOTOS[r.slug]) && <img src={r.photo ?? PHOTOS[r.slug].src} alt={r.photo ? r.name : PHOTOS[r.slug].alt} loading={i < 2 ? "eager" : "lazy"} />}</div>
                <div className="rb">
                  <h2 style={{ fontSize: 22 }}>{r.name}</h2>
                  {r.blurb && <More><div style={{ fontSize: 14, color: "#4a3b30", lineHeight: 1.4 }}>{r.blurb}</div></More>}
                  {r.offers.length > 0 && <div className="note good">Offer applied: {r.offers.join(", ")}</div>}
                  <div className="seg" role="group" aria-label={`Bed type, ${r.name}`}>BED&nbsp;
                    {r.bedChoice ? (["king", "twin"] as const).map((b) => <button key={b} aria-pressed={op.bed === b} onClick={() => set(r.slug, { bed: b })}>{b === "king" ? "King" : "Twin"}</button>)
                      : <span style={{ color: "var(--ink)", fontSize: 14, letterSpacing: 0 }}>King</span>}
                  </div>
                  <div className="note good">Breakfast included</div>
                  <div className="row" style={{ alignItems: "flex-end", marginTop: "auto" }}>
                    <div><div className={r.tooSmall ? "note" : "w"}>{r.available ? "FROM" : r.tooSmall ? `${r.why}. Choose a larger suite or 2 rooms.` : "SOLD OUT FOR THESE DATES"}</div>{r.available && <div style={{ font: "500 20px var(--font-boska),serif", color: "inherit" }}>{r.avgRate.toLocaleString("en-US")} <span className="note">ETB / night</span><Estimate etb={r.avgRate} /></div>}</div>
                    {!r.open && !r.tooSmall && from && Date.now() < before(from, 2)
                      ? <button className="pick" onClick={() => { setWaitFor(r.slug); setSel(undefined); }}>{waitFor === r.slug ? "Waiting ✓" : "Join waitlist"}</button>
                      : <button className="pick" disabled={!r.available} onClick={() => setSel(r.slug)}>{on ? "Selected ✓" : "Select"}</button>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {rooms && pairs.length > 0 && <>
          <h2 id="two-rooms" style={{ marginTop: 32 }}>Two rooms</h2>
          <div className="rg">
            {pairs.map((p) => {
              const k = `${p.a}+${p.b}`;
              return (
                <article key={k} className={`rc${sel === k ? " on" : ""}`}>
                  <div className={p.a === p.b ? "pic" : "pic duo"}>{img(room(p.a))}{p.a !== p.b && img(room(p.b))}</div>
                  <div className="rb">
                    <h2 style={{ fontSize: 22 }}>{pairName(p)}</h2>
                    <div className="note good">Breakfast included</div>
                    <label className="ck"><input type="checkbox" checked={connect === k} onChange={(e) => { setConnect(e.target.checked ? k : undefined); if (e.target.checked) setSel(k); }} /> Request connecting rooms</label>
                    <div className="note">Subject to availability, not guaranteed.</div>
                    <div className="row" style={{ alignItems: "flex-end", marginTop: "auto" }}>
                      <div><div className="w">FROM</div><div style={{ font: "500 20px var(--font-boska),serif", color: "inherit" }}>{p.perNight.toLocaleString("en-US")} <span className="note">ETB / night</span><Estimate etb={p.perNight} /></div></div>
                      <button className="pick" onClick={() => { setSel(k); if (connect !== k) setConnect(undefined); }}>{sel === k ? "Selected ✓" : "Select both"}</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>}
      </main>
      {pair && rooms && (
        <div className="bar" role="region" aria-label="Your selection">
          <div style={{ fontSize: 15 }}>{pairName(pair)} · Breakfast included</div>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <span style={{ font: "500 22px var(--font-boska),serif", color: "inherit" }}>{etb(pair.total)}<Estimate etb={pair.total} /></span>
            <button className="btn" onClick={() => router.push(`/checkout?room=${pair.a}&room2=${pair.b}&in=${from}&out=${to}&guests=${guests}&ages=${ages}&connect=${connect === sel ? 1 : 0}`)}>Continue to details</button>
          </div>
        </div>
      )}
      {chosen && o && (
        <div className="bar" role="region" aria-label="Your selection">
          <div style={{ fontSize: 15 }}>{chosen.name}{chosen.bedChoice ? ` · ${o.bed === "king" ? "King" : "Twin"} bed` : ""} · Breakfast included</div>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <span style={{ font: "500 22px var(--font-boska),serif", color: "inherit" }}>{etb(total)}<Estimate etb={total} /></span>
            <button className="btn" onClick={() => router.push(`/checkout?room=${chosen.slug}&in=${from}&out=${to}&guests=${guests}&ages=${q.get("ages") ?? ""}&bed=${o.bed}${waitFor && waitFor !== chosen!.slug ? `&wait=${waitFor}` : ""}`)}>Continue to details</button>
          </div>
        </div>
      )}
    </>
  );
}
export default function Page() { return <Suspense><Select /></Suspense>; }
