import React from 'react';
import { BlueprintType } from '../types';

interface ArchitecturalDrawingProps {
  type: BlueprintType;
  title: string;
}

export const ArchitecturalDrawing: React.FC<ArchitecturalDrawingProps> = ({ type, title }) => {
  if (type === 'land-plot') {
    return (
      <div
        className="w-full h-full bg-[#F4F4F5] flex flex-col justify-between p-5 select-none"
        role="img"
        aria-label={`Planta topográfica de ${title}`}
      >
        <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
          <span>LOTEAMENTO · TOPOGRAFIA</span>
          <span className="tabular-nums">ESC 1:200</span>
        </div>

        <svg viewBox="0 0 360 190" className="w-full h-auto my-2 text-[#141414]" fill="none">
          {/* Road strip */}
          <rect x="20" y="148" width="320" height="24" fill="#E4E4E7" />
          <line x1="20" y1="148" x2="340" y2="148" stroke="currentColor" strokeWidth="1.2" />
          <line x1="35" y1="160" x2="325" y2="160" stroke="#737373" strokeWidth="1" strokeDasharray="8 6" />
          {/* Three plots, middle highlighted in Ohy Red */}
          <rect x="36" y="34" width="84" height="114" stroke="#737373" strokeWidth="1" />
          <rect x="128" y="24" width="104" height="124" fill="#C8102E" fillOpacity="0.08" stroke="#C8102E" strokeWidth="1.6" />
          <rect x="240" y="34" width="84" height="114" stroke="#737373" strokeWidth="1" />
          {/* Boundary beacons */}
          <circle cx="128" cy="24" r="3" fill="#C8102E" />
          <circle cx="232" cy="24" r="3" fill="#C8102E" />
          <circle cx="128" cy="148" r="3" fill="#C8102E" />
          <circle cx="232" cy="148" r="3" fill="#C8102E" />
          <text x="180" y="82" textAnchor="middle" fill="#C8102E" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            LOTE DISPONÍVEL
          </text>
          <text x="180" y="99" textAnchor="middle" fill="#141414" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            15m × 20m = 300 m²
          </text>
          <text x="180" y="164" textAnchor="middle" fill="#525252" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            ARRUAMENTO DE ACESSO DIRETO
          </text>
        </svg>

        <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
          <span>MARCOS GEORREFERENCIADOS</span>
          <span className="text-[#C8102E]">OHY ANGOLA</span>
        </div>
      </div>
    );
  }

  if (type === 'unfinished-house') {
    return (
      <div
        className="w-full h-full bg-[#F4F4F5] flex flex-col justify-between p-5 select-none"
        role="img"
        aria-label={`Alçado estrutural de ${title}`}
      >
        <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
          <span>ESTRUTURA &amp; ALVENARIA T3</span>
          <span className="tabular-nums">ALÇADO FRONTAL</span>
        </div>

        <svg viewBox="0 0 360 190" className="w-full h-auto my-2 text-[#141414]" fill="none">
          {/* Foundation */}
          <rect x="34" y="152" width="292" height="12" fill="#D4D4D8" stroke="currentColor" strokeWidth="1.2" />
          {/* Main shell walls */}
          <rect x="46" y="54" width="268" height="98" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.4" />
          {/* Roof slab / parapet */}
          <rect x="40" y="42" width="280" height="12" fill="#262626" />
          {/* Structural columns highlighted */}
          <rect x="46" y="54" width="10" height="98" fill="#C8102E" fillOpacity="0.22" stroke="#C8102E" strokeWidth="1" />
          <rect x="175" y="54" width="10" height="98" fill="#C8102E" fillOpacity="0.22" stroke="#C8102E" strokeWidth="1" />
          <rect x="304" y="54" width="10" height="98" fill="#C8102E" fillOpacity="0.22" stroke="#C8102E" strokeWidth="1" />
          {/* Door & window openings */}
          <rect x="82" y="76" width="54" height="44" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
          <rect x="206" y="76" width="38" height="76" stroke="currentColor" strokeWidth="1.2" />
          <rect x="260" y="76" width="32" height="40" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
          {/* Masonry grid texture */}
          <line x1="56" y1="132" x2="206" y2="132" stroke="#A1A1AA" strokeWidth="0.6" />
          <line x1="56" y1="142" x2="206" y2="142" stroke="#A1A1AA" strokeWidth="0.6" />
          <text x="180" y="180" textAnchor="middle" fill="#525252" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            BETÃO ARMADO · BLOCO 20cm · COBERTURA CONCLUÍDA
          </text>
        </svg>

        <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
          <span>PRONTA P/ ACABAMENTOS</span>
          <span className="tabular-nums">135–175 m²</span>
        </div>
      </div>
    );
  }

  if (type === 'aggregates') {
    return (
      <div
        className="w-full h-full bg-[#F4F4F5] flex flex-col justify-between p-5 select-none"
        role="img"
        aria-label={`Diagrama volumétrico de ${title}`}
      >
        <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
          <span>INERTES &amp; MATERIAIS</span>
          <span className="tabular-nums">CARGA 16 m³</span>
        </div>

        <svg viewBox="0 0 360 190" className="w-full h-auto my-2 text-[#141414]" fill="none">
          {/* Material piles */}
          <path d="M30 148 L82 72 L134 148 Z" fill="#E4E4E7" stroke="currentColor" strokeWidth="1.2" />
          <path d="M128 148 L184 58 L240 148 Z" fill="#C8102E" fillOpacity="0.14" stroke="#C8102E" strokeWidth="1.4" />
          {/* Concrete blocks stack */}
          <g stroke="currentColor" strokeWidth="1.1" fill="#FFFFFF">
            <rect x="252" y="116" width="38" height="32" />
            <rect x="290" y="116" width="38" height="32" />
            <rect x="252" y="84" width="38" height="32" />
            <rect x="290" y="84" width="38" height="32" />
          </g>
          <text x="82" y="166" textAnchor="middle" fill="#525252" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            AREIA LAVADA
          </text>
          <text x="184" y="166" textAnchor="middle" fill="#C8102E" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            BRITA BASÁLTICA
          </text>
          <text x="290" y="166" textAnchor="middle" fill="#525252" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            BLOCOS 15/20
          </text>
        </svg>

        <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
          <span>DESCARGA EM ESTALEIRO</span>
          <span>LUANDA · 24–72H</span>
        </div>
      </div>
    );
  }

  if (type === 'workforce') {
    return (
      <div
        className="w-full h-full bg-[#F4F4F5] flex flex-col justify-between p-5 select-none"
        role="img"
        aria-label={`Estrutura de equipa para ${title}`}
      >
        <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
          <span>PRESTAÇÃO DE SERVIÇOS</span>
          <span className="tabular-nums">EQUIPA TÉCNICA</span>
        </div>

        <svg viewBox="0 0 360 190" className="w-full h-auto my-2 text-[#141414]" fill="none">
          {/* Org chart of crew */}
          <rect x="112" y="20" width="136" height="34" rx="4" fill="#141414" />
          <text x="180" y="41" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            MESTRE DE OBRAS
          </text>
          <line x1="180" y1="54" x2="180" y2="76" stroke="currentColor" strokeWidth="1.2" />
          <line x1="65" y1="76" x2="295" y2="76" stroke="currentColor" strokeWidth="1.2" />
          <line x1="65" y1="76" x2="65" y2="92" stroke="currentColor" strokeWidth="1.2" />
          <line x1="180" y1="76" x2="180" y2="92" stroke="currentColor" strokeWidth="1.2" />
          <line x1="295" y1="76" x2="295" y2="92" stroke="currentColor" strokeWidth="1.2" />

          <rect x="20" y="92" width="90" height="46" rx="4" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.1" />
          <text x="65" y="113" textAnchor="middle" fill="#141414" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            PEDREIROS
          </text>
          <text x="65" y="127" textAnchor="middle" fill="#525252" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            Alvenaria / Reboco
          </text>

          <rect x="135" y="92" width="90" height="46" rx="4" fill="#C8102E" fillOpacity="0.08" stroke="#C8102E" strokeWidth="1.2" />
          <text x="180" y="113" textAnchor="middle" fill="#C8102E" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            ARMADORES
          </text>
          <text x="180" y="127" textAnchor="middle" fill="#141414" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            Ferro &amp; Cofragem
          </text>

          <rect x="250" y="92" width="90" height="46" rx="4" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.1" />
          <text x="295" y="113" textAnchor="middle" fill="#141414" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            ACABAMENTOS
          </text>
          <text x="295" y="127" textAnchor="middle" fill="#525252" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            Canaliz. / Pintura
          </text>

          <text x="180" y="168" textAnchor="middle" fill="#525252" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            CONTRATAÇÃO SEMANAL OU MENSAL · PESSOAL VERIFICADO
          </text>
        </svg>

        <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
          <span>MOBILIZAÇÃO EM 48H</span>
          <span>NIF 5171169195</span>
        </div>
      </div>
    );
  }

  // civil-work default
  return (
    <div
      className="w-full h-full bg-[#F4F4F5] flex flex-col justify-between p-5 select-none"
      role="img"
      aria-label={`Corte técnico de ${title}`}
    >
      <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
        <span>CONSTRUÇÃO CIVIL · EMPREITADA</span>
        <span className="tabular-nums">ESC 1:50</span>
      </div>

      <svg viewBox="0 0 360 190" className="w-full h-auto my-2 text-[#141414]" fill="none">
        {/* Two-level architectural frame */}
        <rect x="34" y="146" width="292" height="14" fill="#D4D4D8" stroke="currentColor" strokeWidth="1.2" />
        <rect x="48" y="88" width="264" height="58" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.3" />
        <rect x="48" y="34" width="186" height="54" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.3" />
        {/* Cantilever roof accent */}
        <rect x="42" y="26" width="204" height="8" fill="#C8102E" />
        {/* Terrace railing */}
        <line x1="234" y1="68" x2="312" y2="68" stroke="currentColor" strokeWidth="1" />
        <line x1="254" y1="68" x2="254" y2="88" stroke="currentColor" strokeWidth="1" />
        <line x1="284" y1="68" x2="284" y2="88" stroke="currentColor" strokeWidth="1" />
        <line x1="312" y1="68" x2="312" y2="88" stroke="currentColor" strokeWidth="1" />
        {/* Glazing */}
        <rect x="74" y="98" width="90" height="48" fill="#F4F4F5" stroke="currentColor" strokeWidth="1" />
        <rect x="74" y="44" width="76" height="34" fill="#F4F4F5" stroke="currentColor" strokeWidth="1" />
        <text x="180" y="178" textAnchor="middle" fill="#525252" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
          FUNDAÇÕES · ESTRUTURA · REDE ELÉTRICA &amp; HIDRÁULICA
        </text>
      </svg>

      <div className="flex items-center justify-between text-[11px] font-mono text-[#525252]">
        <span>DIREÇÃO TÉCNICA OHY</span>
        <span>OBRA POR ETAPAS</span>
      </div>
    </div>
  );
};
