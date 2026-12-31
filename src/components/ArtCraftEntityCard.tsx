import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe } from 'lucide-react';
import { motion } from 'motion/react';
import { fetchJson } from '../lib/api';

interface OgResult {
  title?: string;
  description?: string;
  image?: string;
  isIcon?: boolean;
}

interface ArtCraftEntityCardProps {
  index: number;
  category: string;
  title: string;
  subtitle?: string;
  description?: string;
  image?: string;
  logo?: string;
  websiteUrl?: string;
  internalTo?: string;
  tags?: string[];
  ctaLabel?: string;
}

const badgeColors = [
  'bg-blue-600 text-white',
  'bg-emerald-600 text-white',
  'bg-violet-600 text-white',
  'bg-amber-600 text-white',
  'bg-cyan-600 text-white',
  'bg-rose-600 text-white',
];

export function ArtCraftEntityCard({
  index,
  category,
  title,
  subtitle,
  description,
  image,
  logo,
  websiteUrl,
  internalTo,
  tags = [],
  ctaLabel,
}: ArtCraftEntityCardProps) {
  const [og, setOg] = useState<OgResult | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [iconFailed, setIconFailed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const nx = (px / Math.max(1, rect.width) - 0.5) * 2; // [-1..1]
    const ny = (py / Math.max(1, rect.height) - 0.5) * 2; // [-1..1]
    // Shyly recoil/lean away from cursor side while caught active
    const rotY = -nx * 5;
    const rotX = ny * 5;
    const dodgeX = -nx * 5;
    const dodgeY = -ny * 5;
    el.style.transform = `perspective(900px) translate3d(${dodgeX.toFixed(1)}px, ${dodgeY.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(0.99)`;
    if (spotRef.current) {
      spotRef.current.style.background = `radial-gradient(280px circle at ${px}px ${py}px, rgba(45,129,255,0.16), transparent 70%)`;
    }
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    if (cardRef.current) {
      cardRef.current.style.transform = 'perspective(900px) translate3d(0px, 0px, 0) rotateX(0deg) rotateY(0deg) scale(1)';
    }
  };

  useEffect(() => {
    setPreviewFailed(false);
    setIconFailed(false);
    if (!websiteUrl) return;

    let cancelled = false;
    fetchJson<OgResult>(`/api/og-data?url=${encodeURIComponent(websiteUrl)}`, {}, 'Failed to fetch OG data')
      .then((data) => {
        if (!cancelled) setOg(data);
      })
      .catch(() => {
        // Ignore OG errors; fall back to local props/favicon
      });

    return () => {
      cancelled = true;
    };
  }, [websiteUrl]);

  const numStr = String(index + 1).padStart(2, '0');
  const badgeColor = badgeColors[index % badgeColors.length];
  const displayTitle = og?.title && !/^(403|404|500)\b/i.test(og.title) ? og.title : title;
  const displayDesc = description || og?.description || '';
  const previewSrc = !previewFailed ? image || og?.image || logo : logo;
  const isPreviewIcon = Boolean(og?.isIcon) && !image;

  let faviconUrl: string | undefined;
  if (websiteUrl) {
    try {
      const host = new URL(websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`).hostname;
      faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
    } catch {
      faviconUrl = undefined;
    }
  }
  const iconSrc = !iconFailed ? logo || faviconUrl || (og?.isIcon ? og.image : undefined) : undefined;

  const actionText = ctaLabel || `EXPLORE ${title.toUpperCase()}`;

  const cardInner = (
    <motion.div
      initial={{ opacity: 0, y: 34, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.12 }}
      transition={{
        duration: 0.45,
        delay: (index % 4) * 0.06,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="h-full"
    >
      <div
        ref={cardRef}
        onMouseEnter={() => setIsHovered(true)}
        onMouseMove={handlePointerMove}
        onMouseLeave={handlePointerLeave}
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 0.16s ease-out, border-color 0.2s ease, background-color 0.2s ease',
        }}
        className={`group relative flex h-full flex-col border-r border-b border-line bg-[var(--bg-raised)] ${
          isHovered
            ? 'animate-caught-wiggle z-10 !border-[var(--accent)]/70 bg-[var(--bg)] shadow-[0_14px_38px_rgba(45,129,255,0.16)]'
            : ''
        }`}
      >
        {/* Dynamic cursor spotlight */}
        <div
          ref={spotRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${isHovered ? 'opacity-100' : 'opacity-0'}`}
        />
      {/* Top Bar: Number Badge + Category */}
      <div className="flex items-center gap-2.5 border-b border-line px-4 py-2.5">
        <span
          className={`font-mono-tech inline-flex h-5 min-w-[22px] items-center justify-center rounded-xs px-1.5 text-[10px] font-bold ${badgeColor}`}
        >
          {numStr}
        </span>
        <span className="font-mono-tech truncate text-[10px] font-medium text-[var(--ink-faint)]">
          {subtitle || category}
        </span>
      </div>

      {/* Preview Frame */}
      <div className="relative aspect-video w-full overflow-hidden border-b border-line bg-[var(--bg-sunken)]">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt={displayTitle}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setPreviewFailed(true)}
            className={`h-full w-full transition-transform duration-500 ${
              isPreviewIcon ? 'object-contain p-8' : 'object-cover group-hover:scale-105'
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--ink-faint)]">
            <Globe className="h-10 w-10 opacity-30" />
          </div>
        )}
      </div>

      {/* Content + Overlapping App Icon Badge */}
      <div className="relative flex flex-grow flex-col px-5 pb-5 pt-4">
        <div className="-mt-10 mb-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-line-strong bg-[var(--bg-raised)] p-1.5 shadow-md">
          {iconSrc ? (
            <img
              src={iconSrc}
              alt={title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setIconFailed(true)}
              className="h-full w-full rounded-lg object-contain"
            />
          ) : (
            <span className="font-display text-sm font-extrabold text-[var(--ink)]">
              {title.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>

        <h3 className="font-display mb-2 line-clamp-2 text-lg font-extrabold tracking-tight text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
          {displayTitle}
        </h3>

        {displayDesc && (
          <p className="mb-4 line-clamp-3 flex-grow text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
            {displayDesc}
          </p>
        )}

        {tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="font-mono-tech rounded-xs border border-line bg-[var(--bg)] px-2 py-0.5 text-[9px] font-medium text-[var(--ink-muted)]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

          <div className="mt-auto border-t border-line pt-3">
            <span className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] font-semibold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
              <span className="truncate max-w-[200px]">{actionText}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );

  if (websiteUrl) {
    return (
      <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="block h-full">
        {cardInner}
      </a>
    );
  }

  if (internalTo) {
    return (
      <Link to={internalTo} className="block h-full">
        {cardInner}
      </Link>
    );
  }

  return cardInner;
}
