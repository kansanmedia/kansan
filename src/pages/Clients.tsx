import { useState, useEffect } from 'react';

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
    <div className="min-h-screen bg-slate-50 py-16 dark:bg-[#090d16] sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Partnerships
          </p>
          <h1 className="font-display mb-4 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            Our Clients
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            Trusted by industry leaders worldwide.
          </p>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading clients...</div>
        ) : clients.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {clients.map((client: any) => (
              <div key={client.id} className="corporate-card flex h-full flex-col items-center rounded-xl p-6 text-center">
                {client.logo ? (
                  <img
                    src={client.logo}
                    alt={client.name}
                    className="mx-auto mb-4 h-16 object-contain"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                ) : (
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-xl font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                    {client.name.charAt(0)}
                  </div>
                )}
                <h3 className="font-display mb-2 text-lg font-bold text-slate-900 dark:text-white">{client.name}</h3>
                {client.testimonial && (
                  <p className="line-clamp-3 text-sm italic text-slate-600 dark:text-slate-400">
                    "{client.testimonial}"
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-xl py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            Client list is currently empty.
          </div>
        )}
      </div>
    </div>
  );
}
