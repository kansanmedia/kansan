import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import { motion } from 'motion/react';
import { useSettings } from '../hooks/useSettings';

export function Contact() {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const { settings, loading } = useSettings();

  const hasSettingValue = (key: string) => Boolean(settings && Object.prototype.hasOwnProperty.call(settings, key));
  const getSettingValue = (key: string, fallback: string) => {
    if (!hasSettingValue(key)) {
      return fallback;
    }
    return settings![key];
  };

  const footerAddress = getSettingValue(
    'footer_address',
    '123 Corporate Blvd, Suite 500\nBusiness District, NY 10001\nUnited States'
  );
  const footerPhone = getSettingValue('footer_phone', '+1 (555) 123-4567\nMon-Fri, 9am-6pm EST');
  const footerEmail = getSettingValue('footer_email', 'info@kansangroup.com\nsupport@kansangroup.com');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const phoneLines = footerPhone.split('\n');
    let phoneNumber = phoneLines[0].replace(/[^\d+]/g, '');

    if (!phoneNumber) {
      phoneNumber = '918002935124';
    }

    phoneNumber = phoneNumber.replace('+', '');

    const messageText = `🚀 *New Inquiry via Website* 🚀\n\n👤 *Name:* ${formData.name}\n📧 *Email:* ${formData.email}\n📌 *Subject:* ${formData.subject}\n\n💬 *Message:*\n${formData.message}\n\n_Sent from Kansan Group Website_`;

    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(messageText)}`;
    window.open(whatsappUrl, '_blank');

    setFormData({ name: '', email: '', subject: '', message: '' });
  };

  const inputClass =
    'w-full rounded-xs border border-line bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none transition-colors';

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
            01 // Reach Out
          </p>
          <h1 className="font-display mb-4 text-3xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Contact Us
          </h1>
          <p className="mx-auto max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
            Get in touch with our team to discuss how we can help your business grow.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-10">
          <div className="corporate-surface rounded-sm p-6 sm:p-8">
            <h2 className="font-display mb-8 text-2xl font-bold text-[var(--ink)]">Get In Touch</h2>
            <div className="space-y-7">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xs border border-line bg-[var(--bg)] text-[var(--accent)]">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-mono-tech text-[11px] font-semibold text-[var(--ink)]">
                    Headquarters
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[var(--ink-muted)]">
                    {loading ? 'Loading...' : footerAddress}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xs border border-line bg-[var(--bg)] text-[var(--accent)]">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-mono-tech text-[11px] font-semibold text-[var(--ink)]">
                    Phone
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[var(--ink-muted)]">
                    {loading ? 'Loading...' : footerPhone}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xs border border-line bg-[var(--bg)] text-[var(--accent)]">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-mono-tech text-[11px] font-semibold text-[var(--ink)]">
                    Email
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[var(--ink-muted)]">
                    {loading ? 'Loading...' : footerEmail}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="corporate-surface rounded-sm p-6 sm:p-8">
            <h2 className="font-display mb-6 text-2xl font-bold text-[var(--ink)]">Send a Message</h2>

            {status === 'success' ? (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-sm border border-emerald-500/30 bg-emerald-500/10 p-8 text-center">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xs bg-emerald-500/20 text-emerald-500">
                  <Send className="h-5 w-5" />
                </div>
                <h3 className="font-display mb-2 text-xl font-bold text-[var(--ink)]">
                  Message Sent Successfully!
                </h3>
                <p className="mb-6 max-w-sm text-sm text-[var(--ink-muted)]">
                  Thank you for reaching out to us. Our team has received your message and will get back to you as soon as possible.
                </p>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="font-mono-tech btn-invert rounded-xs px-5 py-2.5 text-xs font-semibold"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {status === 'error' && (
                  <div className="rounded-xs border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                    Failed to send message. Please try again later or check database configuration.
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="font-mono-tech mb-2 block text-[10px] font-semibold text-[var(--ink-muted)]">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="font-mono-tech mb-2 block text-[10px] font-semibold text-[var(--ink-muted)]">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="font-mono-tech mb-2 block text-[10px] font-semibold text-[var(--ink-muted)]">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="font-mono-tech mb-2 block text-[10px] font-semibold text-[var(--ink-muted)]">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className={`${inputClass} resize-none`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="font-mono-tech btn-invert inline-flex w-full items-center justify-center gap-2 rounded-xs px-5 py-3 text-xs font-semibold disabled:opacity-70"
                >
                  {status === 'submitting' ? (
                    'Sending...'
                  ) : (
                    <>
                      Send Message <Send className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
