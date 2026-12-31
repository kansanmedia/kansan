import { useEffect, useMemo, useState } from 'react';

type Phase = 'pulling' | 'releasing' | 'resting' | 'destroying' | 'gap';

interface RobotLogoDeliveryProps {
  logoUrl: string;
  alt: string;
  onError?: () => void;
  restDurationMs?: number;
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

function MiniRobot({ pulling }: { pulling: boolean }) {
  return (
    <svg
      viewBox="0 0 38 36"
      className="h-9 w-9 overflow-visible"
      aria-hidden="true"
    >
      {/* Antenna */}
      <line
        x1="19"
        y1="3"
        x2="19"
        y2="9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="text-sky-400"
      />
      <circle cx="19" cy="2.8" r="2.1" className="fill-cyan-300 animate-pulse" />

      {/* Body / Head */}
      <rect
        x="9"
        y="9"
        width="20"
        height="16"
        rx="4"
        className="fill-slate-100 stroke-slate-800 dark:fill-slate-900 dark:stroke-sky-400/90"
        strokeWidth="1.6"
      />

      {/* Visor screen */}
      <rect
        x="12"
        y="12.5"
        width="14"
        height="7.5"
        rx="2"
        className="fill-slate-900 dark:fill-sky-950"
      />
      {/* Eyes */}
      <circle
        cx="16"
        cy="16.2"
        r="1.7"
        className={pulling ? 'fill-cyan-300' : 'fill-emerald-300'}
      />
      <circle
        cx="22"
        cy="16.2"
        r="1.7"
        className={pulling ? 'fill-cyan-300' : 'fill-emerald-300'}
      />

      {/* Pulling arm reaching left to hold the rope */}
      <path
        d={pulling ? 'M9 17 L1 18' : 'M9 16 L4 12'}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="text-slate-700 dark:text-sky-300 transition-all duration-300"
      />
      {pulling && <circle cx="1" cy="18" r="1.6" className="fill-cyan-300" />}

      {/* Right balancing arm */}
      <path
        d={pulling ? 'M29 17 L34 21' : 'M29 16 L34 11'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="text-slate-700 dark:text-sky-300 transition-all duration-300"
      />

      {/* Hover thruster / wheels */}
      <ellipse
        cx="19"
        cy="28"
        rx="7.5"
        ry="2.6"
        className="fill-sky-400/30 dark:fill-cyan-400/45"
      />
      <circle cx="14.5" cy="26.5" r="2.1" className="fill-slate-700 dark:fill-sky-300" />
      <circle cx="23.5" cy="26.5" r="2.1" className="fill-slate-700 dark:fill-sky-300" />
      {pulling && (
        <path
          d="M27 26 L36 27.5 L28 29 Z"
          className="fill-cyan-400/80 animate-pulse"
        />
      )}
    </svg>
  );
}

export function RobotLogoDelivery({
  logoUrl,
  alt,
  onError,
  restDurationMs = 30000,
}: RobotLogoDeliveryProps) {
  const [phase, setPhase] = useState<Phase>(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'resting';
    }
    return 'pulling';
  });

  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: 24 }, (_, i) => {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const baseX = (col / 7) * 100;
      const baseY = 20 + (row / 2) * 60;
      const angle = ((i * 137.5) % 360) * (Math.PI / 180);
      const dist = 22 + (i % 5) * 12;
      return {
        id: i,
        x: baseX,
        y: baseY,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 6,
        size: 3 + (i % 4),
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        delay: (i % 6) * 0.04,
        dur: 0.72 + (i % 4) * 0.14,
      };
    });
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let timer: number | undefined;

    if (phase === 'pulling') {
      timer = window.setTimeout(() => setPhase('releasing'), 2600);
    } else if (phase === 'releasing') {
      timer = window.setTimeout(() => setPhase('resting'), 1000);
    } else if (phase === 'resting') {
      timer = window.setTimeout(() => setPhase('destroying'), restDurationMs);
    } else if (phase === 'destroying') {
      timer = window.setTimeout(() => setPhase('gap'), 1150);
    } else if (phase === 'gap') {
      timer = window.setTimeout(() => setPhase('pulling'), 650);
    }

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [phase, restDurationMs]);

  const showRobot = phase === 'pulling' || phase === 'releasing';
  const showRope = phase === 'pulling';
  const imgClass =
    phase === 'destroying'
      ? 'robot-logo-destroy'
      : phase === 'gap'
        ? 'opacity-0 scale-90'
        : 'opacity-100 scale-100';

  return (
    <span className="relative inline-flex h-8 items-center overflow-visible">
      <span
        className={`relative inline-flex h-8 items-center overflow-visible ${
          phase === 'pulling' ? 'robot-logo-pull-in' : ''
        }`}
      >
        <img
          src={logoUrl}
          alt={alt}
          onError={onError}
          className={`brand-logo-cosmic h-8 w-auto object-contain transition-opacity duration-200 ${imgClass}`}
        />

        {/* Glowing energy rope connecting logo to robot while pulling */}
        {showRope && (
          <span
            aria-hidden="true"
            className="robot-rope pointer-events-none absolute top-1/2 left-full h-[2px] w-8 -translate-y-1/2 rounded-full"
          />
        )}

        {/* Robot pulling taut rope and flying off right on release */}
        {showRobot && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-full z-20 ${
              phase === 'pulling' ? 'robot-actor-bob' : 'robot-actor-exit'
            }`}
            style={{ marginLeft: phase === 'pulling' ? '28px' : '12px' }}
          >
            <MiniRobot pulling={phase === 'pulling'} />
          </span>
        )}
      </span>

      {/* Particle shatter burst after 30s */}
      {phase === 'destroying' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 overflow-visible"
        >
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
                  boxShadow: `0 0 8px ${p.color}`,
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
