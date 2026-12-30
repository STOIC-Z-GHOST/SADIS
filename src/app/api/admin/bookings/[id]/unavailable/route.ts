import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { offerMove } from "@/lib/relocate";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const sent = await offerMove((await ctx.params).id).catch((e) => { console.error(e); return false; });
  return sent ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not sent. The booking must be paid and unused, and email must be set up." }, { status: 409 });
}
