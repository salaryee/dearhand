'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const DURATION_MS = 500;
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Archive metric that counts up 0 → N over 0.5s when the card opens (e.g. `Top 50%`, `42%`, `25`).
 * SSR renders the final value; the count starts before the first paint so there is no flash.
 * Prefers-reduced-motion → shows the final value immediately.
 */
export function CountUpValue({ text, className }: { text: string; className?: string }) {
  const match = /^([^\d]*)(\d+)(.*)$/.exec(text);
  const target = match ? Number(match[2]) : null;
  const [shown, setShown] = useState(text);
  const raf = useRef<number | null>(null);

  useIsoLayoutEffect(() => {
    if (!match || target === null) {
      setShown(text);
      return;
    }
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || target <= 0) {
      setShown(text);
      return;
    }
    const prefix = match[1];
    const suffix = match[3];
    const start = performance.now();
    setShown(`${prefix}0${suffix}`);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(`${prefix}${Math.round(target * eased)}${suffix}`);
      if (t < 1) {
        raf.current = requestAnimationFrame(tick);
      } else {
        setShown(text);
      }
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return <div className={className}>{shown}</div>;
}
