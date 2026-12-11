import React, { useEffect } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { GalleryProject } from '../types';
import { SafeImage } from './SafeImage';
import { ArchitecturalDrawing } from './ArchitecturalDrawing';

interface GalleryLightboxProps {
  project: GalleryProject | null;
  onClose: () => void;
  onRequestSimilarQuote: (project: GalleryProject) => void;
}

export const GalleryLightbox: React.FC<GalleryLightboxProps> = ({
  project,
  onClose,
  onRequestSimilarQuote,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (project) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl bg-white border border-[#E5E5E5] rounded-xl overflow-hidden shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar projeto"
          className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center rounded-lg bg-white/95 border border-[#E5E5E5] text-[#141414] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="aspect-[16/9] w-full bg-[#F4F4F5]">
          {project.imageUrl ? (
            <SafeImage
              src={project.imageUrl}
              alt={project.imageAlt}
              fallbackTitle={project.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <ArchitecturalDrawing
              type={project.schematicType || 'civil-work'}
              title={project.title}
            />
          )}
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#525252] mb-2">
              <span>{project.category}</span>
              <span aria-hidden="true">·</span>
              <span>{project.location}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{project.year}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{project.areaSqm} m²</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{project.durationWeeks} semanas</span>
            </div>

            <h3
              id="lightbox-title"
              className="font-editorial text-3xl font-semibold text-[#141414] mb-3 tracking-tight"
            >
              {project.title}
            </h3>

            <p className="text-sm sm:text-base text-[#404040] leading-relaxed mb-5">
              {project.summary}
            </p>

            <div className="text-xs text-[#525252]">
              <span className="font-semibold text-[#141414] mr-2">Especificações aplicadas:</span>
              {project.materials.join(' · ')}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#E5E5E5] pt-6 lg:pt-0 lg:pl-8 gap-6">
            <div>
              <p className="text-sm italic text-[#141414] leading-relaxed mb-3">
                &ldquo;{project.clientQuote.text}&rdquo;
              </p>
              <div className="text-xs text-[#525252]">
                <span className="font-semibold text-[#141414] block">
                  {project.clientQuote.author}
                </span>
                <span>
                  {project.clientQuote.role}, {project.clientQuote.organization}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onRequestSimilarQuote(project);
                onClose();
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Pedir Orçamento Semelhante</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
