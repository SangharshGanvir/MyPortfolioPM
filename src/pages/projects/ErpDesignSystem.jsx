import { LayoutDashboard, HelpCircle, Boxes, FileCode2, RefreshCw, TrendingUp } from 'lucide-react';
import CaseStudyLayout, { Prose, Results, Figure } from '../../components/caseStudy/CaseStudyLayout';
import { DesignSystemCover, ComponentShowcase, HandoffSpec } from '../../components/caseStudy/Illustrations';
import ImagePreview from '../../components/ImagePreview';

// Redrawn in Figma for the portfolio: a generic library and screens built from it.
const librarySheets = [
  { src: '/erp-redrawn/07-foundations.webp', alt: 'Redrawn foundations: colour, type, spacing and radius', label: 'Foundations' },
  { src: '/erp-redrawn/06-components.webp', alt: 'Redrawn components with variants: buttons, badges, fields, table, steps', label: 'Components' },
  { src: '/erp-redrawn/03-new-admission-form.webp', alt: 'A form screen built only from the library', label: 'Built from it: a form' },
  { src: '/erp-redrawn/04-approval-detail.webp', alt: 'An approval screen built only from the library', label: 'Built from it: an approval' },
];

// Facts on this page come from the résumé. Components are redrawn: the library is under NDA.
const sections = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  {
    id: 'why',
    label: 'Why',
    icon: HelpCircle,
    title: 'Why the ERP needed one',
    content: (
      <Prose>
        <p>
          The ERP has six modules, runs on web and mobile, and is designed and built by several people at
          once. Without a shared library, the same table, form or filter gets designed and built again for
          each module, a little differently every time.
        </p>
        <p>
          That costs time twice: once in design, and again in development. It also makes the product harder
          to learn, because the same action can look different from one module to the next.
        </p>
      </Prose>
    ),
  },
  {
    id: 'library',
    label: 'The library',
    icon: Boxes,
    tinted: true,
    title: "What's in it",
    content: (
      <>
        <Prose>
          <p>
            The library has more than 100 reusable components, from colours and buttons to form fields,
            status badges, tables and navigation. Every module is built from the same pieces, which makes it
            the single source of truth for both designers and developers.
          </p>
        </Prose>
        <Figure caption="A sample of the kinds of components in the library. Redrawn for this page; the production library is under NDA.">
          <ComponentShowcase />
        </Figure>
        <div className="mt-10">
          <h3 className="text-lg font-bold mb-2">The redrawn library in Figma</h3>
          <p className="text-gray-400 text-sm mb-4">Variables, text styles and components with variants, and screens built only from them.</p>
          <ImagePreview images={librarySheets} title="Redrawn design system" />
        </div>
      </>
    ),
  },
  {
    id: 'handoff',
    label: 'Handoff',
    icon: FileCode2,
    title: 'Handoff that answers the questions',
    content: (
      <>
        <Prose>
          <p>
            Alongside the library I introduced annotation and handoff guidelines. Developers get the spacing,
            states and behaviour written down next to each design, instead of having to guess or ask. That
            cut the back-and-forth between design and engineering and reduced rework during the build.
          </p>
        </Prose>
        <Figure caption="An example of the kind of notes that go with a component. Redrawn for this page.">
          <HandoffSpec />
        </Figure>
      </>
    ),
  },
  {
    id: 'upkeep',
    label: 'Keeping it alive',
    icon: RefreshCw,
    tinted: true,
    title: 'Keeping it in use',
    content: (
      <Prose>
        <p>
          A design system only helps if people use it. New work goes through design reviews, where screens
          are checked against the library, and those reviews are also where junior designers learn it.
          Because the team works in Agile sprints, the library grows with the product instead of being a
          one-off project.
        </p>
      </Prose>
    ),
  },
  {
    id: 'results',
    label: 'Results',
    icon: TrendingUp,
    title: 'Results',
    content: (
      <Results
        items={[
          { value: '100+', label: 'Reusable components', note: 'used across the ERP' },
          { value: '30%', label: 'Faster handoff', note: 'from design to development' },
          { value: '6', label: 'Modules', note: 'on one source of truth' },
        ]}
      />
    ),
  },
];

const ErpDesignSystem = () => (
  <CaseStudyLayout
    eyebrow="Case study · Mastersoft ERP"
    title="ERP Design System"
    intro="A library of 100+ reusable components that keeps six ERP modules consistent on web and mobile, and cut design-to-development handoff time by about 30%."
    facts={[
      { label: 'Role', value: 'Built and maintain it' },
      { label: 'Scope', value: '6 modules, web and mobile' },
      { label: 'Size', value: '100+ components' },
      { label: 'Tool', value: 'Figma' },
    ]}
    heroVisual={<div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl"><DesignSystemCover /></div>}
    ndaNote="The library belongs to Mastersoft and is under NDA, so the components shown here are redrawn. I'm happy to walk you through the real one on a call."
    sections={sections}
    closing={{
      title: 'Building or fixing a design system?',
      text: "I'm glad to talk through how this one was set up, what I'd do differently, and how to get a team to actually use it.",
      next: { to: '/projects/petrol-pump-erp', label: 'Next: Petrol Pump ERP' },
    }}
  />
);

export default ErpDesignSystem;
