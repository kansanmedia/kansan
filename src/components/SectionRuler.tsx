import React, { useEffect, useMemo, useRef, useState } from 'react';

interface SectionItem {
  id: string;
  label: string;
}

interface CharMetrics {
  adv: number[];
  cum: number[];
  total: number;
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function SectionRuler({ sections }: { sections: SectionItem[] }) {
  const [metrics, setMetrics] = useState<Record<string, CharMetrics> | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const railRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);
  const topPoolRef = useRef<HTMLDivElement>(null);
  const bottomPoolRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLAnchorElement>(null);
  const sectionRefs = useRef<Array<{ letters: Array<HTMLSpanElement | null>; hit: HTMLAnchorElement | null }>>([]);
  const hoveredIdxRef = useRef<number>(-1);

  const items = useMemo(
    () =>
      sections.map((s) => ({
        id: s.id,
        label: s.label.toUpperCase(),
      })),
    [sections]
  );

  // Enable full animated rail on desktop viewports (>= 1024px)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Measure proportional character widths at 100px in font-display
  useEffect(() => {
    if (!isDesktop || items.length === 0) return;
    let cancelled = false;

    const measure = () => {
      if (cancelled) return;
      const box = document.createElement('div');
      box.className = 'font-display font-bold';
      box.style.cssText =
        'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;font-size:100px;line-height:1;letter-spacing:-0.02em;';
      document.body.appendChild(box);

      const next: Record<string, CharMetrics> = {};
      for (const item of items) {
        box.textContent = '';
        const spans = item.label.split('').map((ch) => {
          const sp = document.createElement('span');
          sp.textContent = ch;
          box.appendChild(sp);
          return sp;
        });
        const adv = spans.map((sp) => Math.max(0.18, sp.getBoundingClientRect().width / 100));
        const cum: number[] = [];
        let total = 0;
        for (const w of adv) {
          cum.push(total);
          total += w;
        }
        next[item.label] = { adv, cum, total };
      }

      box.remove();
      setMetrics(next);
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure);
    } else {
      measure();
    }

    return () => {
      cancelled = true;
    };
  }, [isDesktop, items]);

  // Animation loop: update needle, wordmark, and curved per-letter section flight
  useEffect(() => {
    if (!isDesktop || !metrics || items.length === 0) return;

    const NAV_H = 56;
    const RAIL_W = 56;
    const TEXT_PAD = 14;
    const BASE_PX = 28;
    const QUEUE_SCALE = 0.46; // ~13px
    const STACK_SCALE = 0.46; // ~13px
    const ACTIVE_SCALE = 0.68; // ~19px
    const QUEUE_SLOT = 19;
    const STACK_SLOT = 19;
    const QUEUE_BOTTOM = 88; // clears bottom-right WhatsApp button cleanly
    const TOP_PAD = NAV_H + 18;
    const FLIP_ZONE = 260;
    const STAGGER = 0.18;
    const ARC_PX = 38;

    let rafId = 0;
    let smoothFlip: number[] = items.map(() => 0);

    const frame = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const docH = document.documentElement.scrollHeight;
      const maxScroll = Math.max(1, docH - vh);
      const scrollY = window.scrollY;
      const pct = clamp01(scrollY / maxScroll);

      // Update ruler needle + % readout
      const railTop = NAV_H + 12;
      const railBottom = vh - 12;
      const railSpan = Math.max(1, railBottom - railTop);
      const needleY = railTop + pct * railSpan;

      if (needleRef.current) {
        needleRef.current.style.transform = `translate3d(0, ${needleY.toFixed(1)}px, 0)`;
        needleRef.current.style.opacity = pct < 0.015 ? '0.35' : '1';
      }
      if (readoutRef.current) {
        const pctNum = Math.round(pct * 100);
        readoutRef.current.textContent = `${String(pctNum).padStart(3, '0')}%`;
      }

      // Show top-right mini wordmark when scrolled past Hero
      if (wordmarkRef.current) {
        const heroMorph = clamp01((scrollY - 140) / 220);
        wordmarkRef.current.style.opacity = heroMorph.toFixed(3);
        wordmarkRef.current.style.transform = `translate3d(0, ${((1 - heroMorph) * 14).toFixed(1)}px, 0)`;
        wordmarkRef.current.style.pointerEvents = heroMorph > 0.2 ? 'auto' : 'none';
      }

      // Measure section anchors & compute flipP [0..1]
      const flipLine = NAV_H + vh * 0.22;
      const targetFlips = items.map((item) => {
        const el = document.getElementById(item.id);
        if (!el) return 0;
        const top = el.getBoundingClientRect().top;
        return clamp01((flipLine + FLIP_ZONE * 0.5 - top) / FLIP_ZONE);
      });

      // Smoothly chase targetFlips for buttery transitions
      for (let i = 0; i < items.length; i++) {
        smoothFlip[i] += (targetFlips[i] - smoothFlip[i]) * 0.22;
        if (Math.abs(targetFlips[i] - smoothFlip[i]) < 0.001) {
          smoothFlip[i] = targetFlips[i];
        }
      }

      // Determine active (most recently passed) section index
      let activeIdx = -1;
      for (let i = 0; i < items.length; i++) {
        if (smoothFlip[i] >= 0.5) activeIdx = i;
      }

      const rightAnchorX = vw - RAIL_W - TEXT_PAD;
      const bottomBaseY = vh - QUEUE_BOTTOM;
      let passedCount = 0;
      let queuedCount = 0;

      // Count how many are queued (for bottom-up stacking)
      const totalQueued = smoothFlip.filter((f) => f < 0.5).length;

      // Adjust top/bottom frosted pools
      if (topPoolRef.current) {
        topPoolRef.current.style.opacity = activeIdx >= 0 ? '1' : '0';
      }
      if (bottomPoolRef.current) {
        bottomPoolRef.current.style.opacity = totalQueued > 0 ? '1' : '0';
      }

      items.forEach((item, idx) => {
        const m = metrics[item.label];
        const refs = sectionRefs.current[idx];
        if (!m || !refs) return;

        const fp = smoothFlip[idx];
        const isPassed = fp >= 0.5;
        const isActive = idx === activeIdx;
        const isHovered = hoveredIdxRef.current === idx;

        // Compute queue slot (bottom-right) and stack slot (top-right)
        // Queue: upcoming items sit neatly stacked above bottomBaseY
        const qIndex = items.slice(idx + 1).filter((_, j) => smoothFlip[idx + 1 + j] < 0.5).length;
        const qY = bottomBaseY - qIndex * QUEUE_SLOT;

        // Stack: passed items sit below TOP_PAD + 24px (under wordmark)
        const sIndex = passedCount;
        if (isPassed) passedCount++;
        else queuedCount++;

        const sY = TOP_PAD + 26 + sIndex * STACK_SLOT + (isActive ? 4 : 0);

        const startScale = QUEUE_SCALE;
        const endScale = isActive ? ACTIVE_SCALE : STACK_SCALE;

        const startAlpha = isHovered ? 0.95 : 0.42;
        const endAlpha = isActive ? 1 : isHovered ? 0.95 : 0.38;

        const len = item.label.length;
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;

        for (let c = 0; c < len; c++) {
          const span = refs.letters[c];
          if (!span) continue;

          const charFrac = len > 1 ? c / (len - 1) : 0;
          const localRaw = clamp01((fp - charFrac * STAGGER) / Math.max(0.05, 1 - STAGGER));
          const d = easeInOutCubic(localRaw);

          const charCenterOffset = m.cum[c] + m.adv[c] / 2 - m.total;

          // Right-aligned start (bottom queue) & end (top stack)
          const x0 = rightAnchorX + charCenterOffset * BASE_PX * startScale;
          const y0 = qY;

          const x1 = rightAnchorX + charCenterOffset * BASE_PX * endScale;
          const y1 = sY;

          // Quadratic Bezier inward arc (bows left toward the page mid-flight)
          const ctrlX = (x0 + x1) / 2 - ARC_PX * Math.sin(Math.PI * d) - 24;
          const ctrlY = (y0 + y1) / 2;

          const inv = 1 - d;
          const x = inv * inv * x0 + 2 * inv * d * ctrlX + d * d * x1;
          const y = inv * inv * y0 + 2 * inv * d * ctrlY + d * d * y1;

          const rot = -14 * Math.sin(Math.PI * d);
          const scale = startScale + (endScale - startScale) * d;
          const alpha = startAlpha + (endAlpha - startAlpha) * d;

          span.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
          span.style.opacity = '1';

          const midFlight = Math.sin(Math.PI * d);
          if (midFlight > 0.15) {
            span.style.color = `color-mix(in srgb, var(--accent) ${(midFlight * 85).toFixed(0)}%, var(--ink))`;
          } else {
            span.style.color =
              alpha >= 0.95
                ? 'var(--ink)'
                : `color-mix(in srgb, var(--ink) ${(alpha * 100).toFixed(0)}%, var(--bg))`;
          }

          const halfW = (m.adv[c] * BASE_PX * scale) / 2 + 2;
          const halfH = (BASE_PX * scale) / 2 + 2;
          if (x - halfW < minX) minX = x - halfW;
          if (x + halfW > maxX) maxX = x + halfW;
          if (y - halfH < minY) minY = y - halfH;
          if (y + halfH > maxY) maxY = y + halfH;
        }

        if (refs.hit && Number.isFinite(minX)) {
          refs.hit.style.left = `${(minX - 6).toFixed(1)}px`;
          refs.hit.style.top = `${(minY - 4).toFixed(1)}px`;
          refs.hit.style.width = `${(maxX - minX + 12).toFixed(1)}px`;
          refs.hit.style.height = `${(maxY - minY + 8).toFixed(1)}px`;
        }
      });

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [isDesktop, metrics, items]);

  if (!isDesktop || items.length === 0) return null;

  const majorTicks = Array.from({ length: 21 }, (_, i) => i * 5); // 0, 5, 10 ... 100

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = clamp01((e.clientY - rect.top) / Math.max(1, rect.height));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: ratio * maxScroll, behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 56;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  return (
    <>
      {/* Right-Edge Technical Tick Ruler */}
      <div
        ref={railRef}
        onClick={handleRulerClick}
        title="Click to jump to page position"
        className="fixed right-0 top-[68px] bottom-3 z-30 w-14 cursor-pointer select-none"
      >
        <div className="relative h-full w-full">
          {majorTicks.map((tick) => (
            <div
              key={tick}
              className="absolute right-0 flex items-center gap-1.5"
              style={{ top: `${tick}%`, transform: 'translateY(-50%)' }}
            >
              <span className="font-mono-tech text-[9px] text-[var(--ink-faint)]">
                {tick}
              </span>
              <span className="h-px w-3.5 bg-[var(--line-strong)]" />
            </div>
          ))}
        </div>
      </div>

      {/* Live Scroll Needle + Percentage Readout */}
      <div
        ref={needleRef}
        className="pointer-events-none fixed right-0 top-0 z-30 flex items-center gap-1.5 transition-opacity duration-200"
        style={{ opacity: 0.35 }}
      >
        <span
          ref={readoutRef}
          className="font-mono-tech rounded-xs bg-[var(--bg)]/90 px-1 py-0.5 text-[9px] font-semibold text-[var(--accent)]"
        >
          000%
        </span>
        <span className="h-[2px] w-6 bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]" />
      </div>

      {/* Top-Right Mini Wordmark when scrolled past Hero */}
      <a
        ref={wordmarkRef}
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="font-display fixed right-[70px] top-[68px] z-40 text-xs font-extrabold tracking-tight text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
        style={{ opacity: 0, pointerEvents: 'none' }}
      >
        KANSAN GROUP
      </a>

      {/* Soft Radial Frosted Backdrop Pools for Top Stack & Bottom Queue */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[38]">
        <div
          ref={topPoolRef}
          className="absolute right-0 top-0 h-56 w-80 transition-opacity duration-300"
          style={{
            opacity: 0,
            backdropFilter: 'blur(9px)',
            WebkitBackdropFilter: 'blur(9px)',
            backgroundColor: 'color-mix(in srgb, var(--bg) 80%, transparent)',
            maskImage:
              'radial-gradient(100% 100% at 100% 0%, black 38%, rgba(0,0,0,0.82) 56%, rgba(0,0,0,0.45) 74%, transparent 96%)',
            WebkitMaskImage:
              'radial-gradient(100% 100% at 100% 0%, black 38%, rgba(0,0,0,0.82) 56%, rgba(0,0,0,0.45) 74%, transparent 96%)',
          }}
        />
        <div
          ref={bottomPoolRef}
          className="absolute bottom-0 right-0 h-56 w-80 transition-opacity duration-300"
          style={{
            opacity: 1,
            backdropFilter: 'blur(9px)',
            WebkitBackdropFilter: 'blur(9px)',
            backgroundColor: 'color-mix(in srgb, var(--bg) 80%, transparent)',
            maskImage:
              'radial-gradient(100% 100% at 100% 100%, black 38%, rgba(0,0,0,0.82) 56%, rgba(0,0,0,0.45) 74%, transparent 96%)',
            WebkitMaskImage:
              'radial-gradient(100% 100% at 100% 100%, black 38%, rgba(0,0,0,0.82) 56%, rgba(0,0,0,0.45) 74%, transparent 96%)',
          }}
        />
      </div>

      {/* Character-by-Character Curved-Flight Section Labels */}
      <div className="pointer-events-none fixed inset-0 z-40">
        {items.map((item, idx) => {
          if (!sectionRefs.current[idx]) {
            sectionRefs.current[idx] = { letters: [], hit: null };
          }
          const slot = sectionRefs.current[idx];

          return (
            <React.Fragment key={item.id}>
              <a
                href={`#${item.id}`}
                ref={(el) => {
                  slot.hit = el;
                }}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(item.id);
                }}
                onMouseEnter={() => {
                  hoveredIdxRef.current = idx;
                }}
                onMouseLeave={() => {
                  if (hoveredIdxRef.current === idx) hoveredIdxRef.current = -1;
                }}
                aria-label={`Jump to ${item.label}`}
                className="pointer-events-auto fixed cursor-pointer"
              />
              {item.label.split('').map((ch, cIdx) => (
                <span
                  key={cIdx}
                  ref={(el) => {
                    slot.letters[cIdx] = el;
                  }}
                  aria-hidden="true"
                  className="font-display pointer-events-none fixed left-0 top-0 whitespace-pre font-bold leading-none"
                  style={{
                    fontSize: '28px',
                    opacity: 0,
                    willChange: 'transform, opacity',
                    textShadow: '0 0 4px var(--bg), 0 0 10px var(--bg)',
                  }}
                >
                  {ch}
                </span>
              ))}
            </React.Fragment>
          );
        })}
      </div>
    </>
  );
}
