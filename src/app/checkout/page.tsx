"use client";
import { Estimate, useEstimate } from "@/components/Currency";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import PerksBox from "@/components/PerksBox";
import { ROOM_DEFS } from "../../../scripts/rooms";
import HolidayTerms from "@/components/HolidayTerms";
import More from "@/components/More";
import Conditions from "@/components/Conditions";
import type { Tier } from "@/lib/tier";
import { before } from "@/lib/rates";
import { etb, stay } from "@/lib/fmt";
import { weekendPerks } from "@/lib/weekend";
import { splitRooms, type Info } from "@/lib/room-info";
import { ageBand, agesFrom, carPrices, stayExtras, PRICES, type Choices } from "@/lib/perks";

type Quote = { discount: number; applied: { kind: string; title: string; percent: number }[]; freeBfGuests: number; nights: number; rooms: number; holiday: boolean; nonrefSaving: number; breakfast: number; subtotal: number; tax: number; taxRate: number; total: number; available: boolean; error?: string; room?: { name: string; bedChoice: boolean; tier?: Tier } };

function Checkout() {
  const q = useSearchParams();
  const [room, from, to] = [q.get("room") ?? "", q.get("in") ?? "", q.get("out") ?? ""];
  const guests = Number(q.get("guests")) || 2;
  const bed = q.get("bed") === "twin" ? "twin" : "king";
  const ages = agesFrom(q.get("ages"));
  const adults = Math.max(1, guests - ages.length);
  const [c, setC] = useState<Choices>({});
  const [agree, setAgree] = useState(false);
  const estimate = useEstimate();
  const wait = q.get("wait") ?? undefined;
  const [plan, setPlan] = useState<"flex" | "nonref">("flex");
  const [perks, setPerks] = useState<{ email: string; token: string }>();
  const room2 = q.get("room2") ?? undefined;
  const room3 = room2 ? q.get("room3") ?? undefined : undefined;
  const slugs = [room, room2, room3].filter((s): s is string => !!s);
  const connecting = q.get("connect") === "1";
  const [limits, setLimits] = useState<Record<string, Info>>();
  const [limitErr, setLimitErr] = useState(false);
  useEffect(() => { fetch("/api/limits").then((r) => (r.ok ? r.json() : Promise.reject())).then(setLimits).catch(() => setLimitErr(true)); }, []);
  const infos = slugs.map((s) => limits?.[s]).filter((i): i is Info => !!i);
  const parts = infos.length === slugs.length ? splitRooms(infos, adults, ages) : null;
  const stayRooms = slugs.slice(0, parts?.length ?? 1).map((s, i) => ({ slug: s, ...(parts?.[i] ?? { adults, ages }) }));
  const [quote, setQuote] = useState<Quote>();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const sizes = stayRooms.map((r) => `${r.slug}:${r.adults + r.ages.length}`).join(",");
  const ready = !!parts;
  useEffect(() => {
    if (!ready) { setQuote(undefined); return; }
    Promise.all(sizes.split(",").map((s) => { const [slug, n] = s.split(":"); return fetch(`/api/quote?room=${slug}&in=${from}&out=${to}&guests=${n}&plan=${plan}`, { headers: perks ? { "x-perks": perks.token } : {} }).then((r) => r.json() as Promise<Quote>); })).then((all) => {
      const bad = all.find((a) => a.error);
      setQuotes(all);
      setQuote(bad ?? { ...all[0], rooms: all.reduce((t, a) => t + a.rooms, 0), discount: all.reduce((t, a) => t + a.discount, 0), subtotal: all.reduce((t, a) => t + a.subtotal, 0),
        applied: [...new Map(all.flatMap((a) => a.applied).map((a) => [a.title, a])).values()], available: all.every((a) => a.available), holiday: all.some((a) => a.holiday), nonrefSaving: all.every((a) => a.nonrefSaving > 0) ? all.reduce((t, a) => t + a.nonrefSaving, 0) : 0,
        room: { name: all.map((a) => a.room?.name).join(" + "), bedChoice: all.some((a) => a.room?.bedChoice) } });
    });
  }, [ready, sizes, from, to, perks, plan]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const f = (k: string) => String(fd.get(k) ?? "");
    const email = f("email").trim();
    // Endings that are never real, so they are certainly typos.
    if (/\.(con|coi|cmo|comm|ocm)$/i.test(email)) { setErr(`Check your email address: did you mean ${email.replace(/\.[a-z]+$/i, ".com")}?`); return; }
    setBusy(true); setErr("");
    const res = await fetch("/api/bookings", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan, wait, perks: perks?.token, agree, crib: !!f("crib"), room, room2, room3, connecting, checkIn: from, checkOut: to, guests, bed, childAges: ages, ...c, flight: f("flight") || undefined, arrival: f("arrival") || undefined, firstName: f("firstName"), lastName: f("lastName"), email: f("email"), phone: f("phone") || undefined, notes: f("notes") || undefined }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.checkoutUrl) { window.location.href = j.checkoutUrl; return; }
    if (res.status === 401) setPerks(undefined);
    setErr(j.error ?? "Something went wrong. Please try again."); setBusy(false);
  }

  // When nothing would come back, the rate must not be called flexible.
  const noRefund = !quote || quote.error ? "" : quote.holiday ? (Date.now() > before(from, 7) ? "7 days" : "") : quote.nights === 1 && Date.now() > before(from, 2) ? "48 hours" : "";
  // With no refund either way, only the cheaper non-refundable rate is offered.
  const onlyNonref = !!noRefund && !wait && !!quote && quote.nonrefSaving > 0;
  useEffect(() => { if (onlyNonref) setPlan("nonref"); }, [onlyNonref]);
  const tooMany = !!limits && !parts;
  const roomsUrl = room3 || guests > 8 ? `/group?in=${from}&out=${to}&adults=${adults}&ages=${ages.join(",")}` : `/rooms/select?in=${from}&out=${to}&guests=${guests}&ages=${ages.join(",")}&room=${room}`;
  const bad = !quote || !!quote.error || !quote.available || !parts;
  // Perks follow each room's setting, which arrives with its price.
  const tiered = stayRooms.map((r, i) => ({ ...r, tier: quotes[i]?.room?.tier ?? ("standard" as Tier) }));
  const x = quote && !quote.error ? stayExtras(tiered, quote.nights, { ...c, elite: !!perks }) : undefined;
  // Taxed room by room, exactly as the server does.
  const tax = x ? x.rooms.reduce((t, r, i) => t + Math.round(((quotes[i]?.subtotal ?? 0) + r.total) * quote!.taxRate), 0) : 0;
  const car = carPrices(guests);
  const tick = (k: "meals" | "inRoomBreakfast" | "airport", label: string, sub: string, price: number) => (
    <label className="ck add"><input type="checkbox" checked={!!c[k]} onChange={(e) => setC({ ...c, [k]: e.target.checked })} /><span><b>{label}</b><br /><span className="note">{sub}</span></span><span>{etb(price)}</span></label>
  );
  const party = `${adults} ${adults === 1 ? "adult" : "adults"}${ages.length ? `, ${ages.length} ${ages.length === 1 ? "child" : "children"} (${ages.map(ageBand).join(", ")})` : ""}`;
  return (
    <>
      <Header />
      <main className="wrap">
        <div className="steps"><span><b>1</b>Dates &amp; room</span><span className="on"><b>2</b>Details</span><span><b>3</b>Pay with Chapa</span></div>
        <a className="back" href={roomsUrl}>← Back to rooms</a>
        <form className="cols" onSubmit={submit}>
          <div className="grow" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <section className="card">
              <h2>Guest details</h2>
              <div className="row"><label className="fld">First name<input name="firstName" required maxLength={60} autoComplete="given-name" /></label><label className="fld">Last name<input name="lastName" required maxLength={60} autoComplete="family-name" /></label></div>
              <div className="row"><label className="fld">Email<input name="email" type="email" required autoComplete="email" key={perks?.email ?? ""} defaultValue={perks?.email} readOnly={!!perks} /></label><label className="fld">Phone<input name="phone" type="tel" placeholder="09…" autoComplete="tel" /></label></div>
              <label className="fld">Special requests (optional)<textarea name="notes" rows={2} maxLength={500} /></label>
            </section>
            {wait && <section className="card"><h2>Waitlist</h2><div>This room is your backup. If the {ROOM_DEFS.find((r) => r.slug === wait)?.name ?? "other room"} becomes free, we email you and hold it for 6 hours. Free to join, not guaranteed.</div></section>}
            {quote && !quote.error && <section className="card">
              <h2>Your rate</h2>
              {!onlyNonref && <label className="ck"><input type="radio" name="plan" checked={plan === "flex"} onChange={() => setPlan("flex")} /><span><b>{noRefund ? (quote.holiday ? "Holiday rate" : "Standard rate") : quote.holiday ? "Flexible, holiday rule" : "Flexible"}</b><br />{noRefund ? <span className="note">No refund: check-in is less than {noRefund} away.</span> : !quote.holiday && <span className="note">Free cancellation until 48 hours before check-in, then the first night is charged.</span>}</span></label>}
              {quote.holiday && !noRefund && <HolidayTerms from={from} />}
              {!wait && quote.nonrefSaving > 0 && <label className="ck"><input type="radio" name="plan" checked={plan === "nonref"} onChange={() => setPlan("nonref")} /><span><b>{onlyNonref ? "Non-refundable rate" : `Non-refundable, save ${etb(quote.nonrefSaving)} more`}</b><br /><span className="note">No refund if you cancel or do not arrive.</span></span></label>}
            </section>}
            <PerksBox unlocked={!!perks} onUnlock={(email, token) => setPerks({ email, token })} />
            {x && quote && (<>
              <section className="card">
                <h2>Included free</h2>
                <ul className="inc">{[...x.included, ...weekendPerks(from, to, { suite: tiered.some((r) => r.tier !== "standard"), elite: !!perks })].map((t) => <li key={t}>{t}</li>)}</ul>
              </section>
              {Object.values(x.can).some(Boolean) && <section className="card">
                <h2>Add to your stay</h2>
                {x.can.meals && tick("meals", "Lunch and dinner", `${etb(PRICES.mealAdult)} per adult${ages.length ? `, ${etb(PRICES.mealChild)} per child (5–11), free under age 5` : ""} · ${quote.nights} ${quote.nights === 1 ? "night" : "nights"}`, stayExtras(tiered, quote.nights, { meals: true, elite: !!perks }).total)}
                {x.can.inRoomBreakfast && tick("inRoomBreakfast", "In-room breakfast", `${etb(PRICES.inRoomBreakfast)} flat delivery fee per day`, PRICES.inRoomBreakfast * quote.nights)}
                {x.can.airport && tick("airport", "Airport pickup and drop-off", "Free on stays of 3 nights or more", car.airport)}
                {x.can.chauffeur && <div className="add"><span><b>City Chauffeur Pass</b><br /><span className="note">{etb(car.chauffeur)} per day</span><More><div className="note">Car and driver, up to 8 hours a day, within Addis, 6 AM – 10 PM.</div></More></span>
                  <span className="step"><button type="button" aria-label="One day less" disabled={!x.days} onClick={() => setC({ ...c, chauffeurDays: x.days - 1 })}>−</button>{x.days} {x.days === 1 ? "day" : "days"}<button type="button" aria-label="One day more" disabled={x.days >= quote.nights} onClick={() => setC({ ...c, chauffeurDays: x.days + 1 })}>+</button></span></div>}
              </section>}
              {x.airport && <section className="card">
                <h2>Airport pickup</h2>
                <div className="row pickup"><label className="fld">Flight number<input name="flight" maxLength={20} /></label><label className="fld arrival">Arrival date and time<input name="arrival" type="datetime-local" /></label></div>
                <div className="note">Optional. You can also send flight details later.</div>
              </section>}
            </>)}
            {ages.some((n) => n < 2) && <section className="card"><label className="ck"><input type="checkbox" name="crib" defaultChecked /> I need a crib for my baby (under 2)</label></section>}
            <section className="card">
              <h2>Booking conditions</h2>
              <Conditions kind={plan === "nonref" && quote && quote.nonrefSaving > 0 ? "nonref" : quote?.holiday ? "holiday" : "flex"} />
              <label className="ck agree"><input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} /> <span>I agree to the <a href="/terms" target="_blank">booking conditions</a> and <a href="/privacy" target="_blank">Privacy Policy</a></span></label>
            </section>
            <section className="card">
              <h2>Payment</h2>
              <div className="row" style={{ border: "2px solid var(--terra)", borderRadius: 12, padding: "18px 20px", background: "#fbf4ec", alignItems: "center" }}>
                <div><div style={{ fontWeight: 500 }}>Pay securely with Chapa</div><div className="note">Mobile money, bank or card. You will be redirected to confirm.</div></div>
              </div>
            </section>
          </div>
          <aside className="card side">
            <div className="eyebrow">YOUR STAY</div>
            {quote && !quote.error ? (<>
              <h2>{quote.room?.name}</h2>
              <div className="note" style={{ fontSize: 15 }}>{stay(from, to)} · {quote.nights} {quote.nights === 1 ? "night" : "nights"} · {party}</div>
              {room2 && <div className="note">{slugs.length} rooms{connecting ? " · connecting rooms requested, not guaranteed" : ""}</div>}
              <div className="note" style={{ fontSize: 15 }}>{quote.room?.bedChoice ? `${bed === "king" ? "King" : "Twin"} bed (request)` : "King bed"} · <a href={roomsUrl} style={{ color: "var(--terra)" }}>Change</a></div>
              <div className="sum">
                <div className="row"><span>Rooms</span><span>{etb(quote.rooms)}</span></div>
                {quote.discount > 0 && <div className="row good"><span>{quote.applied.filter((a) => a.kind !== "weekend_breakfast").map((a) => (a.percent ? `${a.title} (−${a.percent}%)` : a.title)).join(", ")}</span><span>−{etb(quote.discount)}</span></div>}
                {x?.lines.map((l, i) => l.detail ? (
                  <details key={i}><summary className="row"><span>{l.label} ▾</span><span>{etb(l.amount)}</span></summary>{l.detail.map((d) => <div className="note" key={d}>{d}</div>)}</details>
                ) : <div className={`row${l.amount < 0 ? " good" : ""}`} key={i}><span>{l.label}</span><span>{l.amount < 0 ? `−${etb(-l.amount)}` : etb(l.amount)}</span></div>)}
                <div className="row"><span>Taxes &amp; fees ({Math.round(quote.taxRate * 100)}%)</span><span>{etb(tax)}</span></div>
                <div className="row" style={{ fontWeight: 500, fontSize: 18 }}><span>Total</span><span>{etb(quote.subtotal + (x?.total ?? 0) + tax)}</span></div>
                <Estimate etb={quote.subtotal + (x?.total ?? 0) + tax} className="est total" />
              </div>
            </>) : <p className="note" role="status">{limitErr ? "Could not load the room details. Refresh the page to try again." : tooMany ? "" : quote?.error ?? "Loading…"}</p>}
            {tooMany && <div className="err" role="alert">Your group does not fit this choice. <a href={`/group?in=${from}&out=${to}&adults=${adults}&ages=${ages.join(",")}`}>See other room options</a></div>}
            {quote && !quote.error && !quote.available && <div className="err" role="alert">These dates are no longer available. <a href="/book">Choose other dates</a></div>}
            {err && <div className="err" role="alert">{err}</div>}
            <button className="btn" disabled={bad || busy}>{busy ? "Redirecting to Chapa…" : quote && !quote.error ? `Pay ${etb(quote.subtotal + (x?.total ?? 0) + tax)} with Chapa` : "Pay with Chapa"}</button>
            <div className="note">Your room is held for 30 minutes while you pay.</div>
            {estimate && <div className="note">You pay in ETB. Your bank sets the final exchange rate.</div>}
          </aside>
        </form>
      </main>
    </>
  );
}
export default function Page() { return <Suspense><Checkout /></Suspense>; }
