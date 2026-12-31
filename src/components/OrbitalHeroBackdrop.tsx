import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchJson } from '../lib/api';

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

const glowPalettes = [
  {
    cls: 'border-blue-400/60 shadow-[0_0_28px_rgba(45,129,255,0.45),inset_0_0_14px_rgba(45,129,255,0.22)] dark:shadow-[0_0_38px_rgba(45,129,255,0.6),inset_0_0_16px_rgba(96,165,250,0.3)]',
    color: '#60a5fa',
  },
  {
    cls: 'border-emerald-400/60 shadow-[0_0_28px_rgba(16,185,129,0.45),inset_0_0_14px_rgba(16,185,129,0.22)] dark:shadow-[0_0_38px_rgba(16,185,129,0.6),inset_0_0_16px_rgba(52,211,153,0.3)]',
    color: '#34d399',
  },
  {
    cls: 'border-violet-400/60 shadow-[0_0_28px_rgba(139,92,246,0.45),inset_0_0_14px_rgba(139,92,246,0.22)] dark:shadow-[0_0_38px_rgba(139,92,246,0.6),inset_0_0_16px_rgba(167,139,250,0.3)]',
    color: '#a78bfa',
  },
  {
    cls: 'border-amber-400/60 shadow-[0_0_28px_rgba(245,158,11,0.45),inset_0_0_14px_rgba(245,158,11,0.22)] dark:shadow-[0_0_38px_rgba(245,158,11,0.6),inset_0_0_16px_rgba(251,191,36,0.3)]',
    color: '#fbbf24',
  },
  {
    cls: 'border-cyan-400/60 shadow-[0_0_28px_rgba(6,182,212,0.45),inset_0_0_14px_rgba(6,182,212,0.22)] dark:shadow-[0_0_38px_rgba(6,182,212,0.6),inset_0_0_16px_rgba(34,211,238,0.3)]',
    color: '#22d3ee',
  },
  {
    cls: 'border-rose-400/60 shadow-[0_0_28px_rgba(244,63,94,0.45),inset_0_0_14px_rgba(244,63,94,0.22)] dark:shadow-[0_0_38px_rgba(244,63,94,0.6),inset_0_0_16px_rgba(251,113,133,0.3)]',
    color: '#fb7185',
  },
];

const armGradientIds = [
  'arm-cosmic-blue',
  'arm-cosmic-emerald',
  'arm-cosmic-crimson',
  'arm-cosmic-violet',
  'arm-cosmic-amber',
  'arm-cosmic-cyan',
];

