import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/src/context/AuthContext';
import { Briefcase, FileText, ImageIcon, Mail, ArrowRight } from 'lucide-react';
import { adminJson } from '../../lib/api';
import type { DashboardStats } from '../../types/admin';

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    services: 0,
    portfolios: 0,
    blogs: 0,
    unreadContacts: 0,
  });
  const [error, setError] = useState('');
  const { token } = useAuth();

  useEffect(() => {
    adminJson<DashboardStats>(
      '/api/admin/stats',
      {
        headers: { Authorization: `Bearer ${token}` },
      },
      'Failed to fetch stats'
    )
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to fetch stats'));
  }, [token]);

  const statCards = [
    { name: 'Total Services', value: stats.services, icon: Briefcase, path: '/admin/services' },
    { name: 'Portfolio Items', value: stats.portfolios, icon: ImageIcon, path: '/admin/portfolio' },
    { name: 'Published Blogs', value: stats.blogs, icon: FileText, path: '/admin/blogs' },
    { name: 'Total Contacts', value: stats.unreadContacts, icon: Mail, path: '/admin/contacts' },
  ];

  const quickActions = [
    { label: 'Manage Blog Posts', path: '/admin/blogs' },
    { label: 'Manage Portfolio', path: '/admin/portfolio' },
    { label: 'View Job Applications', path: '/admin/applications' },
  ];

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error === 'Database not configured'
            ? 'Database is not configured. Please set valid MySQL credentials in your environment settings.'
            : error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Link
            key={stat.name}
            to={stat.path}
            className="corporate-card flex items-center justify-between rounded-xl p-6"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {stat.name}
              </p>
              <p className="font-display mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                {stat.value}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <stat.icon className="h-5 w-5" />
            </div>
          </Link>
        ))}
      </div>

      <div className="corporate-surface rounded-xl p-6">
        <h3 className="font-display mb-4 text-base font-bold text-slate-900 dark:text-white">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {quickActions.map((action) => (
            <Link
              key={action.path}
              to={action.path}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-white hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500/40 dark:hover:text-blue-400"
            >
              <span>{action.label}</span>
              <ArrowRight className="h-4 w-4 opacity-60" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
