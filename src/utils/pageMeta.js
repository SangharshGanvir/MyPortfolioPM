// Per-page <title>, description and canonical URL. The site is a single-page app, so
// index.html carries one set of tags; this keeps them right as the route changes,
// which is what Google (it runs JavaScript) indexes and what browser tabs show.
// Link previews on LinkedIn, WhatsApp etc. don't run JavaScript and use index.html's tags.
export const SITE_URL = 'https://sangharshganvir.netlify.app';
const NAME = 'Sangharsh G Ganvir';

const PAGES = {
  '/': {
    title: `${NAME} - Sr. Product Designer`,
    description: 'Sr. Product Designer with 10+ years of experience bridging design vision and technical execution to build scalable enterprise products. Specializing in UX strategy, design systems, and complex digital solutions.',
  },
  '/work': {
    title: `Selected Work | ${NAME}`,
    description: 'Product design case studies by Sangharsh G Ganvir: HealthTech and AI platforms, from research and UX strategy to design systems and measurable impact.',
  },
  '/about': {
    title: `About | ${NAME}`,
    description: 'Background, experience and design approach of Sangharsh G Ganvir, a Sr. Product Designer with 10+ years in enterprise product design and UX strategy.',
  },
  '/contact': {
    title: `How I Lead Projects | ${NAME}`,
    description: 'How Sangharsh G Ganvir leads product design, from discovery and strategy to execution and delivery, plus the tools and methods behind the work.',
  },
  '/lets-talk': {
    title: `Let's Talk | ${NAME}`,
    description: 'Get in touch with Sangharsh G Ganvir about product design roles, collaborations and projects.',
  },
  '/games': {
    title: `Mini Games | ${NAME}`,
    description: 'Take a break or test your eye: design challenges, Summer Games events, brain tests, sports and strategy games, all playable in the browser.',
  },
  '/projects/neurocare-ai': {
    title: `NeuroCare AI Case Study | ${NAME}`,
    description: 'NeuroCare AI: a dual-sided healthcare platform with AI-driven health insights that reduced booking friction by 38%. Research, strategy, design system and outcomes.',
  },
  '/projects/ai-job-matching-platform': {
    title: `TalentAI Case Study | ${NAME}`,
    description: 'TalentAI: a skill-based job matching platform that surfaces the right roles faster and increased application completion by 45%. Research, strategy, design and outcomes.',
  },
};

const NOT_FOUND = {
  title: `Page not found | ${NAME}`,
  description: PAGES['/'].description,
  noindex: true,
};

const upsert = (selector, create) => {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
};

const setMeta = (attr, key, content) =>
  upsert(`meta[${attr}="${key}"]`, () => {
    const m = document.createElement('meta');
    m.setAttribute(attr, key);
    return m;
  }).setAttribute('content', content);

export function applyPageMeta(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const page = PAGES[path] ?? NOT_FOUND;
  const url = SITE_URL + (path === '/' ? '/' : path);

  document.title = page.title;
  setMeta('name', 'description', page.description);
  setMeta('property', 'og:title', page.title);
  setMeta('property', 'og:description', page.description);
  setMeta('property', 'og:url', url);
  upsert('link[rel="canonical"]', () => {
    const l = document.createElement('link');
    l.rel = 'canonical';
    return l;
  }).href = url;

  const robots = document.head.querySelector('meta[name="robots"]');
  if (page.noindex) setMeta('name', 'robots', 'noindex');
  else robots?.remove();
}