const PARTICLE_COUNT = 18;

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
  const boxRefs = useRef<Array<HTMLDivElement | null>>([]);
  const particleRefs = useRef<Array<Array<HTMLSpanElement | null>>>([]);
  const hoveredIdxRef = useRef<number>(-1);
  const caughtAtRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [ogImages, setOgImages] = useState<Record<string, string>>({});
  const navigate = useNavigate();

  const entities = useMemo(() => {
    const combined: Array<OrbitEntity & { kind: 'Subsidiary' | 'Client' }> = [
      ...subsidiaries.map((s) => ({ ...s, kind: 'Subsidiary' as const })),
      ...clients.map((c) => ({ ...c, kind: 'Client' as const })),
    ];
    if (combined.length === 0) return [];
    const result: Array<OrbitEntity & { kind: 'Subsidiary' | 'Client' }> = [];
    // Keep 10–12 well-spaced slots so boxes always have plenty of breathing room
    const targetCount = Math.min(12, Math.max(8, combined.length));
    for (let i = 0; i < targetCount; i++) {
      result.push(combined[i % combined.length]);
    }
    return result;
  }, [subsidiaries, clients]);

  useEffect(() => {
    let cancelled = false;
    const uniqueUrls = new Set<string>();
    [...subsidiaries, ...clients].forEach((item) => {
      if (item.website_url && !(item.logo || item.image)) {
        uniqueUrls.add(item.website_url);
      }
    });

    uniqueUrls.forEach((url) => {
      if (ogImages[url]) return;
      fetchJson<{ image?: string }>(`/api/og-data?url=${encodeURIComponent(url)}`, {}, 'OG fetch failed')
        .then((data) => {
          if (!cancelled && data?.image) {
            setOgImages((prev) => ({ ...prev, [url]: data.image! }));
          }
        })
        .catch(() => {
          try {
            const host = new URL(url.startsWith('http') ? url : `https://${url}`).hostname;
            if (!cancelled) {
              setOgImages((prev) => ({
                ...prev,
                [url]: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`,
              }));
            }
          } catch {
            // ignore invalid URL
          }
        });
    });

    return () => {
      cancelled = true;
    };
  }, [subsidiaries, clients]);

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

      for (let k = 0; k < 16; k++) {
        const t = 0.36 + (k / 16) * 0.6;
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

    const stars = Array.from({ length: 48 }, (_, i) => {
      const angle = i * 2.39996;
      const rad = 110 + ((i * 73) % 520);
      return {
        cx: cx + rad * Math.cos(angle),
        cy: cy + rad * Math.sin(angle),
        r: i % 5 === 0 ? 1.6 : 0.95,
        opacity: i % 4 === 0 ? 0.55 : 0.25,
      };
    });

    return { armPaths, ticks, stars };
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
        pointerRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      } else {
        pointerRef.current.active = false;
      }
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  useEffect(() => {
    if (entities.length === 0) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LIFECYCLE_SEC = 8; // 8-second lifecycle from birth to local particle destruction
    const laneCount = entities.length;

    // Evenly distribute each card on its own angular ray, staggered in phase
    const cardPhases = entities.map((_, idx) => ((idx * 0.61803398875) % 1));
    const cardSizeVariants = entities.map((_, idx) => 0.78 + ((idx * 37) % 5) * 0.11); // 0.78x .. 1.22x

    let rafId = 0;
    let globalTime = 0;
    let lastTime = performance.now();

    const FIELD_PX = 280;
    const MAX_FLEE_PX = 24;
    const MAX_TILT_DEG = 16;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!reducedMotion) {
        globalTime += dt;
      }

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

      // Gentle, calm cosmic rotation (~ -6 deg/min = -0.1 deg/sec)
      const spinRad = reducedMotion ? 0 : (-globalTime * 0.1 * Math.PI) / 180;

      if (svgLayerRef.current) {
        svgLayerRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${((spinRad * 180) / Math.PI).toFixed(2)}deg)`;
      }

      // Hard hero text exclusion ellipse: cards ONLY spawn outside this boundary
      const safeRx = vw < 640 ? vw * 0.46 : Math.min(520, vw * 0.38);
      const safeRy = vh < 640 ? vh * 0.32 : Math.min(265, vh * 0.35);
      const ptr = pointerRef.current;

      // Pass 1: compute raw positions, scales & alphas
      const computed = entities.map((_, idx) => {
        const isHovered = hoveredIdxRef.current === idx;

        if (!reducedMotion && !isHovered) {
          cardPhases[idx] = (cardPhases[idx] + dt / LIFECYCLE_SEC) % 1;
        }

        const t = cardPhases[idx];
        // Evenly spaced angular ray per card + gentle sweep
        const armBaseAngle = (idx * Math.PI * 2) / Math.max(1, laneCount);
        const theta = armBaseAngle + t * 0.42 + spinRad;

        const safeEllipseR =
          (safeRx * safeRy) /
          Math.max(1, Math.hypot(safeRy * Math.cos(theta), safeRx * Math.sin(theta)));

        const rBirth = safeEllipseR + 52;
        const travelSpan = vw < 640 ? 60 : 150;
        const rRaw = rBirth + travelSpan * t;

        const maxSafeX = cx - 58;
        const maxSafeY = cy - 58;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const maxEllipticalR = Math.min(
          Math.abs(cosT) > 0.05 ? maxSafeX / Math.abs(cosT) : 9999,
          Math.abs(sinT) > 0.05 ? maxSafeY / Math.abs(sinT) : 9999
        );
        const r = Math.min(rRaw, Math.max(rBirth + 18, maxEllipticalR));

        const wobbleX = reducedMotion ? 0 : Math.sin(globalTime * 0.9 + idx * 1.7) * 3;
        const wobbleY = reducedMotion ? 0 : Math.cos(globalTime * 0.8 + idx * 2.3) * 3;

        let x = cx + r * cosT + wobbleX;
        let y = cy + r * sinT + wobbleY;

        const DISSOLVE_START = 0.72;
        const isDissolving = t >= DISSOLVE_START && !isHovered;
        const dissolveP = isDissolving ? (t - DISSOLVE_START) / (1 - DISSOLVE_START) : 0;

        let alpha = 1;
        if (t < 0.14) {
          alpha = t / 0.14;
        } else if (isDissolving) {
          alpha = Math.max(0, 1 - dissolveP * 2.1);
        }

        const lifeBell = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
        let lifecycleScale = (0.34 + 0.84 * Math.pow(lifeBell, 0.75)) * cardSizeVariants[idx];
        if (isDissolving) {
          lifecycleScale *= Math.max(0.2, 1 - dissolveP * 0.75);
        }

        let rotX = 0;
        let rotY = 0;
        let rotZ = 0;
        let caughtPop = 0;

        if (isHovered && !reducedMotion) {
          const age = Math.max(0, (now - caughtAtRef.current) / 1000);
          if (age < 0.55) {
            const decay = Math.exp(-age * 7);
            rotZ = Math.sin(age * 42) * decay * 11;
            caughtPop = decay * 0.18;
          }
        } else if (ptr.active && alpha > 0.18 && !isDissolving && !reducedMotion) {
          const pdx = ptr.x - x;
          const pdy = ptr.y - y;
          const dist = Math.hypot(pdx, pdy);

          if (dist < FIELD_PX) {
            const strength = Math.pow(1 - dist / FIELD_PX, 1.35);
            const unitX = dist > 1 ? pdx / dist : 0;
            const unitY = dist > 1 ? pdy / dist : 0;
            const fleeDist = MAX_FLEE_PX * strength;
            const tremble = Math.sin(now * 0.045 + idx * 3.1) * 1.6 * strength;
            const candidateX = x - unitX * fleeDist + tremble;
            const candidateY = y - unitY * fleeDist - tremble * 0.6;
            const candNorm = Math.hypot((candidateX - cx) / safeRx, (candidateY - cy) / safeRy);
            if (candNorm >= 1.06) {
              x = candidateX;
              y = candidateY;
            }
            rotY = -unitX * MAX_TILT_DEG * strength;
            rotX = unitY * MAX_TILT_DEG * strength;
            rotZ = -unitX * 7 * strength;
          }
        }

        const finalScale = isHovered
          ? Math.max(0.95, lifecycleScale) * (1.24 + caughtPop)
          : lifecycleScale;

        return { x, y, t, alpha, isHovered, isDissolving, dissolveP, rotX, rotY, rotZ, finalScale };
      });

      // Pass 2: pairwise repulsion so no two visible boxes ever overlap each other
      const MIN_SEP = 114;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < computed.length; i++) {
          const a = computed[i];
          if (a.alpha <= 0.02 && !a.isHovered) continue;
          for (let j = i + 1; j < computed.length; j++) {
            const b = computed[j];
            if (b.alpha <= 0.02 && !b.isHovered) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy);
            const req = MIN_SEP * Math.max(0.85, (a.finalScale + b.finalScale) * 0.55);
            if (d > 0.01 && d < req) {
              const push = (req - d) * 0.5;
              const ux = dx / d;
              const uy = dy / d;
              if (!a.isHovered) {
                a.x -= ux * push;
                a.y -= uy * push;
              }
              if (!b.isHovered) {
                b.x += ux * push;
                b.y += uy * push;
              }
            }
          }
        }
      }

      // Pass 3: clamp outside hero text safe-zone & inside viewport, then apply DOM styles
      computed.forEach((st, idx) => {
        const cardEl = cardRefs.current[idx];
        const boxEl = boxRefs.current[idx];
        if (!cardEl) return;

        // Enforce strict hero text safe-zone clearance after separation
        const nd = Math.hypot((st.x - cx) / safeRx, (st.y - cy) / safeRy);
        if (nd < 1.05 && nd > 0.001) {
          const factor = 1.06 / nd;
          st.x = cx + (st.x - cx) * factor;
          st.y = cy + (st.y - cy) * factor;
        }
        st.x = Math.max(48, Math.min(vw - 48, st.x));
        st.y = Math.max(48, Math.min(vh - 48, st.y));

        const { x, y, alpha, isHovered, isDissolving, dissolveP, rotX, rotY, rotZ, finalScale } = st;

        cardEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) perspective(650px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg) scale(${finalScale.toFixed(3)})`;
        cardEl.style.zIndex = isHovered ? '30' : '10';
        cardEl.style.pointerEvents = alpha > 0.2 && !isDissolving ? 'auto' : 'none';
        cardEl.style.visibility = isHovered || isDissolving || alpha > 0.01 ? 'visible' : 'hidden';
        cardEl.style.opacity = isHovered || isDissolving || alpha > 0.01 ? '1' : '0';

        if (boxEl) {
          boxEl.style.opacity = isHovered ? '1' : alpha.toFixed(3);
          boxEl.style.transform = isDissolving
            ? `scale(${Math.max(0.25, 1 - dissolveP * 0.85).toFixed(2)})`
            : 'scale(1)';
        }

        const pList = particleRefs.current[idx];
        if (pList) {
          for (let p = 0; p < PARTICLE_COUNT; p++) {
            const pEl = pList[p];
            if (!pEl) continue;
            if (!isDissolving) {
              pEl.style.opacity = '0';
              continue;
            }
            const pAngle = (p * Math.PI * 2) / PARTICLE_COUNT + idx * 0.55;
            const speedVar = 0.7 + (p % 4) * 0.35;
            const pDist = Math.pow(dissolveP, 0.7) * (58 * speedVar + 26);
            const px = Math.cos(pAngle) * pDist;
            const py = Math.sin(pAngle) * pDist - dissolveP * 14;
            const pRot = dissolveP * (p % 2 === 0 ? 180 : -180);
            const pAlpha = dissolveP < 0.2
              ? dissolveP / 0.2
              : Math.max(0, 1 - (dissolveP - 0.2) / 0.8);
            const pScale = 1.35 - dissolveP * 0.9;
            pEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${pRot.toFixed(0)}deg) scale(${pScale.toFixed(2)})`;
            pEl.style.opacity = pAlpha.toFixed(3);
          }
        }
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
      {/* Deep Cosmic Nebula Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(45,129,255,0.06)_0%,transparent_64%)] dark:bg-[radial-gradient(ellipse_at_25%_25%,rgba(45,129,255,0.12),transparent_48%),radial-gradient(ellipse_at_78%_70%,rgba(139,92,246,0.1),transparent_48%),radial-gradient(circle_at_center,rgba(16,185,129,0.06)_0%,transparent_62%)]" />

      {/* Cosmic Spiral Galaxy Arms + Starfield */}
      <svg
        ref={svgLayerRef}
        viewBox="0 0 1200 1200"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[145vmax] w-[145vmax] text-[var(--ink)] opacity-60 dark:opacity-85"
        style={{ transform: 'translate3d(-50%, -50%, 0)' }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="arm-cosmic-blue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
            <stop offset="45%" stopColor="#2d81ff" stopOpacity="0.72" />
            <stop offset="80%" stopColor="#8b5cf6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#2d81ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="arm-cosmic-emerald" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
            <stop offset="45%" stopColor="#10b981" stopOpacity="0.72" />
            <stop offset="80%" stopColor="#06b6d4" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="arm-cosmic-crimson" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
            <stop offset="45%" stopColor="#ef4444" stopOpacity="0.68" />
            <stop offset="80%" stopColor="#f59e0b" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="arm-cosmic-violet" x1="100%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
            <stop offset="45%" stopColor="#8b5cf6" stopOpacity="0.7" />
            <stop offset="80%" stopColor="#2d81ff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="arm-cosmic-amber" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
            <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.65" />
            <stop offset="80%" stopColor="#10b981" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="arm-cosmic-cyan" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
            <stop offset="45%" stopColor="#06b6d4" stopOpacity="0.68" />
            <stop offset="80%" stopColor="#2d81ff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
          </linearGradient>
        </defs>

        {spiralGeometry.stars.map((st, i) => (
          <circle
            key={`star-${i}`}
            cx={st.cx}
            cy={st.cy}
            r={st.r}
            fill="currentColor"
            fillOpacity={st.opacity}
          />
        ))}

        <circle
          cx="600"
          cy="600"
          r="260"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.1"
          strokeWidth="1"
          strokeDasharray="2 8"
        />
        <circle
          cx="600"
          cy="600"
          r="390"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
          strokeDasharray="4 10"
        />
        <circle cx="600" cy="600" r="530" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" />

        {spiralGeometry.armPaths.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={`url(#${armGradientIds[i % armGradientIds.length]})`}
            strokeWidth="1.5"
          />
        ))}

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

      {/* Soft radial scrim behind hero text */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-[440px] w-[780px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2"
        style={{
          background:
            'radial-gradient(closest-side, var(--bg) 52%, color-mix(in srgb, var(--bg) 88%, transparent) 78%, transparent 100%)',
        }}
      />

      {/* Spiraling Subsidiary & Client Badges with 8s Lifecycle & Particle Shatter */}
      <div className="absolute inset-0 z-10">
        {entities.map((item, idx) => {
          const label = item.name || item.title || item.kind;
          const imgSrc = item.logo || item.image || (item.website_url ? ogImages[item.website_url] : undefined);
          const keyId = `${item.kind}-${item.id ?? idx}-${idx}`;
          const showImage = Boolean(imgSrc) && !failedImages[keyId];
          const palette = glowPalettes[idx % glowPalettes.length];

          if (!particleRefs.current[idx]) {
            particleRefs.current[idx] = [];
          }

          return (
            <div
              key={keyId}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onMouseEnter={() => {
                hoveredIdxRef.current = idx;
                caughtAtRef.current = performance.now();
              }}
              onMouseLeave={() => {
                if (hoveredIdxRef.current === idx) hoveredIdxRef.current = -1;
              }}
              onClick={() => handleCardClick(item)}
              role="button"
              tabIndex={-1}
              aria-label={`${label} (${item.kind})`}
              className="group absolute left-0 top-0 cursor-pointer will-change-transform"
              style={{ opacity: 0, visibility: 'hidden' }}
            >
              {/* Shatter Particle Burst Layer */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                {Array.from({ length: PARTICLE_COUNT }).map((_, pIdx) => {
                  const isSquare = pIdx % 2 === 0;
                  const isWhiteSpark = pIdx % 4 === 0;
                  const sizePx = pIdx % 3 === 0 ? 7 : pIdx % 2 === 0 ? 5 : 4;
                  const dotColor = isWhiteSpark ? '#ffffff' : palette.color;
                  return (
                    <span
                      key={pIdx}
                      ref={(el) => {
                        particleRefs.current[idx][pIdx] = el;
                      }}
                      className={`absolute ${isSquare ? 'rounded-[2px]' : 'rounded-full'}`}
                      style={{
                        width: `${sizePx}px`,
                        height: `${sizePx}px`,
                        opacity: 0,
                        backgroundColor: dotColor,
                        boxShadow: `0 0 12px ${palette.color}, 0 0 4px #ffffff`,
                      }}
                    />
                  );
                })}
              </div>

              {/* Main Planetary Sphere Body */}
              <div
                ref={(el) => {
                  boxRefs.current[idx] = el;
                }}
                className={`relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 bg-[var(--bg-raised)]/95 p-2.5 backdrop-blur-md transition-[border-color] duration-200 group-hover:border-white/75 sm:h-[76px] sm:w-[76px] ${palette.cls}`}
              >
                {/* Subtle spherical planet highlight */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.22),transparent_60%)]"
                />
                {showImage ? (
                  <img
                    src={imgSrc}
                    alt={label}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() => setFailedImages((prev) => ({ ...prev, [keyId]: true }))}
                    className="relative z-10 h-full w-full rounded-full object-contain"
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
