import { useState, useEffect } from 'react';
import { MapPin, Briefcase } from 'lucide-react';
import { motion } from 'motion/react';

export function Career() {
  const [careers, setCareers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<any>(null);

  useEffect(() => {
    fetch('/api/careers')
      .then((res) => res.json())
      .then((data) => {
        setCareers(data);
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
            06 // Careers
          </p>
          <h1 className="font-display mb-4 text-3xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Join Our Team
          </h1>
          <p className="mx-auto max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
            Build your career with a global leader. We are always looking for talented individuals.
          </p>
        </motion.div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--ink-muted)]">Loading open positions...</div>
        ) : careers.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {careers.map((job: any) => {
                const isSelected = selectedJob?.id === job.id;
                return (
                  <div
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    className={`corporate-card cursor-pointer rounded-sm p-6 ${
                      isSelected ? '!border-[var(--accent)]' : ''
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="font-display mb-2 text-lg font-bold text-[var(--ink)]">
                          {job.title}
                        </h3>
                        <div className="font-mono-tech flex flex-wrap gap-4 text-[11px] font-medium text-[var(--ink-muted)]">
                          <span className="flex items-center gap-1.5">
                            <Briefcase className="h-3.5 w-3.5 text-[var(--accent)]" />
                            {job.department}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                            {job.location}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="font-mono-tech btn-outline-tech w-fit rounded-xs px-4 py-2 text-[11px] font-semibold"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-1">
              {selectedJob ? (
                <div className="corporate-surface sticky top-20 rounded-sm p-6">
                  <h3 className="font-display mb-2 text-xl font-bold text-[var(--ink)]">
                    {selectedJob.title}
                  </h3>
                  <div className="mb-6 flex flex-wrap gap-2 border-b border-line pb-5 text-xs font-medium">
                    <span className="font-mono-tech rounded-xs border border-line bg-[var(--bg)] px-2.5 py-1 text-[10px] text-[var(--ink-muted)]">
                      {selectedJob.department}
                    </span>
                    <span className="font-mono-tech rounded-xs border border-line bg-[var(--bg)] px-2.5 py-1 text-[10px] text-[var(--ink-muted)]">
                      {selectedJob.location}
                    </span>
                  </div>

                  <div className="mb-6">
                    <h4 className="font-mono-tech mb-2 text-[10px] font-semibold text-[var(--ink)]">
                      Description
                    </h4>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--ink-muted)]">
                      {selectedJob.description}
                    </p>
                  </div>

                  <div className="mb-8">
                    <h4 className="font-mono-tech mb-2 text-[10px] font-semibold text-[var(--ink)]">
                      Requirements
                    </h4>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--ink-muted)]">
                      {selectedJob.requirements}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="font-mono-tech btn-invert w-full rounded-xs py-2.5 text-xs font-semibold"
                  >
                    Apply Now
                  </button>
                </div>
              ) : (
                <div className="corporate-surface sticky top-20 rounded-sm p-8 text-center text-sm text-[var(--ink-muted)]">
                  Select a position to view details and apply.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="corporate-surface rounded-sm py-16 text-center text-sm text-[var(--ink-muted)]">
            No open positions currently available.
          </div>
        )}
      </div>
    </div>
  );
}
