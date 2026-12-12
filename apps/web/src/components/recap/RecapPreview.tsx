'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import type { Moment } from '@redirect/shared';

export type PreviewSlide = { moment: Moment | undefined; text: string };

/** The recap as fans get it: story-style slides in a phone frame. */
export function RecapPreview({ title, slides }: { title: string; slides: PreviewSlide[] }) {
  const [index, setIndex] = useState(0);
  const i = Math.min(index, Math.max(slides.length - 1, 0));
  const slide = slides[i];

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative aspect-9/19 w-65 overflow-hidden rounded-[2.4rem] border-[6px] border-night bg-night shadow-[0_0_50px_-14px] shadow-magenta ring-2 ring-line">
        {slide?.moment ? (
          <img src={slide.moment.photo_url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-sunset text-night">
            {slide ? <ImageOff className="size-8" /> : null}
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-b from-black/60 via-transparent to-black/85" />

        {/* Story progress bars */}
        <div className="absolute inset-x-3 top-4 flex gap-1">
          {(slides.length ? slides : [null]).map((_, n) => (
            <span key={n} className={`h-1 flex-1 rounded-full ${n <= i && slides.length ? 'bg-white' : 'bg-white/30'}`} />
          ))}
        </div>

        <div className="absolute inset-x-4 top-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neon">About last night</p>
          {i === 0 && <p className="mt-1 font-display text-2xl leading-tight text-white">{title || 'Untitled recap'}</p>}
        </div>

        <div className="absolute inset-x-4 bottom-6">
          {slides.length === 0 ? (
            <p className="text-center text-sm text-white/80">Add photos to the recap to see the slides here.</p>
          ) : (
            <p className="text-base leading-snug font-semibold text-white">{slide?.text || <span className="text-white/50">No text on this slide</span>}</p>
          )}
        </div>

        {/* Tap zones, like on the phone */}
        <button type="button" aria-label="Previous slide" className="absolute inset-y-0 left-0 w-1/3" onClick={() => setIndex(Math.max(0, i - 1))} />
        <button type="button" aria-label="Next slide" className="absolute inset-y-0 right-0 w-1/3" onClick={() => setIndex(Math.min(slides.length - 1, i + 1))} />
      </div>
      <div className="flex items-center gap-3 text-sm text-muted">
        <button type="button" aria-label="Previous slide" className="rounded-full p-1 hover:text-ink disabled:opacity-30" disabled={i === 0} onClick={() => setIndex(i - 1)}>
          <ChevronLeft className="size-5" />
        </button>
        <span className="tabular-nums">{slides.length ? `${i + 1} / ${slides.length}` : '0 / 0'}</span>
        <button
          type="button"
          aria-label="Next slide"
          className="rounded-full p-1 hover:text-ink disabled:opacity-30"
          disabled={i >= slides.length - 1}
          onClick={() => setIndex(i + 1)}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
