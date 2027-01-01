"use client";
import { useRef, useState } from "react";

// Swipeable photo strip: one photo at a time, with arrows and a counter.
export default function Carousel({ photos }: { photos: { src: string; alt: string }[] }) {
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (n: number) => strip.current?.scrollTo({ left: n * strip.current.clientWidth, behavior: "smooth" });
  return (
    <div className="carousel">
      <div className="strip" ref={strip} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {photos.map((p) => <img key={p.src} src={p.src} alt={p.alt} />)}
      </div>
      {photos.length > 1 && <div className="ctl">
        <button aria-label="Previous photo" disabled={at === 0} onClick={() => go(at - 1)}>‹</button>
        <span>{at + 1} / {photos.length}</span>
        <button aria-label="Next photo" disabled={at >= photos.length - 1} onClick={() => go(at + 1)}>›</button>
      </div>}
    </div>
  );
}
