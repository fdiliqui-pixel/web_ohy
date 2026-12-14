import React from 'react';
import {
  ArrowRight,
  Building2,
  Compass,
  FileCheck2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  AppRoute,
  CurrencyCode,
  MarketExchangeRates,
  PortfolioProjectItem,
  ServiceItem,
} from '../types';
import { COMPANY_INFO } from '../config/company';
import { OfficialMediaFrame } from '../components/OfficialMediaFrame';
import { buildWhatsAppDirectUrl, formatAmountInCurrency } from '../services/api';

interface HomePageProps {
  services: ServiceItem[];
  projects: PortfolioProjectItem[];
  currency: CurrencyCode;
  fxRates: MarketExchangeRates | null;
  onNavigate: (path: AppRoute) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  services,
  projects,
  currency,
  fxRates,
  onNavigate,
}) => {
  const featuredServices = services.filter((s) => s.active).slice(0, 6);
  const featuredPortfolio = projects.slice(0, 4);

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="bg-white border-b border-[#E5E5E5] py-12 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E]">
              <span>{COMPANY_INFO.brandName}</span>
              <span className="text-[#D4D4D8]">|</span>
              <span className="text-[#525252]">{COMPANY_INFO.slogan}</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-[#141414] leading-[1.06]">
              {COMPANY_INFO.heroMessage}
            </h1>

            <p className="text-base text-[#525252] leading-relaxed max-w-2xl">
              Actuamos em <strong>{COMPANY_INFO.activityArea}</strong> Com sede em Palanca Nova,
              Província da Huíla, unimos planeamento técnico, execução responsável e acompanhamento
              transparente em cada projecto.
            </p>

            {/* Primary Required CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('/servicos')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] transition-colors cursor-pointer"
              >
                <span>Conheça os nossos serviços</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/portfolio')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#141414] text-white text-sm font-medium rounded-lg hover:bg-[#262626] transition-colors cursor-pointer"
              >
                <span>Explore os nossos projectos</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/orcamento')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-[#D4D4D8] text-[#141414] text-sm font-medium rounded-lg hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                <span>Solicite um orçamento</span>
              </button>
            </div>

            {/* Direct Institutional Contact Line */}
            <div className="pt-4 border-t border-[#E5E5E5] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#525252]">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#C8102E]" />
                {COMPANY_INFO.phonePrimary} · {COMPANY_INFO.phoneSecondary}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C8102E]" />
                Palanca Nova, Província da Huíla
              </span>
              <a
                href={buildWhatsAppDirectUrl(
                  'Olá OHY ANGOLA, LDA. Gostaria de obter informações sobre os vossos serviços.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#166534] hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Atendimento directo WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Official Brand Visual Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl overflow-hidden shadow-xs">
              <OfficialMediaFrame
                src={COMPANY_INFO.bannerUrl}
                alt="Registo oficial de obras e projectos da OHY ANGOLA, LDA."
                label="Fotografia Oficial OHY ANGOLA"
                aspectClass="aspect-[4/3]"
              />
              <div className="p-4 bg-white border-t border-[#E5E5E5] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={COMPANY_INFO.logoUrl}
                    alt="Logótipo oficial OHY ANGOLA"
                    referrerPolicy="no-referrer"
                    className="h-9 w-auto object-contain"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#141414]">
                      {COMPANY_INFO.brandName}
                    </p>
                    <p className="text-[11px] text-[#525252] tabular-nums">
                      NIF: {COMPANY_INFO.nif}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-[#737373]">Material Oficial</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Apresentação Resumida da Empresa */}
      <section className="py-14 lg:py-16 border-b border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E]">
              Identidade Empresarial
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#141414]">
              Compromisso técnico da concepção à entrega em obra
            </h2>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <p className="text-sm text-[#404040] leading-relaxed">
              A <strong>{COMPANY_INFO.brandName}</strong> integra valências de arquitectura, design,
              construção civil, imobiliário e prestação de serviços técnicos. Trabalhamos com
              enfoque na segurança estrutural, clareza contratual e valorização patrimonial para
              particulares, investidores e instituições.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-[#E5E5E5] rounded-xl p-4 space-y-1.5">
                <Building2 className="w-4 h-4 text-[#C8102E]" />
                <p className="text-xs font-semibold text-[#141414]">Construção &amp; Obra</p>
                <p className="text-xs text-[#525252] leading-relaxed">
                  Execução de edificações, acabamentos e apoio técnico em estaleiro.
                </p>
              </div>
              <div className="bg-white border border-[#E5E5E5] rounded-xl p-4 space-y-1.5">
                <Compass className="w-4 h-4 text-[#C8102E]" />
                <p className="text-xs font-semibold text-[#141414]">Arquitectura &amp; Design</p>
                <p className="text-xs text-[#525252] leading-relaxed">
                  Projectos arquitectónicos, design espacial e preparação técnica.
                </p>
              </div>
              <div className="bg-white border border-[#E5E5E5] rounded-xl p-4 space-y-1.5">
                <ShieldCheck className="w-4 h-4 text-[#C8102E]" />
                <p className="text-xs font-semibold text-[#141414]">Imobiliário &amp; Serviços</p>
                <p className="text-xs text-[#525252] leading-relaxed">
                  Loteamentos, imóveis, inertes, aluguer de materiais e mão-de-obra.
                </p>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigate('/sobre')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] hover:underline cursor-pointer"
              >
                <span>Conhecer a OHY ANGOLA, LDA. em detalhe</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Serviços em Destaque */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E] mb-2">
                Principais Áreas de Actuação
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#141414]">
                Serviços em Destaque
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/servicos')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#141414] border border-[#D4D4D8] px-4 py-2.5 rounded-lg hover:bg-[#F4F4F5] transition-colors cursor-pointer self-start"
            >
              <span>Ver todas as 9 áreas de serviço</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredServices.map((srv) => (
              <article
                key={srv.id}
                className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <OfficialMediaFrame
                    src={srv.imageUrl}
                    alt={srv.name}
                    label={`${srv.code} · ${srv.name}`}
                    aspectClass="aspect-[16/10]"
                  />
                  <div className="p-6 space-y-2.5">
                    <span className="text-[11px] font-mono font-semibold text-[#C8102E]">
                      SERVIÇO {srv.code}
                    </span>
                    <h3 className="text-lg font-bold text-[#141414] leading-snug">{srv.name}</h3>
                    <p className="text-xs text-[#525252] leading-relaxed">{srv.shortDescription}</p>
                    {srv.referencePriceAoa ? (
                      <p className="text-xs font-mono font-semibold text-[#141414] tabular-nums pt-1">
                        Ref.: {formatAmountInCurrency(srv.referencePriceAoa, currency, fxRates)}{' '}
                        <span className="font-sans font-normal text-[#737373]">
                          {srv.unitLabel || ''}
                        </span>
                      </p>
                    ) : (
                      <p className="text-xs text-[#737373] pt-1">
                        {srv.unitLabel || 'Sob orçamento técnico'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#E5E5E5] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/servicos/${srv.slug}`)}
                    className="text-xs font-semibold text-[#141414] hover:text-[#C8102E] transition-colors cursor-pointer"
                  >
                    Abrir detalhes
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/orcamento?servico=${encodeURIComponent(srv.name)}` as AppRoute)}
                    className="text-xs font-semibold text-[#C8102E] hover:underline cursor-pointer"
                  >
                    Pedir orçamento
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Galeria de Projectos Seleccionados */}
      <section className="py-16 lg:py-20 bg-[#FAFAFA] border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E] mb-2">
                Portfólio Corporativo
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#141414]">
                Projectos e Espaços de Referência
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/portfolio')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#141414] border border-[#D4D4D8] bg-white px-4 py-2.5 rounded-lg hover:bg-[#F4F4F5] transition-colors cursor-pointer self-start"
            >
              <span>Explorar portfólio completo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredPortfolio.map((proj) => (
              <article
                key={proj.id}
                className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col"
              >
                <OfficialMediaFrame
                  src={proj.imageUrl}
                  alt={proj.title}
                  label={proj.category}
                  aspectClass="aspect-[4/3]"
                />
                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C8102E] mb-1">
                      {proj.category}
                    </p>
                    <h3 className="text-sm font-bold text-[#141414] leading-snug mb-1.5">
                      {proj.title}
                    </h3>
                    <p className="text-xs text-[#525252] leading-relaxed">{proj.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/portfolio')}
                    className="pt-3 text-left text-xs font-semibold text-[#141414] hover:text-[#C8102E] cursor-pointer"
                  >
                    Ver na galeria →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Trust & Quote Conversion Strip */}
      <section className="py-14 lg:py-16 bg-[#141414] text-white">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#FCA5A5]">
              <FileCheck2 className="w-4 h-4" />
              <span>Atendimento Profissional · NIF {COMPANY_INFO.nif}</span>
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold">
              Tem um projecto em vista? Solicite o seu orçamento sem compromisso.
            </h2>
            <p className="text-sm text-[#D4D4D8] leading-relaxed">
              Sede física em {COMPANY_INFO.address} Atendimento presencial, por telefone, e-mail ou
              WhatsApp Business.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/orcamento')}
              className="px-6 py-3 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] transition-colors cursor-pointer"
            >
              Solicitar Orçamento
            </button>
            <a
              href={buildWhatsAppDirectUrl(
                'Olá OHY ANGOLA, gostaria de solicitar um orçamento para o meu projecto.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 bg-white text-[#141414] text-sm font-medium rounded-lg hover:bg-[#F4F4F5] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#166534]" />
              <span>WhatsApp Business</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
