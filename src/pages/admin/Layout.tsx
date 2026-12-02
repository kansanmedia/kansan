import { useEffect, useState } from 'react';
import { useAuth } from '@/src/context/AuthContext';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Image as ImageIcon,
  FileText,
  File,
  Layers3,
  Users,
  Building,
  GraduationCap,
  Mail,
  FileUser,
  LogOut,
  Settings as SettingsIcon,
  Menu,
  X,
  ExternalLink,
  Building2,
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { adminJson } from '../../lib/api';
import { ThemeToggle } from '../../components/ThemeToggle';
import type { ContentCollection, HomepageSection } from '../../types/admin';

export function AdminLayout() {
  const { logout, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [collections, setCollections] = useState<ContentCollection[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/admin/login');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    Promise.all([
      adminJson<HomepageSection[]>('/api/admin/homepage-sections', {}, 'Failed to fetch homepage sections'),
      adminJson<ContentCollection[]>('/api/admin/collections', {}, 'Failed to fetch collections'),
    ])
      .then(([sectionData, collectionData]) => {
        setSections(sectionData);
        setCollections(collectionData.filter((item) => item.is_enabled));
      })
      .catch(() => {
        setSections([]);
        setCollections([]);
      });
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return null;
  }

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const sectionTypes = new Set(sections.map((section) => section.type));

  const navItems = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { name: 'Services', path: '/admin/services', icon: Briefcase, visible: sectionTypes.has('services') },
    { name: 'Portfolio', path: '/admin/portfolio', icon: ImageIcon, visible: sectionTypes.has('portfolios') },
    { name: 'Blogs', path: '/admin/blogs', icon: FileText },
    { name: 'Pages', path: '/admin/pages', icon: File },
    { name: 'Collections', path: '/admin/collections', icon: Layers3 },
    { name: 'Clients', path: '/admin/clients', icon: Users, visible: sectionTypes.has('clients') },
    { name: 'Subsidiaries', path: '/admin/subsidiaries', icon: Building, visible: sectionTypes.has('subsidiaries') },
    { name: 'Careers', path: '/admin/careers', icon: GraduationCap },
    { name: 'Applications', path: '/admin/applications', icon: FileUser },
    { name: 'Contacts', path: '/admin/contacts', icon: Mail },
    { name: 'Settings', path: '/admin/settings', icon: SettingsIcon },
  ].filter((item) => item.visible !== false);

  const dynamicCollectionItems = collections.map((collection) => ({
    name: collection.name,
    path: `/admin/collections/${collection.slug}`,
    icon: Layers3,
  }));

  const allNavItems = [...navItems, ...dynamicCollectionItems];
  const pageTitle = allNavItems.find((item) => item.path === location.pathname)?.name || 'Admin Panel';

  const SidebarContent = () => (
    <>
      <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
          <Building2 className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h2 className="font-display truncate text-sm font-bold text-slate-900 dark:text-white">
            Kansan Admin
          </h2>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {user?.username || 'Administrator'}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {allNavItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-slate-200 p-3 dark:border-slate-800">
        <Link
          to="/"
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          View Website
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0f1623] lg:flex">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0f1623]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="absolute right-3 top-3.5 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#090d16]/85 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
          </div>
        </header>

        <main className="admin-shell flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
