import { Download, Linkedin, Github, Mail } from 'lucide-react';
import FadeInSection from '../components/FadeInSection';

const Contact = () => {
  const skills = {
    software: [
      'Figma', 'FigJam', 'Adobe XD', 'Photoshop', 'Illustrator', 'InDesign',
      'Miro', 'Notion', 'Jira', 'Confluence', 'Google Analytics',
      'HTML', 'CSS', 'JavaScript'
    ],
    // Matches "Core Competencies" on the résumé.
    methodologies: [
      'Product design (web & mobile)', 'UX strategy', 'Design systems',
      'User research', 'Usability testing', 'Interaction design', 'Prototyping',
      'Wireframing', 'Information architecture', 'Motion & micro-interactions',
      'Agile / Scrum', 'Stakeholder management', 'Mentoring', 'Pre-sales support'
    ]
  };

  const processSteps = [
    {
      title: 'Understand',
      description: 'I talk to the people who will use the product and the people paying for it, and map how the work happens today. The brief usually shifts a little once we\'ve done this.'
    },
    {
      title: 'Decide',
      description: 'We agree on what to fix first and how we\'ll know it worked. I\'d rather ship a smaller first version that\'s right than a big one that\'s vague.'
    },
    {
      title: 'Design',
      description: 'Flows first, then wireframes, then final screens built from shared components. Developers see the work early, so nothing at handoff comes as a surprise.'
    },
    {
      title: 'Follow through',
      description: 'I check the build against the designs, watch how people use it after release, and take what we learn into the next round.'
    }
  ];

  return (
    <div>
      {/* Process Section */}
      <section className="gradient-section bg-dark-card border-b border-dark-border section-padding">
        <div className="container-custom">
          <FadeInSection>
            <h1 className="section-title">How I run a project</h1>
            <p className="section-subtitle">
            The same four stages, whether it's one form or a whole module.
            </p>
          </FadeInSection>

          <FadeInSection delay={100}>
            <div className="grid md:grid-cols-2 gap-8">
            {processSteps.map((step, index) => (
              <div key={step.title} className="card">
                <div className="text-3xl font-bold text-primary mb-4">{String(index + 1).padStart(2, '0')}</div>
                <h3 className="text-2xl font-bold mb-4">{step.title}</h3>
                <p className="text-gray-400 leading-relaxed">{step.description}</p>
              </div>
            ))}
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* Skills Section */}
      <section className="container-custom section-padding">
        <FadeInSection>
          <h2 className="section-title">Tools and methods</h2>
          <p className="section-subtitle">
          What I use day to day.
          </p>
        </FadeInSection>

        <FadeInSection delay={100}>
          <div className="grid md:grid-cols-2 gap-12">
          <div>
            <h3 className="text-2xl font-bold mb-6">Software & Tools</h3>
            <div className="flex flex-wrap gap-3">
              {skills.software.map((skill) => (
                <span 
                  key={skill} 
                  className="px-4 py-2 bg-dark-card border border-dark-border rounded-lg text-sm font-medium hover:border-primary transition-colors"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-6">Methods</h3>
            <div className="flex flex-wrap gap-3">
              {skills.methodologies.map((skill) => (
                <span 
                  key={skill} 
                  className="px-4 py-2 bg-dark-card border border-dark-border rounded-lg text-sm font-medium hover:border-primary transition-colors"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
          </div>
        </FadeInSection>
      </section>

      {/* Contact Section */}
      <section className="bg-dark-card border-t border-dark-border section-padding-sm">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto text-center">
            <FadeInSection>
              <h2 className="heading-xl text-3xl md:text-4xl lg:text-5xl mb-4 md:mb-6">
              Hiring, or have a product that's hard to use?
              </h2>
              <p className="text-gray-400 text-lg mb-12 md:mb-16">
                Email me at{' '}
                <a href="mailto:sangharshganvir88@gmail.com" className="text-primary hover:underline">sangharshganvir88@gmail.com</a>
                {' '}or message me on LinkedIn.
              </p>
            </FadeInSection>

            <FadeInSection delay={100}>
              <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12 md:mb-16">
              <a 
                href="/Sangharsh_Ganvir_Senior_Product_Designer_Resume.pdf" 
                download
                className="btn-primary inline-flex items-center justify-center gap-2"
              >
                <Download size={20} />
                Download CV (PDF)
              </a>
              
              <a 
                href="https://linkedin.com/in/sangharsh-ganvir" 
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary inline-flex items-center justify-center gap-2"
              >
                <Linkedin size={20} />
                View LinkedIn Profile
              </a>
              </div>
            </FadeInSection>

            <FadeInSection delay={300}>
              <div className="mt-12 flex justify-center gap-6">
              <a 
                href="https://linkedin.com/in/sangharsh-ganvir" 
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-primary transition-colors"
                aria-label="LinkedIn"
              >
                <Linkedin size={24} />
              </a>
              <a
                href="mailto:sangharshganvir88@gmail.com"
                className="text-gray-400 hover:text-primary transition-colors"
                aria-label="Email"
              >
                <Mail size={24} />
              </a>
              <a
                href="https://github.com/SangharshGanvir?tab=repositories"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-primary transition-colors"
                aria-label="GitHub"
              >
                <Github size={24} />
              </a>
              </div>
            </FadeInSection>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
