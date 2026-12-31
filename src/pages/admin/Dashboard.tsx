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
        <div className="rounded-sm border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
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
            className="corporate-card flex items-center justify-between rounded-sm p-6"
          >
            <div>
              <p className="font-mono-tech text-[10px] font-semibold text-[var(--ink-faint)]">
                {stat.name}
              </p>
              <p className="font-display mt-2 text-3xl font-extrabold text-[var(--ink)]">
                {stat.value}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xs border border-line bg-[var(--bg)] text-[var(--accent)]">
              <stat.icon className="h-4 w-4" />
            </div>
          </Link>
        ))}
      </div>

      <div className="corporate-surface rounded-sm p-6">
        <h3 className="font-mono-tech mb-4 text-[11px] font-semibold text-[var(--ink)]">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {quickActions.map((action) => (
            <Link
              key={action.path}
              to={action.path}
              className="font-mono-tech btn-outline-tech flex items-center justify-between rounded-xs px-4 py-3 text-xs font-medium"
            >
              <span>{action.label}</span>
              <ArrowRight className="h-3.5 w-3.5 opacity-60" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
