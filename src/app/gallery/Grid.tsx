"use client";
import { useRef, useState } from "react";

type Photo = { src: string; alt: string; group: string };

export default function Grid({ photos, groups }: { photos: Photo[]; groups: string[] }) {
  const [group, setGroup] = useState("All");
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDialogElement>(null);
  const shown = photos.filter((p) => group === "All" || p.group === group);
  const step = (n: number) => setAt((i) => (i + n + shown.length) % shown.length);
  const now = shown[at] ?? shown[0];
  const touch = useRef(0);
  return (
    <>
      <div className="filters">{["All", ...groups].map((g) => <button key={g} aria-pressed={g === group} onClick={() => { setGroup(g); setAt(0); }}>{g}</button>)}</div>
      <div className="bento">{shown.map((p, i) => <button key={p.src} onClick={() => { setAt(i); box.current?.showModal(); }}><img src={p.src} alt={p.alt} loading="lazy" /></button>)}</div>
      {/* A native dialog traps focus and closes on Escape. */}
      <dialog ref={box} className="viewer" aria-label="Photo viewer" onKeyDown={(e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); }}
        onClick={(e) => e.target === box.current && box.current?.close()}>
        <img src={now.src} alt={now.alt} />
        <div>
          <button aria-label="Previous photo" onClick={() => step(-1)}>‹</button>
          <span>{at + 1} / {shown.length}</span>
          <button aria-label="Next photo" onClick={() => step(1)}>›</button>
          <button onClick={() => box.current?.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}
