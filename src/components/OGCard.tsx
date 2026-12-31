import { useState, useEffect } from 'react';
import { ArrowUpRight, Globe } from 'lucide-react';
import { fetchJson } from '../lib/api';
import type { OgData } from '../types/admin';

interface OGCardProps {
  key?: string | number;
  url: string;
  label: string;
  fallbackDescription?: string;
  fallbackImage?: string;
}

interface ExtendedOgData extends OgData {
  isIcon?: boolean;
}

export function OGCard({ url, label, fallbackImage }: OGCardProps) {
  const [ogData, setOgData] = useState<ExtendedOgData | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    const fetchOGData = async () => {
      try {
        const data = await fetchJson<ExtendedOgData>(
          `/api/og-data?url=${encodeURIComponent(url)}`,
          {},
          'Failed to fetch OG data'
        );
        setOgData(data);
      } catch (err) {
        console.error(err);
      }
    };

    if (url) {
      fetchOGData();
    }
  }, [url]);

  const displayTitle = ogData?.title || label;
  const displayImage = !imgFailed ? ogData?.image || fallbackImage : fallbackImage;
  const isIconOrFallback = Boolean(ogData?.isIcon) || (!ogData?.image && Boolean(fallbackImage));

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="corporate-card group block w-[240px] overflow-hidden rounded-sm sm:w-[260px]"
    >
      <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5 text-[11px] font-medium text-[var(--ink-muted)]">
        <div className="font-mono-tech flex items-center gap-2 truncate">
          <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span className="truncate">{label}</span>
        </div>
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-faint)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--ink)]" />
      </div>

      <div className="relative aspect-video overflow-hidden bg-[var(--bg-sunken)]">
        {displayImage ? (
          <img
            src={displayImage}
            alt={displayTitle}
            referrerPolicy="no-referrer"
            loading="lazy"
            className={`h-full w-full transition-transform duration-300 ${
              isIconOrFallback ? 'object-contain p-6' : 'object-cover group-hover:scale-105'
            }`}
            onError={() => {
              if (!imgFailed) {
                setImgFailed(true);
              }
            }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-[var(--ink-faint)]">
            <Globe className="h-10 w-10" />
          </div>
        )}
      </div>

      <div className="border-t border-line px-3.5 py-3">
        <h3 className="font-display line-clamp-1 text-sm font-bold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
          {displayTitle}
        </h3>
      </div>
    </a>
  );
}
