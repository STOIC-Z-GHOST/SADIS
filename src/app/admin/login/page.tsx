"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: String(fd.get("email")), password: String(fd.get("password")) }) });
    if (res.ok) { router.push("/admin"); router.refresh(); return; }
    setErr((await res.json().catch(() => ({}))).error ?? "Could not sign in"); setBusy(false);
  }
  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <form className="card" style={{ width: 400 }} onSubmit={submit}>
        <div className="logo"><b>፮</b><i /><span>SADIS</span></div>
        <h2>Staff sign in</h2>
        <label className="fld">Email<input name="email" type="email" required autoComplete="username" /></label>
        <label className="fld">Password<input name="password" type="password" required autoComplete="current-password" /></label>
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
