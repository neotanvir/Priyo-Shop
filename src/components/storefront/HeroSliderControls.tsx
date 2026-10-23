"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";

const AUTOPLAY_MS = 5000;

interface HeroSliderControlsProps {
  count: number;
  className?: string;
  /** One element per slide; the server renders the images, this only moves the track. */
  children: ReactNode;
}

/**
 * The only client JS of the homepage slider: it moves a CSS track, shows dots and
 * previous/next buttons, and autoplays. Autoplay pauses on hover, keyboard focus and a hidden
 * tab, and never starts for visitors who prefer reduced motion. No library.
 */
export default function HeroSliderControls({ count, className = "", children }: HeroSliderControlsProps) {
  const { tr } = useLocale();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
    const onChange = () => setReducedMotion(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((current) => (current + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, count]);

  return (
    <div
      ref={rootRef}
      className={`group ${className}`}
      role="group"
      aria-roledescription="carousel"
      aria-label={tr("প্রিয় শপ স্লাইডার")}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        className="flex h-full w-full transition-transform duration-500 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)` }}
        aria-live={paused ? "polite" : "off"}
      >
        {children}
      </div>

      <button
        type="button"
        onClick={() => go(index - 1)}
        aria-label={tr("আগের স্লাইড")}
        className="absolute left-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink-900 shadow transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600"
      >
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => go(index + 1)}
        aria-label={tr("পরের স্লাইড")}
        className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink-900 shadow transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600"
      >
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>

      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-2">
        {Array.from({ length: count }, (_, dot) => (
          <button
            key={dot}
            type="button"
            onClick={() => go(dot)}
            aria-label={tr("স্লাইড {0}", { 0: dot + 1 })}
            aria-current={dot === index}
            className={`h-2 rounded-full transition-all ${dot === index ? "w-6 bg-white" : "w-2 bg-white/60"}`}
          />
        ))}
      </div>
    </div>
  );
}
