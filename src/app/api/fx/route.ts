import { getRates } from "@/lib/fx";

export const dynamic = "force-dynamic";

// rates is null when no recent rate exists; the site then shows ETB only.
export async function GET() {
  const rates = await getRates().catch((e) => { console.error("exchange rates unavailable:", e); return null; });
  return Response.json({ rates });
}
