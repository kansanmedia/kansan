import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

export function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/services')
      .then((res) => res.json())
      .then((data) => {
        setServices(data);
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
            01 // Capabilities
          </p>
          <h1 className="font-display mb-4 text-3xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Our Services
          </h1>
          <p className="mx-auto max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
            Comprehensive solutions tailored to meet the complex needs of modern enterprises.
          </p>
        </motion.div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="corporate-surface h-80 animate-pulse rounded-sm" />
            ))}
          </div>
        ) : services.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service: any) => (
              <Link
                key={service.id}
                to={`/contact?subject=${encodeURIComponent('Inquiry: ' + service.title)}`}
                id={service.slug}
                className="corporate-card group flex flex-col overflow-hidden rounded-sm text-left"
              >
                {service.image && (
                  <div className="relative h-48 w-full overflow-hidden border-b border-line bg-[var(--bg-sunken)]">
                    <img
                      src={service.image}
                      alt={service.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}

                <div className="flex flex-grow flex-col p-6">
                  <h3 className="font-display mb-2 text-xl font-bold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                    {service.title}
                  </h3>
                  <p className="mb-6 line-clamp-3 flex-grow text-sm leading-relaxed text-[var(--ink-muted)]">
                    {service.description}
                  </p>

                  <div className="mt-auto">
                    {service.price_type && service.price_type !== 'Contact Us' && (
                      <div className="font-mono-tech mb-4 inline-flex w-fit items-center rounded-xs border border-line bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)]">
                        {service.price_currency} {service.price_amount}
                        <span className="ml-1 font-normal opacity-80">
                          {service.price_type === 'Monthly' ? '/ mo' : service.price_type === 'Yearly' ? '/ yr' : ''}
                        </span>
                      </div>
                    )}

                    <div className="font-mono-tech flex items-center justify-between border-t border-line pt-4 text-xs font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                      <span>Contact Us</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-sm py-16 text-center text-sm text-[var(--ink-muted)]">
            No services currently available. Please check back later.
          </div>
        )}
      </div>
    </div>
  );
}
