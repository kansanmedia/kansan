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
  const draggingRef = useRef(false);

  const items = useMemo(
    () =>
      sections.map((s) => ({
        id: s.id,
        label: s.label.toUpperCase(),
      })),
    [sections]
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Measure proportional character widths in font-display at 100px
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

  // 3-Stage ArtCraft Scroll Choreography:
  // 1) Bottom-Right Queue -> 2) Detach onto Vertical Tick Rail (rot: -90deg, riding up with scroll) -> 3) Curved Flip into Top-Right Stack
  useEffect(() => {
    if (!isDesktop || !metrics || items.length === 0) return;

    const NAV_H = 56;
    const EDGE_PAD = 12;
    const RAIL_W = 58;
    const TEXT_PAD = 14;
    const HEADING_PX = 26;
    const RIDING_PX = 14;
    const QUEUE_PX = 12;
    const RIDING_SCALE = RIDING_PX / HEADING_PX;
    const QUEUE_SCALE = QUEUE_PX / HEADING_PX;
    const QUEUE_SLOT = 18;
    const CURRENT_GAP = 8;
    const QUEUE_PAD = 28;
    const TOP_PAD = 18;
    const THRESHOLD_PCT = 14; // vh% from top where riding word flips horizontal into top stack
    const FLIP_ZONE = 220;
    const DETACH_ZONE = 150;
    const STAGGER = 0.16;
    const ARC_PX = 28;

    let rafId = 0;

    const frame = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const docH = document.documentElement.scrollHeight;
      const maxScroll = Math.max(1, docH - vh);
      const scrollY = window.scrollY;
      const pct = clamp01(scrollY / maxScroll);

      const railTop = NAV_H + EDGE_PAD;
      const railBottom = vh - EDGE_PAD;
      const railSpan = Math.max(1, railBottom - railTop);
      const needleY = railTop + pct * railSpan;

      if (needleRef.current) {
        needleRef.current.style.transform = `translate3d(0, ${needleY.toFixed(1)}px, 0)`;
        needleRef.current.style.opacity = pct < 0.015 ? '0.25' : '1';
      }
      if (readoutRef.current) {
        readoutRef.current.textContent = `${String(Math.round(pct * 100)).padStart(3, '0')}%`;
      }

      if (wordmarkRef.current) {
        const heroMorph = clamp01((scrollY - 120) / 220);
        wordmarkRef.current.style.opacity = heroMorph.toFixed(3);
        wordmarkRef.current.style.transform = `translate3d(0, ${((1 - heroMorph) * 14).toFixed(1)}px, 0)`;
        wordmarkRef.current.style.pointerEvents = heroMorph > 0.2 ? 'auto' : 'none';
      }

      const L = (THRESHOLD_PCT / 100) * vh + NAV_H * 0.5;
      const A = NAV_H + TOP_PAD + 22;
      const queueBaseY = vh - QUEUE_PAD;
      const railCenterX = vw - RAIL_W / 2;

      // Compute anchor positions & flipP [0..1] for each section
      const state = items.map((item) => {
        const m = metrics[item.label];
        const rideLen = (m?.total ?? 0) * HEADING_PX * RIDING_SCALE;
        const el = document.getElementById(item.id);
        const anchorDocY = el ? el.getBoundingClientRect().top + scrollY : docH;
        const bottomDocY = el ? el.getBoundingClientRect().bottom + scrollY : docH;
        const v = anchorDocY - scrollY;
        let flipP = clamp01((L + FLIP_ZONE - v) / FLIP_ZONE);

        // Ensure near-bottom sections still finish flipping before max scroll
        if (anchorDocY - maxScroll > L) {
          const t = Math.min(bottomDocY - vh, maxScroll - 24);
          const span = Math.max(24, maxScroll - t);
          flipP = Math.max(flipP, clamp01((scrollY - t) / span));
        }

        return { v, rideLen, flipP, detachP: 0, yq: queueBaseY };
      });

      // Compute bottom-up queue slots & detachP (when section approaches bottom queue, it detaches onto vertical rail)
      let queueOffset = 0;
      for (let i = items.length - 1; i >= 0; i--) {
        const st = state[i];
        st.yq = queueBaseY - QUEUE_SLOT * queueOffset;
        st.detachP = clamp01((st.yq + DETACH_ZONE - (st.v + st.rideLen)) / DETACH_ZONE);
        queueOffset += 1 - st.detachP;
      }

      let passedCount = 0;
      let partialFlipSum = 0;
      let maxFlip = 0;
      let maxQueueVisible = 0;

      for (const st of state) {
        if (st.flipP >= 1) passedCount++;
        else if (st.flipP > 0) partialFlipSum += st.flipP;
        if (st.flipP > maxFlip) maxFlip = st.flipP;
        const qVis = 1 - st.detachP;
        if (qVis > maxQueueVisible) maxQueueVisible = qVis;
      }

      if (topPoolRef.current) topPoolRef.current.style.opacity = maxFlip.toFixed(3);
      if (bottomPoolRef.current) bottomPoolRef.current.style.opacity = maxQueueVisible.toFixed(3);

      // Pose helpers matching getartcraft.com
      // Horizontal pose (right-aligned)
      const poseHorizontal = (m: CharMetrics, cIdx: number, yRow: number, scale: number, alpha: number) => {
        const charCenter = (m.cum[cIdx] + m.adv[cIdx] / 2) * HEADING_PX * scale;
        const xFromRight = RAIL_W + TEXT_PAD + (m.total * HEADING_PX * scale - charCenter);
        return { x: vw - xFromRight, y: yRow, rot: 0, scale, alpha };
      };

      // Vertical rail-riding pose (rot: -90deg, stuck along the right tick rail)
      const poseVerticalRail = (m: CharMetrics, cIdx: number, yTop: number, alpha: number) => {
        const yChar = yTop + (m.total - m.cum[cIdx] - m.adv[cIdx] / 2) * HEADING_PX * RIDING_SCALE;
        return { x: railCenterX, y: yChar, rot: -90, scale: RIDING_SCALE, alpha };
      };

      items.forEach((item, idx) => {
        const m = metrics[item.label];
        const refs = sectionRefs.current[idx];
        if (!m || !refs) return;

        const { v, rideLen, flipP, detachP, yq } = state[idx];
        const len = m.adv.length;
        const isHovered = hoveredIdxRef.current === idx;

        let progress = 1;
        let reverseOrder = false;
        let startPose: (c: number) => { x: number; y: number; rot: number; scale: number; alpha: number };
        let endPose: (c: number) => { x: number; y: number; rot: number; scale: number; alpha: number };

        if (flipP > 0) {
          // Stage 3: Flip from vertical rail (Z) -> horizontal top-right stack (B)
          progress = flipP;
          reverseOrder = true;
          startPose = (c) => poseVerticalRail(m, c, v, 0.52);

          if (flipP >= 1) {
            const isActiveTop = idx === passedCount - 1;
            const collapse = isActiveTop ? partialFlipSum : 1;
            const yStack = A + idx * QUEUE_SLOT + CURRENT_GAP * (1 - collapse);
            const sStack = 1 - (1 - QUEUE_SCALE) * collapse;
            const aStack = 1 - (1 - 0.38) * collapse;
            endPose = (c) => poseHorizontal(m, c, yStack, sStack, aStack);
          } else {
            const yStack = A + idx * QUEUE_SLOT + CURRENT_GAP;
            endPose = (c) => poseHorizontal(m, c, yStack, 1, 1);
          }
        } else if (detachP < 1) {
          // Stage 1 -> 2: Detach from bottom-right horizontal queue (B) onto vertical rail (Z)
          progress = detachP;
          reverseOrder = true;
          const railY = yq - rideLen;
          startPose = (c) => poseHorizontal(m, c, yq, QUEUE_SCALE, 0.42);
          endPose = (c) => poseVerticalRail(m, c, railY, 0.52);
        } else {
          // Stage 2: Riding cleanly along the vertical tick rail!
          progress = 1;
          startPose = (c) => poseVerticalRail(m, c, v, 0.55);
          endPose = startPose;
        }

        const totalSpan = 1 + (len - 1) * STAGGER;
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;

        for (let c = 0; c < len; c++) {
          const span = refs.letters[c];
          if (!span) continue;

          const orderIdx = reverseOrder ? len - 1 - c : c;
          const raw = clamp01(progress * totalSpan - orderIdx * STAGGER);
          const d = easeInOutCubic(raw);

          const h = startPose(c);
          const n = endPose(c);

          // Quadratic Bezier inward arc bowing left (-1) toward page
          const ctrlX = (h.x + n.x) / 2 - ARC_PX;
          const ctrlY = (h.y + n.y) / 2;

          const inv = 1 - d;
          const x = inv * inv * h.x + 2 * inv * d * ctrlX + d * d * n.x;
          const y = inv * inv * h.y + 2 * inv * d * ctrlY + d * d * n.y;
          const rot = h.rot + (n.rot - h.rot) * d;
          const scale = h.scale + (n.scale - h.scale) * d;
          const baseAlpha = h.alpha + (n.alpha - h.alpha) * d;
          const alpha = isHovered ? Math.max(baseAlpha, 0.95) : baseAlpha;

          span.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
          span.style.opacity = '1';

          span.style.color = isHovered
            ? 'var(--accent)'
            : alpha >= 0.95
              ? 'var(--ink)'
              : `color-mix(in srgb, var(--ink) ${(alpha * 100).toFixed(0)}%, var(--bg))`;

          const halfW = (m.adv[c] * HEADING_PX * scale) / 2 + 2;
          const halfH = (HEADING_PX * scale) / 2 + 2;
          const isVertical = Math.abs(rot) > 45;
          const rx = isVertical ? halfH : halfW;
          const ry = isVertical ? halfW : halfH;
          if (x - rx < minX) minX = x - rx;
          if (x + rx > maxX) maxX = x + rx;
          if (y - ry < minY) minY = y - ry;
          if (y + ry > maxY) maxY = y + ry;
        }

        if (refs.hit && Number.isFinite(minX)) {
          refs.hit.style.left = `${(minX - 4).toFixed(1)}px`;
          refs.hit.style.top = `${(minY - 4).toFixed(1)}px`;
          refs.hit.style.width = `${(maxX - minX + 8).toFixed(1)}px`;
          refs.hit.style.height = `${(maxY - minY + 8).toFixed(1)}px`;
        }
      });

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [isDesktop, metrics, items]);

  if (!isDesktop || items.length === 0) return null;

  const ticks = Array.from({ length: 101 }, (_, i) => i); // minor every 1%, major every 5%

  const scrubToClientY = (clientY: number) => {
    const el = railRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = clamp01((clientY - rect.top) / Math.max(1, rect.height));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: ratio * maxScroll, behavior: draggingRef.current ? 'auto' : 'smooth' });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 56;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  return (
    <>
      {/* Right-Edge Technical Tick Ruler (replaces native browser scrollbar) */}
      <div
        ref={railRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          scrubToClientY(e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) scrubToClientY(e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        title="Click or drag to scroll"
        className="fixed right-0 top-[68px] bottom-3 z-30 w-14 cursor-ns-resize select-none"
      >
        <div className="relative h-full w-full">
          {ticks.map((t) => {
            const isMajor = t % 5 === 0;
            return (
              <div
                key={t}
                className="absolute right-0 flex items-center gap-1.5"
                style={{ top: `${t}%`, transform: 'translateY(-50%)' }}
              >
                {isMajor && (
                  <span className="font-mono-tech text-[9px] text-[var(--ink-faint)]">
                    {t}
                  </span>
                )}
                <span
                  className={
                    isMajor
                      ? 'h-px w-4 bg-[var(--line-strong)]'
                      : 'h-px w-2 bg-[var(--line)]'
                  }
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Scroll Needle + Percentage Readout */}
      <div
        ref={needleRef}
        className="pointer-events-none fixed right-0 top-0 z-30 flex items-center gap-1.5 transition-opacity duration-200"
        style={{ opacity: 0.25 }}
      >
        <span
          ref={readoutRef}
          className="font-mono-tech rounded-xs bg-[var(--bg)]/90 px-1 py-0.5 text-[9px] font-semibold text-[var(--accent)]"
        >
          000%
        </span>
        <span className="h-[2px] w-7 bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]" />
      </div>

      {/* Top-Right Mini Wordmark when scrolled past Hero */}
      <a
        ref={wordmarkRef}
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="font-display fixed right-[72px] top-[68px] z-40 text-xs font-extrabold tracking-tight text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
        style={{ opacity: 0, pointerEvents: 'none' }}
      >
        KANSAN GROUP
      </a>

      {/* Soft Radial Frosted Backdrop Pools */}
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

      {/* Character-by-Character 3-Stage Section Labels */}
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
                    fontSize: '26px',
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
