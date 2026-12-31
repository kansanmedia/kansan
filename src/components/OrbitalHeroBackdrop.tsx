import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export interface OrbitEntity {
  id?: number | string;
  name?: string;
  title?: string;
  logo?: string;
  image?: string;
  website_url?: string;
}

interface OrbitalHeroBackdropProps {
  subsidiaries?: OrbitEntity[];
  clients?: OrbitEntity[];
}

const fallbackItems: Array<OrbitEntity & { kind: 'Subsidiary' | 'Client' }> = [
  { id: 'f-1', name: 'Kansan Tech', kind: 'Subsidiary', website_url: '/subsidiaries' },
  { id: 'f-2', name: 'Kansan Media', kind: 'Subsidiary', website_url: '/subsidiaries' },
  { id: 'f-3', name: 'Kansan Logistics', kind: 'Subsidiary', website_url: '/subsidiaries' },
  { id: 'f-4', name: 'Kansan Ventures', kind: 'Subsidiary', website_url: '/subsidiaries' },
  { id: 'f-5', name: 'Global Partners', kind: 'Client', website_url: '/clients' },
  { id: 'f-6', name: 'Enterprise Digital', kind: 'Client', website_url: '/clients' },
  { id: 'f-7', name: 'Industry Leaders', kind: 'Client', website_url: '/clients' },
  { id: 'f-8', name: 'Trusted Brands', kind: 'Client', website_url: '/clients' },
  { id: 'f-9', name: 'Kansan Realty', kind: 'Subsidiary', website_url: '/subsidiaries' },
  { id: 'f-10', name: 'Kansan Capital', kind: 'Subsidiary', website_url: '/subsidiaries' },
  { id: 'f-11', name: 'Apex Systems', kind: 'Client', website_url: '/clients' },
  { id: 'f-12', name: 'Horizon Corp', kind: 'Client', website_url: '/clients' },
];

const glowPalettes = [
  'border-blue-500/35 shadow-[0_8px_28px_rgba(45,129,255,0.22)]',
  'border-emerald-500/35 shadow-[0_8px_28px_rgba(16,185,129,0.22)]',
  'border-violet-500/35 shadow-[0_8px_28px_rgba(139,92,246,0.22)]',
  'border-amber-500/35 shadow-[0_8px_28px_rgba(245,158,11,0.22)]',
  'border-cyan-500/35 shadow-[0_8px_28px_rgba(6,182,212,0.22)]',
  'border-rose-500/35 shadow-[0_8px_28px_rgba(244,63,94,0.22)]',
];

