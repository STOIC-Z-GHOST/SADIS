"use client";
import { useEffect, useState } from "react";
import { etb } from "@/lib/fmt";

type Day = { date: string; rate: number; kind: "low" | "high" | "peak"; soldOut: boolean; past: boolean };
const shift = (m: string, k: number) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + k, 1)).toISOString().slice(0, 7);
const nowMonth = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7);

// Availability calendar with nightly prices. First tap is check-in, a later one is check-out.
export default function Calendar({ room = "", from, to, onChange, onRoom }: { room?: string; from?: string; to?: string; onChange: (from: string, to?: string) => void; onRoom?: (r?: { slug: string; name: string }) => void }) {
  const [month, setMonth] = useState(from?.slice(0, 7) || nowMonth());
  const [days, setDays] = useState<Day[]>([]);
  const [loadErr, setLoadErr] = useState("");

  useEffect(() => {
    let live = true;
    fetch(`/api/calendar?month=${month}&room=${room}`).then((r) => r.json().catch(() => ({ error: "Could not load availability. Please try again in a moment." }))).then((j) => { if (live) { setDays(j.days ?? []); onRoom?.(j.room ?? undefined); setLoadErr(j.error && !(j.days ?? []).length ? j.error : ""); } });
    return () => { live = false; };
  }, [month, room, onRoom]);

  const pick = (d: Day) => { if (!from || to || d.date <= from) onChange(d.date); else onChange(from, d.date); };
  const choosingEnd = !!from && !to;
  const lead = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7;
  const title = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <section className="card grow" aria-label="Availability calendar">
            <div className="row" style={{ alignItems: "center" }}>
              <h2>{title}</h2>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="nb" aria-label="Previous month" disabled={month <= nowMonth()} onClick={() => setMonth(shift(month, -1))}>‹</button>
                <button className="nb" aria-label="Next month" onClick={() => setMonth(shift(month, 1))}>›</button>
              </div>
            </div>
            <div className="cal">
              {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((w) => <div className="w" key={w}>{w}</div>)}
              {days.map((d, i) => {
                const inRange = !!from && d.date >= from && d.date <= (to ?? from);
                const disabled = d.past || (d.soldOut && !(choosingEnd && d.date > from!));
                const cls = ["d", d.kind !== "low" && "high", d.soldOut && "out", d.past && "past", inRange && "sel"].filter(Boolean).join(" ");
                return (
                  <button key={d.date} className={cls} disabled={disabled} onClick={() => pick(d)} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
                    aria-label={`${d.date}, ${d.soldOut ? "fully booked" : (d.kind === "low" ? "available" : "holiday rates") + ", from " + etb(d.rate)}`}>
                    <span>{+d.date.slice(8)}</span>{!d.past && !d.soldOut && <small>{+(d.rate / 1000).toFixed(1)}k</small>}
                  </button>
                );
              })}
            </div>
            {loadErr && <div className="err" role="alert">{loadErr}</div>}
            <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
              {[["#fff", "Available"], ["#F3DFA8", "Holiday rates"], ["#ece4d6", "Fully booked"]].map(([c, t]) => <div className="k" key={t}><i style={{ background: c }} />{t}</div>)}
              <div className="note">Lowest nightly rate in ETB (k = thousand).</div>
            </div>
    </section>
  );
}
