import { getRates } from "@/lib/fx";
import { offerFreed } from "@/lib/waitlist";

// A backstop for expired offers; Vercel sends CRON_SECRET with its scheduled calls.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Not allowed", { status: 401 });
  await offerFreed();
  await getRates().catch((e) => console.error("exchange rate refresh failed:", e));
  return Response.json({ ok: true });
}
