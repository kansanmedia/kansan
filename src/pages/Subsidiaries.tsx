import { useState, useEffect } from 'react';
import { OGCard } from '../components/OGCard';

export function Subsidiaries() {
  const [subsidiaries, setSubsidiaries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/subsidiaries')
      .then((res) => res.json())
      .then((data) => {
        setSubsidiaries(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 py-16 dark:bg-[#090d16] sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Group Ecosystem
          </p>
          <h1 className="font-display mb-4 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            Our Subsidiaries
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            The diverse companies that make up the Kansan Group ecosystem.
          </p>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading subsidiaries...</div>
        ) : subsidiaries.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-6">
            {subsidiaries.map((sub: any) => (
              <div key={sub.id} className="flex-shrink-0">
                {sub.website_url ? (
                  <OGCard
                    url={sub.website_url}
                    label={sub.name}
                    fallbackDescription={sub.description}
                    fallbackImage={sub.logo}
                  />
                ) : (
                  <div className="corporate-card flex h-full w-72 flex-col items-center rounded-xl p-6 text-center sm:w-80">
                    {sub.logo ? (
                      <img
                        src={sub.logo}
                        alt={sub.name}
                        className="mb-4 h-16 object-contain"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                    ) : (
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-lg bg-blue-50 text-xl font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                        {sub.name.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                    <h3 className="font-display mb-2 text-lg font-bold text-slate-900 dark:text-white">{sub.name}</h3>
                    <p className="line-clamp-3 text-sm text-slate-600 dark:text-slate-400">{sub.description}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-xl py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            No subsidiaries listed yet.
          </div>
        )}
      </div>
    </div>
  );
}
