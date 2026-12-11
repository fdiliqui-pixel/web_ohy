import React from 'react';
import { ArrowLeft, ArrowRight, Check, MapPin, Clock, ArrowUpRight } from 'lucide-react';
import {
  BusinessDivision,
  CatalogItem,
  CurrencyCode,
  GalleryProject,
  MarketExchangeRates,
} from '../types';
import { SafeImage } from './SafeImage';
import { ArchitecturalDrawing } from './ArchitecturalDrawing';
import { formatAmountInCurrency } from './CatalogModal';

interface DivisionPageViewProps {
  division: BusinessDivision;
  allDivisions: BusinessDivision[];
  catalogItems: CatalogItem[];
  galleryProjects: GalleryProject[];
  currency: CurrencyCode;
  fxRates: MarketExchangeRates | null;
  onSelectDivision: (slug: string) => void;
  onClose: () => void;
  onConfigureItem: (item: CatalogItem) => void;
  onQuickAdd: (item: CatalogItem) => void;
  onOpenProject: (project: GalleryProject) => void;
  onRequestDivisionQuote: (division: BusinessDivision) => void;
}

export const DivisionPageView: React.FC<DivisionPageViewProps> = ({
  division,
  allDivisions,
  catalogItems,
  galleryProjects,
  currency,
  fxRates,
  onSelectDivision,
  onClose,
  onConfigureItem,
  onQuickAdd,
  onOpenProject,
  onRequestDivisionQuote,
}) => {
  const linkedCatalog = catalogItems.filter((c) => division.catalogIds.includes(c.id));
  const linkedGallery = galleryProjects.filter((g) => division.galleryIds.includes(g.id));

  return (
    <div className="bg-[#FAFAFA] border-b border-[#E5E5E5]">
      {/* Top Division Navigation Bar */}
      <div className="bg-white border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-[#525252]">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 font-medium text-[#141414] hover:text-[#C8102E] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar à Página Principal</span>
            </button>
            <span aria-hidden="true">/</span>
            <span>Divisões Ohy Angola</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#C8102E]">{division.title}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {allDivisions.map((d) => {
              const active = d.slug === division.slug;
              return (
                <button
                  key={d.slug}
                  type="button"
                  onClick={() => onSelectDivision(d.slug)}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#141414] text-white'
                      : 'bg-[#F4F4F5] text-[#525252] hover:text-[#141414]'
                  }`}
                >
                  {d.code}. {d.title.split('&')[0].trim()}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dedicated Division Hero */}
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12 lg:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-10">
          <div className="lg:col-span-7 space-y-5">
            <p className="font-mono text-xs font-semibold text-[#C8102E]">
              DIVISÃO {division.code} · OHY ANGOLA, LDA
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414] tracking-tight leading-[1.04]">
              {division.title}
            </h1>
            <p className="text-base font-medium text-[#525252]">{division.subtitle}</p>
            <p className="text-sm text-[#404040] leading-relaxed">{division.summary}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[#404040]">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]">
                <MapPin className="w-4 h-4 text-[#C8102E] shrink-0" />
                <span>
                  <strong className="text-[#141414]">Cobertura:</strong> {division.coverage}
                </span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]">
                <Clock className="w-4 h-4 text-[#C8102E] shrink-0" />
                <span>
                  <strong className="text-[#141414]">Prazo típico:</strong> {division.typicalTimeline}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <p className="text-xs font-semibold text-[#141414] mb-2.5">
                Entregáveis incluídos nesta divisão:
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#404040]">
                {division.deliverables.map((del) => (
                  <li key={del} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                    <span>{del}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onRequestDivisionQuote(division)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#C8102E] text-white text-xs font-medium rounded-lg hover:bg-[#A60D25] transition-colors cursor-pointer"
              >
                <span>Pedir Orçamento para {division.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 border border-[#D4D4D8] text-[#141414] text-xs font-medium rounded-lg hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                Ver Site Completo
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-[#E5E5E5] bg-[#F4F4F5]">
              {division.imageUrl ? (
                <SafeImage
                  src={division.imageUrl}
                  alt={division.title}
                  fallbackTitle={division.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ArchitecturalDrawing type={division.schematicType} title={division.title} />
              )}
            </div>
          </div>
        </div>

        {/* Linked Catalog Offerings */}
        {linkedCatalog.length > 0 && (
          <div className="space-y-5">
            <h2 className="font-editorial text-3xl font-bold text-[#141414]">
              Serviços e Produtos desta Divisão
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {linkedCatalog.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#E5E5E5] rounded-xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#525252] mb-2">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.leadTimeLabel}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#141414] mb-1.5">{item.name}</h3>
                    <p className="text-sm text-[#404040] leading-relaxed">{item.shortDescription}</p>
                  </div>
                  <div className="pt-4 border-t border-[#F4F4F5] flex items-center justify-between gap-3">
                    <div>
                      <span className="block text-[11px] text-[#737373]">
                        Desde ({item.unitLabel})
                      </span>
                      <span className="text-base font-semibold font-mono tabular-nums text-[#141414]">
                        {formatAmountInCurrency(item.basePrice, currency, fxRates)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onConfigureItem(item)}
                        className="px-3 py-2 text-xs font-medium text-[#404040] border border-[#D4D4D8] rounded-lg hover:text-[#141414] cursor-pointer"
                      >
                        Configurar
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(item)}
                        className="px-3.5 py-2 text-xs font-medium bg-[#141414] text-white rounded-lg hover:bg-[#C8102E] cursor-pointer"
                      >
                        + Orçamento
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Linked Visual Portfolio */}
        {linkedGallery.length > 0 && (
          <div className="space-y-5">
            <h2 className="font-editorial text-3xl font-bold text-[#141414]">
              Portfólio Visual desta Divisão
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {linkedGallery.map((project) => (
                <article
                  key={project.id}
                  className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProject(project)}
                    className="aspect-[16/10] w-full bg-[#EAEAEA] overflow-hidden relative group cursor-pointer text-left"
                  >
                    {project.imageUrl ? (
                      <SafeImage
                        src={project.imageUrl}
                        alt={project.imageAlt}
                        fallbackTitle={project.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <ArchitecturalDrawing
                        type={project.schematicType || 'civil-work'}
                        title={project.title}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex items-end justify-between p-5">
                      <div className="text-white">
                        <p className="text-xs text-white/80 mb-1">
                          {project.location} · {project.areaSqm} m²
                        </p>
                        <h3 className="font-editorial text-2xl font-bold text-white">
                          {project.title}
                        </h3>
                      </div>
                      <span className="w-8 h-8 rounded-lg bg-white text-[#141414] flex items-center justify-center shrink-0">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                  <div className="p-5 text-xs text-[#404040] leading-relaxed">
                    {project.summary}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
