export const workCategories = ['All', 'HealthTech', 'HR Tech'];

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
  { id: 1, ...neuroCare },
  { id: 2, ...talentAI },
];

export const allWorks = [
  { id: 1, ...neuroCare },
  { id: 2, ...talentAI },
];
