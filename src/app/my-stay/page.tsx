import Link from "next/link";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { etb, stay as dates } from "@/lib/fmt";
import { CANCEL } from "@/lib/policy";
import { canOrder } from "@/lib/orders";
import { currentStay } from "@/lib/stay";
import { Action, SignIn } from "./Forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "My stay · Sadis", robots: { index: false, follow: false } };

const STATE = { new: "Waiting for confirmation", confirmed: "Confirmed", declined: "Not available", done: "Done" };
const when = (s: string) => s.replace("T", " ");

export default async function MyStay() {
  const s = await currentStay();
  return (
    <>
      <Header />
      <main className="wrap pad">
        {!s ? <SignIn /> : (
          <div className="stay">
            <div className="card">
              <h2>{s.rows.map((r) => r.room).join(" + ")}</h2>
              <div>{s.main.ref} · {dates(s.main.checkIn, s.main.checkOut)}</div>
              <div><b>{s.paid ? "Confirmed" : s.main.status === "cancelled" ? "Cancelled" : "Not confirmed yet"}</b></div>
              {s.waiting.map((w) => <div className="note" key={w.room}>Waitlist for {w.room}: {{ waiting: "waiting", offered: "offered, check your email", done: "switched", expired: "closed", left: "closed" }[w.status]}</div>)}
              {canOrder(s) && <Link className="btn" href="/my-stay/order">Order to your room</Link>}
              <h3>Your perks</h3>
              <ul className="inc">{[...new Set(s.rows.flatMap((r) => [...(r.b.extras?.included ?? []), ...(r.b.extras?.lines.filter((l) => l.amount > 0).map((l) => l.label) ?? [])]))].map((t) => <li key={t}>{t}</li>)}</ul>
              {s.rows.map((r) => <Link className="more" key={r.b.ref} href={`/booking/${r.b.ref}`}>Receipt {s.rows.length > 1 ? r.b.ref : ""}</Link>)}
              <Link className="more" href="/terms">Booking conditions</Link>
              <Action action="leave" button="Sign out" plain />
            </div>
            {s.paid && (s.airport || s.carDays > 0) && <div className="card">
              {s.airport && <Action action="flight" button="Save flight details">
                <h3>Airport pickup</h3>
                <label className="fld">Flight number<input name="flight" required maxLength={20} defaultValue={s.main.extras?.flight} /></label>
                <label className="fld">Arrival date and time<input name="arrival" type="datetime-local" required min={`${s.main.checkIn}T00:00`} max={`${s.main.checkOut}T23:59`} defaultValue={s.main.extras?.arrival} /></label>
              </Action>}
              {s.carDays > 0 && <Action action="car" button="Request a car">
                <h3>City car</h3>
                <label className="fld">Date and time (6 AM – 10 PM)<input name="when" type="datetime-local" required min={`${s.main.checkIn}T06:00`} max={`${s.main.checkOut}T22:00`} /></label>
                <label className="fld">Where to? (within Addis)<input name="to" required maxLength={120} /></label>
              </Action>}
              {s.requests.filter((r) => r.kind !== "refund").map((r) => <div className="row note" key={r.id}><span>{r.detail} · {when(r.at)}</span><span>{STATE[r.status]}</span></div>)}
            </div>}
            {s.canCancel && <div className="card">
              <h3>Need to cancel?</h3>
              <p><b>{CANCEL[s.kind][0]}.</b> {s.kind === "flex" && s.refund === s.total && <>Free until <b>{s.deadline.toLocaleString("en-GB", { timeZone: "Africa/Addis_Ababa", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true })}</b> Addis time. </>}If you cancel now, your refund is <b>{etb(s.refund)}</b>{s.refund > 0 && ", sent within 10 business days"}.{s.rows.length > 1 && " Both rooms are cancelled together."}</p>
              <Link className="more" href="/terms">Full cancellation rules</Link>
              <Action action="cancel" button="Cancel booking" confirm="This cannot be undone." />
              <p className="note">To change dates, contact reservations.</p>
            </div>}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
