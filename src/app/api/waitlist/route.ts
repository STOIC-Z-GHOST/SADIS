import { after, NextResponse } from "next/server";
import { z } from "zod";
import { emailFromToken } from "@/lib/elite";
import { acceptOffer, keepBackup, offerFreed } from "@/lib/waitlist";

export async function POST(req: Request) {
  const p = z.object({ ref: z.string().max(20), token: z.string().max(400), action: z.enum(["accept", "keep"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success || emailFromToken(p.data.token) !== `offer:${p.data.ref}`) return NextResponse.json({ error: "This link has expired." }, { status: 401 });
  if (p.data.action === "keep") { await keepBackup(p.data.ref); after(() => offerFreed().catch(console.error)); return NextResponse.json({ ok: true }); }
  try {
    const url = await acceptOffer(p.data.ref);
    return url ? NextResponse.json({ url }) : NextResponse.json({ error: "This offer has ended." }, { status: 409 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Payment could not be started. Please try again." }, { status: 502 });
  }
}
