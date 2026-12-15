import { Link } from 'react-router-dom';
import { LayoutDashboard, Layers, UserCheck, Workflow, Monitor, TrendingUp, Users, MessageSquare, Component, GraduationCap, Presentation, DoorOpen, Building2, ClipboardList, KeyRound, ShoppingBag, Palette, Accessibility, Settings2, ListOrdered, Save, Upload } from 'lucide-react';
import CaseStudyLayout, { Prose, CardGrid, Steps, Results, Figure } from '../../components/caseStudy/CaseStudyLayout';
import { ModuleMap } from '../../components/caseStudy/Illustrations';
import ImagePreview from '../../components/ImagePreview';

// Generic sample screens redrawn in Figma for the portfolio (design-assets/erp-redrawn).
const erpScreens = [
  { src: '/erp-redrawn/01-dashboard.webp', alt: 'Redrawn ERP dashboard with approvals, fee collection and exam figures', label: 'Dashboard' },
  { src: '/erp-redrawn/02-requests-list.webp', alt: 'Redrawn requests list with filters and a detail panel', label: 'Requests list' },
  { src: '/erp-redrawn/03-new-admission-form.webp', alt: 'Redrawn admission form split into four steps', label: 'Form split into steps' },
  { src: '/erp-redrawn/04-approval-detail.webp', alt: 'Redrawn approval detail showing the approval chain', label: 'Approval chain' },
  { src: '/erp-redrawn/05-mobile-approvals.webp', alt: 'Redrawn mobile approvals screen', label: 'Mobile approvals' },
];

