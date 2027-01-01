"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import { etb, stay } from "@/lib/fmt";
import Party from "@/components/Party";

type Day = { date: string; rate: number; kind: "low" | "high" | "peak"; soldOut: boolean; past: boolean };
type Avail = { any: boolean; from: number; total?: number };
const shift = (m: string, k: number) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + k, 1)).toISOString().slice(0, 7);
const nowMonth = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7);

function Book() {
  const router = useRouter();
  const params = useSearchParams();
  const slug = params.get("room") ?? "";
  const [room, setRoom] = useState<{ slug: string; name: string }>();
  const [month, setMonth] = useState(nowMonth());
  const [days, setDays] = useState<Day[]>([]);
  const [loadErr, setLoadErr] = useState("");
  const [from, setFrom] = useState<string>();
  const [to, setTo] = useState<string>();
  const [adults, setAdults] = useState(2);
  const [ages, setAges] = useState<number[]>([]);
  const guests = adults + ages.length;
  const [avail, setAvail] = useState<Avail>();
  const [combo, setCombo] = useState<boolean>(); // does any room or combination hold this party?

  useEffect(() => {
    let live = true;
    fetch(`/api/calendar?month=${month}&room=${slug}`).then((r) => r.json().catch(() => ({ error: "Could not load availability. Please try again in a moment." }))).then((j) => { if (live) { setDays(j.days ?? []); setRoom(j.room ?? undefined); setLoadErr(j.error && !(j.days ?? []).length ? j.error : ""); } });
    return () => { live = false; };
  }, [month, slug]);

  useEffect(() => {
    setAvail(undefined);
    if (!from || !to) return;
    let live = true;
    fetch(`/api/rooms?in=${from}&out=${to}`).then((r) => r.json()).then((j) => {
      if (!live) return;
      const open = ((j.rooms ?? []) as { slug: string; available: boolean; avgRate: number; roomsTotal: number }[]).filter((r) => r.available && (!slug || r.slug === slug));
      setAvail({ any: open.length > 0, from: open.length ? Math.min(...open.map((r) => r.avgRate)) : 0, total: slug ? open[0]?.roomsTotal : undefined });
    });
    return () => { live = false; };
  }, [from, to, slug]);

  useEffect(() => {
    setCombo(undefined);
    if (!from || !to || slug || ages.includes(-1)) return;
    let live = true;
    fetch(`/api/group?in=${from}&out=${to}&adults=${adults}&ages=${ages.join(",")}`).then((r) => r.json()).then((j) => { if (live) setCombo(!!j.options?.length); }).catch(() => {});
    return () => { live = false; };
  }, [from, to, slug, adults, ages]);

  const pick = (d: Day) => { if (!from || to || d.date <= from) { setFrom(d.date); setTo(undefined); } else setTo(d.date); };
  const choosingEnd = !!from && !to;
  const lead = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7;
  const title = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const nights = from && to ? Math.round((Date.parse(to) - Date.parse(from)) / 864e5) : 0;

  return (
    <>
      <Header />
      <main className="wrap">
        <div className="eyebrow">STEP 1 · DATES</div>
        <h1>Choose your dates</h1>
        <div className="cols">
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

          <aside className="card side">
            {room && <div><div className="w">YOUR ROOM</div><h2>{room.name}</h2><Link href="/book" className="note">See all rooms</Link></div>}
            {from && to ? <h2>{stay(from, to)} · {nights} {nights === 1 ? "night" : "nights"}</h2>
              : <p className="note" style={{ margin: 0 }}>{from ? "Now pick your check-out date." : "Pick your check-in date."}</p>}
            <Party groupHref={`/group?in=${from ?? ""}&out=${to ?? ""}&adults=${adults}&ages=${ages.join(",")}`} max={8} adults={adults} ages={ages} setAdults={setAdults} setAges={setAges} />
            {avail?.total !== undefined && <div className="sum"><div className="row"><span>Room total</span><span>{etb(avail.total)}</span></div><div className="note">Taxes &amp; fees are added at checkout.</div></div>}
            {avail?.any && !room && <div className="sum"><div className="row"><span>Rooms from</span><span>{etb(avail.from)} / night</span></div><div className="note">Taxes &amp; fees are added at checkout.</div></div>}
            {combo === false && <div className="err" role="alert">No rooms for {guests} {guests === 1 ? "guest" : "guests"} on these dates. Try other dates or fewer guests.</div>}
            {slug && avail && !avail.any && <div className="err" role="alert">This room is not available for those dates or guests.</div>}
            {(() => {
              const single = !!avail?.any && (!!slug || combo !== false);
              const group = !slug && !!combo && !!avail && (!avail.any || guests > 8);
              return <button className={single || group ? "btn" : "btn off"} disabled={!(single || group) || ages.includes(-1)} onClick={() => router.push(group ? `/group?in=${from}&out=${to}&adults=${adults}&ages=${ages.join(",")}` : `/rooms/select?in=${from}&out=${to}&guests=${guests}&ages=${ages.join(",")}${slug && `&room=${slug}`}`)}>{group ? "See room combinations" : room ? "Continue" : "See rooms"}</button>;
            })()}
          </aside>
        </div>
      </main>
    </>
  );
}

export default function Page() { return <Suspense><Book /></Suspense>; }
