import { LayoutDashboard, AlertCircle, Search, PenTool, TrendingUp, Fuel, Package, ClipboardList } from 'lucide-react';
import CaseStudyLayout, { Prose, CardGrid, Figure } from '../../components/caseStudy/CaseStudyLayout';
import { PetrolCover } from '../../components/caseStudy/Illustrations';

const phones = [
  { src: '/erp-redrawn/petrol-01-home.webp', alt: 'Wireframe: phone home with dispensing, inventory and shift report' },
  { src: '/erp-redrawn/petrol-02-new-sale.webp', alt: 'Wireframe: recording a fuel sale on a phone' },
  { src: '/erp-redrawn/petrol-03-close-shift.webp', alt: 'Wireframe: closing a shift on a phone' },
];

// Facts on this page come from the résumé (Skytech Hub, 2018–19). The sketch is a
// wireframe of what the app covered, not the original screens.
const sections = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  {
    id: 'challenge',
    label: 'The challenge',
    icon: AlertCircle,
    title: 'The challenge',
    content: (
      <Prose>
        <p>
          The ERP ran the daily work of a petrol pump: dispensing fuel, tracking stock and closing each
          shift. The people using it were field operators, most with little experience of software.
        </p>
        <p>
          So the workflows had to be simple enough for people who rarely use software, and work on a phone,
          a tablet or a desktop.
        </p>
      </Prose>
    ),
  },
  {
    id: 'research',
    label: 'Research',
    icon: Search,
    tinted: true,
    title: 'Research at the pump',
    content: (
      <Prose>
        <p>
          I went on site to interview operators and watch how they
          actually worked. What I saw there led directly to a redesigned onboarding flow.
        </p>
      </Prose>
    ),
  },
  {
    id: 'design',
    label: 'Design',
    icon: PenTool,
    title: 'What I designed',
    content: (
      <>
        <CardGrid
          items={[
            { icon: Fuel, title: 'Fuel dispensing', text: 'The workflow for dispensing fuel at the pump, redesigned for usability.' },
            { icon: Package, title: 'Inventory', text: 'Keeping track of fuel and stock levels.' },
            { icon: ClipboardList, title: 'Shift reporting', text: 'Reporting at the end of each shift.' },
          ]}
        />
        <Figure caption="Wireframe sketches of the three workflows on phone and tablet, redrawn for this page. Not the original design.">
          <div className="grid grid-cols-3 gap-4 md:gap-8 max-w-3xl">
            {phones.map((p) => (
              <img key={p.src} src={p.src} alt={p.alt} width={780} height={1688} loading="lazy" decoding="async" className="w-full h-auto rounded-2xl border border-dark-border bg-white" />
            ))}
          </div>
          <img
            src="/erp-redrawn/petrol-04-inventory-tablet.webp"
            alt="Wireframe: tank levels and deliveries on a tablet"
            width={1600}
            height={1200}
            loading="lazy"
            decoding="async"
            className="mt-8 w-full max-w-3xl h-auto rounded-2xl border border-dark-border bg-white"
          />
        </Figure>
      </>
    ),
  },
  {
    id: 'outcome',
    label: 'Outcome',
    icon: TrendingUp,
    tinted: true,
    title: 'Outcome',
    content: (
      <Prose>
        <p>
          The redesigned onboarding flow cut the time operators took to complete their tasks, and all three
          workflows worked across phones, tablets and desktops.
        </p>
      </Prose>
    ),
  },
];

const PetrolPumpErp = () => (
  <CaseStudyLayout
    eyebrow="Case study · Skytech Hub · 2018"
    title="Petrol Pump ERP"
    intro="An ERP for petrol pumps, used by field operators with little experience of software. I designed the web and mobile apps and redesigned onboarding after watching operators at work."
    facts={[
      { label: 'Role', value: 'UI/UX Designer' },
      { label: 'Timeline', value: 'Feb 2018 – Mar 2019' },
      { label: 'Platforms', value: 'Web and mobile' },
      { label: 'Location', value: 'Pune, India' },
    ]}
    heroVisual={<div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl"><PetrolCover /></div>}
    ndaNote="This page uses a wireframe-style sketch to show what the app covered, not the original screens."
    sections={sections}
    closing={{
      title: 'Designing for people who rarely use software?',
      text: "That's the kind of problem I like most. Let's talk about yours.",
    }}
  />
);

export default PetrolPumpErp;
