import React, { useState, useEffect } from 'react';
import { X, Plus, Minus, Check } from 'lucide-react';
import { CatalogItem, CurrencyCode, MarketExchangeRates, SpecOptionId } from '../types';
import { SPEC_OPTIONS } from '../data/ohyData';
import { SafeImage } from './SafeImage';
import { ArchitecturalDrawing } from './ArchitecturalDrawing';

interface CatalogModalProps {
  item: CatalogItem | null;
  currency?: CurrencyCode;
  fxRates?: MarketExchangeRates | null;
  onClose: () => void;
  onAddToQuote: (params: {
    item: CatalogItem;
    specId: SpecOptionId;
    dimensions: string;
    unitPrice: number;
    quantity: number;
  }) => void;
}

export const formatKwanza = (val: number) =>
  `${new Intl.NumberFormat('pt-AO', { maximumFractionDigits: 0 }).format(val)} Kz`;

export const formatAmountInCurrency = (
  aoaAmount: number,
  currency: CurrencyCode,
  fxRates?: MarketExchangeRates | null
): string => {
  if (currency === 'USD' && fxRates?.aoaPerUsd) {
    const usd = aoaAmount / fxRates.aoaPerUsd;
    return `$${new Intl.NumberFormat('en-US', {
      minimumFractionDigits: usd < 1000 ? 2 : 0,
      maximumFractionDigits: usd < 1000 ? 2 : 0,
    }).format(usd)} USD`;
  }
  if (currency === 'EUR' && fxRates?.aoaPerEur) {
    const eur = aoaAmount / fxRates.aoaPerEur;
    return `€${new Intl.NumberFormat('pt-PT', {
      minimumFractionDigits: eur < 1000 ? 2 : 0,
      maximumFractionDigits: eur < 1000 ? 2 : 0,
    }).format(eur)} EUR`;
  }
  return formatKwanza(aoaAmount);
};

export const CatalogModal: React.FC<CatalogModalProps> = ({
  item,
  currency = 'AOA',
  fxRates = null,
  onClose,
  onAddToQuote,
}) => {
  const [selectedSpecId, setSelectedSpecId] = useState<SpecOptionId>('padrao-base');
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (item) {
      setSelectedSpecId(item.availableSpecs[0]);
      setSelectedPresetIdx(0);
      setQuantity(1);
    }
  }, [item]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (item) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const activeSpec =
    SPEC_OPTIONS.find((f) => f.id === selectedSpecId) ?? SPEC_OPTIONS[0];
  const activePreset =
    item.dimensionPresets[selectedPresetIdx] ?? item.dimensionPresets[0];

  const calculatedUnitPrice = Math.round(
    (item.basePrice + activePreset.priceDelta) * activeSpec.priceMultiplier
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white border border-[#E5E5E5] rounded-xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes"
          className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center rounded-lg bg-white/95 border border-[#E5E5E5] text-[#141414] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Visual */}
        <div className="lg:col-span-6 bg-[#F4F4F5] min-h-[280px] lg:min-h-[500px] flex items-stretch">
          {item.imageUrl ? (
            <SafeImage
              src={item.imageUrl}
              alt={item.name}
              fallbackTitle={item.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <ArchitecturalDrawing
              type={item.schematicType || 'civil-work'}
              title={item.name}
            />
          )}
        </div>

        {/* Right Specs & Configuration */}
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#525252] mb-2">
              <span>{item.category}</span>
              <span aria-hidden="true">·</span>
              <span>{item.leadTimeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{item.availabilityNote}</span>
            </div>

            <h3
              id="catalog-modal-title"
              className="font-editorial text-3xl font-semibold text-[#141414] mb-3 tracking-tight"
            >
              {item.name}
            </h3>

            <p className="text-sm text-[#404040] leading-relaxed mb-5">
              {item.fullDescription}
            </p>

            {/* Technical Specs */}
            <div className="border-t border-[#E5E5E5] pt-4 mb-5">
              <p className="text-xs font-semibold text-[#141414] mb-2">
                O que está incluído
              </p>
              <ul className="space-y-1.5 text-xs text-[#404040]">
                {item.specifications.map((spec) => (
                  <li key={spec} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Modality Selector */}
            <div className="mb-5">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-[#141414]">Modalidade</span>
                <span className="text-[#525252]">{activeSpec.name}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {item.availableSpecs.map((sid) => {
                  const spec = SPEC_OPTIONS.find((f) => f.id === sid);
                  if (!spec) return null;
                  const active = sid === selectedSpecId;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setSelectedSpecId(sid)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-[#C8102E] bg-[#FEF2F2] text-[#141414] font-medium'
                          : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#A3A3A3]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-xs shrink-0"
                        style={{ backgroundColor: spec.swatchHex }}
                      />
                      <span>{spec.name.split('/')[0].trim()}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dimension / Package Presets */}
            <div>
              <span className="block text-xs font-semibold text-[#141414] mb-2">
                Dimensão / Volume / Escala
              </span>
              <div className="grid grid-cols-1 gap-2">
                {item.dimensionPresets.map((preset, idx) => {
                  const active = idx === selectedPresetIdx;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setSelectedPresetIdx(idx)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#141414] bg-[#F4F4F5] text-[#141414] font-medium'
                          : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#A3A3A3]'
                      }`}
                    >
                      <span>{preset.label}</span>
                      <span className="font-mono tabular-nums text-[#525252]">
                        {preset.priceDelta === 0
                          ? 'Base'
                          : `+${formatAmountInCurrency(
                              Math.round(preset.priceDelta * activeSpec.priceMultiplier),
                              currency,
                              fxRates
                            )}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Add to Quote Footer */}
          <div className="border-t border-[#E5E5E5] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="block text-xs text-[#525252]">
                Valor indicativo ({item.unitLabel})
              </span>
              <span className="text-xl font-semibold text-[#141414] font-mono tabular-nums">
                {formatAmountInCurrency(calculatedUnitPrice * quantity, currency, fxRates)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center border border-[#D4D4D8] rounded-lg bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Diminuir quantidade"
                  className="w-9 h-10 flex items-center justify-center text-[#525252] hover:text-[#141414] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-mono tabular-nums text-[#141414]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Aumentar quantidade"
                  className="w-9 h-10 flex items-center justify-center text-[#525252] hover:text-[#141414] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToQuote({
                    item,
                    specId: selectedSpecId,
                    dimensions: activePreset.dimensions,
                    unitPrice: calculatedUnitPrice,
                    quantity,
                  });
                  onClose();
                }}
                className="px-5 py-2.5 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Adicionar ao Orçamento
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
