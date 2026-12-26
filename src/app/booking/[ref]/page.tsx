import { extrasText } from "@/lib/perks";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings, roomTypes } from "@/db/schema";
import { settle } from "@/lib/settle";
import { etb, long } from "@/lib/fmt";
import Header from "@/components/Header";

export const dynamic = "force-dynamic";
const load = (ref: string) =>
  db.select({ b: bookings, room: roomTypes.name }).from(bookings).innerJoin(roomTypes, eq(roomTypes.id, bookings.roomTypeId)).where(eq(bookings.ref, ref)).then((r) => r[0]);

export default async function Booking({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  let row = await load(ref);
  if (!row) notFound();
  if (row.b.status === "pending") { await settle(row.b.txRef).catch(() => {}); row = (await load(ref))!; }
  const { b, room } = row;
  const other = b.groupRef && b.extras?.partner ? await load(b.extras.partner) : undefined;
  const copy = {
    paid: ["Booking confirmed", `Thank you, ${b.firstName}. We look forward to welcoming you.`],
    review: ["We are confirming your booking", `Your payment was received but needs a quick check by our team. We will contact you at ${b.email}.`],
    pending: ["Waiting for payment", "We have not received confirmation from Chapa yet. Refresh this page in a moment."],
    expired: ["Booking not completed", "The payment was not completed in time, so the room was released."],
    cancelled: ["Booking not completed", "The payment could not be started, so nothing was charged."],
  }[b.status];
  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 720 }}>
        <div className="eyebrow">BOOKING {b.ref}</div>
        <h1>{copy[0]}</h1>
        <section className="card" style={{ marginTop: 24 }}>
          <p style={{ margin: 0 }}>{copy[1]}</p>
          <div className="sum">
            <div className="row"><span>Room</span><span>{room}</span></div>
            <div className="row"><span>Bed</span><span>{b.bedType ? (b.bedType === "twin" ? "Twin (requested)" : "King (requested)") : "King"}</span></div>
            <div className="row"><span>Breakfast</span><span>{b.breakfast ? "Included" : "Not included"}</span></div>
            {b.extras && <div className="note">{extrasText(b.extras)}.</div>}
            {b.offers && <div className="row"><span>Offers</span><span>{b.offers}</span></div>}
            <div className="row"><span>Check-in</span><span>{long(b.checkIn)}</span></div>
            <div className="row"><span>Check-out</span><span>{long(b.checkOut)}</span></div>
            <div className="row" style={{ fontWeight: 500 }}><span>{other ? "This room" : "Total"}</span><span>{etb(b.total)}</span></div>
            {other && <>
              <div className="row"><span>Second room: {other.room} ({other.b.ref})</span><span>{etb(other.b.total)}</span></div>
              <div className="row" style={{ fontWeight: 500 }}><span>Total for both rooms</span><span>{etb(b.total + other.b.total)}</span></div>
            </>}
          </div>
          {(b.status === "expired" || b.status === "cancelled") && <a className="btn" href="/book">Choose new dates</a>}
        </section>
      </main>
    </>
  );
}