// Generate SVG path for an Archimedean spiral arm
function buildSpiralArmPath(
  cx: number,
  cy: number,
  armOffsetRad: number,
  rStart: number,
  rEnd: number,
  turns: number,
  steps = 64
) {
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = rStart + (rEnd - rStart) * t;
    const theta = armOffsetRad + turns * Math.PI * 2 * t;
    const x = cx + r * Math.cos(theta);
    const y = cy + r * Math.sin(theta);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

export function OrbitalHeroBackdrop({ subsidiaries = [], clients = [] }: OrbitalHeroBackdropProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgLayerRef = useRef<SVGSVGElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const hoveredIdxRef = useRef<number>(-1);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();

  // Merge real subsidiaries + clients; pad with fallbacks only if none exist yet
  const entities = useMemo(() => {
    const combined: Array<OrbitEntity & { kind: 'Subsidiary' | 'Client' }> = [
      ...subsidiaries.map((s) => ({ ...s, kind: 'Subsidiary' as const })),
      ...clients.map((c) => ({ ...c, kind: 'Client' as const })),
    ];
    if (combined.length === 0) return fallbackItems;
    // Ensure enough cards across 6 spiral arms (12–18 slots)
    const result: Array<OrbitEntity & { kind: 'Subsidiary' | 'Client' }> = [];
    const targetCount = Math.max(12, Math.min(18, combined.length * 2));
    for (let i = 0; i < targetCount; i++) {
      result.push(combined[i % combined.length]);
    }
    return result;
  }, [subsidiaries, clients]);

  // Precompute 6 spiral arms & tick marks in 1200x1200 SVG coordinates
  const spiralGeometry = useMemo(() => {
    const arms = 6;
    const turns = 1.05;
    const cx = 600;
    const cy = 600;
    const rStart = 70;
    const rEnd = 680;
    const armPaths: string[] = [];
    const ticks: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

    for (let a = 0; a < arms; a++) {
      const offset = (a * Math.PI * 2) / arms;
      armPaths.push(buildSpiralArmPath(cx, cy, offset, rStart, rEnd, turns));

      // Tick marks straddling each arm's outer half
      for (let k = 0; k < 14; k++) {
        const t = 0.42 + (k / 14) * 0.54;
        const r = rStart + (rEnd - rStart) * t;
        const theta = offset + turns * Math.PI * 2 * t;
        const px = cx + r * Math.cos(theta);
        const py = cy + r * Math.sin(theta);
        const nx = Math.cos(theta);
        const ny = Math.sin(theta);
        const tickHalf = k % 4 === 0 ? 7 : 3.5;
        ticks.push({
          x1: px - nx * tickHalf,
          y1: py - ny * tickHalf,
          x2: px + nx * tickHalf,
          y2: py + ny * tickHalf,
        });
      }
    }
    return { armPaths, ticks };
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const arms = 6;
    const turns = 1.05;
    const armJitter = [0, 0.38, 0.76, 0.19, 0.57, 0.91];
    const startTime = performance.now();
    let rafId = 0;
    let holdFactor = 1;
    let lastTime = startTime;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const el = containerRef.current;
      if (!el) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const rect = el.getBoundingClientRect();
      const vw = rect.width;
      const vh = rect.height;
      const cx = vw / 2;
      const cy = vh / 2;
      const halfDiag = Math.hypot(cx, cy);
      const rMax = halfDiag * 0.88;
      const rMin = Math.min(vw, vh) * 0.14;

      // Smoothly brake conveyor when hovering any card
      const targetHold = hoveredIdxRef.current >= 0 ? 0.12 : 1;
      holdFactor += (targetHold - holdFactor) * Math.min(1, dt * 6);

      const elapsedSec = reducedMotion ? 0 : (now - startTime) / 1000;
      const globalSpinRad = reducedMotion ? 0 : (-elapsedSec * 22 * Math.PI) / 180 / 60 * 60 * 0.12; // gentle ~ -7 deg/s? Let's keep smooth -14 deg/min -> -0.23 deg/sec
      const spinRad = reducedMotion ? 0 : (-elapsedSec * 14 * Math.PI) / 180 / 60 * 6; // -1.4 deg/sec

      if (svgLayerRef.current) {
        svgLayerRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${((spinRad * 180) / Math.PI).toFixed(2)}deg)`;
      }

      // Central text safe-zone ellipse: keeps every card completely clear of hero headline, subtitle & CTAs
      const safeRx = vw < 640 ? vw * 0.44 : Math.min(500, vw * 0.38);
      const safeRy = vh < 640 ? vh * 0.28 : Math.min(255, vh * 0.34);

      const total = entities.length;
      const slotsPerArm = Math.max(2, Math.ceil(total / arms));

      entities.forEach((_, idx) => {
        const cardEl = cardRefs.current[idx];
        if (!cardEl) return;

        const arm = idx % arms;
        const slot = Math.floor(idx / arms);
        const speedCycle = 0.022 * holdFactor; // conveyor speed outward
        const baseT = (slot + armJitter[arm]) / slotsPerArm;
        const t = (baseT + elapsedSec * speedCycle) % 1;

        const r = rMin + (rMax - rMin) * t;
        const armAngle = (arm * Math.PI * 2) / arms;
        const theta = armAngle + turns * Math.PI * 2 * t + spinRad;

        // Slight scroll scrub linkage + organic float wobble
        const scrollShift = (window.scrollY || 0) * 0.06;
        const wobbleX = reducedMotion ? 0 : Math.sin(elapsedSec * 1.1 + idx * 1.7) * 5;
        const wobbleY = reducedMotion ? 0 : Math.cos(elapsedSec * 0.9 + idx * 2.3) * 5;

        const x = cx + r * Math.cos(theta) + wobbleX;
        const y = cy + (r + scrollShift * 0.15) * Math.sin(theta) + wobbleY;

        // Distance from center normalized to the hero text safe-zone ellipse
        const dx = (x - cx) / safeRx;
        const dy = (y - cy) / safeRy;
        const normDist = Math.hypot(dx, dy);

        // Smooth fade-in only AFTER exiting the hero text safe-zone (normDist > 1.05),
        // and fade-out near viewport edge (t > 0.88)
        let alpha = 1;
        if (normDist < 1.02) {
          alpha = 0;
        } else if (normDist < 1.28) {
          alpha = (normDist - 1.02) / 0.26;
        }
        if (t > 0.86) {
          alpha *= Math.max(0, 1 - (t - 0.86) / 0.14);
        }

        const scale = 0.72 + 0.34 * Math.min(1, t * 1.4);
        const isHovered = hoveredIdxRef.current === idx;

        cardEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(isHovered ? scale * 1.14 : scale).toFixed(3)})`;
        cardEl.style.opacity = alpha.toFixed(3);
        cardEl.style.pointerEvents = alpha > 0.25 ? 'auto' : 'none';
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [entities]);

  const handleCardClick = (item: OrbitEntity & { kind: 'Subsidiary' | 'Client' }) => {
    if (item.website_url && item.website_url.startsWith('http')) {
      window.open(item.website_url, '_blank', 'noopener,noreferrer');
    } else if (item.website_url) {
      navigate(item.website_url);
    } else {
      navigate(item.kind === 'Subsidiary' ? '/subsidiaries' : '/clients');
    }
  };

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* Subtle radial atmospheric highlight */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(45,129,255,0.06)_0%,transparent_64%)]" />

      {/* Rotating 6-arm Archimedean spiral guide lines & dashed construction circle */}
      <svg
        ref={svgLayerRef}
        viewBox="0 0 1200 1200"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[145vmax] w-[145vmax] text-[var(--ink)] opacity-45 dark:opacity-35"
        style={{ transform: 'translate3d(-50%, -50%, 0)' }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="spiral-fade" cx="50%" cy="50%" r="50%">
            <stop offset="16%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="38%" stopColor="currentColor" stopOpacity="0.16" />
            <stop offset="78%" stopColor="currentColor" stopOpacity="0.18" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Dashed construction circle */}
        <circle
          cx="600"
          cy="600"
          r="380"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
          strokeDasharray="4 10"
        />
        <circle
          cx="600"
          cy="600"
          r="530"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.1"
          strokeWidth="1"
        />

        {/* 6 Spiral Arms */}
        {spiralGeometry.armPaths.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="url(#spiral-fade)" strokeWidth="1.25" />
        ))}

        {/* Radial ticks along the outer spiral */}
        {spiralGeometry.ticks.map((tk, i) => (
          <line
            key={i}
            x1={tk.x1}
            y1={tk.y1}
            x2={tk.x2}
            y2={tk.y2}
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="1"
          />
        ))}
      </svg>

      {/* Soft radial scrim behind central hero text so cards never visually compete with copy */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-[440px] w-[780px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2"
        style={{
          background:
            'radial-gradient(closest-side, var(--bg) 52%, color-mix(in srgb, var(--bg) 88%, transparent) 78%, transparent 100%)',
        }}
      />

      {/* Spiraling Subsidiary & Client Badges */}
      <div className="absolute inset-0 z-10">
        {entities.map((item, idx) => {
          const label = item.name || item.title || item.kind;
          const imgSrc = item.logo || item.image;
          const keyId = `${item.kind}-${item.id ?? idx}-${idx}`;
          const showImage = Boolean(imgSrc) && !failedImages[keyId];
          const glow = glowPalettes[idx % glowPalettes.length];

          return (
            <div
              key={keyId}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onMouseEnter={() => {
                hoveredIdxRef.current = idx;
              }}
              onMouseLeave={() => {
                if (hoveredIdxRef.current === idx) hoveredIdxRef.current = -1;
              }}
              onClick={() => handleCardClick(item)}
              role="button"
              tabIndex={-1}
              aria-label={`${label} (${item.kind})`}
              className="group absolute left-0 top-0 cursor-pointer will-change-transform"
              style={{ opacity: 0 }}
            >
              <div
                className={`relative flex h-16 w-16 items-center justify-center rounded-2xl border bg-[var(--bg-raised)]/95 p-2.5 backdrop-blur-md transition-colors duration-200 sm:h-[72px] sm:w-[72px] ${glow}`}
              >
                {showImage ? (
                  <img
                    src={imgSrc}
                    alt={label}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() => setFailedImages((prev) => ({ ...prev, [keyId]: true }))}
                    className="h-full w-full rounded-xl object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-center">
                    <span className="font-display text-sm font-extrabold tracking-tight text-[var(--ink)] sm:text-base">
                      {label.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="font-mono-tech mt-0.5 text-[7px] text-[var(--ink-faint)]">
                      {item.kind === 'Subsidiary' ? 'SUB' : 'CLI'}
                    </span>
                  </div>
                )}

                {/* ArtCraft-style hover pill label */}
                <span className="font-mono-tech pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xs border border-line-strong bg-[var(--invert-bg)] px-2 py-0.5 text-[9px] font-semibold text-[var(--invert-fg)] opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
                  {label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
