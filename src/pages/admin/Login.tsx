import React, { useState } from 'react';
import { useAuth } from '@/src/context/AuthContext';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { fetchJson } from '../../lib/api';
import { ThemeToggle } from '../../components/ThemeToggle';
import type { LoginResponse } from '../../types/admin';

export function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  if (isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const data = await fetchJson<LoginResponse>(
        '/api/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        },
        'Login failed'
      );
      login(data.token, data.user);
      navigate('/admin');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-[var(--bg)] px-4 py-12 sm:px-6 lg:px-8">
      <div className="absolute left-4 top-4 sm:left-6 sm:top-6">
        <Link
          to="/"
          className="font-mono-tech btn-outline-tech inline-flex items-center gap-1.5 rounded-xs px-3 py-2 text-[11px] font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to site
        </Link>
      </div>
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle className="rounded-xs border-line bg-transparent" />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xs bg-[var(--invert-bg)] text-[var(--invert-fg)]">
            <Lock className="h-5 w-5" />
          </div>
        </div>
        <h2 className="font-display mt-5 text-center text-2xl font-extrabold tracking-tight text-[var(--ink)] sm:text-3xl">
          Admin Portal
        </h2>
        <p className="mt-2 text-center text-sm text-[var(--ink-muted)]">
          Sign in to manage Kansan Group website
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="corporate-surface rounded-sm px-6 py-8 sm:px-10">
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <div className="rounded-xs border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
                {error}
              </div>
            )}

            <div>
              <label className="font-mono-tech mb-2 block text-[10px] font-semibold text-[var(--ink-muted)]">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="block w-full rounded-xs border border-line bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-mono-tech mb-2 block text-[10px] font-semibold text-[var(--ink-muted)]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full rounded-xs border border-line bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="font-mono-tech btn-invert flex w-full justify-center rounded-xs px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
            >
              {isLoading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
