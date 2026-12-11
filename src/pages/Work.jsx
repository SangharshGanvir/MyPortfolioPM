import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ProjectCard from '../components/ProjectCard';
import FadeInSection from '../components/FadeInSection';
import { allWorks, earlierWork, workCategories } from '../data/projects';

const Work = () => {
  const [activeCategory, setActiveCategory] = useState('All');
  
  // A filter over two or three projects is just noise; it appears once there is enough work to sort.
  const showFilter = allWorks.length >= 4;

  const filteredProjects = activeCategory === 'All'
    ? allWorks
    : allWorks.filter(project => project.category === activeCategory);

  return (
    <div className="container-custom section-padding">
      <FadeInSection>
        <div className="mb-12 md:mb-16">
          <h1 className="section-title">
            Selected Work
          </h1>
          <p className="section-subtitle text-lg md:text-xl lg:text-2xl max-w-4xl">
          ERP and enterprise work from my jobs, plus two AI product concepts. The ERP work is under NDA,
          so those screens are redrawn; I'm glad to walk you through the real thing on a call.
          </p>
        </div>
      </FadeInSection>

      {/* Category Filter */}
      {showFilter && (
      <FadeInSection delay={100}>
        <div className="mb-8 md:mb-12">
        <h2 className="text-2xl md:text-3xl font-bold mb-4 md:mb-6">Filter by Category</h2>
        <div className="flex flex-wrap gap-4">
          {workCategories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-6 py-2 rounded-lg font-medium transition-all ${
                activeCategory === category
                  ? 'bg-primary text-white'
                  : 'bg-dark-card border border-dark-border text-gray-300 hover:border-primary'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        </div>
      </FadeInSection>
      )}

      {/* Projects Grid */}
      <FadeInSection delay={200}>
        <div className="grid md:grid-cols-2 gap-8">
        {filteredProjects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
        </div>
      </FadeInSection>

      {filteredProjects.length === 0 && (
        <div className="text-center py-20">
          <p className="text-gray-400 text-lg">No projects found in this category.</p>
        </div>
      )}

      {/* Earlier work: no case studies, just what it was */}
      <FadeInSection>
        <div className="mt-16 md:mt-24">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">Earlier work</h2>
          <p className="text-gray-400 mb-8">Where I worked before Mastersoft, newest first. Happy to talk about any of it.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {earlierWork.map((item) => (
              <div key={item.company} className="card">
                <p className="text-xs text-primary font-medium uppercase tracking-wider mb-2">{item.years}</p>
                <h3 className="text-lg font-bold">{item.company}</h3>
                <p className="text-xs text-gray-500 mb-3">{item.role}</p>
                <p className="text-gray-400 text-sm leading-relaxed">{item.text}</p>
                {item.link && (
                  <Link to={item.link} className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
                    Read the case study
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </FadeInSection>
    </div>
  );
};

export default Work;
