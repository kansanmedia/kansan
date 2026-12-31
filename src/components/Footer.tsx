import { Link } from 'react-router-dom';
import { Building2, Mail, Phone, MapPin, ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSettings } from '../hooks/useSettings';
import { fetchJson } from '../lib/api';
import type { NavigationItem, Subsidiary } from '../types/admin';

export function Footer() {
  const { settings, loading: settingsLoading } = useSettings();
  const [navItems, setNavItems] = useState<NavigationItem[]>([]);
  const [subsidiaries, setSubsidiaries] = useState<Subsidiary[]>([]);
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);

  const hasSettingValue = (key: string) => Boolean(settings && Object.prototype.hasOwnProperty.call(settings, key));
  const getSettingValue = (key: string, fallback: string) => {
    if (!hasSettingValue(key)) {
      return fallback;
    }

    return settings![key];
  };

  useEffect(() => {
    setLogoLoadFailed(false);
  }, [settings?.site_logo]);

  useEffect(() => {
    fetchJson<NavigationItem[]>('/api/footer-links', {}, 'Failed to fetch footer links')
      .then((data) => setNavItems(data))
      .catch(() => {
        setNavItems([
          { label: 'About', url: '/about', is_enabled: true, display_order: 1 },
          { label: 'Services', url: '/services', is_enabled: true, display_order: 2 },
          { label: 'Portfolio', url: '/portfolio', is_enabled: true, display_order: 3 },
          { label: 'Contact', url: '/contact', is_enabled: true, display_order: 4 },
        ]);
      });

    fetchJson<Subsidiary[]>('/api/subsidiaries', {}, 'Failed to fetch subsidiaries')
      .then((data) => setSubsidiaries(data.slice(0, 3)))
      .catch(() => setSubsidiaries([]));
  }, []);

  const footerDescription = getSettingValue('footer_description', '');
  const defaultQuickLinkUrls = ['/about', '/services', '/portfolio', '/contact'];
  const configuredQuickLinkUrls = (() => {
    if (!hasSettingValue('footer_quick_links')) {
      return defaultQuickLinkUrls;
    }

    try {
      const parsed = JSON.parse(settings?.footer_quick_links ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  })();
  const footerQuickLinks = (() => {
    const sourceItems =
      navItems.length > 0
        ? navItems
        : [
            { label: 'About', url: '/about', is_enabled: true, display_order: 1 },
            { label: 'Services', url: '/services', is_enabled: true, display_order: 2 },
            { label: 'Portfolio', url: '/portfolio', is_enabled: true, display_order: 3 },
            { label: 'Contact', url: '/contact', is_enabled: true, display_order: 4 },
          ];
    return configuredQuickLinkUrls
      .map((url) => sourceItems.find((item) => item.url === url))
      .filter((item): item is NavigationItem => Boolean(item));
  })();

  const quickLinksTitle = getSettingValue('footer_quick_links_title', 'Quick Links');
  const subsidiariesTitle = getSettingValue('footer_subsidiaries_title', 'Subsidiaries');
  const contactTitle = getSettingValue('footer_contact_title', 'Contact Us');
  const footerAddress = getSettingValue('footer_address', '');
  const footerPhone = getSettingValue('footer_phone', '');
  const footerEmail = getSettingValue('footer_email', '');
  const footerAdminLabel = getSettingValue('footer_admin_label', 'Admin Portal');
  const siteTitle = getSettingValue('site_title', 'Kansan Group');
  const logoUrl = settings?.site_logo;
  const showLogo = Boolean(logoUrl) && !logoLoadFailed;
  const phoneHref = footerPhone ? `tel:${footerPhone.replace(/[^\d+]/g, '')}` : '';
  const emailHref = footerEmail ? `mailto:${footerEmail}` : '';

  return (
    <footer className="border-t border-line bg-[var(--bg)] text-[var(--ink-muted)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 border-b border-line pb-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:pr-6">
            <div className="group mb-4 flex items-center gap-2.5">
              {showLogo ? (
                <img
                  src={logoUrl}
                  alt={siteTitle}
                  className="brand-logo-cosmic h-8 w-auto object-contain"
                  onError={() => setLogoLoadFailed(true)}
                />
              ) : settingsLoading ? (
                <div className="h-8 w-24 animate-pulse rounded bg-[var(--line)]" />
              ) : (
                <>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xs bg-[var(--invert-bg)] text-[var(--invert-fg)]">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <span className="font-display text-base font-extrabold uppercase tracking-tight text-[var(--ink)]">
                    {siteTitle}
                  </span>
                </>
              )}
            </div>
            {footerDescription && (
              <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                {footerDescription}
              </p>
            )}
          </div>

          <div>
            <h3 className="font-mono-tech mb-4 text-[11px] font-semibold text-[var(--ink)]">
              {quickLinksTitle}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {footerQuickLinks.length > 0 ? (
                footerQuickLinks.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.url}
                      className="inline-flex items-center gap-1.5 text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))
              ) : (
                <li>No quick links configured.</li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="font-mono-tech mb-4 text-[11px] font-semibold text-[var(--ink)]">
              {subsidiariesTitle}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {subsidiaries.length > 0 ? (
                subsidiaries.map((item) => (
                  <li key={item.id}>
                    {item.website_url ? (
                      <a
                        href={item.website_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
                      >
                        {item.name}
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                      </a>
                    ) : (
                      <Link
                        to="/subsidiaries"
                        className="inline-flex items-center gap-1.5 text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
                      >
                        {item.name}
                      </Link>
                    )}
                  </li>
                ))
              ) : (
                <li>
                  <Link
                    to="/subsidiaries"
                    className="inline-flex items-center gap-1.5 text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
                  >
                    View Subsidiaries
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="font-mono-tech mb-4 text-[11px] font-semibold text-[var(--ink)]">
              {contactTitle}
            </h3>
            <ul className="space-y-3 text-sm">
              {footerAddress && (
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span className="whitespace-pre-line">{footerAddress}</span>
                </li>
              )}
              {footerPhone && (
                <li className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <a href={phoneHref} className="transition-colors hover:text-[var(--accent)]">
                    {footerPhone}
                  </a>
                </li>
              )}
              {footerEmail && (
                <li className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <a href={emailHref} className="transition-colors hover:text-[var(--accent)]">
                    {footerEmail}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-xs sm:flex-row">
          <p className="font-mono-tech text-[11px] text-[var(--ink-faint)]">
            {getSettingValue('footer_copyright', `© ${new Date().getFullYear()} Kansan Group. All rights reserved.`)}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/privacy-policy"
              className="font-mono-tech text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms-and-conditions"
              className="font-mono-tech text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
            >
              Terms
            </Link>
            <Link
              to="/disclaimer"
              className="font-mono-tech text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
            >
              Disclaimer
            </Link>
            <Link
              to="/admin/login"
              className="font-mono-tech text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
            >
              {footerAdminLabel}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
