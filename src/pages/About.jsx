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
      'Lead design for an ERP used by colleges and universities, across the Finance, Academic, Library, Hostel and Reporting modules.',
      'Set the UX direction for the platform and redesigned the workflows people struggled with most.',
      'Built the shared component library and design system used across our web and mobile products.',
      'Work with product managers and developers to turn requirements into screens that can actually be built.',
    ],
  },
  {
    role: 'UI/UX & Web Designer',
    company: 'Alkurn Technologies',
    place: 'Nagpur',
    dates: 'Apr 2019 – Jan 2022',
    points: [
      'Designed ecommerce platforms, company websites and mobile apps for clients.',
      'Ran user research and turned it into journeys, wireframes and prototypes.',
    ],
  },
  {
    role: 'UI/UX Designer',
    company: 'Skytech Hub',
    place: 'Pune',
    dates: 'Feb 2018 – Mar 2019',
    points: [
      'Designed the web and mobile apps for a petrol pump ERP.',
      'Reworked onboarding over several rounds of usability testing so new users could finish setup faster.',
    ],
  },
];

const education = [
  { name: 'Bachelor of Computer Applications', school: 'Indira Gandhi Institute of Technology', year: '2021' },
  { name: 'Diploma in 3D & 2D Animation', school: 'MSBTE', year: '2014' },
  { name: 'Diploma in Computer Management & Technologies', school: 'MSBTE', year: '2012' },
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
            I started out in animation, moved into web design, and found that what I enjoy most is making complicated tools feel simple. I still write HTML and CSS when it helps a team move faster.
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
                On an ERP, nobody owns the whole picture. Finance knows fees, the exam cell knows results, IT knows the database. A lot of my job is getting those people in a room and agreeing on how one workflow should run before we design it.
              </p>
              <p className="text-gray-400 leading-relaxed mb-4">
                With product managers, I push to agree on the problem before talking about features. With developers, I'd rather hear "that will take three weeks" early, while the design can still change.
              </p>
              <p className="text-gray-400 leading-relaxed">
                I also review work from other designers on the team. I try to give feedback that explains the reasoning, not just the fix, so the next screen needs less of it.
              </p>
            </div>
          </FadeInSection>

          {/* Problems I like */}
          <FadeInSection delay={100}>
            <div className="space-y-6">
              <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
                <Lightbulb className="text-primary" />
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
                    When five modules have been built by different people over several years, a shared component library is what makes them feel like one product.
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
                Education
              </h2>
              <ul className="space-y-3">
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
