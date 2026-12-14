import React from 'react';
import { ArrowRight, Check, Info, MessageCircle } from 'lucide-react';
import { AppRoute, CurrencyCode, MarketExchangeRates, ServiceItem } from '../types';
import { OfficialMediaFrame } from '../components/OfficialMediaFrame';
import { formatAmountInCurrency } from '../services/api';

interface ServicesPageProps {
  services: ServiceItem[];
  currency: CurrencyCode;
  fxRates: MarketExchangeRates | null;
  onChangeCurrency: (c: CurrencyCode) => void;
  onNavigate: (path: AppRoute) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  services,
  currency,
  fxRates,
  onChangeCurrency,
  onNavigate,
}) => {
  const activeServices = services
    .filter((s) => s.active)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="bg-[#FAFAFA]">
      {/* Header */}
      <section className="bg-white border-b border-[#E5E5E5] py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E]">
              Catálogo de Competências · OHY ANGOLA, LDA.
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414]">
              Serviços Especializados &amp; Soluções Técnicas
            </h1>
            <p className="text-sm sm:text-base text-[#525252] leading-relaxed">
              Conheça as 9 categorias de actuação da OHY ANGOLA. Cada área dispõe de ficha técnica
              própria, pedido de informações e solicitação directa de orçamento.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg p-1.5 self-start">
            <span className="text-[11px] font-medium text-[#525252] px-2">Moeda ref.:</span>
            {(['AOA', 'USD', 'EUR'] as CurrencyCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeCurrency(code)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md cursor-pointer transition-colors ${
                  currency === code
                    ? 'bg-[#141414] text-white'
                    : 'text-[#525252] hover:bg-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeServices.map((srv) => (
            <article
              key={srv.id}
              className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <OfficialMediaFrame
                  src={srv.imageUrl}
                  alt={srv.name}
                  label={`${srv.code} · ${srv.name}`}
                  aspectClass="aspect-[16/10]"
                />
                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#C8102E]">
                      CATEGORIA {srv.code}
                    </span>
                    {srv.leadTimeLabel && (
                      <span className="text-[11px] text-[#737373]">{srv.leadTimeLabel}</span>
                    )}
                  </div>

                  <h2 className="font-editorial text-2xl font-bold text-[#141414] leading-snug">
                    {srv.name}
                  </h2>

                  <p className="text-xs text-[#525252] leading-relaxed">{srv.shortDescription}</p>

                  <div className="pt-2 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#141414]">
                      Principais Soluções:
                    </p>
                    <ul className="space-y-1">
                      {srv.solutions.slice(0, 4).map((sol) => (
                        <li key={sol} className="flex items-start gap-2 text-xs text-[#404040]">
                          <Check className="w-3.5 h-3.5 text-[#C8102E] shrink-0 mt-0.5" />
                          <span>{sol}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {srv.referencePriceAoa ? (
                    <div className="pt-2 text-xs font-mono font-semibold text-[#141414] tabular-nums">
                      Desde {formatAmountInCurrency(srv.referencePriceAoa, currency, fxRates)}{' '}
                      <span className="font-sans font-normal text-[#737373]">
                        {srv.unitLabel || ''}
                      </span>
                    </div>
                  ) : (
                    <div className="pt-2 text-xs text-[#737373]">
                      {srv.unitLabel || 'Sob orçamento técnico'}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 pb-6 pt-4 border-t border-[#E5E5E5] space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(`/contactos?assunto=${encodeURIComponent(srv.name)}` as AppRoute)
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 border border-[#D4D4D8] text-[#141414] text-xs font-medium rounded-lg hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>Informações</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(`/orcamento?servico=${encodeURIComponent(srv.name)}` as AppRoute)
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg hover:bg-[#A60D25] transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Pedir Orçamento</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(`/servicos/${srv.slug}`)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#141414] hover:text-[#C8102E] transition-colors cursor-pointer"
                >
                  <span>Abrir página individual do serviço</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
