import React from 'react';

interface AutoScrollContainerProps {
  children: React.ReactNode;
  speed?: number;
  pauseOnHover?: boolean;
}

export function AutoScrollContainer({
  children,
  speed = 40,
  pauseOnHover = true,
}: AutoScrollContainerProps) {
  return (
    <div
      className={`relative w-full overflow-hidden ${pauseOnHover ? 'marquee-container' : ''}`}
      style={{
        maskImage: 'linear-gradient(to right, transparent, black 6%, black 94%, transparent)',
        WebkitMaskImage: 'linear-gradient(to right, transparent, black 6%, black 94%, transparent)',
      }}
    >
      <div
        className="animate-marquee flex w-max gap-4 py-3 sm:gap-6 md:gap-8"
        style={{ '--marquee-duration': `${speed}s` } as React.CSSProperties}
      >
        <div className="flex min-w-max gap-4 sm:gap-6 md:gap-8">{children}</div>
        <div className="flex min-w-max gap-4 sm:gap-6 md:gap-8" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
