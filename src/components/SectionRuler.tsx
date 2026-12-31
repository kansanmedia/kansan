import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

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

export function SectionRuler({ sections }: { sections?: SectionItem[] }) {
  const [metrics, setMetrics] = useState<Record<string, CharMetrics> | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const [autoSections, setAutoSections] = useState<SectionItem[]>([]);
  const location = useLocation();

  const railRef = useRef<HTMLDivElement>(null);
  const needleRef = useRef<HTMLDivElement>(null);
  const bracketRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);
  const topPoolRef = useRef<HTMLDivElement>(null);
  const bottomPoolRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLAnchorElement>(null);
  const sectionRefs = useRef<Array<{ letters: Array<HTMLSpanElement | null>; hit: HTMLAnchorElement | null }>>([]);
  const hoveredIdxRef = useRef<number>(-1);
  const draggingRef = useRef(false);
  const railHoverRef = useRef(false);
  const ghostYRef = useRef<number | null>(null);
  const leaveTimerRef = useRef<number>(0);

  // Auto-discover sections on every page when explicit sections prop is omitted
  useEffect(() => {
    if (sections && sections.length > 0) return;

    const scanSections = () => {
      const mainEl = document.querySelector('main');
      if (!mainEl) return;

      const explicit = Array.from(mainEl.querySelectorAll<HTMLElement>('[data-ruler-label]'));
      const found: SectionItem[] = [];

      if (explicit.length > 0) {
        explicit.forEach((el, idx) => {
          const label = (el.getAttribute('data-ruler-label') || '').trim();
          if (!label) return;
          if (!el.id) el.id = `ruler-sec-${idx}`;
          found.push({ id: el.id, label });
        });
      } else {
        // Fallback for inner pages: pick h1/h2 headings with distinct vertical Y positions
        const headings = Array.from(mainEl.querySelectorAll<HTMLElement>('h1, h2'));
        let lastTop = -9999;
        for (const el of headings) {
          if (found.length >= 6) break;
          const text = (el.textContent || '').trim();
          if (!text || text.length > 36) continue;
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (Math.abs(top - lastTop) < 60) continue; // skip side-by-side headings at same Y
          lastTop = top;
          if (!el.id) el.id = `ruler-heading-${found.length}`;
          found.push({ id: el.id, label: text });
        }
      }

      setAutoSections((prev) => {
        if (
          prev.length === found.length &&
          prev.every((p, i) => p.id === found[i].id && p.label === found[i].label)
        ) {
          return prev;
        }
        return found;
      });
    };

    const timer = window.setTimeout(scanSections, 80);
    const mainEl = document.querySelector('main');
    const observer = mainEl
      ? new MutationObserver(() => {
          scanSections();
        })
      : null;
    if (mainEl && observer) {
      observer.observe(mainEl, { childList: true, subtree: true });
    }

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [sections, location.pathname]);

  const effectiveSections = sections && sections.length > 0 ? sections : autoSections;

  const items = useMemo(
    () =>
      effectiveSections.map((s) => ({
        id: s.id,
        label: s.label.toUpperCase(),
      })),
    [effectiveSections]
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
        const chars = item.label.split('');
        const spans = chars.map((ch) => {
          const sp = document.createElement('span');
          sp.textContent = ch;
          box.appendChild(sp);
          return sp;
        });
        const adv = spans.map((sp, i) =>
          chars[i] === ' ' ? 0.30 : Math.max(0.18, sp.getBoundingClientRect().width / 100)
        );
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

  useEffect(() => {
    sectionRefs.current = [];
  }, [items]);

  // 3-Stage ArtCraft Scroll Choreography:
  // 1) Bottom-Right Queue -> 2) Detach onto Vertical Tick Rail (rot: -90deg, riding up with scroll) -> 3) Curved Flip into Top-Right Stack
  useEffect(() => {
    if (!isDesktop) return;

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
    let zoomP = 0;

    const frame = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const docH = document.documentElement.scrollHeight;
      const maxScroll = Math.max(1, docH - vh);
      const scrollY = window.scrollY;
      const pct = clamp01(scrollY / maxScroll);

      const targetZoom = railHoverRef.current || draggingRef.current ? 1 : 0;
      zoomP += (targetZoom - zoomP) * 0.16;
      if (Math.abs(targetZoom - zoomP) < 0.002) zoomP = targetZoom;
      const zoomEase = easeInOutCubic(zoomP);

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

      if (bracketRef.current) {
        const bTop = railTop + (scrollY / Math.max(1, docH)) * railSpan;
        const bHeight = Math.max(16, (vh / Math.max(1, docH)) * railSpan);
        bracketRef.current.style.top = `${bTop.toFixed(1)}px`;
        bracketRef.current.style.height = `${bHeight.toFixed(1)}px`;
        bracketRef.current.style.opacity = (zoomEase * 0.9).toFixed(3);
      }

      if (ghostRef.current) {
        if (ghostYRef.current !== null && (railHoverRef.current || draggingRef.current)) {
          ghostRef.current.style.transform = `translate3d(0, ${ghostYRef.current.toFixed(1)}px, 0)`;
          ghostRef.current.style.opacity = '0.85';
        } else {
          ghostRef.current.style.opacity = '0';
        }
      }

      if (wordmarkRef.current) {
        const heroMorph = clamp01((scrollY - 120) / 220);
        wordmarkRef.current.style.opacity = heroMorph.toFixed(3);
        wordmarkRef.current.style.transform = `translate3d(0, ${((1 - heroMorph) * 14).toFixed(1)}px, 0)`;
        wordmarkRef.current.style.pointerEvents = heroMorph > 0.2 ? 'auto' : 'none';
      }

      if (!metrics || items.length === 0) {
        rafId = requestAnimationFrame(frame);
        return;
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
        const rect = el ? el.getBoundingClientRect() : null;
        const anchorDocY = rect ? rect.top + scrollY : docH;
        const bottomDocY = rect ? rect.bottom + scrollY : docH;
        const centerDocY = rect ? anchorDocY + rect.height / 2 : docH;
        const v = anchorDocY - scrollY;
        let flipP = clamp01((L + FLIP_ZONE - v) / FLIP_ZONE);

        // Ensure near-bottom sections still finish flipping before max scroll
        if (anchorDocY - maxScroll > L) {
          const t = Math.min(bottomDocY - vh, maxScroll - 24);
          const span = Math.max(24, maxScroll - t);
          flipP = Math.max(flipP, clamp01((scrollY - t) / span));
        }

        return { v, rideLen, flipP, detachP: 0, yq: queueBaseY, anchorDocY, centerDocY };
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

      // Compute spaced mapY positions so ruler labels never collide even on short pages
      const viewportCenter = 56 + (vh - 56) / 2;
      const isShortPage = docH - vh < 80;
      const rawMapYs = state.map((st) => {
        const pctPos = isShortPage
          ? clamp01(st.centerDocY / Math.max(1, docH))
          : clamp01((st.centerDocY - viewportCenter) / Math.max(1, maxScroll));
        return pctPos * railSpan + railTop;
      });
      for (let i = 1; i < rawMapYs.length; i++) {
        if (rawMapYs[i] - rawMapYs[i - 1] < 22) {
          rawMapYs[i] = Math.min(railBottom - 10, rawMapYs[i - 1] + 22);
        }
      }

      items.forEach((item, idx) => {
        const m = metrics[item.label];
        const refs = sectionRefs.current[idx];
        if (!m || !refs) return;

        const { v, rideLen, flipP, detachP, yq } = state[idx];
        const mapY = rawMapYs[idx];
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
          let x = inv * inv * h.x + 2 * inv * d * ctrlX + d * d * n.x;
          let y = inv * inv * h.y + 2 * inv * d * ctrlY + d * d * n.y;
          let rot = h.rot + (n.rot - h.rot) * d;
          let scale = h.scale + (n.scale - h.scale) * d;
          let baseAlpha = h.alpha + (n.alpha - h.alpha) * d;

          // Blend into full-page ruler map pose when hovering the ruler
          if (zoomEase > 0.001) {
            const mapPose = poseHorizontal(m, c, mapY, QUEUE_SCALE, 0.85);
            x += (mapPose.x - x) * zoomEase;
            y += (mapPose.y - y) * zoomEase;
            rot *= 1 - zoomEase;
            scale += (mapPose.scale - scale) * zoomEase;
            baseAlpha += (mapPose.alpha - baseAlpha) * zoomEase;
          }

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

  if (!isDesktop) return null;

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
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    const elCenterDocY = rect.top + window.scrollY + rect.height / 2;
    const viewportCenter = 56 + (vh - 56) / 2;
    const top = Math.max(0, Math.min(maxScroll, elCenterDocY - viewportCenter));
    window.scrollTo({ top, behavior: 'smooth' });
  };

  return (
    <>
      {/* Right-Edge Technical Tick Ruler (replaces native browser scrollbar) */}
      <div
        ref={railRef}
        onPointerEnter={(e) => {
          window.clearTimeout(leaveTimerRef.current);
          railHoverRef.current = true;
          ghostYRef.current = e.clientY;
        }}
        onPointerLeave={() => {
          ghostYRef.current = null;
          leaveTimerRef.current = window.setTimeout(() => {
            railHoverRef.current = false;
          }, 150);
        }}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          scrubToClientY(e.clientY);
        }}
        onPointerMove={(e) => {
          ghostYRef.current = e.clientY;
          if (draggingRef.current) scrubToClientY(e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        title="Hover for section map, click or drag to scroll"
        className="fixed right-0 top-[68px] bottom-3 z-30 w-16 cursor-ns-resize select-none"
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

      {/* Shaded Viewport Bracket & Hover Ghost Line */}
      <div
        ref={bracketRef}
        aria-hidden="true"
        className="pointer-events-none fixed right-0 z-[29] w-14 border-y border-[var(--line-strong)] bg-[var(--ink)]/10"
        style={{ opacity: 0 }}
      />
      <div
        ref={ghostRef}
        aria-hidden="true"
        className="pointer-events-none fixed right-0 top-0 z-30 h-[2px] w-7 bg-[var(--ink-muted)]"
        style={{ opacity: 0 }}
      />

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
