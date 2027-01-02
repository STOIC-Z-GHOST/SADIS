"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Chapa can take a moment to report a payment: ask again every 4 seconds for about a minute.
export default function Recheck() {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (tries >= 15) return;
    const t = setTimeout(() => { router.refresh(); setTries(tries + 1); }, 4000);
    return () => clearTimeout(t);
  }, [tries, router]);
  return (
    <>
      <div className="note" role="status">{tries < 15 ? "Checking with Chapa…" : "Still not confirmed. If money left your account, do not pay again: contact us with your booking code."}</div>
      <button type="button" className="btn" onClick={() => router.refresh()}>Check again</button>
    </>
  );
}
