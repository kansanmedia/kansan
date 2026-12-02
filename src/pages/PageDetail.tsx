import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { fetchJson } from '../lib/api';
import type { Page } from '../types/admin';

export function PageDetail() {
  const { slug } = useParams();
  const [page, setPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) {
      setError('Page not found');
      setLoading(false);
      return;
    }

    fetchJson<Page>(`/api/pages/${slug}`, {}, 'Failed to fetch page')
      .then((data) => {
        setPage(data);
        document.title = data.meta_title || `${data.title} | Kansan Group`;
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to fetch page'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-[#090d16] dark:text-slate-400">
        Loading page...
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="min-h-[60vh] bg-slate-50 px-4 py-24 dark:bg-[#090d16]">
        <div className="corporate-surface mx-auto max-w-2xl rounded-2xl p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Page not available
          </h1>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            {error || 'This page could not be loaded.'}
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 dark:bg-[#090d16] md:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500/40 dark:hover:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        <div className="corporate-surface overflow-hidden rounded-2xl">
          {page.image && (
            <img
              src={page.image}
              alt={page.title}
              className="h-[260px] w-full object-cover md:h-[400px]"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          )}

          <div className="px-6 py-10 md:px-12 md:py-14">
            <div className="max-w-4xl">
              <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl md:text-5xl">
                {page.title}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
                {page.meta_description || page.excerpt || 'Explore more from Kansan Group.'}
              </p>
            </div>

            <div className="mt-10 flex items-center gap-4">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                Page Content
              </span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            <article
              className="blog-prose mt-8 text-base leading-relaxed sm:text-[17px]"
              dangerouslySetInnerHTML={{ __html: page.content || '<p>No content available.</p>' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
