import React from 'react';
import { Check, Printer, MessageCircle } from 'lucide-react';
import { MarketExchangeRates, SubmittedQuote } from '../types';
import { COMPANY_INFO } from '../config/company';
import { formatAmountInCurrency, formatKwanza } from '../services/api';

interface ProformaViewProps {
  receipt: SubmittedQuote;
  fxRates?: MarketExchangeRates | null;
  onCreateNew?: () => void;
  actionLabel?: string;
}

export const ProformaView: React.FC<ProformaViewProps> = ({
  receipt,
  fxRates = null,
  onCreateNew,
  actionLabel = 'Novo Pedido de Orçamento',
}) => {
  const isSafeWhatsAppUrl = (url?: string): boolean =>
    Boolean(url && url.startsWith('https://wa.me/'));

  const ivaPercent = Math.round((receipt.ivaRate ?? 0) * 100);

  return (
    <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-10 max-w-4xl mx-auto shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E5E5]">
        <div className="flex items-center gap-4">
          <div className="w-24 h-14 rounded-lg bg-white border border-[#E5E5E5] p-1.5 flex items-center justify-center shrink-0">
            <img
              src={COMPANY_INFO.logoUrl}
              alt="Logótipo oficial OHY ANGOLA"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#166534] mb-0.5">
              <Check className="w-3.5 h-3.5" />
              <span>Registo de Orçamento · {COMPANY_INFO.brandName}</span>
            </div>
            <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-[#141414]">
              Referência #{receipt.referenceId}
            </h3>
            <p className="text-xs text-[#525252]">
              NIF: {COMPANY_INFO.nif} · Emissão: {receipt.createdAt} ·{' '}
              <strong className="text-[#141414]">Validade: {receipt.validUntil}</strong>
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D4D4D8] rounded-lg text-xs font-medium text-[#141414] hover:bg-[#F4F4F5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir / Guardar PDF</span>
          </button>

          {isSafeWhatsAppUrl(receipt.whatsappUrl) && (
            <a
              href={receipt.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#166534] text-white rounded-lg text-xs font-medium hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar via WhatsApp</span>
            </a>
          )}
        </div>
      </div>

      <div className="py-6 grid grid-cols-1 sm:grid-cols-2 gap-6 border-b border-[#E5E5E5] text-xs">
        <div className="space-y-1">
          <p className="font-semibold text-[#141414]">Entidade Emissora</p>
          <p className="text-[#404040] font-medium">{COMPANY_INFO.brandName}</p>
          <p className="text-[#525252]">{COMPANY_INFO.address}</p>
          <p className="text-[#525252] tabular-nums">
            NIF: {COMPANY_INFO.nif} · Tel: {COMPANY_INFO.phonePrimary} / {COMPANY_INFO.phoneSecondary}
          </p>
          <p className="text-[#525252]">{COMPANY_INFO.email}</p>
        </div>

        <div className="space-y-1">
          <p className="font-semibold text-[#141414]">Dados do Solicitante</p>
          <p className="text-[#404040] font-medium">{receipt.customer.fullName}</p>
          <p className="text-[#525252]">
            {receipt.customer.email} ·{' '}
            <span className="tabular-nums">{receipt.customer.phone}</span>
          </p>
          <p className="text-[#525252]">
            Serviço: <strong className="text-[#141414]">{receipt.customer.projectType}</strong>
          </p>
          <p className="text-[#525252]">
            Localização: {receipt.customer.city}
            {receipt.distanceKm ? ` (${receipt.distanceKm} km estimados)` : ''}
          </p>
          <p className="text-[#525252]">Prazo pretendido: {receipt.customer.desiredTimeline}</p>
          {receipt.attachmentName && (
            <p className="text-[#525252]">
              Anexo indicado: {receipt.attachmentName} ({receipt.attachmentSizeKb ?? 0} KB)
            </p>
          )}
        </div>
      </div>

      {receipt.items.length > 0 ? (
        <div className="py-6 border-b border-[#E5E5E5]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E5E5] text-[#525252]">
                  <th className="pb-2.5 font-semibold">Descrição</th>
                  <th className="pb-2.5 font-semibold text-right tabular-nums">Qtd</th>
                  <th className="pb-2.5 font-semibold text-right tabular-nums">Ref. Unitária</th>
                  <th className="pb-2.5 font-semibold text-right tabular-nums">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {receipt.items.map((item) => (
                  <tr key={item.lineId}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#141414]">{item.name}</p>
                      <p className="text-[11px] text-[#525252]">
                        {item.specName} · {item.dimensions}
                      </p>
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-[#141414]">
                      {item.quantity}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-[#525252]">
                      {formatKwanza(item.unitPrice)}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums font-medium text-[#141414]">
                      {formatKwanza(item.unitPrice * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 pt-4 border-t border-[#E5E5E5] space-y-1.5 text-xs max-w-sm ml-auto">
            <div className="flex justify-between text-[#525252]">
              <span>Subtotal Base</span>
              <span className="font-mono tabular-nums">{formatKwanza(receipt.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#525252]">
              <span>Logística Estimada</span>
              <span className="font-mono tabular-nums">{formatKwanza(receipt.logisticsFee)}</span>
            </div>
            <div className="flex justify-between text-[#525252]">
              <span>{ivaPercent > 0 ? `IVA (${ivaPercent}%)` : 'Regime Imobiliário (SISA)'}</span>
              <span className="font-mono tabular-nums">{formatKwanza(receipt.ivaAmount ?? 0)}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-[#141414] pt-2 border-t border-[#E5E5E5]">
              <span>Estimativa de Referência (AOA)</span>
              <span className="font-mono tabular-nums text-[#C8102E]">
                {formatKwanza(receipt.totalEstimated)}
              </span>
            </div>
            {fxRates && (
              <div className="flex justify-between text-[11px] text-[#525252] pt-1 font-mono tabular-nums">
                <span>Equivalência Cambial</span>
                <span>
                  {formatAmountInCurrency(receipt.totalEstimated, 'USD', fxRates)} ·{' '}
                  {formatAmountInCurrency(receipt.totalEstimated, 'EUR', fxRates)}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="py-5 border-b border-[#E5E5E5] text-xs text-[#525252] leading-relaxed">
          Pedido registado sob análise técnica personalizada. A equipa da {COMPANY_INFO.brandName}{' '}
          irá analisar o âmbito descrito e apresentar a proposta detalhada após contacto ou vistoria.
        </div>
      )}

      {receipt.customer.notes && (
        <div className="py-5 border-b border-[#E5E5E5] text-xs">
          <p className="font-semibold text-[#141414] mb-1">Descrição da Solicitação</p>
          <p className="text-[#404040] leading-relaxed whitespace-pre-line">
            {receipt.customer.notes}
          </p>
        </div>
      )}

      <div className="pt-6 flex flex-wrap items-center justify-between gap-4 no-print">
        <span className="text-xs text-[#525252]">
          {receipt.dispatchStatus?.emailSent || receipt.dispatchStatus?.webhookSent
            ? 'Registo guardado na base de dados e notificação automática enviada.'
            : 'Registo guardado na base de dados da OHY ANGOLA. Para resposta imediata, envie também pelo botão WhatsApp.'}
        </span>
        {onCreateNew && (
          <button
            type="button"
            onClick={onCreateNew}
            className="px-5 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg hover:bg-[#A60D25] transition-colors cursor-pointer"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
};
