// Per-page <title>, description and canonical URL. The site is a single-page app, so
// index.html carries one set of tags; this keeps them right as the route changes,
// which is what Google (it runs JavaScript) indexes and what browser tabs show.
// Link previews on LinkedIn, WhatsApp etc. don't run JavaScript and use index.html's tags.
export const SITE_URL = 'https://sangharshganvir.netlify.app';
const NAME = 'Sangharsh G Ganvir';

const PAGES = {
  '/': {
    title: `${NAME} - Sr. Product Designer`,
    description: 'Senior product designer in Nagpur, India, with 9+ years designing ERP systems, dashboards and mobile apps. Currently Sr. Product Designer at Mastersoft ERP.',
  },
  '/work': {
    title: `Selected Work | ${NAME}`,
    description: 'Product design case studies by Sangharsh G Ganvir: the Mastersoft ERP and its design system, a petrol pump ERP, and AI products for healthcare and hiring.',
  },
  '/about': {
    title: `About | ${NAME}`,
    description: 'Experience, education and working style of Sangharsh G Ganvir, Sr. Product Designer at Mastersoft ERP with 9+ years in product design.',
  },
  '/contact': {
    title: `How I Lead Projects | ${NAME}`,
    description: 'How Sangharsh G Ganvir runs a design project, the tools and methods behind it, and how to get in touch.',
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
    description: 'NeuroCare AI case study: a patient app and clinic dashboard, with AI flags for high-risk patients. Research, strategy, design system and projected impact.',
  },
  '/projects/mastersoft-erp': {
    title: `Mastersoft ERP Case Study | ${NAME}`,
    description: 'How Sangharsh G Ganvir leads design for a multi-tenant ERP used by 100+ institutions in India, the Philippines and the US: six modules, portals for students, applicants and alumni, white-label theming, accessibility and a shared design system.',
  },
  '/projects/erp-design-system': {
    title: `ERP Design System Case Study | ${NAME}`,
    description: 'A 100+ component design system for a six-module ERP, with handoff guidelines that cut handoff time by about 30%, and an audit of the code behind it.',
  },
  '/projects/petrol-pump-erp': {
    title: `Petrol Pump ERP Case Study | ${NAME}`,
    description: 'Web and mobile apps for petrol pump operators, shaped by on-site research: dispensing, inventory, shift reporting and a redesigned onboarding flow.',
  },
  '/projects/ai-job-matching-platform': {
    title: `TalentAI Case Study | ${NAME}`,
    description: 'TalentAI case study: skill-based job matching for candidates, plus a recruiter dashboard that explains every AI match. Research, design and projected impact.',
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