// Facts on this page come from the résumé. Screens are redrawn: the product is under NDA.
const sections = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  {
    id: 'product',
    label: 'The product',
    icon: Layers,
    title: 'Six modules, one product',
    content: (
      <>
        <Prose>
          <p>
            Mastersoft's ERP runs the day-to-day work of more than 100 educational institutions in India, the
            Philippines and the US, including one university with more than 50,000 students. It has six core
            modules: Academic, Examination, Finance, Hostel, Library and Reporting. Thousands of people use it
            every day, on the web and on mobile.
          </p>
          <p>
            Each module has its own forms, approval steps and reports. The design job is to make all of
            them feel like one product, so someone who knows one module can find their way around the next.
          </p>
        </Prose>
        <Figure caption="The six modules share one design system. Redrawn for this page.">
          <ModuleMap />
        </Figure>
      </>
    ),
  },
  {
    id: 'portals',
    label: 'The portals',
    icon: DoorOpen,
    tinted: true,
    title: 'One ERP, several front doors',
    content: (
      <>
        <Prose>
          <p>
            The back office is only part of it. Around it sit separate portals for the other people an
            institution deals with, from someone filling in their first application to a graduate years
            later. Each one has its own users, its own jobs to do and its own idea of what "done" looks like.
          </p>
          <p>
            The whole suite is multi-tenant and white-label: one product serves every institution, and each
            brings its own logo, colour and setup. A university in the Philippines and a college in India use the
            same screens, so nothing can depend on one fixed brand colour or one country's way of doing things.
          </p>
        </Prose>
        <div className="mt-10">
          <CardGrid
            items={[
              { icon: Building2, title: 'Admin and staff', text: 'The back office where staff and faculty run academics, admissions, exams, finance, hostels and the rest.' },
              { icon: GraduationCap, title: 'Student self-service', text: 'Requests, exams, fees and payments, timetables and learning, without a trip to the office.' },
              { icon: ClipboardList, title: 'Online admission', text: 'The public journey for applicants and parents: registration, application forms, documents, tests and fee payment.' },
              { icon: Users, title: 'Alumni', text: 'Directory, events, jobs, mentorship and donations, so graduates stay connected to the institution.' },
              { icon: KeyRound, title: 'Sign-in', text: 'One central sign-in, password reset and one-time-password check in front of the portals.' },
              { icon: ShoppingBag, title: 'Short-course storefront', text: 'A public store where anyone can find and pay for short courses and earn credentials.' },
            ]}
          />
        </div>
      </>
    ),
  },
  {
    id: 'role',
    label: 'My role',
    icon: UserCheck,
    title: 'What I do',
    content: (
      <CardGrid
        columns="md:grid-cols-2"
        items={[
          { icon: Layers, title: 'Design across modules and portals', text: 'End-to-end UI/UX for web and mobile, from the first requirement to the screens developers build, in the back office and the portals around it.' },
          { icon: Palette, title: 'Theming and settings', text: "I designed the white-label theming that applies each institution's colour across the product, and the settings people use to make it their own: text size, light and dark mode, right-to-left languages and sidebar style." },
          { icon: Accessibility, title: 'Accessibility', text: 'I brought the student portal up to WCAG 2.2 AA: a skip link, a clear focus ring, status colours dark enough to read, and layouts that hold up with larger text and spacing.' },
          { icon: MessageSquare, title: 'Main design contact for clients', text: 'I run requirement workshops with institutions, present solutions to them, and change the design based on what they tell me.' },
          { icon: Component, title: 'The design system', text: 'I built the shared library of 100+ components that every module now uses.' },
          { icon: GraduationCap, title: 'Mentoring', text: 'I mentor junior designers through critique sessions, design reviews and UX workshops.' },
          { icon: Presentation, title: 'Leadership and pre-sales', text: 'I present designs in C-suite reviews and build prototypes for pre-sales, to win new clients and expand existing contracts.' },
          { icon: Users, title: 'Working in sprints', text: 'I work in Agile/Scrum sprints with product and engineering, so design and development stay in step.' },
        ]}
      />
    ),
  },
  {
    id: 'process',
    label: 'How I work',
    icon: Workflow,
    tinted: true,
    title: 'How a feature gets designed',
    content: (
      <Steps
        items={[
          { title: 'Workshop', text: 'Sit down with the institution to understand what they need and how they work today.' },
          { title: 'Flows and wireframes', text: 'Map the steps and approvals, then sketch the screens.' },
          { title: 'Prototype', text: 'Build a high-fidelity prototype with real interactions, so stakeholders can review and approve it quickly.' },
          { title: 'Build in sprints', text: 'Hand over annotated designs built from the design system, and stay close to development.' },
          { title: 'Listen and adjust', text: 'Take feedback from clients and the people using it, and iterate.' },
        ]}
      />
    ),
  },
  {
    id: 'screens',
    label: 'Screens',
    icon: Monitor,
    title: 'The kind of screens I design',
    content: (
      <>
        <Prose>
          <p>
            Most of the ERP is long forms, approval chains and screens packed with data. The work is
            making those clear: what needs attention, what happens next, and who has to act on it.
          </p>
        </Prose>
        <Figure caption="A requests list with a detail panel. Redrawn in Figma for this page: generic sample screens with made-up data, not client screens.">
          <img
            src="/erp-redrawn/02-requests-list.webp"
            alt="Redrawn requests list with filters, a status column and a detail panel with Approve and Return actions"
            width={1600}
            height={1000}
            loading="lazy"
            decoding="async"
            className="w-full h-auto rounded-xl border border-dark-border shadow-2xl"
          />
        </Figure>
        <div className="mt-10">
          <h3 className="text-lg font-bold mb-4">More redrawn screens</h3>
          <ImagePreview images={erpScreens} title="Redrawn ERP screens" />
        </div>
      </>
    ),
  },
  {
    id: 'admission',
    label: 'Admission',
    icon: ClipboardList,
    tinted: true,
    title: 'A closer look: online admission',
    content: (
      <>
        <Prose>
          <p>
            Admission is when a university meets thousands of applicants at once. At one university with more
            than 50,000 students, the old application was a single long page, and it was hard to use. It also
            didn't cover everything the university needed: its rules change every academic year and from one
            session to the next, and the form couldn't keep up. About 40% of applications were started and
            never finished.
          </p>
          <p>
            Staff felt it too. They had to keep an eye on every step while it was happening and sort out
            problems on the spot.
          </p>
        </Prose>
        <h3 className="text-lg font-bold mt-10 mb-4">What I changed</h3>
        <CardGrid
          columns="md:grid-cols-2"
          items={[
            { icon: Settings2, title: 'Forms the university sets up', text: 'The university configures its own fields and rules for each academic year and session, instead of living with one fixed form.' },
            { icon: ListOrdered, title: 'Four steps, not one long page', text: 'The application is split into four short steps, so each screen asks for less at once.' },
            { icon: Save, title: 'Save and come back', text: 'Applicants can stop partway and pick up where they left off, instead of starting again.' },
            { icon: Upload, title: 'Documents in the form', text: 'Applicants upload their documents as part of the application.' },
          ]}
        />
        <Figure caption="The admission form in four steps, with progress saved as you go. Redrawn in Figma for this page, with made-up data.">
          <img
            src="/erp-redrawn/03-new-admission-form.webp"
            alt="Redrawn admission form on step 2 of 4, Academic details, with a Save as draft link and one field flagged as required"
            width={1600}
            height={1000}
            loading="lazy"
            decoding="async"
            className="w-full h-auto rounded-xl border border-dark-border shadow-2xl"
          />
        </Figure>
        <h3 className="text-lg font-bold mt-10 mb-4">What happened</h3>
        <Results
          items={[
            { value: '12%', label: 'Unfinished applications', note: 'down from about 40%' },
            { value: '7–10 min', label: 'Staff time per application', note: 'down from 15–20 min' },
          ]}
        />
        <p className="mt-8 text-gray-300 leading-relaxed max-w-3xl">
          Problems no longer have to be handled live, in the middle of admissions. When something does need
          help, it comes in as a support ticket.
        </p>
      </>
    ),
  },
  {
    id: 'results',
    label: 'Results',
    icon: TrendingUp,
    title: 'Results',
    content: (
      <>
        <Results
          items={[
            { value: '100+', label: 'Institutions', note: 'use the ERP' },
            { value: '3', label: 'Countries', note: 'India, Philippines, US' },
            { value: '50,000+', label: 'Students', note: 'at the largest university' },
            { value: '30%', label: 'Faster handoff', note: 'from design to development' },
          ]}
        />
        <p className="mt-8 text-gray-300 leading-relaxed max-w-3xl">
          The design system is the part I'm proudest of.{' '}
          <Link to="/projects/erp-design-system" className="text-primary hover:underline">Read how it was built</Link>.
        </p>
      </>
    ),
  },
];

