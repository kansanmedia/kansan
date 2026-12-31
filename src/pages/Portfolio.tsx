import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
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
    <div className="min-h-screen bg-[var(--bg)] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-14 border-b border-line pb-10 text-center"
        >
          <p className="font-mono-tech mb-3 text-[11px] font-medium text-[var(--accent)]">
            02 // Selected Work
          </p>
          <h1 className="font-display mb-4 text-3xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Our Portfolio
          </h1>
          <p className="mx-auto max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
            Showcasing our successful projects and strategic investments.
          </p>
        </motion.div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading portfolio...</div>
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
                  <div className="corporate-card flex h-full w-72 flex-col overflow-hidden rounded-sm sm:w-80">
                    {item.image && (
                      <img src={item.image} alt={item.title} className="h-44 w-full border-b border-line object-cover" loading="lazy" />
                    )}
                    <div className="flex flex-grow flex-col p-5">
                      <h3 className="font-display mb-2 text-lg font-bold text-[var(--ink)]">
                        {item.title}
                      </h3>
                      <p className="line-clamp-3 text-sm text-[var(--ink-muted)]">{item.description}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-sm py-16 text-center text-sm text-[var(--ink-muted)]">
            Portfolio is currently empty.
          </div>
        )}
      </div>
    </div>
  );
}
