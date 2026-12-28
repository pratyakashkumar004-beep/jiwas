'use client';
import Image from 'next/image';
import { useState } from 'react';
export function Gallery({ images }: { images: { url: string; alt: string }[] }) {
  const [i, setI] = useState(0);
  const cur = images[i];
  if (!cur) return <div className="aspect-[4/5] rounded-2xl bg-blush-soft" />;
  return (
    <div className="min-w-0">
      <a href={cur.url} target="_blank" className="relative block aspect-[4/5] overflow-hidden rounded-2xl border border-blush bg-blush-soft" aria-label="Open full image">
        <Image src={cur.url} alt={cur.alt} fill priority sizes="(max-width:768px) 100vw, 50vw" className="object-contain" /></a>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">{images.map((m, n) => (
        <button key={m.url} onClick={() => setI(n)} aria-label={`Photo ${n + 1}`} aria-pressed={n === i} className={`relative size-20 shrink-0 overflow-hidden rounded-xl border-2 ${n === i ? 'border-burgundy' : 'border-transparent'}`}>
          <Image src={m.url} alt="" fill sizes="80px" className="object-cover" /></button>))}</div>
    </div>
  );
}
