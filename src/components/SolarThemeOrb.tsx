import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

type TransitionDir = 'to-dark' | 'to-light' | null;

const DURATION_MS = 1600;

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))})`;
}

/**
 * Single unified celestial sphere that continuously morphs color, craters,
 * corona, and glow between Sun (sunFactor=1) and Moon (sunFactor=0).
 */
function CelestialOrb({ sunFactor }: { sunFactor: number }) {
  const moonFactor = 1 - sunFactor;
  // Core gradient morphs smoothly from blazing Sun -> Twilight Amber -> Silver Moon
  const innerColor = lerpRgb([248, 250, 252], [255, 254, 240], sunFactor);
  const midColor = lerpRgb([203, 213, 225], [253, 224, 71], sunFactor);
  const edgeColor = lerpRgb([71, 85, 105], [234, 88, 12], sunFactor);
  const glowColor = lerpRgb([148, 163, 184], [249, 115, 22], sunFactor);

  return (
    <span className="relative block h-full w-full rounded-full">
      {/* Solar corona (shrinks & fades as it becomes the Moon) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full"
        style={{
          inset: '-16px',
          opacity: sunFactor * 0.92,
          transform: `scale(${lerp(0.55, 1.12, sunFactor)})`,
          background: 'radial-gradient(circle, rgba(253,224,71,0.6) 0%, rgba(251,146,60,0.28) 48%, transparent 74%)',
        }}
      />

      {/* Spinning solar rays */}
      <span
        aria-hidden="true"
        className="solar-sun-rays pointer-events-none absolute rounded-full"
        style={{
          inset: '-11px',
          opacity: sunFactor * 0.9,
          transform: `scale(${lerp(0.5, 1.05, sunFactor)})`,
        }}
      />

      {/* Moonlight cool halo (emerges as it becomes the Moon) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full"
        style={{
          inset: '-14px',
          opacity: moonFactor * 0.85,
          transform: `scale(${lerp(0.65, 1.08, moonFactor)})`,
          background: 'radial-gradient(circle, rgba(226,232,240,0.48) 0%, rgba(125,211,252,0.22) 52%, transparent 78%)',
        }}
      />

      {/* Unified morphing body */}
      <span
        className="relative z-10 block h-full w-full overflow-hidden rounded-full"
        style={{
          background: `radial-gradient(circle at 36% 32%, ${innerColor} 0%, ${midColor} 45%, ${edgeColor} 100%)`,
          boxShadow: `0 0 ${Math.round(lerp(22, 34, sunFactor))}px ${glowColor}, inset -6px -8px 16px rgba(15,23,42,${lerp(0.58, 0.25, sunFactor).toFixed(2)})`,
        }}
      >
        {/* Lunar craters smoothly fade in/out during flight */}
        <svg
          viewBox="0 0 100 100"
          className="h-full w-full"
          style={{ opacity: moonFactor }}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="morphCrater" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#64748b" stopOpacity="0.68" />
              <stop offset="75%" stopColor="#94a3b8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.42" />
            </radialGradient>
          </defs>
          <circle cx="34" cy="36" r="10.5" fill="url(#morphCrater)" />
          <circle cx="64" cy="30" r="7.5" fill="url(#morphCrater)" />
          <circle cx="58" cy="58" r="13" fill="url(#morphCrater)" />
          <circle cx="28" cy="64" r="6" fill="url(#morphCrater)" />
          <circle cx="46" cy="48" r="4.5" fill="#64748b" fillOpacity="0.38" />
          <circle cx="72" cy="68" r="4" fill="#475569" fillOpacity="0.48" />
          <circle cx="42" cy="22" r="3.2" fill="#64748b" fillOpacity="0.34" />
        </svg>
      </span>
    </span>
  );
}

export function SolarThemeOrb() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const [transition, setTransition] = useState<TransitionDir>(null);
  const [arcState, setArcState] = useState<{ x: number; y: number; sunFactor: number; scale: number }>({
    x: 0,
    y: 0,
    sunFactor: isDark ? 0 : 1,
    scale: 1,
  });
  const busyRef = useRef(false);
  const toggledRef = useRef(false);
  const toggleThemeRef = useRef(toggleTheme);
  toggleThemeRef.current = toggleTheme;

  const handleClick = () => {
    if (busyRef.current) return;
    busyRef.current = true;
    toggledRef.current = false;
    setTransition(isDark ? 'to-light' : 'to-dark');
  };

  useEffect(() => {
    if (!transition) return;

    const isMobile = window.innerWidth < 640;
    const orbSize = isMobile ? 48 : 64;
    const marginX = isMobile ? 16 : 40;
    const restY = (isMobile ? 56 : 80) + orbSize / 2;

    const cx = window.innerWidth / 2;
    const rx = Math.max(100, window.innerWidth / 2 - marginX - orbSize / 2);
    // Clean balanced circular/elliptical sky path (stays above navbar on top arc, inside viewport on bottom arc)
    const ryUpper = Math.max(54, Math.min(rx * 0.24, restY - orbSize / 2 - 4));
    const ryLower = Math.max(160, Math.min(rx * 0.46, window.innerHeight - restY - orbSize / 2 - 28));

    const startAngle = transition === 'to-dark' ? Math.PI : 0;
    const endAngle = transition === 'to-dark' ? Math.PI * 2 : Math.PI;
    const ry = transition === 'to-dark' ? ryUpper : ryLower;

    const startTime = performance.now();
    let rafId = 0;

    const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

    const step = (now: number) => {
      const raw = Math.min(1, (now - startTime) / DURATION_MS);
      const eased = easeInOutSine(raw);
      const angle = startAngle + (endAngle - startAngle) * eased;

      const x = cx + rx * Math.cos(angle) - orbSize / 2;
      const y = restY + ry * Math.sin(angle) - orbSize / 2;
      const sunFactor = transition === 'to-dark' ? 1 - eased : eased;
      const scale = 1 + Math.sin(raw * Math.PI) * 0.16;

      setArcState({ x, y, sunFactor, scale });

      if (raw >= 0.5 && !toggledRef.current) {
        toggledRef.current = true;
        toggleThemeRef.current();
      }

      if (raw < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setTransition(null);
        busyRef.current = false;
      }
    };

    setArcState({
      x: cx + rx * Math.cos(startAngle) - orbSize / 2,
      y: restY + ry * Math.sin(startAngle) - orbSize / 2,
      sunFactor: transition === 'to-dark' ? 1 : 0,
      scale: 1,
    });
    rafId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafId);
  }, [transition]);

  return (
    <>
      {transition && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[45] ${
            transition === 'to-dark' ? 'sky-wash-sunset' : 'sky-wash-dawn'
          }`}
        />
      )}

      {transition ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[55] h-12 w-12 sm:h-16 sm:w-16"
          style={{
            left: `${arcState.x}px`,
            top: `${arcState.y}px`,
            transform: `scale(${arcState.scale})`,
            willChange: 'left, top, transform',
          }}
        >
          <CelestialOrb sunFactor={arcState.sunFactor} />
        </div>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label={isDark ? 'Switch to Light Mode (Sun)' : 'Switch to Dark Mode (Moon)'}
          title={isDark ? 'Click for Sunrise (Light Mode)' : 'Click for Sunset (Dark Mode)'}
          className={`solar-orb-btn fixed z-40 cursor-pointer rounded-full transition-transform duration-300 focus:outline-none ${
            isDark
              ? 'top-14 right-4 h-12 w-12 sm:top-20 sm:right-10 sm:h-16 sm:w-16'
              : 'top-14 left-4 h-12 w-12 sm:top-20 sm:left-10 sm:h-16 sm:w-16'
          }`}
        >
          <CelestialOrb sunFactor={isDark ? 0 : 1} />
        </button>
      )}
    </>
  );
}
