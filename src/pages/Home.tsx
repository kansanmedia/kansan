import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Users, Globe, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import { ArtCraftEntityCard } from '../components/ArtCraftEntityCard';
import { OrbitalHeroBackdrop } from '../components/OrbitalHeroBackdrop';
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

  const heroTitle = getSettingValue('hero_title', 'Kansan Group');
  const heroDescription = getSettingValue('hero_description', '');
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

  const renderSectionHeading = (title: string, description: string) => (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="mb-12 text-center"
    >
      <h2 className="font-display mb-3 text-2xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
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
          data-ruler-label={matchedCollection?.collection.section_title || section.title}
          className="border-b border-line bg-[var(--bg)] py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {renderSectionHeading(
              matchedCollection?.collection.section_title || section.title,
              matchedCollection?.collection.section_description || 'Custom collection content managed from the admin panel.'
            )}

            {!dbError && (
              collectionsLoading ? (
                <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading section...</div>
              ) : matchedCollection && matchedCollection.items.length > 0 ? (
                <div className="grid grid-cols-1 border-t border-l border-line sm:grid-cols-2 lg:grid-cols-4">
                  {matchedCollection.items.map((item, idx) => (
                    <ArtCraftEntityCard
                      key={item.id}
                      index={idx}
                      category={matchedCollection.collection.item_label_singular || 'ITEM'}
                      subtitle={item.subtitle || undefined}
                      title={item.title}
                      description={item.description || undefined}
                      image={item.image || undefined}
                      websiteUrl={item.link_url || undefined}
                      ctaLabel={`EXPLORE ${item.title.toUpperCase()}`}
                    />
                  ))}
                </div>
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

                {heroDescription && (
                  <p className="mx-auto mb-10 max-w-2xl text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
                    {heroDescription}
                  </p>
                )}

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
            data-ruler-label={section.title}
            className="border-b border-line bg-[var(--bg-raised)]"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-2 divide-x divide-y divide-[var(--line)] border-x border-line md:grid-cols-4 md:divide-y-0">
                {stats.map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.3 }}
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
            data-ruler-label={section.title}
            className="border-b border-line bg-[var(--bg)] py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(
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
                <div className="grid grid-cols-1 border-t border-l border-line sm:grid-cols-2 lg:grid-cols-4">
                  {services.map((service: any, idx: number) => {
                    const priceTag =
                      service.price_type && service.price_type !== 'Contact Us'
                        ? `${service.price_currency} ${service.price_amount}${
                            service.price_type === 'Monthly'
                              ? ' / MO'
                              : service.price_type === 'Yearly'
                                ? ' / YR'
                                : ''
                          }`
                        : 'CUSTOM QUOTE';
                    return (
                      <ArtCraftEntityCard
                        key={service.id}
                        index={idx}
                        category="SERVICE"
                        title={service.title}
                        description={service.description}
                        image={service.image}
                        internalTo={`/contact?subject=${encodeURIComponent('Inquiry: ' + service.title)}`}
                        tags={[priceTag, 'ENTERPRISE']}
                        ctaLabel="INQUIRE NOW"
                      />
                    );
                  })}
                </div>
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
            data-ruler-label={section.title}
            className="border-b border-line bg-[var(--bg-raised)] py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(
                section.title,
                'A glimpse into our successful projects and partnerships.'
              )}

              {!dbError && (
                portfoliosLoading ? (
                  <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading portfolio...</div>
                ) : portfolios.length > 0 ? (
                  <div className="grid grid-cols-1 border-t border-l border-line sm:grid-cols-2 lg:grid-cols-4">
                    {portfolios.map((portfolio: any, idx: number) => (
                      <ArtCraftEntityCard
                        key={portfolio.id}
                        index={idx}
                        category="PORTFOLIO"
                        subtitle={portfolio.client_name || undefined}
                        title={portfolio.title}
                        description={portfolio.description}
                        image={portfolio.image}
                        websiteUrl={portfolio.website_url}
                        internalTo={!portfolio.website_url ? `/portfolio#${portfolio.slug}` : undefined}
                        tags={['CASE STUDY']}
                      />
                    ))}
                  </div>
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
            data-ruler-label={section.title}
            className="border-b border-line bg-[var(--bg)] py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(
                section.title,
                'The diverse companies that make up the Kansan Group.'
              )}

              {!dbError && (
                subsidiariesLoading ? (
                  <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading subsidiaries...</div>
                ) : subsidiaries.length > 0 ? (
                  <div className="grid grid-cols-1 border-t border-l border-line sm:grid-cols-2 lg:grid-cols-4">
                    {subsidiaries.map((sub: any, idx: number) => (
                      <ArtCraftEntityCard
                        key={sub.id}
                        index={idx}
                        category="SUBSIDIARY"
                        title={sub.name}
                        description={sub.description}
                        logo={sub.logo}
                        websiteUrl={sub.website_url}
                        internalTo={!sub.website_url ? '/subsidiaries' : undefined}
                        tags={['KANSAN GROUP', 'ACTIVE']}
                      />
                    ))}
                  </div>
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
            data-ruler-label={section.title}
            className="border-b border-line bg-[var(--bg-raised)] py-20"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {renderSectionHeading(
                section.title,
                'Trusted by industry leaders worldwide.'
              )}

              {!dbError && (
                clientsLoading ? (
                  <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading clients...</div>
                ) : clients.length > 0 ? (
                  <div className="grid grid-cols-1 border-t border-l border-line sm:grid-cols-2 lg:grid-cols-4">
                    {clients.map((client: any, idx: number) => (
                      <ArtCraftEntityCard
                        key={client.id}
                        index={idx}
                        category="CLIENT PARTNER"
                        title={client.name}
                        description={client.testimonial ? `"${client.testimonial}"` : undefined}
                        logo={client.logo}
                        websiteUrl={client.website_url}
                        internalTo={!client.website_url ? '/clients' : undefined}
                        tags={['PARTNER']}
                      />
                    ))}
                  </div>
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
        <>{enabledSections.map((section) => renderSection(section))}</>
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
