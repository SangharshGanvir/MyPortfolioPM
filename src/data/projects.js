import { DesignSystemCover, PetrolCover } from '../components/caseStudy/Illustrations';

export const workCategories = ['All', 'ERP & Enterprise', 'HealthTech', 'HR Tech'];

// ERP work is under NDA: cards show redrawn screens or a drawn cover (\cover\), never client screens.
const mastersoftErp = {
  category: 'ERP & Enterprise',
  domain: 'EdTech · Enterprise ERP',
  title: 'Mastersoft ERP',
  description: 'I lead design for a multi-tenant ERP used by 100+ institutions in India, the Philippines and the US, from the staff back office to the portals for students, applicants and alumni.',
  role: 'Sr. Product Designer',
  impact: 'Used by 100+ institutions in 3 countries.',
  image: '/erp-redrawn/01-dashboard.webp',
  link: '/projects/mastersoft-erp',
};

const erpDesignSystem = {
  category: 'ERP & Enterprise',
  domain: 'Design System · Enterprise ERP',
  title: 'ERP Design System',
  description: 'A library of 100+ reusable components that keeps six ERP modules consistent, with handoff guidelines that cut rework in the build.',
  role: 'Sr. Product Designer',
  impact: '30% faster design-to-development handoff.',
  cover: DesignSystemCover,
  link: '/projects/erp-design-system',
};

const petrolPumpErp = {
  category: 'ERP & Enterprise',
  domain: 'Energy & Retail · ERP',
  title: 'Petrol Pump ERP',
  description: 'Web and mobile apps for petrol pump operators with little experience of software. I did on-site research and redesigned onboarding, dispensing, inventory and shift reporting.',
  role: 'UI/UX Designer',
  impact: 'Redesigned onboarding cut task completion time.',
  cover: PetrolCover,
  link: '/projects/petrol-pump-erp',
};

// Both case studies report projected results (from prototype testing), not
// post-launch numbers, so cards label them that way via `impactLabel`.
const neuroCare = {
  category: 'HealthTech',
  domain: 'HealthTech · AI Platform',
  title: 'NeuroCare AI',
  description: 'Patients were waiting too long to get an appointment, and clinic staff were tracking everything in spreadsheets. I designed a patient app and a clinic dashboard, with AI flags that show staff which cases need attention first.',
  role: 'Lead Product Designer',
  impactLabel: 'Projected impact',
  impact: '38% faster booking, based on prototype testing.',
  image: '/nurocare-ai/web/NeuroCare AI Landing Page-2.webp',
  link: '/projects/neurocare-ai',
};

const talentAI = {
  category: 'HR Tech',
  domain: 'HR Tech · AI Platform',
  title: 'TalentAI',
  description: 'Job seekers kept scrolling past listings that had nothing to do with their skills. I designed a skill-based matching app for candidates and a dashboard for recruiters, with a plain explanation of why each job was suggested.',
  role: 'Lead Product Designer',
  impactLabel: 'Projected impact',
  impact: '45% more applications completed.',
  image: '/talent-ai/16-recruiter-dashboard.webp',
  link: '/projects/ai-job-matching-platform',
};

export const featuredProjects = [
  { id: 1, ...mastersoftErp },
  { id: 2, ...erpDesignSystem },
  { id: 3, ...neuroCare },
];

export const allWorks = [
  { id: 1, ...mastersoftErp },
  { id: 2, ...erpDesignSystem },
  { id: 3, ...petrolPumpErp },
  { id: 4, ...neuroCare },
  { id: 5, ...talentAI },
];

// Work before Mastersoft, newest first, listed on the Work page. \link\ points to a case study when there is one.
export const earlierWork = [
  {
    company: 'Alkurn Technologies',
    years: '2019 – 2022',
    role: 'UI/UX & Web Designer',
    text: '10+ enterprise and e-commerce products for web and mobile, often as the only designer. I introduced a wireframe-and-approval step that cut revision rounds.',
  },
  {
    company: 'Skytech Hub',
    years: '2018 – 2019',
    role: 'UI/UX Designer',
    text: 'A petrol pump ERP for web and mobile, used by field operators with little experience of software. On-site research led to a redesigned onboarding flow.',
    link: '/projects/petrol-pump-erp',
  },
  {
    company: 'World Planet E-Solutions',
    years: '2017 – 2018',
    role: 'UI/UX Designer',
    text: 'A consumer video-sharing app, from brand identity and personas to the feed, creator profiles and video player. It ended in an investor-ready prototype.',
  },
  {
    company: 'Chintamani Infocepts',
    years: '2017',
    role: 'UI/UX & Graphic Designer',
    text: 'The UI for an RFID-based asset tracking platform, plus banners and marketing assets for its launch.',
  },
];
