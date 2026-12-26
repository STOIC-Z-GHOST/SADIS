"use client";

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card" role="alert">
      <h2>Something went wrong</h2>
      <p style={{ margin: 0 }}>This page could not load. If you have just updated the site, the database may be missing the newest columns: run <code>npm run db:push</code> against the same database the website uses, then reload.</p>
      <button className="btn" style={{ alignSelf: "flex-start", padding: "0 28px" }} onClick={reset}>Try again</button>
    </div>
  );
}
