"use client";
import { useState } from "react";

export default function Slider({ photos }: { photos: { src: string; alt: string }[] }) {
  const [i, setI] = useState(0);
  const n = photos.length;
  const go = (k: number) => setI((i + k + n) % n);
  if (!n) return <div className="slider"><div className="frame"><div className="ph" aria-hidden="true" /></div></div>;
  return (
    <div className="slider">
      {n > 1 && <button aria-label="Previous photo" onClick={() => go(-1)}>‹</button>}
      <div className="frame">
        <img src={photos[i].src} alt={photos[i].alt} />
        {n > 1 && <div className="dots">{photos.map((p, k) => <button key={p.src} aria-label={`Photo ${k + 1}`} aria-current={k === i} onClick={() => setI(k)} />)}</div>}
      </div>
      {n > 1 && <button aria-label="Next photo" onClick={() => go(1)}>›</button>}
    </div>
  );
}
