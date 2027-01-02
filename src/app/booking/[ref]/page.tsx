import { extrasText, receiptRows, type Extras } from "@/lib/perks";
import { notFound } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { bookings, roomTypes } from "@/db/schema";
import { settle } from "@/lib/settle";
import { etb, long, short } from "@/lib/fmt";
import { conditionsFor } from "@/lib/policy";
import { kindOf } from "@/lib/rates";
import Recheck from "./Recheck";
import Header from "@/components/Header";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your booking · Sadis", robots: { index: false, follow: false } };
const load = (ref: string) =>
  db.select({ b: bookings, room: roomTypes.name }).from(bookings).innerJoin(roomTypes, eq(roomTypes.id, bookings.roomTypeId)).where(eq(bookings.ref, ref)).then((r) => r[0]);

const money = (n: number) => (n < 0 ? `−${etb(-n)}` : etb(n));
function Receipt({ title, x, offers, total }: { title: string; x: Extras | null; offers: string | null; total: number }) {
  return (
    <div className="receipt">
      <h3>{title}</h3>
      {receiptRows(x, offers).map(([label, amount], i) => <div className={`row${amount < 0 ? " good" : ""}`} key={i}><span>{label}</span><span>{money(amount)}</span></div>)}
      <div className="row total"><span>Total</span><span>{etb(total)}</span></div>
    </div>
  );
}

export default async function Booking({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ full?: string }> }) {
  const { ref } = await params;
  const full = (await searchParams).full === "1";
  let row = await load(ref);
  if (!row) notFound();
  if (row.b.status === "pending") { await settle(row.b.txRef).catch(() => {}); row = (await load(ref))!; }
  const { b, room } = row;
  const others = b.groupRef && b.extras?.partner
    ? await db.select({ b: bookings, room: roomTypes.name }).from(bookings).innerJoin(roomTypes, eq(roomTypes.id, bookings.roomTypeId)).where(and(eq(bookings.groupRef, b.groupRef), ne(bookings.ref, b.ref)))
    : [];
  const allPaid = others.reduce((t, o) => t + o.b.total, b.total);
  const copy = {
    paid: ["Booking confirmed", `Thank you, ${b.firstName}. We look forward to welcoming you.`],
    review: ["We are confirming your booking", `Your payment was received but needs a quick check by our team. We will contact you at ${b.email}.`],
    pending: ["Waiting for payment", "We have not received confirmation from Chapa yet. Refresh this page in a moment."],
    expired: ["Booking not completed", "The payment was not completed in time, so the room was released."],
    cancelled: b.cancelledAt ? ["Booking cancelled", "Any refund is sent within 10 business days."] : ["Booking not completed", "The payment could not be started, so nothing was charged."],
  }[b.status];
  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 720 }}>
        <div className="eyebrow">BOOKING {b.ref}</div>
        <h1>{copy[0]}</h1>
        <section className="card" style={{ marginTop: 24 }}>
          <p style={{ margin: 0 }}>{copy[1]}</p>
          {b.status === "pending" && <Recheck />}
          {!full && <div className="sum">
            <div className="row"><span>Room{others.length ? "s" : ""}</span><span>{[room, ...others.map((o) => o.room)].join(", ")}</span></div>
            <div className="row"><span>Dates</span><span>{short(b.checkIn)} to {long(b.checkOut)}</span></div>
            <div className="row total"><span>{b.status === "paid" ? "Total paid" : "Total"}</span><span>{etb(allPaid)}</span></div>
            <a className="tl" href={`/booking/${b.ref}?full=1`}>View full receipt and booking conditions</a>
          </div>}
          {full && <div className="sum">
            <div className="row"><span>Room</span><span>{room}</span></div>
            <div className="row"><span>Bed</span><span>{b.bedType ? (b.bedType === "twin" ? "Twin (requested)" : "King (requested)") : "King"}</span></div>
            <div className="row"><span>Breakfast</span><span>{b.breakfast ? "Included" : "Not included"}</span></div>
            {b.extras && <div className="note">{extrasText(b.extras.price ? { ...b.extras, lines: [] } : b.extras)}.</div>}
            {b.offers && !b.extras?.price && <div className="row"><span>Offers</span><span>{b.offers}</span></div>}
            <div className="row"><span>Check-in</span><span>{long(b.checkIn)}</span></div>
            <div className="row"><span>Check-out</span><span>{long(b.checkOut)}</span></div>
            <Receipt title={others.length ? `${room} (${b.ref})` : "Price details"} x={b.extras} offers={b.offers} total={b.total} />
            {b.credit > 0 && <div className="row note"><span>Paid with your earlier booking</span><span>{etb(b.credit)}</span></div>}
            {others.map((o) => <Receipt key={o.b.ref} title={`${o.room} (${o.b.ref})`} x={o.b.extras} offers={o.b.offers} total={o.b.total} />)}
            {others.length > 0 && <div className="row total"><span>Total for all rooms</span><span>{etb(allPaid)}</span></div>}
            <div className="receipt"><h3>Booking conditions</h3>{conditionsFor(b.extras?.policy ? kindOf(b.extras.policy) : "flex").map(([t, v]) => <p key={t} style={{ margin: 0, fontSize: 14 }}><b>{t}</b><br />{v}</p>)}</div>
          </div>}
          {(b.status === "expired" || b.status === "cancelled") && <a className="btn" href="/book">Choose new dates</a>}
        </section>
      </main>
    </>
  );
}
