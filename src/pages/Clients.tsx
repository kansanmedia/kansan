import { useState, useEffect } from 'react';
import { motion } from 'motion/react';

export function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/clients')
      .then((res) => res.json())
      .then((data) => {
        setClients(data);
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
            04 // Partnerships
          </p>
          <h1 className="font-display mb-4 text-3xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Our Clients
          </h1>
          <p className="mx-auto max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
            Trusted by industry leaders worldwide.
          </p>
        </motion.div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading clients...</div>
        ) : clients.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {clients.map((client: any) => (
              <div key={client.id} className="corporate-card flex h-full flex-col items-center rounded-sm p-6 text-center">
                {client.logo ? (
                  <img
                    src={client.logo}
                    alt={client.name}
                    className="mx-auto mb-4 h-16 object-contain"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                ) : (
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-xs border border-line bg-[var(--bg)] text-xl font-bold text-[var(--accent)]">
                    {client.name.charAt(0)}
                  </div>
                )}
                <h3 className="font-display mb-2 text-lg font-bold text-[var(--ink)]">{client.name}</h3>
                {client.testimonial && (
                  <p className="line-clamp-3 text-sm italic text-[var(--ink-muted)]">
                    "{client.testimonial}"
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-sm py-16 text-center text-sm text-[var(--ink-muted)]">
            Client list is currently empty.
          </div>
        )}
      </div>
    </div>
  );
}
