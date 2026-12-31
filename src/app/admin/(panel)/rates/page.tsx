"use client";
import { useEffect, useState } from "react";
import { limitText } from "@/lib/room-info";
import { TIERS, type Tier } from "@/lib/tier";

type Room = { tier: Tier; id?: number; name: string; blurb: string; bedChoice: boolean; photo: string; active: boolean; units: number; baseRate: number; breakfastRate: number; size: number; maxAdults: number; maxChildren: number; maxGuests: number; features: string[] };
type Season = { id?: number; name: string; startsOn: string; endsOn: string; rates: Record<string, number> };
const NEW_ROOM: Room = { tier: "standard", name: "", blurb: "", bedChoice: false, photo: "", active: true, units: 1, baseRate: 0, breakfastRate: 0, size: 0, maxAdults: 2, maxChildren: 1, maxGuests: 2, features: ["Free Wi-Fi", "Smart TV", "Safe", "Walk-in shower"] };

function Features({ list, set }: { list: string[]; set: (l: string[]) => void }) {
  const [text, setText] = useState("");
  const add = () => { const t = text.trim(); if (t && !list.includes(t)) set([...list, t]); setText(""); };
  return (
    <>
      <b>Features</b>
      <div className="row" style={{ flexWrap: "wrap", justifyContent: "flex-start", gap: 8 }}>
        {list.map((f) => <button type="button" className="mini" key={f} aria-label={`Remove ${f}`} onClick={() => set(list.filter((x) => x !== f))}>{f} ×</button>)}
      </div>
      <div className="row" style={{ flexWrap: "wrap", justifyContent: "flex-start", alignItems: "flex-end", gap: 12 }}>
        <label className="fld" style={{ flex: "none", width: 280 }}>Add a feature<input value={text} maxLength={40} placeholder="e.g. Balcony" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} /></label>
        <button type="button" className="mini go" onClick={add}>Add</button>
      </div>
      <div className="note">The comparison table looks for “Bathtub” and “Kitchenette” spelled exactly like that.</div>
    </>
  );
}

