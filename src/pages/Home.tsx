import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Users, Globe, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import { OGCard } from '../components/OGCard';
import { AutoScrollContainer } from '../components/AutoScrollContainer';
import { OrbitalHeroBackdrop } from '../components/OrbitalHeroBackdrop';
import { SectionRuler } from '../components/SectionRuler';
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
  const heroPrimaryLabel = getSettingValue('hero_primary_label', 'Explore Services');
  const heroPrimaryLink = getSettingValue('hero_primary_link', '/services');
  const heroSecondaryLabel = getSettingValue('hero_secondary_label', 'Contact Us');
  const heroSecondaryLink = getSettingValue('hero_secondary_link', '/contact');

  const enabledSections = sections.filter(
    (section) =>
      section.is_enabled === true ||
      section.is_enabled === 1 ||
      section.is_enabled === '1' ||
      section.is_enabled === 'true'
  );

  const rulerItems = enabledSections
    .filter((s) => s.type !== 'hero')
    .map((s) => ({
      id: `section-${s.type}-${s.id}`,
      label: s.title,
    }));

  const renderSectionHeading = (kicker: string, title: string, description: string) => (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="mb-12 text-center"
    >
      <p className="font-mono-tech mb-2.5 text-[11px] font-medium text-[var(--accent)]">
        {kicker}
      </p>
      <h2 className="font-display mb-3 text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
        {title}
      </h2>
      <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
        {description}
      </p>
    </motion.div>
  );

  const renderSection = (section: any) => {
    const sectionAnchor = `section-${section.type}-${section.id}`;

    if (String(section.type).startsWith('collection:')) {
      const collectionSlug = String(section.type).slice('collection:'.length);
      const matchedCollection = collections.find((item) => item.collection.slug === collectionSlug);

      return (
        <section
          key={section.id}
          id={sectionAnchor}
          className="border-b border-line bg-[var(--bg)] py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {renderSectionHeading(
              'Collection',
              matchedCollection?.collection.section_title || section.title,
              matchedCollection?.collection.section_description || 'Custom collection content managed from the admin panel.'
            )}

            {!dbError && (
              collectionsLoading ? (
                <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading section...</div>
              ) : matchedCollection && matchedCollection.items.length > 0 ? (
                <AutoScrollContainer speed={55}>
                  {matchedCollection.items.map((item) => (
                    <div
                      key={item.id}
                      className="corporate-card group flex w-[280px] flex-shrink-0 flex-col overflow-hidden rounded-sm text-left sm:w-[300px]"
                    >
                      {item.image && (
                        <div className="relative h-56 w-full overflow-hidden border-b border-line bg-[var(--bg-sunken)]">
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
                        <h3 className="font-display mb-1 text-lg font-bold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                          {item.title}
                        </h3>
                        {item.subtitle && (
                          <p className="font-mono-tech mb-3 text-[11px] font-medium text-[var(--accent)]">
                            {item.subtitle}
                          </p>
                        )}
                        {item.description && (
                          <p className="mb-5 line-clamp-3 flex-grow text-sm leading-relaxed text-[var(--ink-muted)]">
                            {item.description}
                          </p>
                        )}
                        {item.link_url && (
                          <div className="mt-auto border-t border-line pt-4">
                            <a
                              href={item.link_url}
                              target="_blank"
                              rel="noreferrer"
                              className="font-mono-tech inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
                            >
                              Learn more <ArrowRight className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </AutoScrollContainer>
              ) : (
                <div className="py-12 text-center text-sm text-[var(--ink-muted)]">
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
            id={sectionAnchor}
            className="relative flex min-h-[calc(100vh-56px)] items-center overflow-hidden border-b border-line bg-[var(--bg)]"
          >
            {/* ArtCraft-inspired concentric orbital radar with orbiting subsidiaries & clients */}
            <OrbitalHeroBackdrop subsidiaries={subsidiaries} clients={clients} />

            <div className="relative z-20 mx-auto w-full max-w-5xl px-4 py-20 text-center sm:px-6 lg:px-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="font-mono-tech mb-6 inline-flex items-center gap-2 rounded-xs border border-line-strong bg-[var(--bg-raised)]/85 px-3.5 py-1.5 text-[11px] font-medium text-[var(--ink-muted)] backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                  {section.title}
                </div>

                <h1 className="font-display mx-auto mb-6 max-w-4xl text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-[var(--ink)] sm:text-6xl lg:text-7xl">
                  {heroTitle}
                </h1>

                <p className="mx-auto mb-10 max-w-2xl text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
                  {heroDescription}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to={heroPrimaryLink}
                    className="font-mono-tech btn-invert inline-flex items-center gap-2 rounded-xs px-6 py-3.5 text-xs font-semibold"
                  >
                    {heroPrimaryLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to={heroSecondaryLink}
                    className="font-mono-tech btn-outline-tech inline-flex items-center rounded-xs bg-[var(--bg-raised)]/70 px-6 py-3.5 text-xs font-semibold backdrop-blur-sm"
                  >
                    {heroSecondaryLabel}
                  </Link>
                </div>

                <div className="font-mono-tech mt-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] text-[var(--ink-faint)]">
                  <span>ENTERPRISE SOLUTIONS</span>
                  <span>·</span>
                  <span>GLOBAL OPERATIONS</span>
                  <span>·</span>
                  <span>STRATEGIC GROWTH</span>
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
            id={sectionAnchor}
            className="border-b border-line bg-[var(--bg-raised)]"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-2 divide-x divide-y divide-[var(--line)] border-x border-line md:grid-cols-4 md:divide-y-0">
                {stats.map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.4, delay: i * 0.06 }}
                    className="flex flex-col items-center px-5 py-9 text-center transition-colors hover:bg-[var(--bg)]"
                  >
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xs border border-line bg-[var(--bg)] text-[var(--accent)]">
                      <stat.icon className="h-4 w-4" />
                    </div>
                    <CountUpStat value={stat.value} />
                    <div className="font-mono-tech text-[10px] font-medium text-[var(--ink-muted)]">
                      {stat.label}
                    </div>
                  </motion.div>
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
            id={sectionAnchor}
            className="border-b border-line bg-[var(--bg)] py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(
                '01 // Capabilities',
                section.title,
                'Delivering excellence across multiple industries through our specialized divisions.'
              )}

              {dbError ? (
                <div className="mx-auto max-w-2xl rounded-sm border border-red-300 bg-red-50 p-6 text-center text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                  <h3 className="mb-2 text-lg font-bold">Database Connection Failed</h3>
                  <p className="overflow-x-auto rounded bg-red-100 p-3 text-left font-mono text-xs dark:bg-red-950/60">
                    {dbError}
                  </p>
                </div>
              ) : servicesLoading ? (
                <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading services...</div>
              ) : services.length > 0 ? (
                <AutoScrollContainer speed={60}>
                  {services.map((service: any) => (
                    <Link
                      key={service.id}
                      to={`/contact?subject=${encodeURIComponent('Inquiry: ' + service.title)}`}
                      className="corporate-card group flex w-[280px] flex-shrink-0 flex-col overflow-hidden rounded-sm text-left sm:w-[320px]"
                    >
                      {service.image && (
                        <div className="relative h-44 w-full overflow-hidden border-b border-line bg-[var(--bg-sunken)]">
                          <img
                            src={service.image}
                            alt={service.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      )}

                      <div className="flex flex-grow flex-col p-6">
                        <h3 className="font-display mb-2 text-lg font-bold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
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
                </AutoScrollContainer>
              ) : (
                <div className="py-12 text-center text-sm text-[var(--ink-muted)]">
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
            id={sectionAnchor}
            className="border-b border-line bg-[var(--bg-raised)] py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(
                '02 // Selected Work',
                section.title,
                'A glimpse into our successful projects and partnerships.'
              )}

              {!dbError && (
                portfoliosLoading ? (
                  <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading portfolio...</div>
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
                          <div className="corporate-card h-full overflow-hidden rounded-sm">
                            {portfolio.image && (
                              <img src={portfolio.image} alt={portfolio.title} className="h-36 w-full border-b border-line object-cover" />
                            )}
                            <div className="p-5">
                              <h3 className="font-display mb-1.5 text-lg font-bold text-[var(--ink)]">
                                {portfolio.title}
                              </h3>
                              <p className="line-clamp-2 text-sm text-[var(--ink-muted)]">
                                {portfolio.description}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </AutoScrollContainer>
                ) : (
                  <div className="py-12 text-center text-sm text-[var(--ink-muted)]">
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
            id={sectionAnchor}
            className="border-b border-line bg-[var(--bg)] py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(
                '03 // Ecosystem',
                section.title,
                'The diverse companies that make up the Kansan Group.'
              )}

              {!dbError && (
                subsidiariesLoading ? (
                  <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading subsidiaries...</div>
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
                          <div className="corporate-card flex h-full flex-col items-center rounded-sm p-6 text-center">
                            {sub.logo && (
                              <img src={sub.logo} alt={sub.name} className="mb-5 h-14 object-contain" />
                            )}
                            <h3 className="font-display mb-2 text-lg font-bold text-[var(--ink)]">
                              {sub.name}
                            </h3>
                            <p className="line-clamp-3 text-sm text-[var(--ink-muted)]">
                              {sub.description}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </AutoScrollContainer>
                ) : (
                  <div className="py-12 text-center text-sm text-[var(--ink-muted)]">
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
            id={sectionAnchor}
            className="border-b border-line bg-[var(--bg-raised)] py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(
                '04 // Partnerships',
                section.title,
                'Trusted by industry leaders worldwide.'
              )}

              {!dbError && (
                clientsLoading ? (
                  <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading clients...</div>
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
                          <div className="corporate-card flex h-full flex-col items-center rounded-sm p-6 text-center">
                            {client.logo ? (
                              <img src={client.logo} alt={client.name} className="mb-5 h-14 object-contain" />
                            ) : (
                              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xs border border-line bg-[var(--bg)] text-lg font-bold text-[var(--accent)]">
                                {client.name.charAt(0)}
                              </div>
                            )}
                            <h3 className="font-display mb-2 text-lg font-bold text-[var(--ink)]">
                              {client.name}
                            </h3>
                            {client.testimonial && (
                              <p className="line-clamp-2 text-sm italic text-[var(--ink-muted)]">
                                "{client.testimonial}"
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </AutoScrollContainer>
                ) : (
                  <div className="py-12 text-center text-sm text-[var(--ink-muted)]">
                    No clients featured yet.
                  </div>
                )
              )}

              <div className="mt-12 text-center">
                <Link
                  to="/clients"
                  className="font-mono-tech btn-outline-tech inline-flex items-center gap-2 rounded-xs px-5 py-2.5 text-xs font-semibold"
                >
                  <span>View All Clients</span>
                  <ArrowRight className="h-3.5 w-3.5" />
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
    <div className="relative flex min-h-screen flex-col">
      {settingsLoading || sectionsLoading ? (
        <div className="mx-auto flex min-h-[calc(100vh-56px)] w-full max-w-4xl flex-col items-center justify-center gap-5 px-4 text-center sm:px-6 lg:px-8">
          <div className="h-6 w-32 animate-pulse rounded bg-[var(--line)]" />
          <div className="h-14 w-3/4 max-w-xl animate-pulse rounded bg-[var(--line)]" />
          <div className="h-6 w-2/3 max-w-lg animate-pulse rounded bg-[var(--line)]" />
          <div className="flex gap-3 pt-2">
            <div className="h-11 w-36 animate-pulse rounded bg-[var(--line)]" />
            <div className="h-11 w-32 animate-pulse rounded bg-[var(--line)]" />
          </div>
        </div>
      ) : enabledSections.length > 0 ? (
        <>
          {enabledSections.map((section) => renderSection(section))}
          <SectionRuler sections={rulerItems} />
        </>
      ) : (
        <div className="py-32 text-center text-sm text-[var(--ink-muted)]">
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
    <div className="font-display mb-1 text-2xl font-extrabold tracking-tight text-[var(--ink)] sm:text-3xl">
      {displayValue}
    </div>
  );
}
