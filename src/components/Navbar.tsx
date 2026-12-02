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
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#090d16]/85">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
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
                <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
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
                    'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <ThemeToggle />
            {isAuthenticated && (
              <Link
                to="/admin"
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Admin Panel
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-[#090d16] lg:hidden">
          <div className="space-y-1">
            {navItems.map((item) => {
              const active = location.pathname === item.url;
              return (
                <Link
                  key={item.label}
                  to={item.url}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    'block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {isAuthenticated && (
              <Link
                to="/admin"
                onClick={() => setIsOpen(false)}
                className="mt-2 block rounded-lg bg-slate-900 px-3 py-2.5 text-center text-sm font-semibold text-white dark:bg-blue-600"
              >
                Admin Panel
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
