import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

export function Blog() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/blogs')
      .then((res) => res.json())
      .then((data) => {
        setBlogs(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg)] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-14 border-b border-line pb-10 text-center"
        >
          <p className="font-mono-tech mb-3 text-[11px] font-medium text-[var(--accent)]">
            05 // Editorial & News
          </p>
          <h1 className="font-display mb-4 text-3xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Latest Insights
          </h1>
          <p className="mx-auto max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
            News, articles, and updates from across the Kansan Group.
          </p>
        </motion.div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="corporate-surface h-80 animate-pulse rounded-sm" />
            ))}
          </div>
        ) : blogs.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {blogs.map((blog: any) => (
              <article key={blog.id} className="corporate-card group flex flex-col overflow-hidden rounded-sm">
                {blog.image ? (
                  <div className="h-48 w-full overflow-hidden border-b border-line bg-[var(--bg-sunken)]">
                    <img
                      src={blog.image}
                      alt={blog.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="font-mono-tech flex h-48 w-full items-center justify-center border-b border-line bg-[var(--bg-sunken)] text-xs text-[var(--ink-faint)]">
                    No Image
                  </div>
                )}
                <div className="flex flex-grow flex-col p-6">
                  <div className="font-mono-tech mb-3 flex items-center gap-2 text-[10px] font-medium text-[var(--ink-faint)]">
                    <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {new Date(blog.created_at).toLocaleDateString()}
                  </div>
                  <h3 className="font-display mb-2.5 line-clamp-2 text-lg font-bold text-[var(--ink)] transition-colors group-hover:text-[var(--accent)]">
                    {blog.title}
                  </h3>
                  <p className="mb-6 line-clamp-3 flex-grow text-sm leading-relaxed text-[var(--ink-muted)]">
                    {blog.meta_description}
                  </p>
                  <Link
                    to={`/blog/${blog.slug}`}
                    className="font-mono-tech mt-auto inline-flex items-center gap-1.5 border-t border-line pt-4 text-xs font-semibold text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
                  >
                    Read more
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-sm py-16 text-center text-sm text-[var(--ink-muted)]">
            No blog posts published yet.
          </div>
        )}
      </div>
    </div>
  );
}
