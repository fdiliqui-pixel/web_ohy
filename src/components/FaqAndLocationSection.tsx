import React, { useState } from 'react';
import { ChevronDown, MapPin, Navigation, Phone, Clock, X } from 'lucide-react';
import { COMPANY_INFO } from '../data/ohyData';

const FAQ_ITEMS = [
  {
    q: 'Como funciona a documentação na compra de terrenos e casas inacabadas?',
    a: 'Todos os lotes e imóveis disponibilizados pela Ohy Angola, LDA passam por verificação topográfica e contratual prévia. Na assinatura do contrato de promessa ou transmissão, entregamos a planta georreferenciada, memória descritiva e acompanhamento junto das conservatórias e administrações municipais.',
  },
  {
    q: 'É possível pagar uma moradia ou empreitada por prestações conforme o avanço da obra?',
    a: 'Sim. Para empreitadas de construção civil e conclusão de casas inacabadas aplicamos um plano faseado por metas físicas verificáveis (ex.: 50% na adjudicação/alicerce, 30% na estrutura e cobertura, 20% na entrega das chaves).',
  },
  {
    q: 'Qual é o prazo de entrega para inertes (areia lavada, brita e blocos) em Luanda?',
    a: 'As cargas de 16 m³ ou mais para os municípios de Kilamba Kiaxi, Belas, Talatona, Viana e Cacuaco são entregues entre 24 e 72 horas úteis após confirmação, utilizando camiões basculantes com descarga direta no estaleiro.',
  },
  {
    q: 'Os orçamentos incluem IVA (14%) e qual é a sua validade?',
    a: 'As Faturas Proforma emitidas pela plataforma têm validade de 15 dias corridos. Prestações de serviços de construção, mão-de-obra e fornecimento de inertes incluem o IVA à taxa legal em vigor em Angola (14%); transmissões puras de terrenos ou imóveis seguem o regime específico de SISA.',
  },
  {
    q: 'Como funciona a contratação de trabalhadores eventuais para a minha obra?',
    a: 'Mobilizamos equipas verificadas (pedreiros, armadores de ferro, canalizadores, pintores e ajudantes) em regime semanal ou mensal com supervisão de mestre de obras e faturação formal com o NIF 5171169195.',
  },
];

export const FaqAndLocationSection: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [showLegalModal, setShowLegalModal] = useState(false);

  return (
    <section id="faq-localizacao" className="py-16 lg:py-24 bg-white border-t border-[#E5E5E5]">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left: FAQ Accordion */}
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#C8102E] mb-2">
              05. Perguntas Frequentes
            </p>
            <h2 className="font-editorial text-4xl font-bold text-[#141414] tracking-tight mb-6">
              Esclarecimentos sobre obras, lotes e contratos
            </h2>

            <div className="divide-y divide-[#E5E5E5] border-t border-b border-[#E5E5E5]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left cursor-pointer py-1"
                    >
                      <span className="text-sm font-semibold text-[#141414]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#525252] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#C8102E]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm text-[#404040] leading-relaxed pr-6">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => setShowLegalModal(true)}
                className="text-xs font-medium text-[#525252] underline underline-offset-4 hover:text-[#141414] cursor-pointer"
              >
                Consultar Termos de Orçamento e Política de Privacidade
              </button>
            </div>
          </div>

          {/* Right: Headquarters Interactive Map & Direct Directions */}
          <div className="lg:col-span-6 bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl overflow-hidden">
            <div className="aspect-[16/10] w-full bg-[#E5E5E5]">
              <iframe
                title="Mapa da sede Ohy Angola — Palanca Nova, Luanda"
                src="https://www.openstreetmap.org/export/embed.html?bbox=13.2482%2C-8.8745%2C13.2882%2C-8.8445&layer=mapnik&marker=-8.8595%2C13.2682"
                loading="lazy"
                className="w-full h-full border-0"
              />
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#C8102E] mb-1">
                  Sede &amp; Atendimento Presencial
                </p>
                <h3 className="font-editorial text-2xl font-bold text-[#141414]">
                  Palanca Nova · Edifício Cláudio Lunguêmbia
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#404040]">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                  <span>Kilamba Kiaxi, Luanda, Angola</span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                  <span>Seg a Sáb · 08h00 às 17h30</span>
                </div>
                <div className="flex items-start gap-2 tabular-nums">
                  <Phone className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                  <span>
                    {COMPANY_INFO.phonePrimary} / {COMPANY_INFO.phoneSecondary}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href="https://www.openstreetmap.org/directions?to=-8.8595%2C13.2682"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#141414] text-white text-xs font-medium rounded-lg hover:bg-[#C8102E] transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Abrir Rotas GPS para a Sede</span>
                </a>
                <a
                  href="https://wa.me/244922555353"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D4D4D8] bg-white text-[#141414] text-xs font-medium rounded-lg hover:bg-[#F4F4F5] transition-colors"
                >
                  <span>Agendar Visita Presencial</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Terms & Privacy Modal */}
      {showLegalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Termos de Orçamento e Política de Privacidade"
          onClick={() => setShowLegalModal(false)}
        >
          <div
            className="w-full max-w-xl bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h3 className="font-editorial text-2xl font-bold text-[#141414]">
                Termos de Orçamento &amp; Privacidade
              </h3>
              <button
                type="button"
                onClick={() => setShowLegalModal(false)}
                aria-label="Fechar termos"
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#E5E5E5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-[#404040] leading-relaxed">
              <p>
                <strong>1. Natureza dos Orçamentos:</strong> As estimativas emitidas online pela{' '}
                <strong>{COMPANY_INFO.brandName}</strong> (NIF {COMPANY_INFO.nif}) constituem
                Faturas Proforma preliminares com validade de 15 dias, sujeitas à verificação
                técnica presencial das condições de terreno e acesso.
              </p>
              <p>
                <strong>2. Proteção de Dados Pessoais:</strong> Os dados submetidos (nome, telefone,
                email e localização da obra) destinam-se exclusivamente à elaboração da proposta
                comercial, cálculo logístico e contacto pela nossa equipa técnica, não sendo
                cedidos a terceiros para fins publicitários.
              </p>
              <p>
                <strong>3. Regime Fiscal:</strong> Todos os serviços sujeitos a tributação em
                Angola discriminam o IVA à taxa legal (14%), enquanto a venda direta de terrenos e
                imóveis segue o enquadramento fiscal aplicável em escritura.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
