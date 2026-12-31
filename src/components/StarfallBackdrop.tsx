import React, { useMemo } from 'react';

export function StarfallBackdrop() {
  const stars = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => {
        const leftPct = ((i * 23.7 + 7) % 98) + 1;
        const sizePx = i % 7 === 0 ? 3 : i % 3 === 0 ? 2.2 : 1.5;
        const durationSec = 10 + ((i * 3.1) % 13);
        const delaySec = -((i * 1.9) % durationSec);
        const driftPx = ((i % 5) - 2) * 14;
        const opacity = i % 4 === 0 ? 0.65 : i % 2 === 0 ? 0.42 : 0.25;
        const isAccent = i % 6 === 0;

        return {
          id: i,
          leftPct,
          sizePx,
          durationSec,
          delaySec,
          driftPx,
          opacity,
          isAccent,
        };
      }),
    []
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[25] overflow-hidden select-none"
    >
      {stars.map((s) => (
        <span
          key={s.id}
          className={`animate-starfall absolute top-0 rounded-full ${
            s.isAccent
              ? 'bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]'
              : 'bg-slate-900/40 dark:bg-blue-200 shadow-[0_0_6px_rgba(147,197,253,0.45)]'
          }`}
          style={
            {
              left: `${s.leftPct}%`,
              width: `${s.sizePx}px`,
              height: `${s.sizePx}px`,
              opacity: s.opacity,
              '--star-dur': `${s.durationSec.toFixed(1)}s`,
              '--star-delay': `${s.delaySec.toFixed(1)}s`,
              '--star-drift': `${s.driftPx}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
