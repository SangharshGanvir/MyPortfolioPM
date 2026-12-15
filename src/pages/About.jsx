import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, GraduationCap, Users, Lightbulb } from 'lucide-react';
import FadeInSection from '../components/FadeInSection';

// Taken from the résumé (public/Sangharsh_Ganvir_Senior_Product_Designer_Resume.pdf).
// Keep the two in sync when either changes.
const experience = [
  {
    role: 'Sr. Product Designer',
    company: 'Mastersoft ERP Solutions',
    place: 'Nagpur',
    dates: 'Jan 2022 – Present',
    points: [
      'Own the design of a multi-tenant ERP used by 100+ institutions in India, the Philippines and the US, across six modules: Academic, Examination, Finance, Hostel, Library and Reporting. Web and mobile.',
      'Built our design system: 100+ reusable components that cut design-to-development handoff time by about 30%.',
      "Designed the white-label theming and user settings (text size, light and dark mode, right-to-left) across the ERP's portals, and brought the student portal to WCAG 2.2 AA.",
      'Audited the front-end code of every portal against the design system, and proposed one shared set of design tokens to bring colour, type, spacing and accessibility in line.',
      'Run requirement workshops with client institutions, present the designs, and rework them based on what their staff tell us.',
      'Mentor junior designers through design reviews and critique sessions.',
      'Present to leadership, and build prototypes that help the sales team win and grow client accounts.',
    ],
  },
  {
    role: 'UI/UX & Web Designer',
    company: 'Alkurn Technologies',
    place: 'Nagpur',
    dates: 'Apr 2019 – Jan 2022',
    points: [
      'Designed 10+ enterprise and ecommerce products for web and mobile, from discovery through to handoff.',
      'Was often the only designer, running several client projects at the same time.',
      'Set up a wireframe-and-approval step early in each project, which cut down the rounds of revisions.',
    ],
  },
  {
    role: 'UI/UX Designer',
    company: 'Skytech Hub',
    place: 'Pune',
    dates: 'Feb 2018 – Mar 2019',
    points: [
      'Designed a petrol pump ERP for web and mobile, used by field staff who weren\'t used to software.',
      'Interviewed operators on-site, then redesigned onboarding so everyday tasks took less time.',
      'Reworked the fuel dispensing, inventory and shift-report screens.',
    ],
  },
  {
    role: 'UI/UX Designer',
    company: 'World Planet E-Solutions',
    place: 'Nagpur',
    dates: 'Aug 2017 – Feb 2018',
    points: [
      'Designed a consumer video-sharing app from scratch: brand, information architecture, personas and the main journeys.',
      'Designed the feed, discovery, creator profiles and video player, and built an investor-ready prototype.',
    ],
  },
  {
    role: 'UI/UX & Graphic Designer',
    company: 'Chintamani Infocepts',
    place: 'Nagpur',
    dates: 'Jan 2017 – Aug 2017',
    points: [
      'Designed the interface for an RFID asset-tracking platform, plus banners and marketing material for its launch.',
    ],
  },
];

const education = [
  { name: 'Bachelor of Computer Applications', school: 'Indira Gandhi Institute of Technology, Nagpur', year: '2021' },
  { name: 'VFX Artist', school: 'Elixar VFX Studio', year: '2015' },
];

