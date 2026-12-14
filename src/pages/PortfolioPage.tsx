import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { AppRoute, PortfolioCategory, PortfolioProjectItem } from '../types';
import { PORTFOLIO_CATEGORIES } from '../data/portfolioData';
import { OfficialMediaFrame } from '../components/OfficialMediaFrame';

interface PortfolioPageProps {
  projects: PortfolioProjectItem[];
  onNavigate: (path: AppRoute) => void;
}

export const PortfolioPage: React.FC<PortfolioPageProps> = ({ projects, onNavigate }) => {
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('Todos');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const ordered = [...projects].sort((a, b) => a.order - b.order);
  const filtered =
    activeCategory === 'Todos'
      ? ordered
      : ordered.filter((p) => p.category === activeCategory);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((idx) => (idx === null ? null : (idx + 1) % filtered.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((idx) =>
          idx === null ? null : (idx - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, filtered.length]);

  const activeLightboxItem =
    lightboxIndex !== null && filtered[lightboxIndex] ? filtered[lightboxIndex] : null;

  return (
    <div className="bg-[#FAFAFA] pb-16">
      <section className="bg-white border-b border-[#E5E5E5] py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E]">
            Portfólio de Projectos · OHY ANGOLA, LDA.
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414]">
            Registo Oficial de Obras, Arquitectura e Serviços
          </h1>
          <p className="text-sm sm:text-base text-[#525252] max-w-3xl leading-relaxed">
            Apresentamos exclusivamente fotografias reais fornecidas pela OHY ANGOLA, LDA. As
            categorias que ainda não possuem registo fotográfico dedicado exibem espaços reservados
            identificados, prontos para actualização através do Painel Administrativo.
          </p>

          {/* Category Filter Tabs */}
          <div className="pt-4 flex flex-wrap gap-2">
            {PORTFOLIO_CATEGORIES.map((cat) => {
              const selected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat);
                    setLightboxIndex(null);
                  }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#141414] text-white border-[#141414]'
                      : 'bg-white text-[#525252] border-[#E5E5E5] hover:border-[#141414] hover:text-[#141414]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-6 lg:px-10 pt-10">
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#E5E5E5] rounded-xl p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#141414]">
              Sem registos publicados nesta categoria.
            </p>
            <p className="text-xs text-[#525252]">
              A equipa da OHY ANGOLA pode publicar novas fotografias directamente a partir do
              Painel Administrativo.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item, idx) => (
              <article
                key={item.id}
                className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative group">
                    <OfficialMediaFrame
                      src={item.imageUrl}
                      alt={item.title}
                      label={item.category}
                      aspectClass="aspect-[4/3]"
                    />
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`Ampliar ${item.title}`}
                      className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-black/70 text-white flex items-center justify-center opacity-90 hover:bg-[#C8102E] transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-6 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C8102E]">
                      {item.category}
                    </p>
                    <h2 className="text-lg font-bold text-[#141414] leading-snug">{item.title}</h2>
                    <p className="text-xs text-[#525252] leading-relaxed">{item.description}</p>
                  </div>
                </div>

                <div className="px-6 pb-5 pt-3 border-t border-[#E5E5E5] flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#737373]">
                    {item.locationNote || 'OHY ANGOLA, LDA.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="font-semibold text-[#141414] hover:text-[#C8102E] cursor-pointer"
                  >
                    Ampliar →
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-12 bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-editorial text-2xl font-bold text-[#141414]">
              Pretende avançar com um projecto semelhante?
            </h3>
            <p className="text-xs text-[#525252]">
              Descreva a sua obra, remodelação, projecto arquitectónico ou necessidade de terreno.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/orcamento')}
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#C8102E] text-white text-xs font-medium rounded-lg hover:bg-[#A60D25] cursor-pointer shrink-0"
          >
            <span>Solicitar Orçamento</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Lightbox Viewer */}
      {activeLightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.title}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-6"
        >
          <div className="bg-white rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-[#E5E5E5] flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C8102E]">
                  {activeLightboxItem.category}
                </p>
                <h3 className="text-sm sm:text-base font-bold text-[#141414]">
                  {activeLightboxItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Fechar visualização ampliada"
                className="w-9 h-9 rounded-lg border border-[#E5E5E5] flex items-center justify-center text-[#141414] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#141414]">
              <OfficialMediaFrame
                src={activeLightboxItem.imageUrl}
                alt={activeLightboxItem.title}
                label={activeLightboxItem.title}
                aspectClass="aspect-[16/10]"
                fit="contain"
              />
            </div>

            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#404040] leading-relaxed">
                  {activeLightboxItem.description}
                </p>
                <p className="text-[11px] text-[#737373]">
                  {activeLightboxItem.locationNote || COMPANY_SHORT_FOOTER}
                </p>
              </div>

              {filtered.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((idx) =>
                        idx === null ? 0 : (idx - 1 + filtered.length) % filtered.length
                      )
                    }
                    aria-label="Anterior"
                    className="w-9 h-9 rounded-lg border border-[#D4D4D8] flex items-center justify-center text-[#141414] hover:bg-[#F4F4F5] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono tabular-nums text-[#525252]">
                    {(lightboxIndex ?? 0) + 1} / {filtered.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((idx) =>
                        idx === null ? 0 : (idx + 1) % filtered.length
                      )
                    }
                    aria-label="Seguinte"
                    className="w-9 h-9 rounded-lg border border-[#D4D4D8] flex items-center justify-center text-[#141414] hover:bg-[#F4F4F5] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const COMPANY_SHORT_FOOTER = 'OHY ANGOLA, LDA. · Material oficial';
