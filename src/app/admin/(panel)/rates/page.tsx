"use client";
import { useEffect, useState } from "react";

type Room = { id?: number; name: string; blurb: string; bedChoice: boolean; photo: string; active: boolean; units: number; baseRate: number; breakfastRate: number };
type Season = { id?: number; name: string; startsOn: string; endsOn: string; rates: Record<string, number> };
const NEW_ROOM: Room = { name: "", blurb: "", bedChoice: false, photo: "", active: true, units: 1, baseRate: 0, breakfastRate: 0 };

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
            <label className="fld">Cover photo link (optional, starts with / or https://)<input value={r.photo} onChange={(e) => setRoom(i, { photo: e.target.value })} placeholder="/photos/my-room.webp" /></label>
            <div className="row" style={{ flexWrap: "wrap", justifyContent: "flex-start", gap: 16 }}>
              <label className="fld" style={{ flex: "none" }}>Rooms<input className="num" type="number" min={0} value={r.units} onChange={(e) => setRoom(i, { units: num(e.target.value) })} /></label>
              <label className="fld" style={{ flex: "none" }}>Low-season rate (ETB / night)<input className="num" type="number" min={1} value={r.baseRate || ""} onChange={(e) => setRoom(i, { baseRate: num(e.target.value) })} /></label>
              <label className="fld" style={{ flex: "none" }}>Breakfast (ETB / guest / night)<input className="num" type="number" min={0} value={r.breakfastRate} onChange={(e) => setRoom(i, { breakfastRate: num(e.target.value) })} /></label>
            </div>
          </div>
        ))}
        <div className="note">Breakfast price 0 hides the breakfast option for that room.</div>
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
