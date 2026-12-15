import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react';
import { prefersReducedMotion } from '../../utils/motion';

// Shared shell for the shorter case studies: a sticky table of contents on large
// screens, a hero with the key facts, numbered sections and a closing call to action.
//
// sections: [{ id, label, icon, title, tinted?, content }]
//   The first section is the hero (id "overview"); its title and content are ignored.

const CaseStudyLayout = ({ eyebrow, title, intro, facts, heroVisual, ndaNote, sections, closing }) => {
  const [activeSection, setActiveSection] = useState(sections[0].id);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    setActiveSection(id);
  };

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + 200;
      for (const { id } of sections) {
        const el = document.getElementById(id);
        if (el && y >= el.offsetTop && y < el.offsetTop + el.offsetHeight) {
          setActiveSection(id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [sections]);

  const body = sections.slice(1);

  return (
    <div className="min-h-screen bg-dark-bg">
      <aside className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 bg-dark-card border-r border-dark-border overflow-y-auto hidden lg:block z-40">
        <div className="p-6">
          <Link to="/work" className="inline-flex items-center gap-2 text-gray-400 hover:text-primary transition-colors mb-8 text-sm">
            <ArrowLeft size={16} />
            Back to Work
          </Link>
          <h2 className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-4">On this page</h2>
          <nav className="space-y-1">
            {sections.map(({ id, label, icon }) => {
              const Icon = icon;
              return (
              <button
                key={id}
                onClick={() => scrollToSection(id)}
                aria-current={activeSection === id ? 'true' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  activeSection === id
                    ? 'bg-primary/10 text-primary border-l-2 border-primary'
                    : 'text-gray-400 hover:text-white hover:bg-dark-bg'
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </button>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="lg:ml-64">
        {/* Hero */}
        <section id={sections[0].id} className="bg-dark-card border-b border-dark-border py-12 md:py-20">
          <div className="max-w-6xl mx-auto px-6 md:px-12">
            <div className="lg:hidden mb-8">
              <Link to="/work" className="inline-flex items-center gap-2 text-gray-400 hover:text-primary transition-colors text-sm">
                <ArrowLeft size={16} />
                Back to Work
              </Link>
            </div>

            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <p className="text-xs text-primary uppercase tracking-wider mb-4 font-semibold">{eyebrow}</p>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">{title}</h1>
                <p className="text-lg md:text-xl text-gray-300 mb-10 leading-relaxed">{intro}</p>
                <dl className="grid grid-cols-2 gap-6">
                  {facts.map(({ label, value }) => (
                    <div key={label}>
                      <dt className="text-xs text-gray-500 uppercase tracking-wide mb-2">{label}</dt>
                      <dd className="text-white font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div>{heroVisual}</div>
            </div>

            {ndaNote && (
              <p className="mt-10 flex items-start gap-3 rounded-lg border border-dark-border bg-dark-bg p-4 text-sm text-gray-400">
                <Lock size={16} className="mt-0.5 flex-shrink-0 text-primary" aria-hidden="true" />
                <span>{ndaNote}</span>
              </p>
            )}
          </div>
        </section>

        {body.map(({ id, title: sectionTitle, tinted, content }, i) => (
          <section
            key={id}
            id={id}
            className={`py-12 md:py-20 border-b border-dark-border ${tinted ? 'bg-dark-card' : ''}`}
          >
            <div className="max-w-6xl mx-auto px-6 md:px-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-10">
                {String(i + 1).padStart(2, '0')}. {sectionTitle}
              </h2>
              {content}
            </div>
          </section>
        ))}

        {/* Closing */}
        <section className="py-12 md:py-20">
          <div className="max-w-6xl mx-auto px-6 md:px-12">
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 rounded-lg p-8 md:p-12">
              <h2 className="text-2xl md:text-3xl font-bold mb-4">{closing.title}</h2>
              <p className="text-gray-300 leading-relaxed mb-8 max-w-3xl">{closing.text}</p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/lets-talk" className="btn-primary inline-flex items-center justify-center gap-2">
                  Let's talk
                  <ArrowRight size={18} />
                </Link>
                {closing.next ? (
                  <Link to={closing.next.to} className="btn-secondary inline-flex items-center justify-center gap-2">
                    {closing.next.label}
                    <ArrowRight size={18} />
                  </Link>
                ) : (
                  <Link to="/work" className="btn-secondary inline-flex items-center justify-center gap-2">
                    <ArrowLeft size={18} />
                    Back to all work
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

// Small building blocks the case-study pages share.

export const Prose = ({ children }) => (
  <div className="space-y-5 max-w-3xl text-gray-300 leading-relaxed">{children}</div>
);

export const CardGrid = ({ items, columns = 'md:grid-cols-3' }) => (
  <div className={`grid gap-6 ${columns}`}>
    {items.map(({ icon: Icon, title, text }) => (
      <div key={title} className="bg-dark-bg border border-dark-border rounded-lg p-6">
        {Icon && (
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
            <Icon className="text-primary" size={24} aria-hidden="true" />
          </div>
        )}
        <h3 className="text-lg font-bold mb-2">{title}</h3>
        <p className="text-gray-400 text-sm leading-relaxed">{text}</p>
      </div>
    ))}
  </div>
);

export const Steps = ({ items }) => (
  <ol className={`grid gap-4 sm:grid-cols-2 ${items.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
    {items.map(({ title, text }, i) => (
      <li key={title} className="bg-dark-card border border-dark-border rounded-lg p-6">
        <div className="h-1 bg-primary rounded-full mb-4" />
        <p className="text-sm text-primary font-semibold mb-1">Step {i + 1}</p>
        <h3 className="font-bold mb-2">{title}</h3>
        <p className="text-gray-400 text-sm leading-relaxed">{text}</p>
      </li>
    ))}
  </ol>
);

export const Results = ({ items }) => (
  <div className="bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 rounded-lg p-8 md:p-12">
    <div className={`grid gap-8 md:gap-12 sm:grid-cols-2 ${items.length >= 4 ? 'lg:grid-cols-4' : items.length === 3 ? 'lg:grid-cols-3' : ''}`}>
      {items.map(({ value, label, note }) => (
        <div key={label} className="text-center">
          <div className="text-4xl md:text-5xl font-bold text-white mb-3">{value}</div>
          <p className="text-gray-300 font-medium">{label}</p>
          {note && <p className="text-gray-500 text-sm mt-1">{note}</p>}
        </div>
      ))}
    </div>
  </div>
);

export const Figure = ({ children, caption }) => (
  <figure className="mt-10">
    {children}
    <figcaption className="mt-3 text-sm text-gray-500">{caption}</figcaption>
  </figure>
);

export default CaseStudyLayout;
