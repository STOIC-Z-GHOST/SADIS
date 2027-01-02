import { getRates } from "@/lib/fx";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { settle } from "@/lib/settle";
import { offerFreed } from "@/lib/waitlist";

// A backstop for expired offers; Vercel sends CRON_SECRET with its scheduled calls.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Not allowed", { status: 401 });
  await offerFreed();
  // A payment whose confirmation never reached us is picked up here.
  const since = new Date(Date.now() - 3 * 86_400_000);
  for (const b of await db.select({ txRef: bookings.txRef }).from(bookings).where(and(eq(bookings.status, "pending"), gt(bookings.holdExpiresAt, since)))) await settle(b.txRef).catch(console.error);
  await getRates().catch((e) => console.error("exchange rate refresh failed:", e));
  return Response.json({ ok: true });
}
