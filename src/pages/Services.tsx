import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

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
    <div className="min-h-screen bg-slate-50 py-16 dark:bg-[#090d16] sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Capabilities
          </p>
          <h1 className="font-display mb-4 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            Our Services
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            Comprehensive solutions tailored to meet the complex needs of modern enterprises.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="corporate-surface h-80 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : services.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service: any) => (
              <Link
                key={service.id}
                to={`/contact?subject=${encodeURIComponent('Inquiry: ' + service.title)}`}
                id={service.slug}
                className="corporate-card group flex flex-col overflow-hidden rounded-xl text-left"
              >
                {service.image && (
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                    <img
                      src={service.image}
                      alt={service.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}

                <div className="flex flex-grow flex-col p-6">
                  <h3 className="font-display mb-2 text-xl font-bold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                    {service.title}
                  </h3>
                  <p className="mb-6 line-clamp-3 flex-grow text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {service.description}
                  </p>

                  <div className="mt-auto">
                    {service.price_type && service.price_type !== 'Contact Us' && (
                      <div className="mb-4 inline-flex w-fit items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                        {service.price_currency} {service.price_amount}
                        <span className="ml-1 font-normal opacity-80">
                          {service.price_type === 'Monthly' ? '/ mo' : service.price_type === 'Yearly' ? '/ yr' : ''}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-semibold text-blue-600 dark:border-slate-800 dark:text-blue-400">
                      <span>Contact Us</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-xl py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            No services currently available. Please check back later.
          </div>
        )}
      </div>
    </div>
  );
}
