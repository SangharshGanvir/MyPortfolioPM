import { useState } from 'react';
import { MapPin, Info, CheckCircle2, AlertCircle } from 'lucide-react';

const EMAIL = 'sangharshganvir88@gmail.com';

// Submissions go to Netlify Forms. The form is registered by public/__forms.html
// (Netlify can't see forms React draws), and we post to that static file so the
// SPA redirect in netlify.toml never gets in the way. Keep the field names in
// both files the same.
const FORM_NAME = 'contact';
const FORM_ENDPOINT = '/__forms.html';

const inputClass =
  'w-full px-4 py-3 bg-dark-card border border-dark-border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-primary transition-colors';

const LetsTalk = () => {
  // idle → sending → sent | error
  const [status, setStatus] = useState('idle');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus('sending');

    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!response.ok) throw new Error(`Form post failed: ${response.status}`);
      form.reset();
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className="container-custom py-12 md:py-20">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-6 md:mb-8 text-center leading-tight">
          Got a role or a project in mind?
        </h1>

        <p className="text-lg md:text-xl text-gray-400 text-center mb-12 md:mb-16 max-w-3xl mx-auto leading-relaxed">
          Send me a note about it. A couple of lines is plenty to start, and we can take it from there.
        </p>

        <div className="grid md:grid-cols-2 gap-8 md:gap-12 mb-16">
          {/* Left Column - Contact Info */}
          <div className="space-y-8">
            {/* Email */}
            <div>
              <h2 className="text-sm text-gray-400 uppercase tracking-wide mb-3">Email</h2>
              <a
                href={`mailto:${EMAIL}`}
                className="text-xl text-white hover:text-primary transition-colors inline-flex items-center gap-2 group break-all"
              >
                {EMAIL}
                <span className="opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true">↗</span>
              </a>
            </div>

            {/* Socials */}
            <div>
              <h2 className="text-sm text-gray-400 uppercase tracking-wide mb-3">Elsewhere</h2>
              <div className="space-y-2">
                <a
                  href="https://linkedin.com/in/sangharsh-ganvir"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white hover:text-primary transition-colors block"
                >
                  LinkedIn
                </a>
              </div>
            </div>

            {/* Location */}
            <div>
              <h2 className="text-sm text-gray-400 uppercase tracking-wide mb-3">Location</h2>
              <div className="flex items-center gap-2 text-white">
                <MapPin size={20} className="text-primary" aria-hidden="true" />
                <span>Nagpur, MH, India</span>
              </div>
            </div>

            {/* FAQ */}
            <div className="card">
              <div className="flex items-start gap-3 mb-4">
                <Info className="text-primary flex-shrink-0 mt-1" size={20} aria-hidden="true" />
                <h2 className="text-lg font-bold">Before you write</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-white mb-2">What kind of work do you take on?</h3>
                  <p className="text-gray-400 text-sm">
                    Mostly enterprise software: ERP systems, dashboards, internal tools and the mobile apps
                    that go with them. I'm probably not the right person for a quick brochure website.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-white mb-2">Are you available?</h3>
                  <p className="text-gray-400 text-sm">
                    Yes. I'm open to roles anywhere in India, on-site or hybrid, and can join once my notice
                    period is over. I also take on the occasional consulting project.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Contact Form */}
          <div>
            <h2 className="text-xl md:text-2xl font-bold mb-6">Send a message</h2>

            {status === 'sent' ? (
              <div className="card text-center py-12" role="status" aria-live="polite">
                <CheckCircle2 className="text-primary mx-auto mb-4" size={40} aria-hidden="true" />
                <p className="text-xl font-semibold text-white mb-2">Thanks, your message is on its way.</p>
                <p className="text-gray-400 mb-6">I'll reply to the email address you gave.</p>
                <button type="button" onClick={() => setStatus('idle')} className="btn-secondary">
                  Send another message
                </button>
              </div>
            ) : (
            <form
              name={FORM_NAME}
              method="POST"
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              {/* Netlify needs to know which form a submission belongs to. */}
              <input type="hidden" name="form-name" value={FORM_NAME} />

              {/* Honeypot: hidden from people, filled in by bots, which Netlify then discards. */}
              <p className="hidden" aria-hidden="true">
                <label>
                  Leave this empty: <input name="bot-field" tabIndex={-1} autoComplete="off" />
                </label>
              </p>

              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">
                  Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  autoComplete="name"
                  className={inputClass}
                  placeholder="Your name"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  required
                  autoComplete="email"
                  className={inputClass}
                  placeholder="your@email.com"
                />
              </div>

              <div>
                <label htmlFor="company" className="block text-sm font-medium text-gray-300 mb-2">
                  Company
                </label>
                <input
                  type="text"
                  id="company"
                  name="company"
                  autoComplete="organization"
                  className={inputClass}
                  placeholder="Optional"
                />
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-2">
                  Message *
                </label>
                <textarea
                  id="message"
                  name="message"
                  required
                  rows="6"
                  className={`${inputClass} resize-none`}
                  placeholder="What are you working on?"
                ></textarea>
              </div>

              {status === 'error' && (
                <div className="flex items-start gap-3 p-4 rounded-lg bg-red-500/10 border border-red-500/30" role="alert">
                  <AlertCircle className="text-red-400 flex-shrink-0 mt-0.5" size={20} aria-hidden="true" />
                  <p className="text-sm text-gray-300">
                    Sorry, that didn't send. Your message is still here, so you can try again, or email me
                    directly at{' '}
                    <a href={`mailto:${EMAIL}`} className="text-primary hover:underline">{EMAIL}</a>.
                  </p>
                </div>
              )}

              <button
                type="submit"
                className="btn-primary w-full disabled:opacity-60 disabled:cursor-wait"
                disabled={status === 'sending'}
              >
                {status === 'sending' ? 'Sending…' : 'Send message'}
              </button>
            </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LetsTalk;
