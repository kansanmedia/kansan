import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ArrowRight } from 'lucide-react';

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
    <div className="min-h-screen bg-slate-50 py-16 dark:bg-[#090d16] sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Editorial & News
          </p>
          <h1 className="font-display mb-4 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            Latest Insights
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            News, articles, and updates from across the Kansan Group.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="corporate-surface h-80 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : blogs.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {blogs.map((blog: any) => (
              <article key={blog.id} className="corporate-card group flex flex-col overflow-hidden rounded-xl">
                {blog.image ? (
                  <div className="h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                    <img
                      src={blog.image}
                      alt={blog.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="flex h-48 w-full items-center justify-center bg-slate-100 text-xs font-medium text-slate-400 dark:bg-slate-900 dark:text-slate-600">
                    No Image
                  </div>
                )}
                <div className="flex flex-grow flex-col p-6">
                  <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    {new Date(blog.created_at).toLocaleDateString()}
                  </div>
                  <h3 className="font-display mb-2.5 line-clamp-2 text-lg font-bold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                    {blog.title}
                  </h3>
                  <p className="mb-6 line-clamp-3 flex-grow text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {blog.meta_description}
                  </p>
                  <Link
                    to={`/blog/${blog.slug}`}
                    className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    Read more
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="corporate-surface rounded-xl py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            No blog posts published yet.
          </div>
        )}
      </div>
    </div>
  );
}
