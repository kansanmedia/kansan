import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

type TransitionDir = 'to-dark' | 'to-light' | null;

function SunGraphic() {
  return (
    <span className="solar-sun relative block h-full w-full rounded-full">
      <span aria-hidden="true" className="solar-sun-corona" />
      <span aria-hidden="true" className="solar-sun-rays" />
      <span aria-hidden="true" className="solar-sun-core relative z-10 block h-full w-full rounded-full" />
    </span>
  );
}

function MoonGraphic() {
  return (
    <span className="solar-moon relative block h-full w-full rounded-full">
      <span aria-hidden="true" className="solar-moon-aura" />
      <svg viewBox="0 0 100 100" className="relative z-10 h-full w-full rounded-full" aria-hidden="true">
        <defs>
          <radialGradient id="moonSurface" cx="35%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="32%" stopColor="#e2e8f0" />
            <stop offset="68%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#334155" />
          </radialGradient>
          <radialGradient id="moonCrater" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#64748b" stopOpacity="0.65" />
            <stop offset="75%" stopColor="#94a3b8" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.4" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#moonSurface)" />
        <circle cx="34" cy="36" r="10" fill="url(#moonCrater)" />
        <circle cx="64" cy="30" r="7.5" fill="url(#moonCrater)" />
        <circle cx="58" cy="58" r="12.5" fill="url(#moonCrater)" />
        <circle cx="28" cy="64" r="6" fill="url(#moonCrater)" />
        <circle cx="46" cy="48" r="4.5" fill="#64748b" fillOpacity="0.35" />
        <circle cx="72" cy="68" r="4" fill="#475569" fillOpacity="0.45" />
        <circle cx="42" cy="22" r="3.2" fill="#64748b" fillOpacity="0.32" />
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(226,232,240,0.4)" strokeWidth="1.5" />
      </svg>
    </span>
  );
}

const DURATION_MS = 1450;

export function SolarThemeOrb() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const [transition, setTransition] = useState<TransitionDir>(null);
  const [arcPos, setArcPos] = useState<{ x: number; y: number; progress: number }>({ x: 0, y: 0, progress: 0 });
  const busyRef = useRef(false);
  const toggledRef = useRef(false);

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
    // True circular/elliptical vertical radius keeping the arc smoothly visible on screen
    const ryUpper = Math.max(46, Math.min(rx * 0.32, restY - orbSize / 2 - 6));
    const ryLower = Math.max(140, Math.min(rx * 0.42, window.innerHeight - restY - orbSize / 2 - 20));

    // Clockwise math in screen coords (+y down):
    // Sun (left) -> Moon (right) across TOP: angle PI -> 2*PI (sin negative -> curves UP)
    // Moon (right) -> Sun (left) across BOTTOM: angle 0 -> PI (sin positive -> curves DOWN)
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
      setArcPos({ x, y, progress: eased });

      if (raw >= 0.5 && !toggledRef.current) {
        toggledRef.current = true;
        toggleTheme();
      }

      if (raw < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setTransition(null);
        busyRef.current = false;
      }
    };

    // Set initial frame immediately to prevent any jump
    setArcPos({
      x: cx + rx * Math.cos(startAngle) - orbSize / 2,
      y: restY + ry * Math.sin(startAngle) - orbSize / 2,
      progress: 0,
    });
    rafId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafId);
  }, [transition, toggleTheme]);

  // Ultra-smooth mid-arc cosine morph from Sun <-> Moon (zero sudden pop/jerk)
  const morphStart = 0.14;
  const morphEnd = 0.86;
  const morphT = Math.max(0, Math.min(1, (arcPos.progress - morphStart) / (morphEnd - morphStart)));
  const inOpacity = 0.5 - 0.5 * Math.cos(Math.PI * morphT);
  const outOpacity = 1 - inOpacity;
  const scale = 1 + Math.sin(arcPos.progress * Math.PI) * 0.14;

  return (
    <>
      {/* Full-screen Dawn / Dusk Atmospheric Sky Wash */}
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
          className="pointer-events-none fixed z-[46] h-12 w-12 sm:h-16 sm:w-16"
          style={{
            left: `${arcPos.x}px`,
            top: `${arcPos.y}px`,
            transform: `scale(${scale}) rotate(${arcPos.progress * 360}deg)`,
            willChange: 'left, top, transform',
          }}
        >
          <span className="absolute inset-0" style={{ opacity: outOpacity }}>
            {transition === 'to-dark' ? <SunGraphic /> : <MoonGraphic />}
          </span>
          <span className="absolute inset-0" style={{ opacity: inOpacity }}>
            {transition === 'to-dark' ? <MoonGraphic /> : <SunGraphic />}
          </span>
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
          {isDark ? <MoonGraphic /> : <SunGraphic />}
        </button>
      )}
    </>
  );
}
