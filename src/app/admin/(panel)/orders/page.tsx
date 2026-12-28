import { asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { foodOrders } from "@/db/schema";
import { etb } from "@/lib/fmt";
import Buttons from "./Buttons";

export default async function Orders() {
  const rows = await db.select().from(foodOrders).where(inArray(foodOrders.status, ["new", "preparing"])).orderBy(asc(foodOrders.deliverAt));
  return (
    <>
      <h1>Kitchen orders</h1>
      <p className="note">Check the room number against the booking before delivering. This page refreshes every 30 seconds.</p>
      <div className="compare"><table>
        <thead><tr><th>Deliver at</th><th>Room</th><th>Booking</th><th>Order</th><th>Paid</th><th>Action</th></tr></thead>
        <tbody>{rows.map((o) => <tr key={o.id}><th>{o.deliverAt.replace("T", " ")}{o.asap && " (ASAP)"}</th><td>{o.room}</td><td>{o.ref}</td><td>{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</td><td>{o.total ? etb(o.total) : "Included"}</td><td><Buttons id={o.id} status={o.status} paid={o.total ? etb(o.total) : ""} /></td></tr>)}</tbody>
      </table></div>
      {rows.length === 0 && <p>No open orders.</p>}
    </>
  );
}
