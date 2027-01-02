"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Party from "./Party";

const DAY = 86_400_000;
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const nice = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export default function ArrivalForm() {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<"dates" | "guests">();
  const [from, setFrom] = useState(""), [to, setTo] = useState(""), [month, setMonth] = useState("");
  const [adults, setAdults] = useState(2), [ages, setAges] = useState<number[]>([]);
  const [err, setErr] = useState("");

  // Close the panel on Escape or a tap elsewhere.
  useEffect(() => {
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(undefined);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(undefined);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, []);

  // Scroll once, when a panel opens: far enough to show it, never so far that the section heading leaves the screen.
  // After that the panel only scrolls inside itself, so adding children never moves the page.
  useEffect(() => {
    const el = pop.current, title = box.current?.closest("section")?.querySelector("h1, h2");
    if (!el || !title) return;
    el.style.maxHeight = "none";
    const r = el.getBoundingClientRect();
    // Both panels get the same room (the calendar's height), so the guest list has space to grow.
    const move = Math.max(0, Math.min(r.top + Math.max(r.height, 370) - window.innerHeight + 12, title.getBoundingClientRect().top - 12));
    // The panel ends at the bottom of the screen; very short screens keep a usable minimum.
    const fit = () => { el.style.maxHeight = `${Math.max(160, window.innerHeight - (r.top - move) - 12)}px`; };
    fit();
    if (move) window.scrollBy({ top: move, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open]);

  const toggle = (p: "dates" | "guests") => {
    setErr("");
    if (p === "dates" && !month) setMonth(new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 7)); // Addis
    setOpen(open === p ? undefined : p);
  };
  const today = new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);
  // First tap is check-in, the next later one is check-out.
  const pick = (d: string) => {
    if (!from || to || d <= from) { setFrom(d); setTo(""); }
    else { setTo(d); setOpen(undefined); }
  };
  const shift = (n: number) => setMonth(new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + n, 1)).toISOString().slice(0, 7));

  const nights = from && to ? (Date.parse(to) - Date.parse(from)) / DAY : 0;
  const dates = nights ? `${nice(from)} – ${nice(to)} · ${nights} ${nights === 1 ? "night" : "nights"}` : from ? `${nice(from)} – check-out?` : "Enter your dates";
  const guests = `${adults} ${adults === 1 ? "adult" : "adults"}${ages.length ? `, ${ages.length} ${ages.length === 1 ? "child" : "children"}` : ""}`;

  function search() {
    if (!nights) { setErr("Choose your check-in and check-out dates."); return setOpen("dates"); }
    if (ages.includes(-1)) { setErr("Choose each child’s age."); return setOpen("guests"); }
    router.push(`/rooms/select?in=${from}&out=${to}&guests=${adults + ages.length}&ages=${ages.join(",")}`);
  }

  let cells: (string | null)[] = [];
  if (month) {
    const first = new Date(`${month}-01T00:00:00Z`);
    const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    cells = [...Array((first.getUTCDay() + 6) % 7).fill(null), ...Array.from({ length }, (_, i) => addDays(`${month}-01`, i))];
  }

  return (
    <div className="quick" ref={box}>
      <button type="button" className="pickfield" aria-expanded={open === "dates"} onClick={() => toggle("dates")}><small>Dates</small>{dates}</button>
      <button type="button" className="pickfield" aria-expanded={open === "guests"} onClick={() => toggle("guests")}><small>Guests</small>{guests}</button>
      <div className="go"><button type="button" className="btn" onClick={search}>See rooms</button></div>
      {err && <div className="err" role="alert">{err}</div>}

      {open === "dates" && <div className="pop" ref={pop} role="group" aria-label="Choose dates">
        <div className="inout">
          <div className={!from || to ? "on" : ""}><small>Check-in</small>{from ? nice(from) : "Choose"}</div>
          <div className={from && !to ? "on" : ""}><small>Check-out</small>{to ? nice(to) : "Choose"}</div>
        </div>
        <div className="monthbar">
          <button type="button" aria-label="Previous month" disabled={month <= today.slice(0, 7)} onClick={() => shift(-1)}>‹</button>
          <b>{new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</b>
          <button type="button" aria-label="Next month" onClick={() => shift(1)}>›</button>
        </div>
        <div className="mgrid">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d}>{d}</span>)}
          {cells.map((d, i) => d
            ? <button type="button" key={d} aria-label={nice(d)} disabled={d < today} className={d === from || d === to ? "s" : from && to && d > from && d < to ? "m" : ""} onClick={() => pick(d)}>{Number(d.slice(8))}</button>
            : <span key={`e${i}`} />)}
        </div>
      </div>}

      {open === "guests" && <div className="pop" ref={pop} role="group" aria-label="Choose guests">
        <Party groupHref={`/group?in=${from ?? ""}&out=${to ?? ""}&adults=${adults}&ages=${ages.join(",")}`} max={8} adults={adults} ages={ages} setAdults={setAdults} setAges={setAges} />
        <button type="button" className="btn" onClick={() => setOpen(undefined)}>Done</button>
      </div>}
    </div>
  );
}
