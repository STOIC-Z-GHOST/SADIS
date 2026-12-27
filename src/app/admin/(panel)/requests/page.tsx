import { desc } from "drizzle-orm";
import { db } from "@/db";
import { guestRequests } from "@/db/schema";
import Buttons from "./Buttons";

export default async function Requests() {
  const rows = await db.select().from(guestRequests).orderBy(desc(guestRequests.createdAt)).limit(200);
  return (
    <>
      <h1>Guest requests</h1>
      <div className="compare"><table>
        <thead><tr><th>Booking</th><th>Request</th><th>When</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}><th>{r.ref}</th><td>{r.detail}</td><td>{r.at.replace("T", " ")}</td><td>{r.status}</td><td><Buttons id={r.id} kind={r.kind} status={r.status} /></td></tr>)}</tbody>
      </table></div>
      {rows.length === 0 && <p>No requests yet.</p>}
    </>
  );
}
