import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock3, Copy, Facebook, Linkedin, Twitter } from 'lucide-react';
import { fetchJson } from '../lib/api';
import type { Blog } from '../types/admin';
import { WhatsAppIcon } from '../components/WhatsAppButton';

function stripHtml(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getReadingTime(content: string) {
  const words = stripHtml(content).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function BlogDetail() {
  const { slug } = useParams();
  const [blog, setBlog] = useState<Blog | null>(null);
  const [relatedBlogs, setRelatedBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) {
      setError('Blog not found');
      setLoading(false);
      return;
    }

    fetchJson<Blog>(`/api/blogs/${slug}`, {}, 'Failed to fetch blog')
      .then((data) => {
        setBlog(data);
        if (data.meta_title) {
          document.title = data.meta_title;
        } else {
          document.title = `${data.title} | Kansan Group`;
        }

        fetchJson<Blog[]>('/api/blogs', {}, 'Failed to fetch related blogs')
          .then((blogs) => {
            setRelatedBlogs(blogs.filter((item) => item.slug !== data.slug).slice(0, 3));
          })
          .catch(() => setRelatedBlogs([]));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to fetch blog'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-[#090d16] dark:text-slate-400">
        Loading article...
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="min-h-[60vh] bg-slate-50 px-4 py-24 dark:bg-[#090d16]">
        <div className="corporate-surface mx-auto max-w-2xl rounded-2xl p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Article not available
          </h1>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            {error || 'This article could not be loaded.'}
          </p>
          <Link
            to="/blog"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Blogs
          </Link>
        </div>
      </div>
    );
  }

  const readingTime = getReadingTime(blog.content || '');
  const articleUrl = typeof window !== 'undefined' ? window.location.href : '';

  const shareItems = [
    {
      label: 'Copy link',
      icon: Copy,
      onClick: async () => {
        if (!articleUrl) return;
        await navigator.clipboard.writeText(articleUrl);
      },
    },
    {
      label: 'X',
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(articleUrl)}&text=${encodeURIComponent(blog.title)}`,
    },
    {
      label: 'LinkedIn',
      icon: Linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(articleUrl)}`,
    },
    {
      label: 'Facebook',
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(articleUrl)}`,
    },
    {
      label: 'WhatsApp',
      icon: WhatsAppIcon,
      href: `https://wa.me/?text=${encodeURIComponent(`${blog.title} ${articleUrl}`)}`,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-10 dark:bg-[#090d16] md:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <Link
          to="/blog"
          className="mb-8 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500/40 dark:hover:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all articles
        </Link>

        <div className="corporate-surface overflow-hidden rounded-2xl">
          <div className="px-6 py-10 md:px-12 md:py-14">
            <div>
              <div className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400">
                Insight Article
              </div>
              <h1 className="font-display mt-5 max-w-4xl text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl md:text-5xl">
                {blog.title}
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
                {blog.meta_description || 'Strategic thinking, execution insights, and practical business lessons from Kansan Group.'}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-400">
                <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900">
                  <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  {blog.created_at ? new Date(blog.created_at).toLocaleDateString() : 'Recently published'}
                </div>
                <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900">
                  <Clock3 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  {readingTime} min read
                </div>
              </div>
            </div>

            {blog.image && (
              <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <img
                  src={blog.image}
                  alt={blog.title}
                  className="h-[260px] w-full object-cover md:h-[420px]"
                  referrerPolicy="no-referrer"
                />
                <div className="border-t border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/70 md:px-6">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Share Story
                    </p>
                    <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                      {shareItems.map((item) => {
                        const Icon = item.icon;
                        const btnClass =
                          'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500/40 dark:hover:text-blue-400';

                        if (item.href) {
                          return (
                            <a
                              key={item.label}
                              href={item.href}
                              target="_blank"
                              rel="noreferrer"
                              title={item.label}
                              aria-label={item.label}
                              className={btnClass}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">{item.label}</span>
                            </a>
                          );
                        }

                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={item.onClick}
                            title={item.label}
                            aria-label={item.label}
                            className={btnClass}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-10 flex items-center gap-4">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                Article Content
              </span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            <article
              className="blog-prose mt-8 text-base leading-relaxed sm:text-[17px]"
              dangerouslySetInnerHTML={{ __html: blog.content || '<p>No content available.</p>' }}
            />

            <div className="mt-12 border-t border-slate-200 pt-8 dark:border-slate-800">
              <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Continue The Conversation
                  </p>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    Need a similar digital publishing or content-led business experience?
                  </p>
                </div>
                <Link
                  to="/contact"
                  className="inline-flex w-fit rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
                >
                  Discuss a similar project
                </Link>
              </div>
            </div>
          </div>
        </div>

        {relatedBlogs.length > 0 && (
          <section className="mt-14">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  More Insights
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  Related Articles
                </h2>
              </div>
              <Link
                to="/blog"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500/40 dark:hover:text-blue-400"
              >
                <span>View all articles</span>
                <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {relatedBlogs.map((item) => (
                <article key={item.id} className="corporate-card overflow-hidden rounded-xl">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-44 w-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-44 w-full bg-slate-100 dark:bg-slate-900" />
                  )}
                  <div className="p-5">
                    <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recent'}
                    </p>
                    <h3 className="font-display mt-2 line-clamp-2 text-lg font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-400">
                      {item.meta_description || 'Explore another perspective from Kansan Group.'}
                    </p>
                    <Link
                      to={`/blog/${item.slug}`}
                      className="mt-4 inline-flex text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Read article &rarr;
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
