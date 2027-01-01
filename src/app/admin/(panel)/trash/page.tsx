import Erase from "./Erase";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings, roomTypes } from "@/db/schema";
import { etb, stay } from "@/lib/fmt";

// Cancelled bookings. Nothing is deleted: the payment records are still needed for refunds and accounts.
export default async function Trash() {
  const rows = await db.select({ b: bookings, room: roomTypes.name }).from(bookings).innerJoin(roomTypes, eq(roomTypes.id, bookings.roomTypeId))
    .where(eq(bookings.status, "cancelled")).orderBy(desc(bookings.createdAt)).limit(300);
  return (
    <>
      <h1>Trash</h1>
      <p className="note">Cancelled and unfinished bookings. Refunds still to send are listed under Requests.</p>
      <div className="tw"><table>
        <thead><tr><th>Ref</th><th>Guest</th><th>Room</th><th>Stay</th><th>Total</th><th>Cancelled</th><th><span className="sr">Actions</span></th></tr></thead>
        <tbody>{rows.map(({ b, room }) => <tr key={b.id}><th><Link href={`/booking/${b.ref}`}>{b.ref}</Link></th><td>{b.firstName} {b.lastName}<div className="note">{b.email}</div></td><td>{room}</td><td>{stay(b.checkIn, b.checkOut)}</td><td>{etb(b.total)}</td>
          <td>{b.cancelledAt ? b.cancelledAt.toLocaleDateString("en-GB", { timeZone: "Africa/Addis_Ababa", dateStyle: "medium" }) : "Not completed"}</td>
          <td>{b.firstName !== "Deleted" && <Erase id={b.id} who={`${b.firstName} ${b.lastName} (${b.email})`} />}</td></tr>)}</tbody>
      </table></div>
      {rows.length === 0 && <p>Trash is empty.</p>}
    </>
  );
}
