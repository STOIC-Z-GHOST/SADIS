"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ArrivalForm() {
  const router = useRouter();
  const [from, setFrom] = useState(""), [to, setTo] = useState(""), [adults, setAdults] = useState(2), [err, setErr] = useState("");
  const today = new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10); // Addis date
  const after = (d: string) => new Date(Date.parse(d) + 86_400_000).toISOString().slice(0, 10);
  return (
    <form className="quick" onSubmit={(e) => {
      e.preventDefault();
      if (from < today || to <= from) return setErr("Choose a check-out date after your check-in date.");
      router.push(`/rooms/select?in=${from}&out=${to}&guests=${adults}`);
    }}>
      <label className="fld">Check-in<input type="date" required min={today} value={from} onChange={(e) => { setFrom(e.target.value); setErr(""); }} /></label>
      <label className="fld">Check-out<input type="date" required min={after(from || today)} value={to} onChange={(e) => { setTo(e.target.value); setErr(""); }} /></label>
      <label className="fld">Adults<select value={adults} onChange={(e) => setAdults(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}</select></label>
      <button className="btn">See rooms</button>
      <div className="kids">Travelling with children? <Link href="/book">Use the calendar</Link></div>
      {err && <div className="err" role="alert">{err}</div>}
    </form>
  );
}
