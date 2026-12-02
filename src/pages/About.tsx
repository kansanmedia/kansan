import { motion } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';

export function About() {
  return (
    <div className="min-h-screen bg-slate-50 py-16 dark:bg-[#090d16] sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-14 text-center"
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
            Who We Are
          </p>
          <h1 className="font-display mb-4 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            About Kansan Group
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            A legacy of excellence, driving innovation and sustainable growth across multiple sectors globally.
          </p>
        </motion.div>

        <div className="corporate-surface grid grid-cols-1 items-center gap-10 rounded-2xl p-6 sm:p-10 lg:grid-cols-2 lg:gap-14">
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <img
              src="https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=2069&auto=format&fit=crop"
              alt="Corporate Office"
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
              loading="lazy"
            />
          </div>
          <div>
            <h2 className="font-display mb-4 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Our Vision & Mission
            </h2>
            <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
              At Kansan Group, we believe in creating long-term value through strategic investments and operational excellence. Our diverse portfolio of companies works synergistically to deliver outstanding results.
            </p>
            <p className="mb-6 text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
              With over 30 years of experience, we have built a reputation for reliability, innovation, and ethical business practices. Our team of over 5,000 professionals across 25 countries is dedicated to pushing boundaries and setting new industry standards.
            </p>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {['Innovation First', 'Sustainable Growth', 'Global Reach', 'Excellence in Execution'].map((item, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
