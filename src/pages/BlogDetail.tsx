import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock3, Copy, Facebook, Linkedin, Twitter } from 'lucide-react';
import { fetchJson } from '../lib/api';
import type { Blog } from '../types/admin';
import { WhatsAppIcon } from '../components/WhatsAppButton';
import { SEOHead } from '../components/SEOHead';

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
      <div className="flex min-h-[60vh] items-center justify-center bg-[var(--bg)] text-sm text-[var(--ink-muted)]">
        Loading article...
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="min-h-[60vh] bg-[var(--bg)] px-4 py-24">
        <div className="corporate-surface mx-auto max-w-2xl rounded-sm p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
            Article not available
          </h1>
          <p className="mt-3 text-sm text-[var(--ink-muted)]">
            {error || 'This article could not be loaded.'}
          </p>
          <Link
            to="/blog"
            className="font-mono-tech btn-invert mt-8 inline-flex items-center gap-2 rounded-xs px-5 py-2.5 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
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

  const articleJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: blog.title,
      description: blog.meta_description || stripHtml(blog.content || '').slice(0, 160),
      image: blog.image || undefined,
      datePublished: blog.created_at || undefined,
      dateModified: blog.created_at || undefined,
      author: {
        '@type': 'Organization',
        name: 'Kansan Group',
        url: 'https://kansan.in',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Kansan Group',
        url: 'https://kansan.in',
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `https://kansan.in/blog/${blog.slug}`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://kansan.in' },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://kansan.in/blog' },
        { '@type': 'ListItem', position: 3, name: blog.title, item: `https://kansan.in/blog/${blog.slug}` },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] py-10 md:py-16">
      <SEOHead
        title={blog.meta_title || `${blog.title} | Kansan Group`}
        description={blog.meta_description || stripHtml(blog.content || '').slice(0, 160)}
        image={blog.image || undefined}
        type="article"
        jsonLd={articleJsonLd}
      />
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <Link
          to="/blog"
          className="font-mono-tech btn-outline-tech mb-8 inline-flex items-center gap-2 rounded-xs px-4 py-2 text-xs font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to all articles
        </Link>

        <div className="corporate-surface overflow-hidden rounded-sm">
          <div className="px-6 py-10 md:px-12 md:py-14">
            <div>
              <div className="font-mono-tech inline-flex items-center rounded-xs border border-line bg-[var(--bg)] px-3 py-1 text-[10px] font-semibold text-[var(--accent)]">
                Insight Article
              </div>
              <h1 className="font-display mt-5 max-w-4xl text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl md:text-5xl">
                {blog.title}
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
                {blog.meta_description || 'Strategic thinking, execution insights, and practical business lessons from Kansan Group.'}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs font-medium text-[var(--ink-muted)]">
                <div className="font-mono-tech inline-flex items-center gap-2 rounded-xs border border-line bg-[var(--bg)] px-3.5 py-2 text-[11px]">
                  <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {blog.created_at ? new Date(blog.created_at).toLocaleDateString() : 'Recently published'}
                </div>
                <div className="font-mono-tech inline-flex items-center gap-2 rounded-xs border border-line bg-[var(--bg)] px-3.5 py-2 text-[11px]">
                  <Clock3 className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {readingTime} min read
                </div>
              </div>
            </div>

            {blog.image && (
              <div className="mt-8 overflow-hidden rounded-xs border border-line">
                <img
                  src={blog.image}
                  alt={blog.title}
                  className="h-[260px] w-full object-cover md:h-[420px]"
                  referrerPolicy="no-referrer"
                />
                <div className="border-t border-line bg-[var(--bg)] px-4 py-3.5 md:px-6">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <p className="font-mono-tech text-[10px] font-semibold text-[var(--ink-faint)]">
                      Share Story
                    </p>
                    <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                      {shareItems.map((item) => {
                        const Icon = item.icon;
                        const btnClass =
                          'font-mono-tech btn-outline-tech inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xs px-3 py-1.5 text-[11px] font-medium';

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
              <div className="h-px flex-1 bg-[var(--line)]" />
              <span className="font-mono-tech text-[10px] font-semibold text-[var(--ink-faint)]">
                Article Content
              </span>
              <div className="h-px flex-1 bg-[var(--line)]" />
            </div>

            <article
              className="blog-prose mt-8 text-base leading-relaxed sm:text-[17px]"
              dangerouslySetInnerHTML={{ __html: blog.content || '<p>No content available.</p>' }}
            />

            <div className="mt-12 border-t border-line pt-8">
              <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="font-mono-tech text-[10px] font-semibold text-[var(--ink-faint)]">
                    Continue The Conversation
                  </p>
                  <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
                    Need a similar digital publishing or content-led business experience?
                  </p>
                </div>
                <Link
                  to="/contact"
                  className="font-mono-tech btn-invert inline-flex w-fit rounded-xs px-5 py-2.5 text-xs font-semibold"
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
                <p className="font-mono-tech text-[10px] font-semibold text-[var(--accent)]">
                  More Insights
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold text-[var(--ink)]">
                  Related Articles
                </h2>
              </div>
              <Link
                to="/blog"
                className="font-mono-tech btn-outline-tech inline-flex items-center gap-1.5 rounded-xs px-4 py-2 text-xs font-semibold"
              >
                <span>View all articles</span>
                <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {relatedBlogs.map((item) => (
                <article key={item.id} className="corporate-card overflow-hidden rounded-sm">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-44 w-full border-b border-line object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-44 w-full border-b border-line bg-[var(--bg-sunken)]" />
                  )}
                  <div className="p-5">
                    <p className="font-mono-tech text-[10px] font-medium text-[var(--accent)]">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recent'}
                    </p>
                    <h3 className="font-display mt-2 line-clamp-2 text-lg font-bold text-[var(--ink)]">
                      {item.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm text-[var(--ink-muted)]">
                      {item.meta_description || 'Explore another perspective from Kansan Group.'}
                    </p>
                    <Link
                      to={`/blog/${item.slug}`}
                      className="font-mono-tech mt-4 inline-flex text-xs font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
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
