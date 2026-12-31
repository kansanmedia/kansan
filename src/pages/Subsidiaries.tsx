import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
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
    <div className="min-h-screen bg-[var(--bg)] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-14 border-b border-line pb-10 text-center"
        >
          <p className="font-mono-tech mb-3 text-[11px] font-medium text-[var(--accent)]">
            03 // Ecosystem
          </p>
          <h1 className="font-display mb-4 text-3xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Our Subsidiaries
          </h1>
          <p className="mx-auto max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
            The diverse companies that make up the Kansan Group ecosystem.
          </p>
        </motion.div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading subsidiaries...</div>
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
                  <div className="corporate-card flex h-full w-72 flex-col items-center rounded-sm p-6 text-center sm:w-80">
                    {sub.logo ? (
                      <img
                        src={sub.logo}
                        alt={sub.name}
                        className="mb-4 h-16 object-contain"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                    ) : (
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-xs border border-line bg-[var(--bg)] text-xl font-bold text-[var(--accent)]">
                        {sub.name.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                    <h3 className="font-display mb-2 text-lg font-bold text-[var(--ink)]">{sub.name}</h3>
                    <p className="line-clamp-3 text-sm text-[var(--ink-muted)]">{sub.description}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-sm py-16 text-center text-sm text-[var(--ink-muted)]">
            No subsidiaries listed yet.
          </div>
        )}
      </div>
    </div>
  );
}
