"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Buttons({ id, status, paid }: { id: number; status: string; paid: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  useEffect(() => { const t = setInterval(() => router.refresh(), 30_000); return () => clearInterval(t); }, [router]);
  const next = status === "new" ? "preparing" : "delivered";
  const set = async (to: string) => {
    const res = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: to }) });
    if (res.ok) router.refresh(); else alert("Could not save. Sign in again and retry.");
  };
  if (asking) return (
    <>
      {paid && <div className="err">Refund {paid} in Chapa.</div>}
      <button className="more" onClick={() => set("cancelled")}>Yes, cancel order</button>
      <button className="more" onClick={() => setAsking(false)}>Keep it</button>
    </>
  );
  return (
    <>
      <button className="more" onClick={() => set(next)}>{next === "preparing" ? "Start preparing" : "Delivered"}</button>
      <button className="more" onClick={() => setAsking(true)}>Cancel</button>
    </>
  );
}