const About = () => {
  return (
    <div className="container-custom section-padding">
      <div className="max-w-4xl mx-auto">
        <FadeInSection>
          <h1 className="section-title">About Me</h1>
          <p className="section-subtitle text-lg md:text-xl lg:text-2xl mb-8 md:mb-12">
            I'm Sangharsh, a product designer based in Nagpur, India. I've been designing software for over nine years, mostly the kind people use at work: ERP systems, admin dashboards and the mobile apps that go with them.
            <br /><br />
            I started out in VFX and motion graphics, moved into UI design in 2017, and found that what I enjoy most is making complicated tools feel simple. The motion background still shows up in the prototypes and micro-interactions I build.
          </p>
        </FadeInSection>

        <div className="space-y-8 md:space-y-12">
          {/* Experience */}
          <FadeInSection delay={100}>
            <div>
              <h2 className="text-2xl md:text-3xl font-bold mb-6 flex items-center gap-3">
                <Briefcase className="text-primary" />
                Experience
              </h2>
              <ol className="space-y-6">
                {experience.map((job) => (
                  <li key={job.company} className="card">
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-3">
                      <h3 className="text-lg md:text-xl font-semibold">
                        {job.role} <span className="text-gray-400 font-normal">· {job.company}, {job.place}</span>
                      </h3>
                      <span className="text-sm text-gray-500 whitespace-nowrap">{job.dates}</span>
                    </div>
                    <ul className="space-y-2 text-gray-400">
                      {job.points.map((point) => (
                        <li key={point} className="flex items-start gap-3">
                          <span className="text-primary mt-1" aria-hidden="true">•</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          </FadeInSection>

          {/* How I lead */}
          <FadeInSection delay={100}>
            <div className="card">
              <h2 className="text-xl md:text-2xl font-bold mb-4 flex items-center gap-3">
                <Users className="text-primary" />
                How I work with teams
              </h2>
              <p className="text-gray-400 leading-relaxed mb-4">
                On an ERP, nobody owns the whole picture. At a college, finance knows fees, the exam cell knows results and IT knows the database. A lot of my job is running workshops with the institutions we build for, so those people agree on how a workflow should run before we design it.
              </p>
              <p className="text-gray-400 leading-relaxed mb-4">
                With product managers, I push to agree on the problem before talking about features. With developers, I'd rather hear "that will take three weeks" early, while the design can still change.
              </p>
              <p className="text-gray-400 leading-relaxed">
                I also mentor the junior designers on the team through regular design reviews. I try to explain the reasoning behind feedback, not just the fix, so the next screen needs less of it.
              </p>
            </div>
          </FadeInSection>

          {/* Problems I like */}
          <FadeInSection delay={100}>
            <div className="space-y-6">
              <h2 className="text-2xl md:text-3xl font-bold flex items-start gap-3">
                <Lightbulb className="text-primary shrink-0 mt-1 md:mt-1.5" aria-hidden="true" />
                Problems I like working on
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card">
                  <h3 className="text-lg font-semibold mb-3">Big forms and long processes</h3>
                  <p className="text-gray-400 leading-relaxed">
                    Admissions, fee collection, hostel allotment. Processes with a dozen steps and three approvals, where one confusing field means a phone call to support.
                  </p>
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold mb-3">Screens full of data</h3>
                  <p className="text-gray-400 leading-relaxed">
                    Reports and dashboards where people need one number quickly, and the other forty columns can wait.
                  </p>
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold mb-3">Keeping a big product consistent</h3>
                  <p className="text-gray-400 leading-relaxed">
                    When six modules have been built by different people over several years, a shared component library is what makes them feel like one product.
                  </p>
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold mb-3">One product, many brands</h3>
                  <p className="text-gray-400 leading-relaxed">
                    Every institution brings its own logo and colour, so the screens can't rely on one brand. Theming has to look right, and stay readable, whatever colour comes in.
                  </p>
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold mb-3">Software everyone can use</h3>
                  <p className="text-gray-400 leading-relaxed">
                    Students, parents and staff use these products on old phones, with tired eyes, or with a keyboard only. Meeting WCAG is where I start, not an extra.
                  </p>
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold mb-3">Making AI explain itself</h3>
                  <p className="text-gray-400 leading-relaxed">
                    My recent case studies look at AI features people can actually trust, because the product shows why it suggested something.
                  </p>
                </div>
              </div>
            </div>
          </FadeInSection>

          {/* Education */}
          <FadeInSection delay={100}>
            <div className="card">
              <h2 className="text-xl md:text-2xl font-bold mb-4 flex items-center gap-3">
                <GraduationCap className="text-primary" />
                Education & training
              </h2>
              <ul className="space-y-3 mb-6">
                {education.map((item) => (
                  <li key={item.name} className="flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span>
                      <span className="text-white">{item.name}</span>
                      <span className="text-gray-400"> · {item.school}</span>
                    </span>
                    <span className="text-sm text-gray-500">{item.year}</span>
                  </li>
                ))}
              </ul>
              <p className="text-gray-400 text-sm">
                <span className="text-white">Languages:</span> English, Hindi and Marathi
              </p>
            </div>
          </FadeInSection>

          <FadeInSection delay={100}>
            <div className="text-center pt-8">
            <Link
              to="/work"
              className="inline-flex items-center gap-2 text-primary hover:gap-4 transition-all font-medium text-lg"
            >
              See the case studies
              <ArrowRight size={20} />
            </Link>
            </div>
          </FadeInSection>
        </div>
      </div>
    </div>
  );
};

export default About;
