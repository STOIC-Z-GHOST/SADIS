import Header from "@/components/Header";
import { emailFromToken } from "@/lib/elite";
import { etb } from "@/lib/fmt";
import { CANCEL } from "@/lib/policy";
import { kindOf } from "@/lib/rates";
import { loadOffer } from "@/lib/waitlist";
import Buttons from "./Buttons";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function Offer({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string }> }) {
  const { ref } = await params, { t = "" } = await searchParams;
  const o = emailFromToken(t) === `offer:${ref}` ? await loadOffer(ref) : null;
  return (
    <>
      <Header />
      <main className="wrap pad">
        <div className="stay"><div className="card">
          {!o ? <><h2>This offer has ended</h2><p>Your current booking is unchanged.</p></> : <>
            <h2>Your {o.room} is available</h2>
            <p>Held for you until <b>{o.w.offerExpiresAt!.toLocaleTimeString("en-GB", { timeZone: "Africa/Addis_Ababa", hour: "numeric", minute: "2-digit", hour12: true })}</b> Addis time.</p>
            <div className="row"><span>{o.room}</span><span>{etb(o.b.total)}</span></div>
            <div className="row"><span>Already paid</span><span>−{etb(o.b.credit)}</span></div>
            <div className="row total"><span>{o.due > 0 ? "Pay to switch" : "Returned to you"}</span><span>{etb(o.due > 0 ? o.due : o.back)}</span></div>
            {o.b.extras?.policy && <p className="note">{CANCEL[kindOf(o.b.extras.policy)].join(": ")}</p>}
            <Buttons offerRef={ref} token={t} pay={o.due > 0} />
          </>}
        </div></div>
      </main>
    </>
  );
}
