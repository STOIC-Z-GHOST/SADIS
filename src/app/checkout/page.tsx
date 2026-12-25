"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import { etb, stay } from "@/lib/fmt";

type Quote = { discount: number; applied: { kind: string; title: string; percent: number }[]; freeBfGuests: number; nights: number; rooms: number; breakfast: number; subtotal: number; tax: number; taxRate: number; total: number; available: boolean; error?: string; room?: { name: string; bedChoice: boolean } };

function Checkout() {
  const q = useSearchParams();
  const [room, from, to] = [q.get("room") ?? "", q.get("in") ?? "", q.get("out") ?? ""];
  const guests = Number(q.get("guests")) || 2;
  const bed = q.get("bed") === "twin" ? "twin" : "king";
  const bf = q.get("bf") === "1";
  const [quote, setQuote] = useState<Quote>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { fetch(`/api/quote?room=${room}&in=${from}&out=${to}&guests=${guests}&bf=${bf ? 1 : 0}`).then((r) => r.json()).then(setQuote); }, [room, from, to, guests, bf]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const f = (k: string) => String(fd.get(k) ?? "");
    setBusy(true); setErr("");
    const res = await fetch("/api/bookings", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room, checkIn: from, checkOut: to, guests, bed, breakfast: bf, firstName: f("firstName"), lastName: f("lastName"), email: f("email"), phone: f("phone") || undefined, notes: f("notes") || undefined }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.checkoutUrl) { window.location.href = j.checkoutUrl; return; }
    setErr(j.error ?? "Something went wrong. Please try again."); setBusy(false);
  }

  const bad = !quote || !!quote.error || !quote.available;
  return (
    <>
      <Header />
      <main className="wrap">
        <div className="steps"><span><b>1</b>Dates &amp; room</span><span className="on"><b>2</b>Details</span><span><b>3</b>Pay with Chapa</span></div>
        <form className="cols" onSubmit={submit}>
          <div className="grow" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <section className="card">
              <h2>Guest details</h2>
              <div className="row"><label className="fld">First name<input name="firstName" required maxLength={60} autoComplete="given-name" /></label><label className="fld">Last name<input name="lastName" required maxLength={60} autoComplete="family-name" /></label></div>
              <div className="row"><label className="fld">Email<input name="email" type="email" required autoComplete="email" /></label><label className="fld">Phone<input name="phone" type="tel" placeholder="09…" autoComplete="tel" /></label></div>
              <label className="fld">Special requests (optional)<textarea name="notes" rows={2} maxLength={500} /></label>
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
              <div className="note" style={{ fontSize: 15 }}>{stay(from, to)} · {quote.nights} {quote.nights === 1 ? "night" : "nights"} · {guests} {guests === 1 ? "guest" : "guests"}</div>
              <div className="note" style={{ fontSize: 15 }}>{quote.room?.bedChoice ? `${bed === "king" ? "King" : "Twin"} bed (request)` : "King bed"}{bf ? " · Breakfast included" : ""} · <a href={`/rooms/select?in=${from}&out=${to}&guests=${guests}`} style={{ color: "var(--terra)" }}>Change</a></div>
              <div className="sum">
                <div className="row"><span>Rooms</span><span>{etb(quote.rooms)}</span></div>
                {quote.discount > 0 && <div className="row good"><span>{quote.applied.filter((a) => a.kind !== "weekend_breakfast").map((a) => `${a.title} (−${a.percent}%)`).join(", ")}</span><span>−{etb(quote.discount)}</span></div>}
                {bf && <div className="row"><span>Breakfast{quote.applied.some((a) => a.kind === "weekend_breakfast") ? ` (${quote.freeBfGuests} guests free)` : ""}</span><span>{etb(quote.breakfast)}</span></div>}
                <div className="row"><span>Taxes &amp; fees ({Math.round(quote.taxRate * 100)}%)</span><span>{etb(quote.tax)}</span></div>
                <div className="row" style={{ fontWeight: 500, fontSize: 18 }}><span>Total</span><span>{etb(quote.total)}</span></div>
              </div>
            </>) : <p className="note">{quote?.error ?? "Loading…"}</p>}
            {quote && !quote.error && !quote.available && <div className="err" role="alert">These dates are no longer available. <a href="/book">Choose other dates</a></div>}
            {err && <div className="err" role="alert">{err}</div>}
            <button className="btn" disabled={bad || busy}>{busy ? "Redirecting to Chapa…" : "Pay with Chapa"}</button>
            <div className="note">Your room is held for 30 minutes while you pay.</div>
          </aside>
        </form>
      </main>
    </>
  );
}
export default function Page() { return <Suspense><Checkout /></Suspense>; }
