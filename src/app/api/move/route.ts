import { NextResponse } from "next/server";
import { z } from "zod";
import { emailFromToken } from "@/lib/elite";
import { takeRefund, takeRoom } from "@/lib/relocate";

export async function POST(req: Request) {
  const p = z.object({ ref: z.string().max(20), token: z.string().max(400), room: z.string().max(40).optional() }).safeParse(await req.json().catch(() => null));
  if (!p.success || emailFromToken(p.data.token) !== `move:${p.data.ref}`) return NextResponse.json({ error: "This link has expired. Contact reservations." }, { status: 401 });
  const { ref, room } = p.data;
  try {
    if (!room) return (await takeRefund(ref)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "This choice has already been made." }, { status: 409 });
    const url = await takeRoom(ref, room);
    return url ? NextResponse.json({ url }) : NextResponse.json({ error: "That is no longer available. Refresh the page." }, { status: 409 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Payment could not be started. Please try again." }, { status: 502 });
  }
}
