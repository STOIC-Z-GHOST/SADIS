import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import Header from "@/components/Header";
import { db } from "@/db";
import { foodOrders } from "@/db/schema";
import { etb } from "@/lib/fmt";
import { addisNow, canOrder, coverFor, settleOrder } from "@/lib/orders";
import { currentStay } from "@/lib/stay";
import Menu from "./Menu";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order to your room · Sadis", robots: { index: false, follow: false } };
const STATE = { unpaid: "Waiting for payment", new: "Received", preparing: "Being prepared", delivered: "Delivered", cancelled: "Cancelled" };

export default async function Order({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const s = await currentStay();
  if (!s) redirect("/my-stay");
  const { paid } = await searchParams;
  if (paid?.startsWith("order-")) await settleOrder(paid).catch(console.error);
  const orders = await db.select().from(foodOrders).where(eq(foodOrders.ref, s.main.ref)).orderBy(desc(foodOrders.createdAt)).limit(10);
  const days: string[] = [];
  for (let d = addisNow().slice(0, 10); d <= s.main.checkOut; d = new Date(Date.parse(d) + 86_400_000).toISOString().slice(0, 10)) days.push(d);
  const covers = Object.fromEntries(await Promise.all(days.map(async (d) => [d, await coverFor(s, d)] as const)));
  return (
    <>
      <Header />
      <main className="wrap pad">
        <Link className="back" href="/my-stay">← Back to my stay</Link>
        <h1>Order to your room</h1>
        {!canOrder(s) ? <p>Ordering opens on your arrival day.</p> : <Menu covers={covers} first={addisNow(45)} last={`${s.main.checkOut}T22:30`} />}
        {orders.length > 0 && <div className="card" style={{ marginTop: 20 }}>
          <h2>Your orders</h2>
          {orders.map((o) => <div className="row" key={o.id}><span>{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")} · {o.deliverAt.replace("T", " ")}</span><span>{STATE[o.status]}{o.total > 0 && ` · ${etb(o.total)}`}</span></div>)}
        </div>}
      </main>
    </>
  );
}
