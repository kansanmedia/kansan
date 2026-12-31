import { Link, useLocation } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '@/src/lib/utils';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../hooks/useSettings';
import { fetchJson } from '../lib/api';
import type { NavigationItem } from '../types/admin';

export function Navbar() {
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { settings, loading: settingsLoading } = useSettings();
  const [navItems, setNavItems] = useState<NavigationItem[]>([]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
  const isHome = location.pathname === '/';

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled && !isHome
          ? 'border-b border-line bg-[var(--bg)]/80 backdrop-blur-md'
          : 'border-b border-transparent bg-transparent'
      )}
    >
      <div className="mx-auto max-w-7xl px-1.5 sm:px-4 lg:px-8">
        <div className={`flex h-12 sm:h-16 items-center gap-1 sm:gap-3 ${isHome ? 'justify-center' : 'justify-between'}`}>
          {!isHome && (
            <Link to="/" className="group relative hidden shrink-0 items-center gap-2 sm:flex">
              {showLogo ? (
                <img
                  src={logoUrl}
                  alt={siteTitle}
                  className="brand-logo-cosmic h-7 w-auto object-contain sm:h-8"
                  onError={() => setLogoLoadFailed(true)}
                />
              ) : settingsLoading ? (
                <div className="h-7 w-20 animate-pulse rounded bg-[var(--line)]" />
              ) : (
                <>
                  <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-[var(--invert-bg)] text-[var(--invert-fg)] sm:h-8 sm:w-8">
                    <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </div>
                  <span className="font-display text-xs font-extrabold uppercase tracking-tight text-[var(--ink)] sm:text-base">
                    {siteTitle}
                  </span>
                </>
              )}
            </Link>
          )}

          <nav className="flex min-w-0 flex-1 items-center justify-center gap-[2px] sm:flex-none sm:gap-1.5">
            {navItems.map((item) => {
              const active = location.pathname === item.url;
              return (
                <Link
                  key={item.label}
                  to={item.url}
                  className={cn(
                    'whitespace-nowrap rounded-full font-mono uppercase px-[4px] py-1 text-[8px] font-medium tracking-[-0.02em] transition-all sm:px-2.5 sm:py-1 sm:text-[10.5px] sm:tracking-[0.08em] lg:px-3 lg:text-[11px] lg:tracking-[0.12em]',
                    active
                      ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] shadow-[0_0_16px_rgba(96,165,250,0.42)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)] dark:hover:text-cyan-200 dark:hover:drop-shadow-[0_0_8px_rgba(56,189,248,0.65)]'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {isAuthenticated && (
            <div className="hidden shrink-0 items-center lg:flex">
              <Link
                to="/admin"
                className="font-mono-tech btn-invert rounded-full px-3 py-1.5 text-[10px] font-semibold"
              >
                Admin Panel
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
