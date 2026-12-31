import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Building2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '@/src/lib/utils';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../hooks/useSettings';
import { fetchJson } from '../lib/api';
import { ThemeToggle } from './ThemeToggle';
import type { NavigationItem } from '../types/admin';

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { settings, loading: settingsLoading } = useSettings();
  const [navItems, setNavItems] = useState<NavigationItem[]>([]);

  const getSettingValue = (key: string, fallback: string) => {
    if (!settings || !Object.prototype.hasOwnProperty.call(settings, key)) {
      return fallback;
    }

    return settings[key];
  };

  useEffect(() => {
    setLogoLoadFailed(false);
  }, [settings?.site_logo]);

  useEffect(() => {
    fetchJson<NavigationItem[]>('/api/navigation', {}, 'Failed to fetch navigation')
      .then((data) => {
        if (data && data.length > 0) {
          setNavItems(data);
        } else {
          setNavItems([
            { label: 'Home', url: '/', is_enabled: true, display_order: 1 },
            { label: 'About', url: '/about', is_enabled: true, display_order: 2 },
            { label: 'Services', url: '/services', is_enabled: true, display_order: 3 },
            { label: 'Portfolio', url: '/portfolio', is_enabled: true, display_order: 4 },
            { label: 'Clients', url: '/clients', is_enabled: true, display_order: 5 },
            { label: 'Subsidiaries', url: '/subsidiaries', is_enabled: true, display_order: 6 },
            { label: 'Blog', url: '/blog', is_enabled: true, display_order: 7 },
            { label: 'Career', url: '/career', is_enabled: true, display_order: 8 },
            { label: 'Contact', url: '/contact', is_enabled: true, display_order: 9 },
          ]);
        }
      })
      .catch(() => {
        setNavItems([
          { label: 'Home', url: '/', is_enabled: true, display_order: 1 },
          { label: 'About', url: '/about', is_enabled: true, display_order: 2 },
          { label: 'Services', url: '/services', is_enabled: true, display_order: 3 },
          { label: 'Portfolio', url: '/portfolio', is_enabled: true, display_order: 4 },
          { label: 'Contact', url: '/contact', is_enabled: true, display_order: 5 },
        ]);
      });
  }, []);

  const siteTitle = getSettingValue('site_title', 'Kansan Group');
  const logoUrl = settings?.site_logo;
  const showLogo = Boolean(logoUrl) && !logoLoadFailed;

  return (
    <header className="premium-panel sticky top-0 z-50 border-b border-line">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            {showLogo ? (
              <img
                src={logoUrl}
                alt={siteTitle}
                className="h-8 w-auto object-contain"
                onError={() => setLogoLoadFailed(true)}
              />
            ) : settingsLoading ? (
              <div className="h-8 w-24 animate-pulse rounded bg-[var(--line)]" />
            ) : (
              <>
                <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-[var(--invert-bg)] text-[var(--invert-fg)]">
                  <Building2 className="h-4 w-4" />
                </div>
                <span className="font-display text-base font-extrabold uppercase tracking-tight text-[var(--ink)]">
                  {siteTitle}
                </span>
              </>
            )}
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active = location.pathname === item.url;
              return (
                <Link
                  key={item.label}
                  to={item.url}
                  className={cn(
                    'font-mono-tech rounded-xs px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--line)] hover:text-[var(--ink)]'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <ThemeToggle className="rounded-xs border-line bg-transparent" />
            {isAuthenticated ? (
              <Link
                to="/admin"
                className="font-mono-tech btn-invert rounded-xs px-3.5 py-2 text-[11px] font-semibold"
              >
                Admin Panel
              </Link>
            ) : (
              <Link
                to="/contact"
                className="font-mono-tech btn-invert rounded-xs px-3.5 py-2 text-[11px] font-semibold"
              >
                Get Started
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle className="rounded-xs border-line bg-transparent" />
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xs border border-line text-[var(--ink)] transition-colors hover:bg-[var(--line)]"
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-line bg-[var(--bg-raised)] px-4 py-4 lg:hidden">
          <div className="space-y-1">
            {navItems.map((item) => {
              const active = location.pathname === item.url;
              return (
                <Link
                  key={item.label}
                  to={item.url}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    'font-mono-tech block rounded-xs px-3 py-2.5 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)]'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--line)] hover:text-[var(--ink)]'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to={isAuthenticated ? '/admin' : '/contact'}
              onClick={() => setIsOpen(false)}
              className="font-mono-tech btn-invert mt-3 block rounded-xs px-3 py-2.5 text-center text-xs font-semibold"
            >
              {isAuthenticated ? 'Admin Panel' : 'Get Started'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
