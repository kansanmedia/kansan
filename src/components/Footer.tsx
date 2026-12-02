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

  const footerDescription = getSettingValue(
    'footer_description',
    'Empowering businesses through innovative solutions and strategic investments across multiple sectors.'
  );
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
  const footerAddress = getSettingValue('footer_address', '123 Corporate Blvd, Suite 500\nBusiness District, NY 10001');
  const footerPhone = getSettingValue('footer_phone', '+1 (555) 123-4567');
  const footerEmail = getSettingValue('footer_email', 'info@kansangroup.com');
  const footerAdminLabel = getSettingValue('footer_admin_label', 'Admin Portal');
  const siteTitle = getSettingValue('site_title', 'Kansan Group');
  const logoUrl = settings?.site_logo;
  const showLogo = Boolean(logoUrl) && !logoLoadFailed;
  const phoneHref = `tel:${footerPhone.replace(/[^\d+]/g, '')}`;
  const emailHref = `mailto:${footerEmail}`;

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 dark:border-slate-800/80 dark:bg-[#090d16] dark:text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 border-b border-slate-200 pb-12 dark:border-slate-800/80 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:pr-6">
            <div className="mb-4 flex items-center gap-2.5">
              {showLogo ? (
                <img
                  src={logoUrl}
                  alt={siteTitle}
                  className="h-9 w-auto object-contain"
                  onError={() => setLogoLoadFailed(true)}
                />
              ) : settingsLoading ? (
                <div className="h-9 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
              ) : (
                <>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {siteTitle}
                  </span>
                </>
              )}
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {footerDescription}
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
              {quickLinksTitle}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {footerQuickLinks.length > 0 ? (
                footerQuickLinks.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.url}
                      className="inline-flex items-center gap-1.5 text-slate-600 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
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
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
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
                        className="inline-flex items-center gap-1 text-slate-600 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                      >
                        {item.name}
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                      </a>
                    ) : (
                      <Link
                        to="/subsidiaries"
                        className="inline-flex items-center gap-1.5 text-slate-600 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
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
                    className="inline-flex items-center gap-1.5 text-slate-600 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                  >
                    View Subsidiaries
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
              {contactTitle}
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <span className="whitespace-pre-line">{footerAddress}</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <a href={phoneHref} className="transition-colors hover:text-blue-600 dark:hover:text-blue-400">
                  {footerPhone}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <a href={emailHref} className="transition-colors hover:text-blue-600 dark:hover:text-blue-400">
                  {footerEmail}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-xs sm:flex-row">
          <p className="text-slate-500 dark:text-slate-500">
            {getSettingValue('footer_copyright', `© ${new Date().getFullYear()} Kansan Group. All rights reserved.`)}
          </p>
          <Link
            to="/admin/login"
            className="font-medium text-slate-500 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
          >
            {footerAdminLabel}
          </Link>
        </div>
      </div>
    </footer>
  );
}
