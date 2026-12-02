import { useState, useEffect } from 'react';
import { MapPin, Briefcase } from 'lucide-react';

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
    <div className="min-h-screen bg-slate-50 py-16 dark:bg-[#090d16] sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Careers
          </p>
          <h1 className="font-display mb-4 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            Join Our Team
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            Build your career with a global leader. We are always looking for talented individuals.
          </p>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">Loading open positions...</div>
        ) : careers.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {careers.map((job: any) => {
                const isSelected = selectedJob?.id === job.id;
                return (
                  <div
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    className={`corporate-card cursor-pointer rounded-xl p-6 ${
                      isSelected ? '!border-blue-600 ring-1 ring-blue-600/20 dark:!border-blue-400' : ''
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="font-display mb-2 text-lg font-bold text-slate-900 dark:text-white">
                          {job.title}
                        </h3>
                        <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <Briefcase className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                            {job.department}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                            {job.location}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="w-fit rounded-lg bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20"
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
                <div className="corporate-surface sticky top-24 rounded-xl p-6">
                  <h3 className="font-display mb-2 text-xl font-bold text-slate-900 dark:text-white">
                    {selectedJob.title}
                  </h3>
                  <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-5 text-xs font-medium dark:border-slate-800">
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {selectedJob.department}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {selectedJob.location}
                    </span>
                  </div>

                  <div className="mb-6">
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
                      Description
                    </h4>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {selectedJob.description}
                    </p>
                  </div>

                  <div className="mb-8">
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
                      Requirements
                    </h4>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {selectedJob.requirements}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
                  >
                    Apply Now
                  </button>
                </div>
              ) : (
                <div className="corporate-surface sticky top-24 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Select a position to view details and apply.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="corporate-surface rounded-xl py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            No open positions currently available.
          </div>
        )}
      </div>
    </div>
  );
}
