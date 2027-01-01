"use client";
import { Estimate } from "@/components/Currency";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Party from "@/components/Party";
import Calendar from "@/components/Calendar";
import { etb, stay } from "@/lib/fmt";
import { agesFrom } from "@/lib/perks";

type Result = { options: { slugs: string[]; names: string[]; perNight: number }[]; smaller: { adults: number; ages: number[] } | null };
const EMAIL = "reservations@sadis.bot.cd";
const label = (names: string[]) => [...new Set(names)].map((n) => { const c = names.filter((x) => x === n).length; return c > 1 ? `${c} × ${n}` : n; }).join(" + ");

function Group() {
  const router = useRouter();
  const q = useSearchParams();
  const [from, setFrom] = useState(q.get("in") ?? "");
  const [to, setTo] = useState(q.get("out") ?? "");
  const [adults, setAdults] = useState(Number(q.get("adults")) || 2);
  const [ages, setAges] = useState<number[]>(agesFrom(q.get("ages")));
  const [res, setRes] = useState<Result>();
  const [close, setClose] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setRes(undefined); };

  async function check(a = adults, k = ages) {
    setErr(""); setRes(undefined);
    if (!from || !to || to <= from) return setErr("Choose a check-in date and a later check-out date.");
    if (k.includes(-1)) return setErr("Choose each child’s age.");
    setBusy(true);
    const j = await fetch(`/api/group?in=${from}&out=${to}&adults=${a}&ages=${k.join(",")}`).then((r) => r.json()).catch(() => ({ error: "Could not check. Please try again." }));
    setBusy(false);
    if (j.error) setErr(j.error); else setRes(j);
  }
  const go = (slugs: string[]) => {
    const [room, room2, room3] = slugs;
    router.push(`/checkout?room=${room}${room2 ? `&room2=${room2}` : ""}${room3 ? `&room3=${room3}` : ""}&in=${from}&out=${to}&guests=${adults + ages.length}&ages=${ages.join(",")}${close ? "&connect=1" : ""}`);
  };
  const s = res?.smaller;

  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 560 }}>
        <h1>Group booking</h1>
        <Calendar from={from || undefined} to={to || undefined} onChange={(f, t) => { setFrom(f); setTo(t ?? ""); setRes(undefined); setErr(""); }} />
        <section className="card" style={{ marginTop: 16 }}>
          <div className="note">{from && to ? stay(from, to) : from ? "Now pick your check-out date." : "Pick your check-in date."}</div>
          <Party max={24 + ages.length} maxKids={12} adults={adults} ages={ages} setAdults={change(setAdults)} setAges={change(setAges)} />
          <button className="btn" disabled={busy} onClick={() => check()}>{busy ? "Checking…" : "Check"}</button>
          {err && <div className="err" role="alert">{err}</div>}
        </section>

        {res && res.options.length > 0 && <>
          {res.options.map((o) => (
            <section className="card" key={o.slugs.join()} style={{ marginTop: 16, gap: 8 }}>
              <h2 style={{ fontSize: 20 }}>{label(o.names)}</h2>
              <div className="note">{o.slugs.length} {o.slugs.length === 1 ? "room" : "rooms"} · before taxes</div>
              <div className="row" style={{ alignItems: "center" }}><div><b>{etb(o.perNight)} / night</b><Estimate etb={o.perNight} /></div><button className="btn" style={{ padding: "0 24px" }} onClick={() => go(o.slugs)}>Select</button></div>
            </section>
          ))}
          <label className="ck" style={{ marginTop: 16 }}><input type="checkbox" checked={close} onChange={(e) => setClose(e.target.checked)} />Ask for rooms close together</label>
          <p className="note">Rooms next to each other can’t be guaranteed.</p>
        </>}

        {res && !res.options.length && (
          <section className="card" style={{ marginTop: 16 }} role="status">
            <b>No rooms found for {adults + ages.length} guests on these dates.</b>
            {s && <button className="btn" onClick={() => { setAdults(s.adults); setAges(s.ages); check(s.adults, s.ages); }}>Show options for {s.adults} {s.adults === 1 ? "adult" : "adults"}{s.ages.length > 0 && `, ${s.ages.length} ${s.ages.length === 1 ? "child" : "children"}`}</button>}
            <span>Try other dates, or <a href={`mailto:${EMAIL}`} className="tl">email the hotel</a>.</span>
          </section>
        )}
        <p className="note">Need more than 3 rooms? <a href={`mailto:${EMAIL}`} className="tl">Email us</a>.</p>
      </main>
    </>
  );
}
export default function Page() { return <Suspense><Group /></Suspense>; }
