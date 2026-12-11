import React, { useEffect } from 'react';
import { X, Plus, Minus, Trash2, ArrowRight } from 'lucide-react';
import { CurrencyCode, MarketExchangeRates, QuoteLineItem } from '../types';
import { formatAmountInCurrency } from './CatalogModal';

interface QuoteDrawerProps {
  isOpen: boolean;
  currency?: CurrencyCode;
  fxRates?: MarketExchangeRates | null;
  onClose: () => void;
  items: QuoteLineItem[];
  onUpdateQty: (lineId: string, delta: number) => void;
  onRemoveItem: (lineId: string) => void;
  onProceedToForm: () => void;
}

export const QuoteDrawer: React.FC<QuoteDrawerProps> = ({
  isOpen,
  currency = 'AOA',
  fxRates = null,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onProceedToForm,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Resumo do Pedido de Orçamento"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full border-l border-[#E5E5E5] shadow-2xl flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#E5E5E5] flex items-center justify-between">
          <div>
            <h3 className="font-editorial text-2xl font-semibold text-[#141414]">
              Lista de Orçamento
            </h3>
            <p className="text-xs text-[#525252] tabular-nums">
              {items.reduce((acc, i) => acc + i.quantity, 0)} item(ns) selecionado(s)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E5E5E5] text-[#141414] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-[#404040] mb-2">
                Ainda não selecionou nenhum serviço, imóvel, terreno ou lote de inertes.
              </p>
              <p className="text-xs text-[#737373]">
                Adicione itens do catálogo ou avance para preencher o formulário de orçamento personalizado.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.lineId}
                className="p-4 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-[#141414]">
                      {item.name}
                    </h4>
                    <p className="text-xs text-[#525252] mt-0.5">
                      {item.specName} · {item.dimensions}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.lineId)}
                    aria-label={`Remover ${item.name}`}
                    className="p-1.5 text-[#737373] hover:text-[#C8102E] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E5E5E5]">
                  <div className="flex items-center border border-[#D4D4D8] rounded-md bg-white">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.lineId, -1)}
                      aria-label="Diminuir quantidade"
                      className="w-8 h-8 flex items-center justify-center text-[#525252] hover:text-[#141414] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-7 text-center text-xs font-mono tabular-nums text-[#141414]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.lineId, 1)}
                      aria-label="Aumentar quantidade"
                      className="w-8 h-8 flex items-center justify-center text-[#525252] hover:text-[#141414] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-sm font-mono font-medium tabular-nums text-[#141414]">
                    {formatAmountInCurrency(item.unitPrice * item.quantity, currency, fxRates)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-6 border-t border-[#E5E5E5] bg-[#FAFAFA] space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#525252]">Estimativa indicativa</span>
            <span className="text-lg font-semibold font-mono tabular-nums text-[#141414]">
              {formatAmountInCurrency(subtotal, currency, fxRates)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onProceedToForm();
            }}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] transition-colors cursor-pointer"
          >
            <span>Finalizar Pedido de Orçamento</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
