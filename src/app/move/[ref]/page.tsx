import Header from "@/components/Header";
import { emailFromToken } from "@/lib/elite";
import { etb, stay } from "@/lib/fmt";
import { voucherText } from "@/lib/perks";
import { loadMove, moveOptions } from "@/lib/relocate";
import Choose from "./Choose";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Move({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string; want?: string }> }) {
  const { ref } = await params, { t = "", want } = await searchParams;
  const m = emailFromToken(t) === `move:${ref}` ? await loadMove(ref) : null;
  const options = m && want !== "refund" ? await moveOptions(m.b, m.room) : [];
  return (
    <>
      <Header />
      <main className="wrap pad">
        {!m ? <><h1>This link is no longer active</h1><p>The choice has been made or the link has expired. Contact reservations if you need help.</p></> : <>
          <h1>We are very sorry</h1>
          <p>Your {m.room.name} for {stay(m.b.checkIn, m.b.checkOut)} is no longer available. You paid {etb(m.b.total)}.</p>
          <div className="stay">
            {options.map((o) => (
              <div className="card" key={o.rt.id}>
                <h2>{o.rt.name}</h2>
                <div className="row"><span>Price with tax</span><span>{etb(o.full)}</span></div>
                <div className="row good"><span>Apology discount, 15%</span><span>−{etb(o.full - o.total)}</span></div>
                <div className="row total"><span>{o.difference > 0 ? "You pay the difference" : o.difference < 0 ? "We refund you" : "Nothing more to pay"}</span><span>{o.difference ? etb(Math.abs(o.difference)) : ""}</span></div>
                {o.voucherDays > 0 && <p className="note">{voucherText(o.voucherDays)}.</p>}
                <Choose bookingRef={ref} token={t} room={o.rt.slug} label="Choose this room" />
              </div>
            ))}
            <div className="card">
              <h2>Full refund</h2>
              <p>{etb(m.b.total)} back, whatever rate you booked, within 10 business days. Your booking is then cancelled.</p>
              <Choose bookingRef={ref} token={t} label="Get a full refund" />
            </div>
          </div>
          {want === "refund" && <p><a className="back" href={`/move/${ref}?t=${encodeURIComponent(t)}`}>See other rooms instead</a></p>}
        </>}
      </main>
    </>
  );
}
