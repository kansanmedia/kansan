import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Users, Globe, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import { OGCard } from '../components/OGCard';
import { AutoScrollContainer } from '../components/AutoScrollContainer';
import { useSettings } from '../hooks/useSettings';
import { fetchJson } from '../lib/api';
import type { HomepageCollectionPayload } from '../types/admin';

const defaultSections = [
  { id: 1, title: 'Hero', type: 'hero', is_enabled: true, display_order: 1 },
  { id: 2, title: 'Snapshot', type: 'stats', is_enabled: true, display_order: 2 },
  { id: 3, title: 'Our Core Services', type: 'services', is_enabled: true, display_order: 3 },
  { id: 4, title: 'Featured Portfolio', type: 'portfolios', is_enabled: true, display_order: 4 },
  { id: 5, title: 'Our Subsidiaries', type: 'subsidiaries', is_enabled: true, display_order: 5 },
  { id: 6, title: 'Our Clients', type: 'clients', is_enabled: true, display_order: 6 },
];

export function Home() {
  const [sections, setSections] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [portfolios, setPortfolios] = useState<any[]>([]);
  const [subsidiaries, setSubsidiaries] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [collections, setCollections] = useState<HomepageCollectionPayload[]>([]);
  const [sectionsLoading, setSectionsLoading] = useState(true);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [portfoliosLoading, setPortfoliosLoading] = useState(true);
  const [subsidiariesLoading, setSubsidiariesLoading] = useState(true);
  const [clientsLoading, setClientsLoading] = useState(true);
  const [collectionsLoading, setCollectionsLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const { settings, loading: settingsLoading } = useSettings();

  const getSettingValue = (key: string, fallback: string) => {
    if (!settings || !Object.prototype.hasOwnProperty.call(settings, key)) {
      return fallback;
    }

    return settings[key];
  };

  useEffect(() => {
    fetchJson<any>('/api/homepage-data', {}, 'Failed to aggregate homepage data')
      .then((data) => {
        setSections(data.sections.length > 0 ? data.sections : defaultSections);
        setServices(data.services);
        setPortfolios(data.portfolios);
        setSubsidiaries(data.subsidiaries);
        setClients(data.clients);
        setCollections(data.collections);
      })
      .catch((err) => {
        setDbError(err instanceof Error ? err.message : 'Database connection failed');
        setSections(defaultSections);
      })
      .finally(() => {
        setSectionsLoading(false);
        setServicesLoading(false);
        setPortfoliosLoading(false);
        setSubsidiariesLoading(false);
        setClientsLoading(false);
        setCollectionsLoading(false);
      });
  }, []);

  const heroTitle = getSettingValue('hero_title', 'Building the Future of Global Enterprise');
  const heroDescription = getSettingValue(
    'hero_description',
    'Kansan Group is a diversified holding company driving innovation and sustainable growth across technology, real estate, and logistics sectors.'
  );
  const heroImage = getSettingValue(
    'hero_image',
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2070&auto=format&fit=crop'
  );
  const heroPrimaryLabel = getSettingValue('hero_primary_label', 'Explore Services');
  const heroPrimaryLink = getSettingValue('hero_primary_link', '/services');
  const heroSecondaryLabel = getSettingValue('hero_secondary_label', 'Contact Us');
  const heroSecondaryLink = getSettingValue('hero_secondary_link', '/contact');

  const renderSectionHeading = (title: string, description: string) => (
    <div className="mb-12 text-center">
      <h2 className="font-display mb-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        {title}
      </h2>
      <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
        {description}
      </p>
    </div>
  );

  const renderSection = (section: any) => {
    if (String(section.type).startsWith('collection:')) {
      const collectionSlug = String(section.type).slice('collection:'.length);
      const matchedCollection = collections.find((item) => item.collection.slug === collectionSlug);

      return (
        <section
          key={section.id}
          className="border-b border-slate-200 bg-white py-20 dark:border-slate-800/80 dark:bg-[#090d16]"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {renderSectionHeading(
              matchedCollection?.collection.section_title || section.title,
              matchedCollection?.collection.section_description || 'Custom collection content managed from the admin panel.'
            )}

            {!dbError && (
              collectionsLoading ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading section...</div>
              ) : matchedCollection && matchedCollection.items.length > 0 ? (
                <AutoScrollContainer speed={55}>
                  {matchedCollection.items.map((item) => (
                    <div
                      key={item.id}
                      className="corporate-card group flex w-[280px] flex-shrink-0 flex-col overflow-hidden rounded-xl text-left sm:w-[300px]"
                    >
                      {item.image && (
                        <div className="relative h-56 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                      <div className="flex flex-grow flex-col p-6">
                        <h3 className="font-display mb-1 text-lg font-bold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                          {item.title}
                        </h3>
                        {item.subtitle && (
                          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                            {item.subtitle}
                          </p>
                        )}
                        {item.description && (
                          <p className="mb-5 line-clamp-3 flex-grow text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                            {item.description}
                          </p>
                        )}
                        {item.link_url && (
                          <div className="mt-auto border-t border-slate-100 pt-4 dark:border-slate-800">
                            <a
                              href={item.link_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                            >
                              Learn more <ArrowRight className="h-4 w-4" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </AutoScrollContainer>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  No items found for this section yet.
                </div>
              )
            )}
          </div>
        </section>
      );
    }

    switch (section.type) {
      case 'hero':
        return (
          <section
            key={section.id}
            className="relative flex min-h-[calc(100vh-64px)] items-center overflow-hidden bg-slate-950 text-white"
          >
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url('${heroImage}')` }}
            />
            <div className="absolute inset-0 bg-slate-950/75" />
            <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="max-w-3xl"
              >
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200 backdrop-blur-sm">
                  {section.title}
                </div>
                <h1 className="font-display mb-6 text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
                  {heroTitle}
                </h1>
                <p className="mb-10 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                  {heroDescription}
                </p>
                <div className="flex flex-wrap gap-3.5">
                  <Link
                    to={heroPrimaryLink}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
                  >
                    {heroPrimaryLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to={heroSecondaryLink}
                    className="inline-flex items-center rounded-lg border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    {heroSecondaryLabel}
                  </Link>
                </div>
              </motion.div>
            </div>
          </section>
        );

      case 'stats': {
        const stats = [
          {
            icon: Building2,
            label: getSettingValue('stats_subsidiaries_label', 'Subsidiaries'),
            value: String(subsidiaries.length),
          },
          {
            icon: Globe,
            label: getSettingValue('stats_clients_label', 'Clients'),
            value: String(clients.length),
          },
          {
            icon: Users,
            label: getSettingValue('stats_employees_label', 'Employees'),
            value: getSettingValue('stats_employees_value', '0'),
          },
          {
            icon: TrendingUp,
            label: getSettingValue('stats_experience_label', 'Years Experience'),
            value: getSettingValue('stats_experience_value', '0'),
          },
        ];

        return (
          <section
            key={section.id}
            className="border-b border-slate-200 bg-white py-16 dark:border-slate-800/80 dark:bg-[#090d16]"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
                {stats.map((stat, i) => (
                  <div
                    key={i}
                    className="corporate-surface flex flex-col items-center rounded-xl px-5 py-7 text-center"
                  >
                    <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                      <stat.icon className="h-5 w-5" />
                    </div>
                    <CountUpStat value={stat.value} />
                    <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'services':
        return (
          <section
            key={section.id}
            className="border-b border-slate-200 bg-slate-50 py-20 dark:border-slate-800/80 dark:bg-[#0c1220]"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(
                section.title,
                'Delivering excellence across multiple industries through our specialized divisions.'
              )}

              {dbError ? (
                <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                  <h3 className="mb-2 text-lg font-bold">Database Connection Failed</h3>
                  <p className="overflow-x-auto rounded bg-red-100 p-3 text-left font-mono text-xs dark:bg-red-950/60">
                    {dbError}
                  </p>
                </div>
              ) : servicesLoading ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading services...</div>
              ) : services.length > 0 ? (
                <AutoScrollContainer speed={60}>
                  {services.map((service: any) => (
                    <Link
                      key={service.id}
                      to={`/contact?subject=${encodeURIComponent('Inquiry: ' + service.title)}`}
                      className="corporate-card group flex w-[280px] flex-shrink-0 flex-col overflow-hidden rounded-xl text-left sm:w-[320px]"
                    >
                      {service.image && (
                        <div className="relative h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                          <img
                            src={service.image}
                            alt={service.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      )}

                      <div className="flex flex-grow flex-col p-6">
                        <h3 className="font-display mb-2 text-lg font-bold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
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
                </AutoScrollContainer>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  No services found. Add some from the admin panel.
                </div>
              )}
            </div>
          </section>
        );

      case 'portfolios':
        return (
          <section
            key={section.id}
            className="border-b border-slate-200 bg-white py-20 dark:border-slate-800/80 dark:bg-[#090d16]"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(section.title, 'A glimpse into our successful projects and partnerships.')}

              {!dbError && (
                portfoliosLoading ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading portfolio...</div>
                ) : portfolios.length > 0 ? (
                  <AutoScrollContainer speed={80}>
                    {portfolios.map((portfolio: any) => (
                      <div key={portfolio.id} className="w-72 flex-shrink-0 text-left">
                        {portfolio.website_url ? (
                          <OGCard
                            url={portfolio.website_url}
                            label={portfolio.title}
                            fallbackDescription={portfolio.description}
                            fallbackImage={portfolio.image}
                          />
                        ) : (
                          <div className="corporate-card h-full overflow-hidden rounded-xl">
                            {portfolio.image && (
                              <img src={portfolio.image} alt={portfolio.title} className="h-36 w-full object-cover" />
                            )}
                            <div className="p-5">
                              <h3 className="font-display mb-1.5 text-lg font-bold text-slate-900 dark:text-white">
                                {portfolio.title}
                              </h3>
                              <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                                {portfolio.description}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </AutoScrollContainer>
                ) : (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No portfolio items found. Add some from the admin panel.
                  </div>
                )
              )}
            </div>
          </section>
        );

      case 'subsidiaries':
        return (
          <section
            key={section.id}
            className="border-b border-slate-200 bg-slate-50 py-20 dark:border-slate-800/80 dark:bg-[#0c1220]"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(section.title, 'The diverse companies that make up the Kansan Group.')}

              {!dbError && (
                subsidiariesLoading ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading subsidiaries...</div>
                ) : subsidiaries.length > 0 ? (
                  <AutoScrollContainer speed={70}>
                    {subsidiaries.map((sub: any) => (
                      <div key={sub.id} className="w-72 flex-shrink-0 text-left">
                        {sub.website_url ? (
                          <OGCard
                            url={sub.website_url}
                            label={sub.name}
                            fallbackDescription={sub.description}
                            fallbackImage={sub.logo}
                          />
                        ) : (
                          <div className="corporate-card flex h-full flex-col items-center rounded-xl p-6 text-center">
                            {sub.logo && (
                              <img src={sub.logo} alt={sub.name} className="mb-5 h-14 object-contain" />
                            )}
                            <h3 className="font-display mb-2 text-lg font-bold text-slate-900 dark:text-white">
                              {sub.name}
                            </h3>
                            <p className="line-clamp-3 text-sm text-slate-600 dark:text-slate-400">
                              {sub.description}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </AutoScrollContainer>
                ) : (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No subsidiaries found. Add some from the admin panel.
                  </div>
                )
              )}
            </div>
          </section>
        );

      case 'clients':
        return (
          <section
            key={section.id}
            className="border-b border-slate-200 bg-white py-20 dark:border-slate-800/80 dark:bg-[#090d16]"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(section.title, 'Trusted by industry leaders worldwide.')}

              {!dbError && (
                clientsLoading ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading clients...</div>
                ) : clients.length > 0 ? (
                  <AutoScrollContainer speed={50}>
                    {clients.map((client: any) => (
                      <div key={client.id} className="w-72 flex-shrink-0 text-left">
                        {client.website_url ? (
                          <OGCard
                            url={client.website_url}
                            label={client.name}
                            fallbackDescription={client.testimonial}
                            fallbackImage={client.logo}
                          />
                        ) : (
                          <div className="corporate-card flex h-full flex-col items-center rounded-xl p-6 text-center">
                            {client.logo ? (
                              <img src={client.logo} alt={client.name} className="mb-5 h-14 object-contain" />
                            ) : (
                              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                                {client.name.charAt(0)}
                              </div>
                            )}
                            <h3 className="font-display mb-2 text-lg font-bold text-slate-900 dark:text-white">
                              {client.name}
                            </h3>
                            {client.testimonial && (
                              <p className="line-clamp-2 text-sm italic text-slate-600 dark:text-slate-400">
                                "{client.testimonial}"
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </AutoScrollContainer>
                ) : (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No clients featured yet.
                  </div>
                )
              )}

              <div className="mt-12 text-center">
                <Link
                  to="/clients"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500/50 dark:hover:text-blue-400"
                >
                  <span>View All Clients</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {settingsLoading || sectionsLoading ? (
        <div className="mx-auto flex min-h-[calc(100vh-64px)] w-full max-w-7xl flex-col justify-center gap-6 px-4 sm:px-6 lg:px-8">
          <div className="h-6 w-32 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-14 w-3/4 max-w-xl animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-6 w-2/3 max-w-lg animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="flex gap-3 pt-2">
            <div className="h-11 w-36 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="h-11 w-32 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ) : sections.length > 0 ? (
        sections
          .filter(
            (section) =>
              section.is_enabled === true ||
              section.is_enabled === 1 ||
              section.is_enabled === '1' ||
              section.is_enabled === 'true'
          )
          .map((section) => renderSection(section))
      ) : (
        <div className="py-32 text-center text-sm text-slate-500 dark:text-slate-400">
          Homepage content is being configured. Please check back soon.
        </div>
      )}
    </div>
  );
}

function CountUpStat({ value }: { value: string }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const match = value.match(/\d+/);
    if (!match) {
      setDisplayValue(value);
      return;
    }

    const target = Number(match[0]);
    const suffix = value.slice(match.index! + match[0].length);
    const durationMs = 900;
    const frameMs = 16;
    const steps = Math.max(1, Math.round(durationMs / frameMs));
    let currentStep = 0;

    const timer = window.setInterval(() => {
      currentStep += 1;
      const nextValue = Math.round((target * currentStep) / steps);
      setDisplayValue(`${nextValue}${suffix}`);

      if (currentStep >= steps) {
        window.clearInterval(timer);
        setDisplayValue(value);
      }
    }, frameMs);

    return () => window.clearInterval(timer);
  }, [value]);

  return (
    <div className="font-display mb-1 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
      {displayValue}
    </div>
  );
}
