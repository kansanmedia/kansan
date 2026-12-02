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

export function OGCard({ url, label, fallbackImage }: OGCardProps) {
  const [ogData, setOgData] = useState<OgData | null>(null);

  useEffect(() => {
    const fetchOGData = async () => {
      try {
        const data = await fetchJson<OgData>(`/api/og-data?url=${encodeURIComponent(url)}`, {}, 'Failed to fetch OG data');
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
  const displayImage = ogData?.image || fallbackImage;
  const isFallbackImage = !ogData?.image && !!fallbackImage;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="corporate-card group block w-[240px] overflow-hidden rounded-xl sm:w-[260px]"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:text-slate-300">
        <div className="flex items-center gap-2 truncate">
          <Globe className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
          <span className="truncate">{label}</span>
        </div>
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
      </div>

      <div className="relative aspect-video overflow-hidden bg-slate-100 dark:bg-slate-900">
        {displayImage ? (
          <img
            src={displayImage}
            alt={displayTitle}
            className={`h-full w-full transition-transform duration-300 ${
              isFallbackImage ? 'object-contain p-5' : 'object-cover group-hover:scale-105'
            }`}
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
              (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
            }}
          />
        ) : null}

        <div className={`absolute inset-0 flex items-center justify-center text-slate-300 dark:text-slate-700 ${displayImage ? 'hidden' : ''}`}>
          <Globe className="h-10 w-10" />
        </div>
      </div>

      <div className="px-3.5 py-3">
        <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
          {displayTitle}
        </h3>
      </div>
    </a>
  );
}
