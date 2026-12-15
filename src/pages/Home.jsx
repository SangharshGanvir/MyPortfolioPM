import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Users } from 'lucide-react';
import ProjectCard from '../components/ProjectCard';
import FadeInSection from '../components/FadeInSection';
import { featuredProjects } from '../data/projects';

const Home = () => {
  return (
    <div>
      {/* Hero Section */}
      <section className="gradient-hero">
        <div className="container-custom py-12 md:py-20 lg:py-32">
          <div className="grid lg:grid-cols-[3fr_2fr] gap-8 md:gap-12 lg:gap-16 xl:gap-20 items-center">
          {/* Left Column - Text Content */}
          <div>
            <div className="inline-flex items-center gap-2 px-3 md:px-4 py-1.5 md:py-2 bg-primary/10 border border-primary/30 rounded-full mb-6 md:mb-8">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
              <span className="text-xs md:text-sm text-primary font-medium uppercase tracking-wide">Open to New Opportunities</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-4 md:mb-6 leading-tight">
              Sr. Product Designer
            </h1>
            
            <p className="text-lg sm:text-xl md:text-2xl text-gray-300 mb-6 md:mb-8 leading-relaxed">
              I design software people use to get their work done. Since 2022 I've led design for an ERP that 100+ institutions in India, the Philippines and the US use to run their academics, exams, finance, hostels and library. I like the messy parts: long forms, approval chains and screens packed with data.
            </p>
            
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 md:gap-4 mb-8 md:mb-12">
              <Link to="/work" className="btn-primary inline-flex items-center justify-center gap-2">
                View Selected Work
                <ArrowRight size={20} />
              </Link>
              <a 
                href="/Sangharsh_Ganvir_Senior_Product_Designer_Resume.pdf" 
                download
                className="btn-secondary text-center"
              >
                Download CV
              </a>
            </div>
            
            <div className="grid grid-cols-3 gap-4 md:gap-6">
              <div>
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-1">9+</div>
                <div className="text-xs sm:text-sm text-gray-400 uppercase tracking-wide">Years</div>
                <div className="text-[0.625rem] sm:text-xs text-gray-400 mt-1">Designing for web and mobile</div>
              </div>
              
              <div>
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-1">100+</div>
                <div className="text-xs sm:text-sm text-gray-400 uppercase tracking-wide">Institutions</div>
                <div className="text-[0.625rem] sm:text-xs text-gray-400 mt-1">Use the ERP I design</div>
              </div>

              <div>
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-1">30%</div>
                <div className="text-xs sm:text-sm text-gray-400 uppercase tracking-wide">Faster handoff</div>
                <div className="text-[0.625rem] sm:text-xs text-gray-400 mt-1">From a 100+ component design system</div>
              </div>
            </div>
          </div>
          
          {/* Right Column - Image */}
          <div className="relative max-w-xs sm:max-w-sm mx-auto lg:ml-auto lg:mr-0 mt-8 lg:mt-0">
            <div className="aspect-[3/4] rounded-xl md:rounded-2xl overflow-hidden bg-gradient-to-br from-primary/20 to-transparent border border-dark-border group cursor-pointer">
              <img 
                src="/hero-image.jpeg" 
                alt="Sangharsh G Ganvir - Sr. Product Designer"
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover transition-transform duration-500 ease-in-out group-hover:scale-110"
              />
            </div>
            
            {/* Focus badge */}
            <div className="absolute bottom-4 left-4 right-4 md:bottom-6 md:left-6 md:right-6 bg-dark-card/90 backdrop-blur-md border border-dark-border rounded-lg md:rounded-xl p-3 md:p-4">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-8 h-8 md:w-10 md:h-10 bg-primary rounded-lg flex items-center justify-center flex-shrink-0">
                  <Briefcase className="text-white" size={16} aria-hidden="true" />
                </div>
                <div>
                  <div className="font-semibold text-white text-xs md:text-sm">Sr. Product Designer, Mastersoft ERP</div>
                  <div className="text-[0.625rem] md:text-xs text-gray-400 line-clamp-2">Nagpur, India · since 2022</div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      </section>

      {/* Strategic Leadership Section */}
      <section className="gradient-section bg-dark-card border-y border-dark-border section-padding">
        <div className="container-custom">
          <FadeInSection>
            <h2 className="heading-xl text-3xl md:text-4xl lg:text-5xl mb-4 md:mb-6">What I bring to a team</h2>
            <p className="section-subtitle text-lg md:text-xl lg:text-2xl mb-8 md:mb-12">Most of my work is on products with lots of rules, lots of data, and users who don't have time to learn a new screen.</p>
          </FadeInSection>

          <FadeInSection delay={100}>
            <div className="grid md:grid-cols-2 gap-8 md:gap-12">
            <div>
              <h3 className="text-xl md:text-2xl font-bold mb-4 flex items-center gap-3">
                <Briefcase className="text-primary" />
                I start with the workflow
              </h3>
              <p className="text-gray-400 leading-relaxed">
                Not the screen. Who does this task, how often, and what slows them down? In an ERP the same form can be filled in hundreds of times a day, so a small fix to one step adds up quickly.
              </p>
            </div>

            <div>
              <h3 className="text-xl md:text-2xl font-bold mb-4 flex items-center gap-3">
                <Users className="text-primary" />
                I design with developers, not for them
              </h3>
              <p className="text-gray-400 leading-relaxed">
                I write HTML, CSS and some JavaScript, so I have a fair idea of what's cheap to build and what isn't. I share rough work early and talk through trade-offs with engineers before anything is final.
              </p>
            </div>
            </div>
          </FadeInSection>

          <FadeInSection delay={200}>
            <div className="mt-8 md:mt-12">
              <h3 className="text-lg md:text-xl font-bold mb-6">Where I'm strongest</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              {[
                { title: 'UX strategy', desc: 'Deciding what to fix first, and why, before anyone opens Figma.' },
                { title: 'Complex workflows', desc: 'Breaking big ERP modules into flows people can follow with little or no training.' },
                { title: 'Design systems', desc: 'Shared components that keep web and mobile consistent. At Mastersoft, 100+ of them cut handoff time by about 30%.' },
                { title: 'Research & testing', desc: 'Interviews, on-site visits and quick usability tests before anything gets built.' },
                { title: 'Working with stakeholders', desc: 'Requirement workshops with clients, and design reviews with leadership.' },
                { title: 'Prototyping & motion', desc: 'High-fidelity prototypes and micro-interactions, so people see how it moves, not just how it looks.' },
              ].map((skill) => (
                <div key={skill.title} className="card text-center">
                  <span className="text-xs md:text-sm font-medium block mb-1">{skill.title}</span>
                  <span className="text-[0.625rem] md:text-xs text-gray-500 leading-tight block">{skill.desc}</span>
                </div>
              ))}
              </div>
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* Section Divider */}
      <div className="container-custom"><div className="border-t border-white/[0.06]"></div></div>

      {/* How I Work Section */}
      <section className="container-custom section-padding">
        <FadeInSection>
          <h2 className="heading-xl text-3xl md:text-4xl lg:text-5xl mb-4 md:mb-6">How I Work</h2>
          <p className="section-subtitle text-lg md:text-xl lg:text-2xl mb-8 md:mb-12">Roughly how a project goes when I'm on it.</p>
        </FadeInSection>

        <FadeInSection delay={100}>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          <div className="card">
            <div className="text-3xl font-bold text-primary mb-4">01</div>
            <h3 className="text-lg font-bold mb-3">Watch the work first</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Before I draw anything, I want to see how people do the task today: the spreadsheet open on the side, the note stuck to the monitor, the step everyone skips. That's usually where the real problem is.
            </p>
          </div>

          <div className="card">
            <div className="text-3xl font-bold text-primary mb-4">02</div>
            <h3 className="text-lg font-bold mb-3">Sketch rough, test early</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Low-fidelity flows are cheap to throw away. I'd rather find out a flow is wrong in a ten-minute test than after two sprints of development.
            </p>
          </div>

          <div className="card">
            <div className="text-3xl font-bold text-primary mb-4">03</div>
            <h3 className="text-lg font-bold mb-3">Design inside the limits</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Old data models, tight deadlines, legacy screens nobody wants to touch. I'd rather work those into the design with engineering early than run into them at handoff.
            </p>
          </div>

          <div className="card">
            <div className="text-3xl font-bold text-primary mb-4">04</div>
            <h3 className="text-lg font-bold mb-3">Ship, then look again</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              After release I read the support tickets, talk to the people using it and go back in. A screen is rarely right the first time.
            </p>
          </div>
          </div>
        </FadeInSection>
      </section>

      {/* Section Divider */}
      <div className="container-custom"><div className="border-t border-white/[0.06]"></div></div>

      {/* Featured Projects Section */}
      <section className="container-custom section-padding">
        <FadeInSection>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 md:mb-12 gap-4">
            <div>
              <h2 className="heading-xl text-3xl md:text-4xl lg:text-5xl mb-2 md:mb-4">Featured Projects</h2>
              <p className="body-text text-base md:text-xl">The ERP I design at Mastersoft, the design system behind it, and an AI healthcare concept. The ERP screens are redrawn because of an NDA; I'm happy to show the real work on a call.</p>
            </div>
          
          <Link 
            to="/work" 
            className="hidden md:flex items-center gap-2 text-primary hover:gap-4 transition-all font-medium whitespace-nowrap"
          >
            View All Projects
            <ArrowRight size={20} />
          </Link>
          </div>
        </FadeInSection>
        
        <FadeInSection delay={100}>
          {/* Three columns only once there are enough projects to fill them */}
          <div className={`grid sm:grid-cols-2 gap-6 md:gap-8 ${featuredProjects.length >= 3 ? 'lg:grid-cols-3' : ''}`}>
          {featuredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
          </div>
        </FadeInSection>
        
        <div className="mt-12 text-center md:hidden">
          <Link 
            to="/work" 
            className="inline-flex items-center gap-2 text-primary hover:gap-4 transition-all font-medium"
          >
            View All Projects
            <ArrowRight size={20} />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
