import { useEffect, useMemo, useState } from 'react';

type Phase = 'pulling' | 'settling' | 'sitting' | 'startled' | 'destroying' | 'fetching';

interface RobotLogoDeliveryProps {
  logoUrl?: string;
  alt?: string;
  onError?: () => void;
  restDurationMs?: number;
  size?: 'sm' | 'hero';
  children?: React.ReactNode;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  size: number;
  color: string;
  delay: number;
  dur: number;
}

const PARTICLE_COLORS = ['#38bdf8', '#60a5fa', '#a855f7', '#ffffff', '#818cf8', '#22d3ee'];

function ArticulatedRobot({ phase, isHero }: { phase: Phase; isHero: boolean }) {
  const isPulling = phase === 'pulling';
  const isSitting = phase === 'sitting';
  const isStartled = phase === 'startled' || phase === 'destroying';

  return (
    <svg
      viewBox="-4 -4 52 54"
      className={`${isHero ? 'h-24 w-24 sm:h-28 sm:w-28' : 'h-11 w-10'} overflow-visible ${
        isPulling
          ? 'robot-body-pull'
          : isSitting
            ? 'robot-body-sit'
            : isStartled
              ? 'robot-body-startled'
              : ''
      }`}
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <ellipse
        cx="22"
        cy="45.5"
        rx={isSitting ? 12 : 9.5}
        ry="2.2"
        className="fill-slate-900/20 dark:fill-sky-400/25 transition-all duration-500"
      />

      {/* BACK LEG */}
      <g
        className={
          isPulling
            ? 'robot-leg-back-pull'
            : isSitting
              ? 'robot-leg-back-sit'
              : 'robot-leg-neutral'
        }
        style={{ transformOrigin: '20px 30px' }}
      >
        <path
          d="M20 30 L18 37 L15 43"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-slate-600 dark:text-slate-400"
        />
        <rect
          x="12"
          y="41.5"
          width="6.5"
          height="3.2"
          rx="1.4"
          className="fill-slate-800 dark:fill-sky-400"
        />
      </g>

      {/* BACK ARM */}
      <g
        className={
          isPulling
            ? 'robot-arm-back-pull'
            : isSitting
              ? 'robot-arm-back-sit'
              : isStartled
                ? 'robot-arm-up'
                : 'robot-arm-neutral'
        }
        style={{ transformOrigin: '21px 21px' }}
      >
        <path
          d={isPulling ? 'M21 21 L12 22 L4 21' : 'M21 21 L15 25 L12 29'}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-slate-600 dark:text-slate-400 transition-all duration-400"
        />
        <circle
          cx={isPulling ? 3.5 : 12}
          cy={isPulling ? 21 : 29}
          r="2.1"
          className="fill-slate-700 dark:fill-sky-300 transition-all duration-400"
        />
      </g>

      {/* TORSO */}
      <g className={isSitting ? 'translate-y-[4px]' : ''} style={{ transition: 'transform 0.5s ease' }}>
        <rect
          x="14.5"
          y="18.5"
          width="15"
          height="13.5"
          rx="3.5"
          className="fill-slate-200 stroke-slate-800 dark:fill-slate-800 dark:stroke-sky-400"
          strokeWidth="1.5"
        />
        {/* Chest core */}
        <circle
          cx="22"
          cy="25"
          r="2.6"
          className={
            isStartled
              ? 'fill-rose-400 animate-ping'
              : isSitting
                ? 'fill-emerald-400'
                : 'fill-cyan-400 animate-pulse'
          }
        />

        {/* NECK */}
        <rect x="20" y="15.5" width="4" height="3.5" rx="1" className="fill-slate-500 dark:fill-sky-300/70" />

        {/* HEAD */}
        <g className={isSitting ? 'robot-head-chill' : ''} style={{ transformOrigin: '22px 15px' }}>
          {/* Antenna */}
          <line
            x1="22"
            y1="1.5"
            x2="22"
            y2="6"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            className="text-sky-500"
          />
          <circle
            cx="22"
            cy="1.5"
            r="2"
            className={isStartled ? 'fill-rose-400' : 'fill-cyan-300 animate-pulse'}
          />
          <rect
            x="12.5"
            y="6"
            width="19"
            height="11.5"
            rx="4"
            className="fill-slate-100 stroke-slate-800 dark:fill-slate-900 dark:stroke-sky-400"
            strokeWidth="1.5"
          />
          {/* Visor */}
          <rect x="15" y="8.6" width="14" height="6" rx="2" className="fill-slate-900 dark:fill-sky-950" />
          {/* Eyes */}
          {isStartled ? (
            <>
              <circle cx="19" cy="11.6" r="1.9" className="fill-rose-300" />
              <circle cx="25" cy="11.6" r="1.9" className="fill-rose-300" />
            </>
          ) : (
            <>
              <ellipse
                cx="19"
                cy="11.6"
                rx="1.5"
                ry={isSitting ? 1.1 : 1.5}
                className={isSitting ? 'fill-emerald-300 robot-eye-blink' : 'fill-cyan-300'}
              />
              <ellipse
                cx="25"
                cy="11.6"
                rx="1.5"
                ry={isSitting ? 1.1 : 1.5}
                className={isSitting ? 'fill-emerald-300 robot-eye-blink' : 'fill-cyan-300'}
              />
            </>
          )}
        </g>

        {/* FRONT LEG */}
        <g
          className={
            isPulling
              ? 'robot-leg-front-pull'
              : isSitting
                ? 'robot-leg-front-sit'
                : 'robot-leg-neutral'
          }
          style={{ transformOrigin: '24px 30px' }}
        >
          <path
            d={isSitting ? 'M24 30 L32 31 L34 38' : 'M24 30 L26 37 L29 43'}
            fill="none"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-slate-800 dark:text-sky-200 transition-all duration-500"
          />
          <rect
            x={isSitting ? '31.5' : '26'}
            y={isSitting ? '36.8' : '41.5'}
            width="6.8"
            height="3.2"
            rx="1.4"
            className="fill-slate-900 dark:fill-cyan-400 transition-all duration-500"
          />
        </g>

        {/* FRONT ARM */}
        <g
          className={
            isPulling
              ? 'robot-arm-front-pull'
              : isSitting
                ? 'robot-arm-front-sit'
                : isStartled
                  ? 'robot-arm-up'
                  : 'robot-arm-neutral'
          }
          style={{ transformOrigin: '22px 21px' }}
        >
          <path
            d={
              isPulling
                ? 'M22 21 L12 23.5 L3 21.5'
                : isSitting
                  ? 'M22 21 L27 26 L31 29.5'
                  : isStartled
                    ? 'M22 21 L28 13 L31 8'
                    : 'M22 21 L27 26 L30 29'
            }
            fill="none"
            stroke="currentColor"
            strokeWidth="2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-slate-800 dark:text-sky-200 transition-all duration-400"
          />
          <circle
            cx={isPulling ? 2.8 : isSitting ? 31 : isStartled ? 31 : 30}
            cy={isPulling ? 21.5 : isSitting ? 29.5 : isStartled ? 8 : 29}
            r="2.2"
            className="fill-cyan-400 transition-all duration-400"
          />
        </g>
      </g>
    </svg>
  );
}

