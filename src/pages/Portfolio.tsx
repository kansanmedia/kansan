import { useState, useEffect } from 'react';
import { OGCard } from '../components/OGCard';

export function Portfolio() {
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/portfolios')
      .then((res) => res.json())
      .then((data) => {
        setPortfolios(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 py-16 dark:bg-[#090d16] sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Selected Work
          </p>
          <h1 className="font-display mb-4 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            Our Portfolio
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            Showcasing our successful projects and strategic investments.
          </p>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading portfolio...</div>
        ) : portfolios.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-6">
            {portfolios.map((item: any) => (
              <div key={item.id} className="flex-shrink-0">
                {item.website_url ? (
                  <OGCard
                    url={item.website_url}
                    label={item.title}
                    fallbackDescription={item.description}
                    fallbackImage={item.image}
                  />
                ) : (
                  <div className="corporate-card flex h-full w-72 flex-col overflow-hidden rounded-xl sm:w-80">
                    {item.image && (
                      <img src={item.image} alt={item.title} className="h-44 w-full object-cover" loading="lazy" />
                    )}
                    <div className="flex flex-grow flex-col p-5">
                      <h3 className="font-display mb-2 text-lg font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="line-clamp-3 text-sm text-slate-600 dark:text-slate-400">{item.description}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-xl py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            Portfolio is currently empty.
          </div>
        )}
      </div>
    </div>
  );
}
