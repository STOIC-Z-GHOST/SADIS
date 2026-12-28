import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { bookings, roomTypes, waitlist } from "@/db/schema";
import { stay as dates } from "@/lib/fmt";

export default async function Waitlist() {
  const rows = await db.select({ w: waitlist, b: bookings, room: roomTypes.name }).from(waitlist)
    .innerJoin(bookings, eq(waitlist.backupRef, bookings.ref)).innerJoin(roomTypes, eq(waitlist.roomTypeId, roomTypes.id))
    .where(inArray(waitlist.status, ["waiting", "offered"])).orderBy(asc(waitlist.createdAt));
  return (
    <>
      <h1>Waitlist</h1>
      <div className="compare"><table>
        <thead><tr><th>Guest</th><th>Waiting for</th><th>Dates</th><th>Backup booking</th><th>Status</th></tr></thead>
        <tbody>{rows.map(({ w, b, room }) => <tr key={w.id}><th>{b.firstName} {b.lastName}</th><td>{room}</td><td>{dates(b.checkIn, b.checkOut)}</td><td>{b.ref}{b.status !== "paid" && " (not paid)"}</td>
          <td>{w.status === "offered" ? `Offered until ${w.offerExpiresAt?.toLocaleString("en-GB", { timeZone: "Africa/Addis_Ababa", dateStyle: "medium", timeStyle: "short" })}` : "Waiting"}</td></tr>)}</tbody>
      </table></div>
      {rows.length === 0 && <p>No one is waiting.</p>}
    </>
  );
}
