import { before } from "@/lib/rates";

const when = (t: number) => new Date(t).toLocaleString("en-GB", { timeZone: "Africa/Addis_Ababa", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });

// The holiday rule with this stay's own dates.
export default function HolidayTerms({ from }: { from: string }) {
  const full = before(from, 14), half = before(from, 7), now = Date.now();
  const short = now <= full ? `Free cancellation until ${when(full)}.` : now <= half ? `50% is charged if you cancel by ${when(half)}, and there is no refund after.` : "No refund: check-in is less than 7 days away.";
  return (
    <div className="terms">
      <span className="note">{short}</span>
      <details>
        <summary><span className="show">View details</span><span className="hide">Hide details</span></summary>
        <ul>
          {now <= full && <li><b>Full refund</b> until {when(full)}</li>}
          {now <= half && <li><b>50% charged</b> {now <= full ? "after that, " : ""}until {when(half)}</li>}
          <li><b>No refund</b> {now <= half ? "after that, or " : ""}if you do not arrive</li>
          {now <= half && <li>You can also cancel free for 24 hours after booking</li>}
        </ul>
        <span className="note">Times are Addis Ababa time.</span>
      </details>
    </div>
  );
}
