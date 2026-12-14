import React from 'react';
import { ArrowRight, CheckCircle2, Compass, Eye, HeartHandshake, MapPin, Target } from 'lucide-react';
import { AppRoute } from '../types';
import { COMPANY_INFO } from '../config/company';
import { SERVICE_NAMES } from '../data/servicesData';
import { OfficialMediaFrame } from '../components/OfficialMediaFrame';
import { buildWhatsAppDirectUrl } from '../services/api';

interface AboutPageProps {
  onNavigate: (path: AppRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const pillars = [
    {
      icon: Target,
      title: 'Missão',
      text: 'Executar projectos de arquitectura, design, construção civil, soluções imobiliárias e serviços técnicos com rigor construtivo, transparência e cumprimento de compromissos.',
    },
    {
      icon: Eye,
      title: 'Visão',
      text: 'Consolidar a OHY ANGOLA, LDA. como referência regional pela qualidade técnica, confiança institucional e solidez na valorização de imóveis e empreendimentos.',
    },
    {
      icon: HeartHandshake,
      title: 'Valores',
      text: 'Responsabilidade técnica, clareza na orçamentação, respeito pelos prazos acordados, ética profissional e valorização contínua das equipas em obra.',
    },
  ];

  const commitments = [
    'Comunicação clara e orçamentos estruturados antes do início de qualquer etapa.',
    'Acompanhamento técnico dedicado desde a concepção arquitectónica até aos acabamentos.',
    'Facturação e documentação regularizada com o NIF oficial 5171169195.',
    'Disponibilidade de atendimento presencial na sede em Palanca Nova, Província da Huíla.',
  ];

  return (
    <div className="bg-[#FAFAFA]">
      {/* Page Header */}
      <section className="bg-white border-b border-[#E5E5E5] py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E]">
              Sobre Nós · {COMPANY_INFO.brandName}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414] leading-tight">
              Engenharia, Arquitectura e Serviços orientados para resultados reais.
            </h1>
            <p className="text-sm sm:text-base text-[#525252] leading-relaxed">
              A <strong>{COMPANY_INFO.brandName}</strong> é uma empresa angolana dedicada às áreas
              de {COMPANY_INFO.activityArea} Sob o lema{' '}
              <em>“{COMPANY_INFO.slogan}”</em>, reunimos capacidade técnica e operacional para
              apoiar clientes particulares e corporativos.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#404040]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MapPin className="w-4 h-4 text-[#C8102E]" />
                {COMPANY_INFO.address}
              </span>
              <span className="font-mono font-semibold text-[#141414]">
                NIF: {COMPANY_INFO.nif}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden shadow-xs">
              <OfficialMediaFrame
                src={COMPANY_INFO.bannerUrl}
                alt="Trabalhos oficiais da OHY ANGOLA, LDA."
                label="Registo Institucional OHY ANGOLA"
                aspectClass="aspect-[4/3]"
              />
              <div className="p-4 bg-[#FAFAFA] border-t border-[#E5E5E5] flex items-center gap-3">
                <img
                  src={COMPANY_INFO.logoUrl}
                  alt="Logótipo oficial OHY ANGOLA"
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto object-contain"
                />
                <span className="text-xs font-medium text-[#525252]">
                  Sede: Município da Palanca, Província da Huíla
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enquadramento Institucional & Missão / Visão / Valores */}
      <section className="py-14 lg:py-16 border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 space-y-10">
          <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C8102E]">
              <Compass className="w-4 h-4" />
              <span>Enquadramento Institucional</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141414]">
              Actuação integrada na Província da Huíla e em projectos sob solicitação
            </h2>
            <p className="text-sm text-[#404040] leading-relaxed">
              Com instalações no Edifício Cláudio Lungêmbia, em Palanca Nova, Município da Palanca,
              a {COMPANY_INFO.brandName} estrutura o seu trabalho através de equipas técnicas e
              operacionais que cobrem desde o desenho inicial e loteamento de terrenos até à
              construção civil, acabamentos, fornecimento de inertes e disponibilização de materiais e
              mão-de-obra para estaleiro.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pillars.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#FEF2F2] text-[#C8102E] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-editorial text-2xl font-bold text-[#141414]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#525252] leading-relaxed">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Compromisso com Clientes & Áreas de Actuação */}
      <section className="py-14 lg:py-16 bg-white">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E]">
              Relação de Confiança
            </p>
            <h2 className="font-editorial text-3xl font-bold text-[#141414]">
              Compromisso com os nossos clientes
            </h2>
            <ul className="space-y-3 pt-2">
              {commitments.map((c) => (
                <li key={c} className="flex items-start gap-2.5 text-sm text-[#404040]">
                  <CheckCircle2 className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
            <div className="pt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/orcamento')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg hover:bg-[#A60D25] cursor-pointer"
              >
                <span>Solicitar Orçamento</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <a
                href={buildWhatsAppDirectUrl(
                  'Olá OHY ANGOLA, gostaria de agendar uma reunião ou visita.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 border border-[#D4D4D8] text-[#141414] text-xs font-medium rounded-lg hover:bg-[#F4F4F5]"
              >
                Falar pelo WhatsApp
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl p-6 sm:p-8 space-y-4">
            <h3 className="font-editorial text-2xl font-bold text-[#141414]">
              9 Áreas de Actuação Oficial
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SERVICE_NAMES.map((name, idx) => (
                <div
                  key={name}
                  className="bg-white border border-[#E5E5E5] rounded-lg px-3.5 py-2.5 text-xs font-medium text-[#141414] flex items-center gap-2"
                >
                  <span className="font-mono text-[#C8102E] font-bold">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{name}</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/servicos')}
              className="text-xs font-semibold text-[#C8102E] hover:underline cursor-pointer pt-1"
            >
              Explorar página completa de serviços →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
