import React from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Info, MessageCircle } from 'lucide-react';
import { AppRoute, CurrencyCode, MarketExchangeRates, ServiceItem } from '../types';
import { OfficialMediaFrame } from '../components/OfficialMediaFrame';
import { buildWhatsAppDirectUrl, formatAmountInCurrency } from '../services/api';

interface ServiceDetailPageProps {
  slug: string;
  services: ServiceItem[];
  currency: CurrencyCode;
  fxRates: MarketExchangeRates | null;
  onNavigate: (path: AppRoute) => void;
}

export const ServiceDetailPage: React.FC<ServiceDetailPageProps> = ({
  slug,
  services,
  currency,
  fxRates,
  onNavigate,
}) => {
  const ordered = services.filter((s) => s.active).sort((a, b) => a.order - b.order);
  const service = ordered.find((s) => s.slug === slug);

  if (!service) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-16 space-y-4">
        <h1 className="font-editorial text-3xl font-bold text-[#141414]">Serviço não encontrado</h1>
        <p className="text-sm text-[#525252]">
          A categoria solicitada não está disponível ou foi actualizada pela administração.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/servicos')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar aos Serviços</span>
        </button>
      </div>
    );
  }

  const otherServices = ordered.filter((s) => s.slug !== service.slug).slice(0, 4);

  return (
    <div className="bg-[#FAFAFA] pb-16">
      <section className="bg-white border-b border-[#E5E5E5] py-10 lg:py-14">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 space-y-6">
          <button
            type="button"
            onClick={() => onNavigate('/servicos')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525252] hover:text-[#141414] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Todos os Serviços ({ordered.length})</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 space-y-4">
              <span className="text-xs font-mono font-bold text-[#C8102E]">
                SERVIÇO {service.code} · OHY ANGOLA, LDA.
              </span>
              <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414] leading-tight">
                {service.name}
              </h1>
              <p className="text-sm sm:text-base text-[#404040] leading-relaxed">
                {service.fullDescription}
              </p>

              <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-[#737373] mb-0.5">Referência de Orçamento</p>
                  <p className="font-mono font-semibold text-[#141414] tabular-nums">
                    {service.referencePriceAoa
                      ? formatAmountInCurrency(service.referencePriceAoa, currency, fxRates)
                      : 'Sob análise técnica'}
                  </p>
                  {service.unitLabel && <p className="text-[11px] text-[#525252]">{service.unitLabel}</p>}
                </div>
                <div>
                  <p className="text-[#737373] mb-0.5">Prazo / Disponibilidade</p>
                  <p className="font-semibold text-[#141414]">
                    {service.leadTimeLabel || 'Agendamento directo com a equipa'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(`/orcamento?servico=${encodeURIComponent(service.name)}` as AppRoute)
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#C8102E] text-white text-xs font-medium rounded-lg hover:bg-[#A60D25] cursor-pointer"
                >
                  <span>Pedir Orçamento para este Serviço</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(`/contactos?assunto=${encodeURIComponent(service.name)}` as AppRoute)
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-[#D4D4D8] text-[#141414] text-xs font-medium rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                  <span>Solicitar Informações</span>
                </button>
                <a
                  href={buildWhatsAppDirectUrl(
                    `Olá OHY ANGOLA, gostaria de informações sobre o serviço: ${service.name}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-3 bg-[#166534] text-white text-xs font-medium rounded-lg hover:bg-[#14532D]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden">
                <OfficialMediaFrame
                  src={service.imageUrl}
                  alt={service.name}
                  label={`${service.code} · ${service.name}`}
                  aspectClass="aspect-[4/3]"
                />
              </div>

              <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-3">
                <h2 className="font-editorial text-2xl font-bold text-[#141414]">
                  Principais Soluções Oferecidas
                </h2>
                <ul className="space-y-2.5">
                  {service.solutions.map((sol) => (
                    <li key={sol} className="flex items-start gap-2.5 text-sm text-[#404040]">
                      <CheckCircle2 className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                      <span>{sol}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-6 lg:px-10 pt-12">
        <h3 className="font-editorial text-2xl font-bold text-[#141414] mb-5">
          Outras Áreas de Serviço
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {otherServices.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(`/servicos/${item.slug}`)}
              className="text-left bg-white border border-[#E5E5E5] rounded-xl p-4 hover:border-[#C8102E] transition-colors cursor-pointer"
            >
              <span className="text-[11px] font-mono font-bold text-[#C8102E]">{item.code}</span>
              <p className="text-sm font-bold text-[#141414] mt-1">{item.name}</p>
              <p className="text-xs text-[#525252] mt-1 line-clamp-2">{item.shortDescription}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
