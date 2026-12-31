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
      <div className="flex min-h-[60vh] items-center justify-center bg-[var(--bg)] text-sm text-[var(--ink-muted)]">
        Loading page...
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="min-h-[60vh] bg-[var(--bg)] px-4 py-24">
        <div className="corporate-surface mx-auto max-w-2xl rounded-sm p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
            Page not available
          </h1>
          <p className="mt-3 text-sm text-[var(--ink-muted)]">
            {error || 'This page could not be loaded.'}
          </p>
          <Link
            to="/"
            className="font-mono-tech btn-invert mt-8 inline-flex items-center gap-2 rounded-xs px-5 py-2.5 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] py-10 md:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <Link
          to="/"
          className="font-mono-tech btn-outline-tech mb-8 inline-flex items-center gap-2 rounded-xs px-4 py-2 text-xs font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>

        <div className="corporate-surface overflow-hidden rounded-sm">
          {page.image && (
            <img
              src={page.image}
              alt={page.title}
              className="h-[260px] w-full border-b border-line object-cover md:h-[400px]"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          )}

          <div className="px-6 py-10 md:px-12 md:py-14">
            <div className="max-w-4xl">
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl md:text-5xl">
                {page.title}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
                {page.meta_description || page.excerpt || 'Explore more from Kansan Group.'}
              </p>
            </div>

            <div className="mt-10 flex items-center gap-4">
              <div className="h-px flex-1 bg-[var(--line)]" />
              <span className="font-mono-tech text-[10px] font-semibold text-[var(--ink-faint)]">
                Page Content
              </span>
              <div className="h-px flex-1 bg-[var(--line)]" />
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