const MastersoftErp = () => (
  <CaseStudyLayout
    eyebrow="Case study · Mastersoft ERP · 2022 – present"
    title="Mastersoft ERP"
    intro="I lead design for a multi-tenant ERP that more than 100 educational institutions in India, the Philippines and the US use to run their academics, exams, finance, hostels and library."
    facts={[
      { label: 'Role', value: 'Sr. Product Designer' },
      { label: 'Timeline', value: 'Jan 2022 – present' },
      { label: 'Platforms', value: 'Web and mobile' },
      { label: 'Markets', value: 'India, Philippines, US' },
    ]}
    heroVisual={
      <div className="aspect-[16/10] rounded-2xl overflow-hidden shadow-2xl border border-dark-border">
        <img
          src="/erp-redrawn/01-dashboard.webp"
          alt="Redrawn ERP dashboard with approvals, fee collection and exam figures"
          width={1600}
          height={1000}
          fetchPriority="high"
          className="w-full h-full object-cover object-left-top"
        />
      </div>
    }
    ndaNote="This product is under NDA, so the screens here are redrawn and simplified. I'm happy to walk you through the real work on a call."
    sections={sections}
    closing={{
      title: 'Want to see the real screens?',
      text: "I can't publish them, but I can walk you through the ERP work on a call: the problems, the trade-offs and how it turned out.",
      next: { to: '/projects/erp-design-system', label: 'Next: the design system' },
    }}
  />
);

export default MastersoftErp;
