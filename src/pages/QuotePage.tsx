import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  MapPin,
  Paperclip,
  Plus,
  Trash2,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  AttachmentMetadata,
  CurrencyCode,
  LogisticsEstimate,
  MarketExchangeRates,
  QuoteFormData,
  QuoteLineItem,
  ServiceItem,
  ServiceName,
  SubmittedQuote,
} from '../types';
import { SERVICE_NAMES } from '../data/servicesData';
import { COMPANY_INFO } from '../config/company';
import {
  calculateLogisticsApi,
  formatAmountInCurrency,
  formatKwanza,
  submitQuoteApi,
} from '../services/api';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ProformaView } from '../components/ProformaView';

interface QuotePageProps {
  services: ServiceItem[];
  currency: CurrencyCode;
  fxRates: MarketExchangeRates | null;
  initialServiceName?: string | null;
  onChangeCurrency: (c: CurrencyCode) => void;
}

const REFERENCE_CATALOG_IDS = new Set([
  'construcao-civil',
  'compra-venda-imoveis',
  'comercializacao-inertes',
  'trabalhadores-eventuais',
]);

export const QuotePage: React.FC<QuotePageProps> = ({
  services,
  currency,
  fxRates,
  initialServiceName,
  onChangeCurrency,
}) => {
  const matchedService: ServiceName = SERVICE_NAMES.includes(initialServiceName as ServiceName)
    ? (initialServiceName as ServiceName)
    : 'Construção civil e obras públicas';

  const [form, setForm] = useState<QuoteFormData>({
    fullName: '',
    phone: '',
    email: '',
    projectType: matchedService,
    city: '',
    desiredTimeline: '1–3 meses',
    installationRegion: 'Província da Huíla (Palanca / Lubango)',
    notes: '',
    honeypot: '',
  });

  useEffect(() => {
    if (initialServiceName && SERVICE_NAMES.includes(initialServiceName as ServiceName)) {
      setForm((prev) => ({ ...prev, projectType: initialServiceName as ServiceName }));
    }
  }, [initialServiceName]);

  const [items, setItems] = useState<QuoteLineItem[]>([]);
  const [selectedRefSlug, setSelectedRefSlug] = useState<string>('construcao-civil');
  const [selectedRefQty, setSelectedRefQty] = useState<number>(1);
  const [selectedRefNote, setSelectedRefNote] = useState<string>('');

  const [attachmentMeta, setAttachmentMeta] = useState<AttachmentMetadata | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const [logisticsLoading, setLogisticsLoading] = useState(false);
  const [logisticsError, setLogisticsError] = useState<string | null>(null);
  const [logisticsEstimate, setLogisticsEstimate] = useState<LogisticsEstimate | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmittedQuote | null>(null);

  const estimableServices = services.filter(
    (s) => s.active && REFERENCE_CATALOG_IDS.has(s.id) && typeof s.referencePriceAoa === 'number'
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAttachmentError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setAttachmentMeta(null);
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setAttachmentError('Formato não suportado. Utilize JPG, PNG, WebP ou PDF.');
      e.target.value = '';
      setAttachmentMeta(null);
      return;
    }

    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      setAttachmentError('O ficheiro excede o limite de 10 MB.');
      e.target.value = '';
      setAttachmentMeta(null);
      return;
    }

    setAttachmentMeta({
      name: file.name.slice(0, 160),
      type: file.type.slice(0, 80),
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    });
  };

  const handleAddReferenceLine = () => {
    const srv = estimableServices.find((s) => s.id === selectedRefSlug);
    if (!srv || !srv.referencePriceAoa) return;
    const qty = Math.max(1, Math.min(500, Math.round(selectedRefQty || 1)));
    const newLine: QuoteLineItem = {
      lineId: `${srv.id}__${Date.now()}`,
      catalogId: srv.id,
      name: srv.name,
      category: srv.name,
      specId: 'padrao-base',
      specName: 'Referência Técnica OHY ANGOLA',
      dimensions: selectedRefNote.trim() || srv.unitLabel || 'Sob especificação',
      unitPrice: srv.referencePriceAoa,
      quantity: qty,
      leadTimeWeeks: srv.id === 'construcao-civil' ? 12 : 2,
    };
    setItems((prev) => [...prev, newLine]);
    setSelectedRefQty(1);
    setSelectedRefNote('');
  };

  const handleEstimateLocation = async () => {
    setLogisticsError(null);
    if (form.city.trim().length < 2) {
      setLogisticsError('Indique primeiro a localização do projecto (ex.: Palanca, Lubango, Huíla).');
      return;
    }
    setLogisticsLoading(true);
    try {
      const estimate = await calculateLogisticsApi(form.city.trim());
      setLogisticsEstimate(estimate);
    } catch (err) {
      setLogisticsError(
        err instanceof Error ? err.message : 'Não foi possível estimar a distância rodoviária.'
      );
    } finally {
      setLogisticsLoading(false);
    }
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const digits = form.phone.replace(/\D/g, '');

    if (form.fullName.trim().length < 3) {
      errs.fullName = 'Indique o seu nome completo (mínimo 3 caracteres).';
    }
    if (digits.length < 9) {
      errs.phone = 'Indique um número de telefone angolano válido (mínimo 9 dígitos).';
    }
    if (!emailRegex.test(form.email.trim())) {
      errs.email = 'Indique um endereço de e-mail válido.';
    }
    if (form.city.trim().length < 2) {
      errs.city = 'Indique a localização do projecto (município, bairro ou província).';
    }
    if (form.notes.trim().length < 10) {
      errs.notes = 'Descreva a sua solicitação com pelo menos 10 caracteres.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const apiResponse = await submitQuoteApi({
        customer: form,
        items,
        customLogisticsFee: logisticsEstimate ? logisticsEstimate.logisticsFeeAoa : null,
        distanceKm: logisticsEstimate ? logisticsEstimate.distanceKm : null,
        resolvedAddress: logisticsEstimate ? logisticsEstimate.resolvedAddress : null,
        attachmentMeta,
      });

      const verifiedReceipt: SubmittedQuote = {
        ...apiResponse.receipt,
        whatsappUrl: apiResponse.whatsappUrl,
        dispatchStatus: apiResponse.dispatchStatus,
        currencyUsed: currency,
      };

      const firestoreDocId = `${verifiedReceipt.referenceId}_${Date.now()}`;
      const quotePath = `quotes/${firestoreDocId}`;
      try {
        await setDoc(doc(db, 'quotes', firestoreDocId), {
          referenceId: verifiedReceipt.referenceId,
          fullName: verifiedReceipt.customer.fullName,
          email: verifiedReceipt.customer.email,
          phone: verifiedReceipt.customer.phone,
          city: verifiedReceipt.customer.city,
          projectType: verifiedReceipt.customer.projectType,
          desiredTimeline: verifiedReceipt.customer.desiredTimeline,
          installationRegion: verifiedReceipt.customer.installationRegion,
          notes: verifiedReceipt.customer.notes,
          attachmentName: verifiedReceipt.attachmentName ?? null,
          attachmentType: verifiedReceipt.attachmentType ?? null,
          attachmentSizeKb: verifiedReceipt.attachmentSizeKb ?? null,
          items: verifiedReceipt.items,
          subtotal: verifiedReceipt.subtotal,
          logisticsFee: verifiedReceipt.logisticsFee,
          ivaRate: verifiedReceipt.ivaRate,
          ivaAmount: verifiedReceipt.ivaAmount,
          totalEstimated: verifiedReceipt.totalEstimated,
          maxLeadTimeWeeks: verifiedReceipt.maxLeadTimeWeeks,
          distanceKm: verifiedReceipt.distanceKm ?? null,
          resolvedAddress: verifiedReceipt.resolvedAddress ?? null,
          currencyUsed: currency,
          status: 'novo',
          validUntil: verifiedReceipt.validUntil,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (fsErr) {
        try {
          handleFirestoreError(fsErr, OperationType.CREATE, quotePath);
        } catch {
          throw new Error(
            'A validação do servidor ocorreu, mas não foi possível gravar o pedido na base de dados. Tente novamente.'
          );
        }
      }

      setReceipt({ ...verifiedReceipt, docId: firestoreDocId });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Não foi possível transmitir o seu pedido de orçamento. Verifique a sua ligação.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setReceipt(null);
    setItems([]);
    setAttachmentMeta(null);
    setLogisticsEstimate(null);
    setSubmitError(null);
    setFieldErrors({});
    setForm((prev) => ({
      ...prev,
      notes: '',
      honeypot: '',
    }));
  };

  const localSubtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  if (receipt) {
    return (
      <div id="orcamento" className="bg-[#FAFAFA] py-12 lg:py-16 min-h-[75vh]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 space-y-6">
          <div className="max-w-4xl mx-auto bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl p-4 flex items-start gap-3 text-xs text-[#166534] no-print">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Pedido de orçamento registado com sucesso (Referência #{receipt.referenceId}).
              </p>
              <p className="mt-0.5">
                Os seus dados foram gravados no sistema da {COMPANY_INFO.brandName}. Pode imprimir o
                documento abaixo ou enviar o resumo directamente para o WhatsApp da empresa.
              </p>
            </div>
          </div>

          <ProformaView receipt={receipt} fxRates={fxRates} onCreateNew={resetForm} />
        </div>
      </div>
    );
  }

  return (
    <div id="orcamento" className="bg-[#FAFAFA] pb-16">
      <section className="bg-white border-b border-[#E5E5E5] py-12 lg:py-14">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E]">
              Captação Técnica · {COMPANY_INFO.brandName}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414]">
              Solicitar Orçamento
            </h1>
            <p className="text-sm sm:text-base text-[#525252] leading-relaxed">
              Preencha o formulário abaixo com os dados do seu projecto. Todos os pedidos ficam
              registados com número de referência para análise pela equipa técnica e podem ser
              encaminhados directamente para o WhatsApp empresarial.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg p-1.5 self-start">
            <span className="text-[11px] font-medium text-[#525252] px-2">Moeda:</span>
            {(['AOA', 'USD', 'EUR'] as CurrencyCode[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChangeCurrency(c)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md cursor-pointer ${
                  currency === c ? 'bg-[#141414] text-white' : 'text-[#525252] hover:bg-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-6 lg:px-10 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="border-b border-[#E5E5E5] pb-4 flex items-center justify-between gap-4">
            <h2 className="font-editorial text-2xl font-bold text-[#141414]">
              Dados da Solicitação
            </h2>
            <span className="text-[11px] text-[#737373]">* Campos obrigatórios</span>
          </div>

          {/* Honeypot anti-bot field */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="quote-website-hp">Website</label>
            <input
              id="quote-website-hp"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.honeypot || ''}
              onChange={(e) => setForm((f) => ({ ...f, honeypot: e.target.value }))}
            />
          </div>

          {submitError && (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg p-4 flex items-start gap-2.5 text-xs"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="quote-fullName" className="block text-xs font-semibold text-[#141414] mb-1.5">
                Nome completo *
              </label>
              <input
                id="quote-fullName"
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                placeholder="Ex.: António Manuel"
                className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
              />
              {fieldErrors.fullName && (
                <p className="text-[11px] text-[#C8102E] mt-1">{fieldErrors.fullName}</p>
              )}
            </div>

            <div>
              <label htmlFor="quote-phone" className="block text-xs font-semibold text-[#141414] mb-1.5">
                Número de telefone *
              </label>
              <input
                id="quote-phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+244 9XX XXX XXX"
                className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
              />
              {fieldErrors.phone && (
                <p className="text-[11px] text-[#C8102E] mt-1">{fieldErrors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="quote-email" className="block text-xs font-semibold text-[#141414] mb-1.5">
                Endereço de e-mail *
              </label>
              <input
                id="quote-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="nome@exemplo.com"
                className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
              />
              {fieldErrors.email && (
                <p className="text-[11px] text-[#C8102E] mt-1">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="quote-service" className="block text-xs font-semibold text-[#141414] mb-1.5">
                Serviço pretendido *
              </label>
              <select
                id="quote-service"
                value={form.projectType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, projectType: e.target.value as ServiceName }))
                }
                className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm text-[#141414] bg-white focus:outline-none focus:border-[#141414]"
              >
                {SERVICE_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-8">
              <label htmlFor="quote-city" className="block text-xs font-semibold text-[#141414] mb-1.5">
                Localização do projecto *
              </label>
              <input
                id="quote-city"
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                placeholder="Ex.: Palanca, Lubango, Província da Huíla"
                className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
              />
              {fieldErrors.city && (
                <p className="text-[11px] text-[#C8102E] mt-1">{fieldErrors.city}</p>
              )}
            </div>

            <div className="sm:col-span-4">
              <button
                type="button"
                onClick={handleEstimateLocation}
                disabled={logisticsLoading}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-xs font-medium text-[#141414] hover:bg-[#F4F4F5] disabled:opacity-50 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#C8102E]" />
                <span>{logisticsLoading ? 'A localizar...' : 'Verificar Distância'}</span>
              </button>
            </div>
          </div>

          {logisticsError && (
            <p className="text-xs text-[#C8102E]">{logisticsError}</p>
          )}
          {logisticsEstimate && (
            <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg p-3.5 text-xs text-[#404040] space-y-1">
              <p className="font-semibold text-[#141414]">
                Localização verificada ({logisticsEstimate.source}):
              </p>
              <p>{logisticsEstimate.resolvedAddress}</p>
              <p className="font-mono tabular-nums text-[#525252]">
                Distância estimada desde a sede: {logisticsEstimate.distanceKm} km · Logística ref.:{' '}
                {formatAmountInCurrency(logisticsEstimate.logisticsFeeAoa, currency, fxRates)}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="quote-timeline" className="block text-xs font-semibold text-[#141414] mb-1.5">
                Prazo pretendido
              </label>
              <select
                id="quote-timeline"
                value={form.desiredTimeline}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    desiredTimeline: e.target.value as QuoteFormData['desiredTimeline'],
                  }))
                }
                className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm text-[#141414] bg-white focus:outline-none focus:border-[#141414]"
              >
                <option value="Imediato (15–30 dias)">Imediato (15–30 dias)</option>
                <option value="1–3 meses">1–3 meses</option>
                <option value="Flexível">Flexível</option>
              </select>
            </div>

            <div>
              <label htmlFor="quote-region" className="block text-xs font-semibold text-[#141414] mb-1.5">
                Região / Província de execução
              </label>
              <input
                id="quote-region"
                type="text"
                value={form.installationRegion}
                onChange={(e) => setForm((f) => ({ ...f, installationRegion: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="quote-notes" className="block text-xs font-semibold text-[#141414] mb-1.5">
              Descrição detalhada da solicitação *
            </label>
            <textarea
              id="quote-notes"
              rows={5}
              required
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Indique dimensões aproximadas do terreno ou edificação, estado actual da obra, tipo de material ou objectivo pretendido..."
              className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm text-[#141414] focus:outline-none focus:border-[#141414]"
            />
            {fieldErrors.notes && (
              <p className="text-[11px] text-[#C8102E] mt-1">{fieldErrors.notes}</p>
            )}
          </div>

          {/* Attachment Field */}
          <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg p-4 space-y-2">
            <label
              htmlFor="quote-attachment"
              className="flex items-center gap-2 text-xs font-semibold text-[#141414] cursor-pointer"
            >
              <Paperclip className="w-4 h-4 text-[#C8102E]" />
              <span>Anexar fotografia, planta ou documento (opcional · máx. 10 MB)</span>
            </label>
            <input
              id="quote-attachment"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFileChange}
              className="block w-full text-xs text-[#525252] file:mr-3 file:py-2 file:px-3 file:rounded-md file:border file:border-[#D4D4D8] file:text-xs file:font-medium file:bg-white file:text-[#141414] hover:file:bg-[#F4F4F5]"
            />
            {attachmentError && <p className="text-[11px] text-[#C8102E]">{attachmentError}</p>}
            {attachmentMeta && (
              <p className="text-[11px] text-[#166534] font-medium">
                Ficheiro seleccionado: {attachmentMeta.name} ({attachmentMeta.sizeKb} KB). O registo
                do anexo fica associado ao seu pedido para envio complementar via WhatsApp ou
                e-mail.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-8 py-3.5 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'A validar e registar pedido...' : 'Enviar Pedido de Orçamento'}
          </button>
        </form>

        {/* Optional Reference Estimator Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C8102E]">
              <Calculator className="w-4 h-4" />
              <span>Referência Estimada (Opcional)</span>
            </div>
            <p className="text-xs text-[#525252] leading-relaxed">
              Se desejar incluir uma estimativa base para itens com tabela de referência, adicione
              abaixo antes de submeter. Caso contrário, envie apenas a descrição do projecto.
            </p>

            {estimableServices.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-[#E5E5E5]">
                <div>
                  <label htmlFor="ref-item-select" className="block text-[11px] font-semibold text-[#141414] mb-1">
                    Item de referência
                  </label>
                  <select
                    id="ref-item-select"
                    value={selectedRefSlug}
                    onChange={(e) => setSelectedRefSlug(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs bg-white text-[#141414]"
                  >
                    {estimableServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({formatKwanza(s.referencePriceAoa || 0)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="ref-qty" className="block text-[11px] font-semibold text-[#141414] mb-1">
                      Qtd
                    </label>
                    <input
                      id="ref-qty"
                      type="number"
                      min={1}
                      max={500}
                      value={selectedRefQty}
                      onChange={(e) => setSelectedRefQty(Number(e.target.value))}
                      className="w-full px-2.5 py-2 border border-[#D4D4D8] rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="col-span-2">
                    <label htmlFor="ref-note" className="block text-[11px] font-semibold text-[#141414] mb-1">
                      Medida / Nota
                    </label>
                    <input
                      id="ref-note"
                      type="text"
                      value={selectedRefNote}
                      onChange={(e) => setSelectedRefNote(e.target.value)}
                      placeholder="Ex.: 120 m² / 2 cargas"
                      className="w-full px-2.5 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddReferenceLine}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 border border-[#141414] text-[#141414] text-xs font-semibold rounded-lg hover:bg-[#141414] hover:text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar à Estimativa</span>
                </button>
              </div>
            )}

            {items.length > 0 && (
              <div className="pt-3 border-t border-[#E5E5E5] space-y-2.5">
                {items.map((item) => (
                  <div
                    key={item.lineId}
                    className="flex items-start justify-between gap-2 text-xs bg-[#FAFAFA] p-2.5 rounded-lg"
                  >
                    <div>
                      <p className="font-semibold text-[#141414]">{item.name}</p>
                      <p className="text-[11px] text-[#525252]">
                        {item.quantity} × {formatKwanza(item.unitPrice)} ({item.dimensions})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((x) => x.lineId !== item.lineId))
                      }
                      aria-label="Remover item"
                      className="text-[#737373] hover:text-[#C8102E] cursor-pointer p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                <div className="pt-2 border-t border-[#E5E5E5] flex items-center justify-between text-xs font-semibold">
                  <span>Subtotal base:</span>
                  <span className="font-mono text-[#C8102E] tabular-nums">
                    {formatAmountInCurrency(localSubtotal, currency, fxRates)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-2 text-xs text-[#525252]">
            <p className="font-semibold text-[#141414]">{COMPANY_INFO.brandName}</p>
            <p>{COMPANY_INFO.address}</p>
            <p className="tabular-nums font-mono text-[#141414]">NIF: {COMPANY_INFO.nif}</p>
            <p className="tabular-nums">
              {COMPANY_INFO.phonePrimary} · {COMPANY_INFO.phoneSecondary}
            </p>
          </div>
        </aside>
      </section>
    </div>
  );
};
