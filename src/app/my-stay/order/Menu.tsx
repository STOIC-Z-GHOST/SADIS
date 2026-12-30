"use client";
import { useState } from "react";
import { etb } from "@/lib/fmt";
import { ASAP_NOTE, hoursText, MENU, priceOrder, type Cover, type Kind } from "@/lib/menu";

const TITLES: Record<Kind, string> = { breakfast: "Breakfast", main: "Lunch and dinner", extra: "Drinks" };

export default function Menu({ covers, first, last }: { covers: Record<string, Cover>; first: string; last: string }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [room, setRoom] = useState(""), [later, setLater] = useState(false), [when, setWhen] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const day = later && when ? when.slice(0, 10) : Object.keys(covers)[0];
  const cover = covers[day] ?? Object.values(covers)[0];
  const price = priceOrder(qty, cover);
  const set = (id: string, n: number) => setQty({ ...qty, [id]: Math.max(0, Math.min(10, n)) });

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch("/api/stay/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room, qty, when: later ? when : undefined }) });
    const j = await res.json().catch(() => ({}));
    if (j.url) window.location.href = j.url;
    else if (res.ok) window.location.reload();
    else { setErr(j.error ?? "Something went wrong. Please try again."); setBusy(false); }
  }

  return (
    <form className="stay" onSubmit={send}>
      <div className="card">
        {(Object.keys(TITLES) as Kind[]).map((k) => (
          <section key={k}>
            <h2>{TITLES[k]}</h2>
            <div className="note">{hoursText[k]}{k !== "extra" && ` · included left ${later && when ? "that day" : "today"}: ${k === "main" ? cover.mains : cover.breakfast}`}</div>
            {MENU.filter((m) => m.kind === k).map((m) => (
              <div className="row dish" key={m.id}>
                <span><b>{m.name}</b><br /><span className="note">{m.note} · {etb(m.price)}</span></span>
                <span className="step">
                  <button type="button" aria-label={`Less ${m.name}`} disabled={!qty[m.id]} onClick={() => set(m.id, (qty[m.id] ?? 0) - 1)}>−</button>{qty[m.id] ?? 0}
                  <button type="button" aria-label={`More ${m.name}`} onClick={() => set(m.id, (qty[m.id] ?? 0) + 1)}>+</button>
                </span>
              </div>
            ))}
          </section>
        ))}
      </div>
      <div className="card">
        <h2>Your order</h2>
        <label className="fld">Room number<input required maxLength={8} value={room} onChange={(e) => setRoom(e.target.value)} /></label>
        <label className="ck"><input type="radio" checked={!later} onChange={() => setLater(false)} /> As soon as possible, {ASAP_NOTE}</label>
        <label className="ck"><input type="radio" checked={later} onChange={() => setLater(true)} /> Choose a time</label>
        {later && <label className="fld">Deliver at (Addis time)<input type="datetime-local" required min={first} max={last} value={when} onChange={(e) => setWhen(e.target.value)} /></label>}
        {price.lines.map((l) => <div className="row" key={l.id}><span>{l.qty} × {l.name}</span><span>{l.amount ? etb(l.amount) : "Included"}</span></div>)}
        {price.fee > 0 && <div className="row"><span>Delivery fee</span><span>{etb(price.fee)}</span></div>}
        {price.tax > 0 && <div className="row"><span>Tax (18%)</span><span>{etb(price.tax)}</span></div>}
        {price.fee > 0 && price.lines.every((l) => !l.amount) && <div className="note" role="status">Your food is included. You pay only the {etb(price.fee)} delivery fee to your room, plus tax.</div>}
        <div className="row total"><span>To pay</span><span>{etb(price.total)}</span></div>
        <button className="btn" disabled={busy || !price.lines.length}>{price.total ? "Pay and order" : "Place order"}</button>
        {err && <div className="err" role="alert">{err}</div>}
      </div>
    </form>
  );
}
