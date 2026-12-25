"use client";
import { useEffect, useState } from "react";

type Room = { id: number; name: string; units: number; baseRate: number; breakfastRate: number };
type Season = { id?: number; name: string; kind: "high" | "peak"; startsOn: string; endsOn: string; rates: Record<string, number> };

export default function Rates() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; t: string }>();
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetch("/api/admin/pricing").then((r) => r.json()).then((j) => { setRooms(j.rooms ?? []); setSeasons(j.seasons ?? []); }); }, []);

  const num = (v: string) => (v === "" ? 0 : Math.max(0, Math.round(Number(v)) || 0));
  const setRoom = (id: number, p: Partial<Room>) => setRooms(rooms.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const setSeason = (i: number, p: Partial<Season>) => setSeasons(seasons.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const setRate = (i: number, rid: number, v: number) => { const rates = { ...seasons[i].rates }; if (v > 0) rates[rid] = v; else delete rates[rid]; setSeason(i, { rates }); };

  async function save() {
    setBusy(true); setMsg(undefined);
    const res = await fetch("/api/admin/pricing", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rooms: rooms.map(({ id, units, baseRate, breakfastRate }) => ({ id, units, baseRate, breakfastRate })), seasons }) });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { setMsg({ ok: true, t: "Saved. New prices apply to new bookings straight away." }); const f = await (await fetch("/api/admin/pricing")).json(); setSeasons(f.seasons); }
    else setMsg({ ok: false, t: j.error ?? "Could not save" });
    setBusy(false);
  }
  const total = rooms.reduce((t, r) => t + r.units, 0);

  return (
    <>
      <h1>Rates &amp; rooms</h1>
      <section className="card" aria-labelledby="rooms-h">
        <h2 id="rooms-h">Rooms</h2>
        <div className="tw" style={{ boxShadow: "none", padding: 0 }}>
          <table>
            <thead><tr><th>ROOM TYPE</th><th>ROOMS</th><th>LOW-SEASON RATE (ETB / NIGHT)</th><th>BREAKFAST (ETB / GUEST / NIGHT)</th></tr></thead>
            <tbody>{rooms.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td><input className="num" type="number" min={0} aria-label={`${r.name} rooms`} value={r.units} onChange={(e) => setRoom(r.id, { units: num(e.target.value) })} /></td>
                <td><input className="num" type="number" min={1} aria-label={`${r.name} low-season rate`} value={r.baseRate || ""} onChange={(e) => setRoom(r.id, { baseRate: num(e.target.value) })} /></td>
                <td><input className="num" type="number" min={0} aria-label={`${r.name} breakfast price`} value={r.breakfastRate} onChange={(e) => setRoom(r.id, { breakfastRate: num(e.target.value) })} /></td>
              </tr>))}</tbody>
          </table>
        </div>
        <div className="note">{total} rooms in total. Breakfast price 0 hides the breakfast option for that room. Guests never see these counts.</div>
      </section>

      <section className="card" aria-labelledby="seasons-h">
        <div className="row" style={{ alignItems: "center" }}><h2 id="seasons-h">Seasons</h2>
          <button className="mini go" onClick={() => setSeasons([...seasons, { name: "", kind: "high", startsOn: "", endsOn: "", rates: {} }])}>Add season</button></div>
        <div className="note">Outside these dates the low-season rate applies. Where a peak and a high season overlap, peak wins. Leave a rate empty to use the low-season rate for that room.</div>
        {seasons.map((s, i) => (
          <div className="sc" key={s.id ?? `n${i}`}>
            <div className="row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
              <label className="fld" style={{ minWidth: 180 }}>Name<input value={s.name} onChange={(e) => setSeason(i, { name: e.target.value })} placeholder="e.g. Timket" /></label>
              <label className="fld">Type<select value={s.kind} onChange={(e) => setSeason(i, { kind: e.target.value as "high" | "peak" })}><option value="high">High season</option><option value="peak">Peak</option></select></label>
              <label className="fld">First night<input type="date" value={s.startsOn} onChange={(e) => setSeason(i, { startsOn: e.target.value })} /></label>
              <label className="fld">Last night<input type="date" value={s.endsOn} onChange={(e) => setSeason(i, { endsOn: e.target.value })} /></label>
              <button className="mini" onClick={() => window.confirm("Remove this season?") && setSeasons(seasons.filter((_, j) => j !== i))}>Remove</button>
            </div>
            <div className="rr">{rooms.map((r) => (
              <label className="fld" key={r.id}>{r.name} (ETB)<input type="number" min={1} value={s.rates[r.id] ?? ""} placeholder={String(r.baseRate || "")} onChange={(e) => setRate(i, r.id, num(e.target.value))} /></label>
            ))}</div>
          </div>
        ))}
        {!seasons.length && <div className="note">No seasons yet. Every night is charged at the low-season rate.</div>}
      </section>

      {msg && <div role="status" className={msg.ok ? "note" : "err"} style={msg.ok ? { color: "#2f6b3a", fontSize: 15 } : undefined}>{msg.t}</div>}
      <button className="btn" style={{ alignSelf: "flex-start", padding: "0 32px" }} disabled={busy} onClick={save}>{busy ? "Saving…" : "Save changes"}</button>
    </>
  );
}
