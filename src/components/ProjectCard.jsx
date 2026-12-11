import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { thumbOf } from '../utils/images';

const ProjectCard = ({ project }) => {
  const Cover = project.cover;
  return (
    <Link 
      to={project.link} 
      className="group card cursor-pointer overflow-hidden"
    >
      <div className="image-wrapper aspect-video mb-4">
        {Cover ? (
          <div className="h-full w-full group-hover:scale-105 transition-transform duration-500">
            <Cover />
          </div>
        ) : (
        <img 
          src={thumbOf(project.image)}
          // High-density screens get the full-size image; others keep the 640px thumbnail.
          // (encodeURI: srcset entries are space-separated and some file names contain spaces.)
          srcSet={thumbOf(project.image) !== project.image ? `${encodeURI(thumbOf(project.image))} 640w, ${encodeURI(project.image)} 1600w` : undefined}
          sizes="(min-width: 768px) 45vw, 100vw"
          alt={project.title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        )}
      </div>
      
      <div className="space-y-3">
        {project.domain && (
          <span className="text-[0.625rem] md:text-xs text-primary font-medium uppercase tracking-wider">{project.domain}</span>
        )}
        {!project.domain && (
          <span className="text-[0.625rem] md:text-xs text-primary font-medium uppercase tracking-wider">{project.category}</span>
        )}
        
        <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
          {project.title}
        </h3>

        {project.role && (
          <p className="text-xs text-gray-500">Role: {project.role}</p>
        )}
        
        <p className="text-gray-400 line-clamp-2">
          {project.description}
        </p>

        {project.impact && (
          <p className="text-xs text-gray-500">
            <span className="text-gray-400 font-medium">{project.impactLabel || 'Impact'}:</span> {project.impact}
          </p>
        )}
        
        <div className="flex items-center gap-2 text-primary opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="text-sm font-medium">View Case Study</span>
          <ArrowRight size={16} />
        </div>
      </div>
    </Link>
  );
};

export default ProjectCard;