export function RobotLogoDelivery({
  logoUrl,
  alt = 'Kansan Group',
  onError,
  restDurationMs = 30000,
  size = 'sm',
  children,
}: RobotLogoDeliveryProps) {
  const isHero = size === 'hero';
  const [phase, setPhase] = useState<Phase>(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'sitting';
    }
    return 'pulling';
  });

  const particles = useMemo<Particle[]>(() => {
    const count = isHero ? 42 : 24;
    const cols = isHero ? 14 : 6;
    const rows = Math.ceil(count / cols);
    return Array.from({ length: count }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const baseX = (col / Math.max(cols - 1, 1)) * 100;
      const baseY = 12 + (row / Math.max(rows - 1, 1)) * 76;
      const angle = ((i * 137.5) % 360) * (Math.PI / 180);
      const dist = isHero ? 48 + (i % 6) * 26 : 20 + (i % 5) * 12;
      return {
        id: i,
        x: baseX,
        y: baseY,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - (isHero ? 16 : 6),
        size: isHero ? 4 + (i % 6) : 3 + (i % 4),
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        delay: (i % 8) * 0.035,
        dur: 0.78 + (i % 5) * 0.14,
      };
    });
  }, [isHero]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let timer: number | undefined;

    if (phase === 'pulling') {
      timer = window.setTimeout(() => setPhase('settling'), 3400);
    } else if (phase === 'settling') {
      timer = window.setTimeout(() => setPhase('sitting'), 650);
    } else if (phase === 'sitting') {
      timer = window.setTimeout(() => setPhase('startled'), restDurationMs);
    } else if (phase === 'startled') {
      timer = window.setTimeout(() => setPhase('destroying'), 350);
    } else if (phase === 'destroying') {
      timer = window.setTimeout(() => setPhase('fetching'), 1100);
    } else if (phase === 'fetching') {
      timer = window.setTimeout(() => setPhase('pulling'), 900);
    }

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [phase, restDurationMs]);

  const showRope = phase === 'pulling';
  const imgClass =
    phase === 'destroying'
      ? 'robot-logo-destroy'
      : phase === 'fetching'
        ? 'opacity-0 scale-90'
        : 'opacity-100 scale-100';

  const robotPositionClass = isHero
    ? phase === 'pulling'
      ? 'robot-hero-pos-pulling'
      : phase === 'settling'
        ? 'robot-hero-pos-settle'
        : phase === 'sitting'
          ? 'robot-hero-pos-sit'
          : phase === 'startled'
            ? 'robot-hero-pos-startled'
            : phase === 'destroying'
              ? 'robot-hero-pos-sit'
              : 'robot-hero-pos-fetch'
    : phase === 'pulling'
      ? 'robot-pos-pulling'
      : phase === 'settling'
        ? 'robot-pos-settle'
        : phase === 'sitting'
          ? 'robot-pos-sit'
          : phase === 'startled'
            ? 'robot-pos-startled'
            : phase === 'destroying'
              ? 'robot-pos-sit'
              : 'robot-pos-fetch';

  return (
    <span
      className={`relative inline-flex items-center overflow-visible ${
        isHero ? 'min-h-[120px] px-4 py-8 sm:min-h-[150px]' : 'h-8'
      }`}
    >
      <span
        className={`relative inline-flex items-center overflow-visible ${
          phase === 'pulling' ? (isHero ? 'robot-hero-logo-haul' : 'robot-logo-haul') : ''
        }`}
      >
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={alt}
            onError={onError}
            className={`brand-logo-cosmic w-auto object-contain transition-opacity duration-200 ${
              isHero ? 'h-20 max-w-[82vw] sm:h-28 md:h-32' : 'h-8'
            } ${imgClass}`}
          />
        ) : (
          <span className={`inline-flex items-center gap-3 transition-opacity duration-200 ${imgClass}`}>
            {children}
          </span>
        )}

        {/* Taut glowing rope connecting logo right edge to robot's hands while hauling */}
        {showRope && (
          <svg
            aria-hidden="true"
            viewBox="0 0 64 18"
            className={`pointer-events-none absolute top-1/2 left-full -translate-y-1/2 overflow-visible ${
              isHero ? 'h-6 w-16 sm:w-20' : 'h-3.5 w-9'
            }`}
          >
            <path
              d="M0 9 Q32 15 62 7.5"
              fill="none"
              stroke="url(#kansanRopeGrad)"
              strokeWidth={isHero ? '2.6' : '2.2'}
              strokeLinecap="round"
              className="robot-rope-svg"
            />
            <circle cx="2" cy="9" r={isHero ? '3' : '2'} className="fill-cyan-300" />
            <defs>
              <linearGradient id="kansanRopeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="50%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#67e8f9" />
              </linearGradient>
            </defs>
          </svg>
        )}

        {/* Footstep dust sparks while pulling */}
        {showRope && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 left-full flex gap-2 ${
              isHero ? 'ml-24 sm:ml-28' : 'ml-12'
            }`}
          >
            <span className={`robot-dust rounded-full bg-cyan-300/80 ${isHero ? 'h-2 w-2' : 'h-1 w-1'}`} />
            <span
              className={`robot-dust rounded-full bg-violet-400/75 [animation-delay:0.22s] ${
                isHero ? 'h-2.5 w-2.5' : 'h-1.5 w-1.5'
              }`}
            />
          </span>
        )}
      </span>

      {/* Articulated Robot */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 left-full z-20 -translate-y-1/2 transition-all duration-500 ${robotPositionClass}`}
      >
        <ArticulatedRobot phase={phase} isHero={isHero} />
      </span>

      {/* Particle shatter burst after 30s */}
      {phase === 'destroying' && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-visible">
          {particles.map((p) => (
            <span
              key={p.id}
              className="robot-logo-particle"
              style={
                {
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  backgroundColor: p.color,
                  boxShadow: `0 0 ${isHero ? 12 : 8}px ${p.color}`,
                  '--ptx': `${p.tx}px`,
                  '--pty': `${p.ty}px`,
                  '--pdur': `${p.dur}s`,
                  '--pdelay': `${p.delay}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      )}
    </span>
  );
}
