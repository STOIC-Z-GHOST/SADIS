"use client";
import { useEffect, useState } from "react";
import { KINDS, describe, type Offer } from "@/lib/offers";

type O = Omit<Offer, "id"> & { id?: number; active: boolean };
const BLANK: Record<Offer["kind"], O> = {
  long_stay: { kind: "long_stay", title: "Stay longer", description: "", percent: 10, minNights: 4, daysAhead: 0, freeGuests: 0, active: true },
  early_booking: { kind: "early_booking", title: "Early booking", description: "", percent: 8, minNights: 0, daysAhead: 30, freeGuests: 0, active: true },
  weekend_breakfast: { kind: "weekend_breakfast", title: "Weekend breakfast", description: "", percent: 0, minNights: 0, daysAhead: 0, freeGuests: 2, active: true },
};

export default function Offers() {
  const [list, setList] = useState<O[]>([]);
  const [kind, setKind] = useState<Offer["kind"]>("long_stay");
  const [msg, setMsg] = useState<{ ok: boolean; t: string }>();
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/admin/offers").then((r) => r.json()).then((j) => setList(j.offers ?? [])); }, []);

  const set = (i: number, p: Partial<O>) => setList(list.map((o, j) => (j === i ? { ...o, ...p } : o)));
  const num = (v: string) => Math.max(0, Math.round(Number(v)) || 0);

  async function save() {
    setBusy(true); setMsg(undefined);
    const body = { offers: list.map(({ id, kind, title, description, percent, minNights, daysAhead, freeGuests, active }) => ({ id, kind, title, description, percent, minNights, daysAhead, freeGuests, active })) };
    const res = await fetch("/api/admin/offers", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { setMsg({ ok: true, t: "Saved. The website and checkout use these offers straight away." }); setList((await (await fetch("/api/admin/offers")).json()).offers ?? []); }
    else setMsg({ ok: false, t: j.error ?? "Could not save" });
    setBusy(false);
  }

  return (
    <>
      <h1>Offers</h1>
      <section className="card">
        <div className="note">Offers apply automatically at checkout and show on the home page. Percent discounts do not combine: a guest gets the biggest one that applies, taken off the room price. A weekend stay is one that includes a Friday or Saturday night. Leave the description empty to have it written from the numbers.</div>
        {list.map((o, i) => (
          <div className="sc" key={o.id ?? `n${i}`} style={o.active ? undefined : { opacity: 0.7 }}>
            <div className="sm">{KINDS[o.kind]}</div>
            <div className="row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
              <label className="fld" style={{ minWidth: 200 }}>Title<input value={o.title} maxLength={60} onChange={(e) => set(i, { title: e.target.value })} /></label>
              {o.kind !== "weekend_breakfast" && <label className="fld" style={{ flex: "none" }}>Discount %<input className="num" type="number" min={0} max={90} value={o.percent} onChange={(e) => set(i, { percent: num(e.target.value) })} /></label>}
              {o.kind === "long_stay" && <label className="fld" style={{ flex: "none" }}>From nights<input className="num" type="number" min={1} value={o.minNights} onChange={(e) => set(i, { minNights: num(e.target.value) })} /></label>}
              {o.kind === "early_booking" && <label className="fld" style={{ flex: "none" }}>Days ahead<input className="num" type="number" min={1} value={o.daysAhead} onChange={(e) => set(i, { daysAhead: num(e.target.value) })} /></label>}
              {o.kind === "weekend_breakfast" && <label className="fld" style={{ flex: "none" }}>Guests with free breakfast<input className="num" type="number" min={1} max={8} value={o.freeGuests} onChange={(e) => set(i, { freeGuests: num(e.target.value) })} /></label>}
            </div>
            <label className="fld">Description (optional)<textarea rows={2} maxLength={200} value={o.description} onChange={(e) => set(i, { description: e.target.value })} placeholder={describe({ ...o, id: 0, description: "" })} /></label>
            <div className="row" style={{ alignItems: "center", flexWrap: "wrap" }}>
              <div className="note">Guests see: <b>{o.title}</b>. {describe({ ...o, id: 0 })}</div>
              <div><label className="ck" style={{ display: "inline-flex", marginRight: 16 }}><input type="checkbox" checked={o.active} onChange={(e) => set(i, { active: e.target.checked })} />Active</label>
                <button className="mini" onClick={() => window.confirm("Remove this offer?") && setList(list.filter((_, j) => j !== i))}>Remove</button></div>
            </div>
          </div>
        ))}
        {!list.length && <div className="note">No offers yet.</div>}
        <div className="row" style={{ justifyContent: "flex-start", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <label className="fld" style={{ flex: "none", minWidth: 320 }}>Add an offer<select value={kind} onChange={(e) => setKind(e.target.value as Offer["kind"])}>{Object.entries(KINDS).filter(([k]) => k !== "weekend_breakfast").map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <button className="mini go" onClick={() => setList([...list, { ...BLANK[kind] }])}>Add</button>
        </div>
      </section>
      {msg && <div role="status" className={msg.ok ? "good" : "err"} style={{ fontSize: 15 }}>{msg.t}</div>}
      <button className="btn" style={{ alignSelf: "flex-start", padding: "0 32px" }} disabled={busy} onClick={save}>{busy ? "Saving…" : "Save offers"}</button>
    </>
  );
}