export default function Rates() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; t: string }>();
  const [busy, setBusy] = useState(false);

  const load = () => fetch("/api/admin/pricing").then((r) => r.json()).then((j) => { setRooms(j.rooms ?? []); setSeasons(j.seasons ?? []); });
  useEffect(() => { load(); }, []);

  const num = (v: string) => (v === "" ? 0 : Math.max(0, Math.round(Number(v)) || 0));
  const setRoom = (i: number, p: Partial<Room>) => setRooms(rooms.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const setSeason = (i: number, p: Partial<Season>) => setSeasons(seasons.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const setRate = (i: number, rid: number, v: number) => { const rates = { ...seasons[i].rates }; if (v > 0) rates[rid] = v; else delete rates[rid]; setSeason(i, { rates }); };

  async function save() {
    setBusy(true); setMsg(undefined);
    const res = await fetch("/api/admin/pricing", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rooms, seasons }) });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { setMsg({ ok: true, t: "Saved. Changes apply to new bookings straight away." }); await load(); }
    else setMsg({ ok: false, t: j.error ?? "Could not save" });
    setBusy(false);
  }
  const total = rooms.filter((r) => r.active).reduce((t, r) => t + r.units, 0);

  return (
    <>
      <h1>Rates &amp; rooms</h1>
      <section className="card" aria-labelledby="rooms-h">
        <div className="row" style={{ alignItems: "center" }}><h2 id="rooms-h">Rooms &amp; suites</h2>
          <button className="mini go" onClick={() => setRooms([...rooms, { ...NEW_ROOM }])}>Add room or suite</button></div>
        <div className="note">{total} rooms visible on the website. Guests never see the room counts. A room can be hidden but not deleted, because past bookings belong to it.</div>
        {rooms.map((r, i) => (
          <div className="sc" key={r.id ?? `n${i}`} style={r.active ? undefined : { opacity: 0.7 }}>
            <div className="row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
              <label className="fld" style={{ minWidth: 200 }}>Name<input value={r.name} onChange={(e) => setRoom(i, { name: e.target.value })} placeholder="e.g. Garden Suite" /></label>
              <label className="fld" style={{ minWidth: 280, flex: 2 }}>Short description<input value={r.blurb} maxLength={200} onChange={(e) => setRoom(i, { blurb: e.target.value })} /></label>
            </div>
            <div className="row" style={{ flexWrap: "wrap", alignItems: "center", justifyContent: "flex-start", gap: 24 }}>
              <label className="ck"><input type="checkbox" checked={r.bedChoice} onChange={(e) => setRoom(i, { bedChoice: e.target.checked })} />Guest can ask for King or Twin</label>
              <label className="ck"><input type="checkbox" checked={r.active} onChange={(e) => setRoom(i, { active: e.target.checked })} />Show on the website</label>
            </div>
            <label className="fld">Perks<select value={r.tier} onChange={(e) => setRoom(i, { tier: e.target.value as Tier })}>{Object.entries(TIERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="fld">Cover photo link (optional, starts with / or https://)<input value={r.photo} onChange={(e) => setRoom(i, { photo: e.target.value })} placeholder="/photos/my-room.webp" /></label>
            <div className="row" style={{ flexWrap: "wrap", justifyContent: "flex-start", gap: 16 }}>
              <label className="fld" style={{ flex: "none" }}>Rooms<input className="num" type="number" min={0} value={r.units} onChange={(e) => setRoom(i, { units: num(e.target.value) })} /></label>
              <label className="fld" style={{ flex: "none" }}>Low-season rate (ETB / night)<input className="num" type="number" min={1} value={r.baseRate || ""} onChange={(e) => setRoom(i, { baseRate: num(e.target.value) })} /></label>
            </div>
            <b>Size and guest limits</b>
            <div className="row" style={{ flexWrap: "wrap", justifyContent: "flex-start", gap: 16 }}>
              {([["size", "Size (m²)"], ["maxAdults", "Max adults"], ["maxChildren", "Max children"], ["maxGuests", "Max guests"]] as const).map(([k, label]) => (
                <label className="fld" style={{ flex: "none" }} key={k}>{label}<input className="num" type="number" min={0} value={r[k]} onChange={(e) => setRoom(i, { [k]: num(e.target.value) })} /></label>
              ))}
            </div>
            <div className="note">Guests will see: {r.size > 0 && `${r.size} m² · `}{limitText({ size: r.size, maxAdults: r.maxAdults, maxChildren: r.maxChildren, max: r.maxGuests, features: r.features })}</div>
            <Features list={r.features} set={(features) => setRoom(i, { features })} />
          </div>
        ))}
      </section>

      <section className="card" aria-labelledby="seasons-h">
        <div className="row" style={{ alignItems: "center" }}><h2 id="seasons-h">Holiday seasons</h2>
          <button className="mini go" onClick={() => setSeasons([...seasons, { name: "", startsOn: "", endsOn: "", rates: {} }])}>Add season</button></div>
        <div className="note">Outside these dates the low-season rate applies. Where seasons overlap, the higher rate applies. Leave a rate empty to use the low-season rate for that room. New rooms get their holiday rates after the first save.</div>
        {seasons.map((s, i) => (
          <div className="sc" key={s.id ?? `n${i}`}>
            <div className="row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
              <label className="fld" style={{ minWidth: 180 }}>Name<input value={s.name} onChange={(e) => setSeason(i, { name: e.target.value })} placeholder="e.g. Timket" /></label>
              <label className="fld">First night<input type="date" value={s.startsOn} onChange={(e) => setSeason(i, { startsOn: e.target.value })} /></label>
              <label className="fld">Last night<input type="date" value={s.endsOn} onChange={(e) => setSeason(i, { endsOn: e.target.value })} /></label>
              <button className="mini" onClick={() => window.confirm("Remove this season?") && setSeasons(seasons.filter((_, j) => j !== i))}>Remove</button>
            </div>
            <div className="rr">{rooms.filter((r) => r.id).map((r) => (
              <label className="fld" key={r.id}>{r.name} (ETB)<input type="number" min={1} value={s.rates[r.id!] ?? ""} placeholder={String(r.baseRate || "")} onChange={(e) => setRate(i, r.id!, num(e.target.value))} /></label>
            ))}</div>
          </div>
        ))}
        {!seasons.length && <div className="note">No seasons yet. Every night is charged at the low-season rate.</div>}
      </section>

      {msg && <div role="status" className={msg.ok ? "good" : "err"} style={{ fontSize: 15 }}>{msg.t}</div>}
      <button className="btn" style={{ alignSelf: "flex-start", padding: "0 32px" }} disabled={busy} onClick={save}>{busy ? "Saving…" : "Save changes"}</button>
    </>
  );
}
