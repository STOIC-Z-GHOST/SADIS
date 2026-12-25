import { validSignature } from "@/lib/chapa";
import { settle } from "@/lib/settle";

// Chapa POSTs a signed event here (retries until it gets a 200). settle() re-verifies with Chapa before confirming.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers)) return new Response("invalid signature", { status: 401 });
  const txRef = (JSON.parse(raw) as { tx_ref?: string }).tx_ref;
  if (typeof txRef === "string") {
    try { await settle(txRef); } catch (e) { console.error(e); return new Response("retry", { status: 500 }); }
  }
  return new Response("ok");
}

// callback_url hits this with ?trx_ref=...; the verify call inside settle() makes that safe without a signature.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const txRef = q.get("trx_ref") ?? q.get("tx_ref");
  if (txRef) await settle(txRef).catch(console.error);
  return new Response("ok");
}
