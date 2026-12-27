import { after, NextResponse } from "next/server";
import { z } from "zod";
import { requestCode } from "@/lib/elite";

export async function POST(req: Request) {
  const b = z.object({ email: z.string().email().max(120) }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  // Looked up after replying, so neither the answer nor its speed reveals who qualifies.
  after(() => requestCode(b.data.email).catch((e) => console.error(e)));
  return NextResponse.json({ ok: true });
}
