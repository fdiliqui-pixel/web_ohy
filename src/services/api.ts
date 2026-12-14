import { COMPANY_INFO } from '../config/company';
import {
  AttachmentMetadata,
  CurrencyCode,
  LogisticsEstimate,
  MarketExchangeRates,
  QuoteFormData,
  QuoteLineItem,
  SubmittedQuote,
} from '../types';

export function formatKwanza(val: number): string {
  return `${new Intl.NumberFormat('pt-AO', { maximumFractionDigits: 0 }).format(val)} Kz`;
}

export function formatAmountInCurrency(
  aoaAmount: number,
  currency: CurrencyCode,
  fxRates: MarketExchangeRates | null
): string {
  if (currency === 'USD' && fxRates && fxRates.aoaPerUsd > 0) {
    const usd = aoaAmount / fxRates.aoaPerUsd;
    return `$${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(usd)} USD`;
  }
  if (currency === 'EUR' && fxRates && fxRates.aoaPerEur > 0) {
    const eur = aoaAmount / fxRates.aoaPerEur;
    return `€${new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 0 }).format(eur)}`;
  }
  return formatKwanza(aoaAmount);
}

export function buildWhatsAppDirectUrl(message?: string, useSecondary = false): string {
  const digits = useSecondary
    ? COMPANY_INFO.whatsappDigitsSecondary
    : COMPANY_INFO.whatsappDigitsPrimary;
  if (!message) return `https://wa.me/${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function fetchMarketRatesApi(): Promise<MarketExchangeRates> {
  const res = await fetch('/api/market/exchange-rates');
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Cotação cambial indisponível.');
  }
  return data as MarketExchangeRates;
}

export async function calculateLogisticsApi(locationQuery: string): Promise<LogisticsEstimate> {
  const res = await fetch('/api/market/logistics-estimate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ locationQuery }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Não foi possível calcular a localização.');
  }
  return data as LogisticsEstimate;
}

export async function submitQuoteApi(payload: {
  customer: QuoteFormData;
  items: QuoteLineItem[];
  customLogisticsFee: number | null;
  distanceKm: number | null;
  resolvedAddress: string | null;
  attachmentMeta: AttachmentMetadata | null;
}): Promise<{
  receipt: SubmittedQuote;
  whatsappUrl?: string;
  dispatchStatus?: { webhookSent: boolean; emailSent: boolean };
}> {
  const res = await fetch('/api/quotes/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Não foi possível validar o pedido de orçamento.');
  }
  return data;
}

export async function submitContactApi(payload: {
  fullName: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  honeypot?: string;
}): Promise<{
  ok: boolean;
  whatsappUrl: string;
  dispatchStatus: { webhookSent: boolean; emailSent: boolean };
}> {
  const res = await fetch('/api/contact/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Não foi possível enviar a mensagem.');
  }
  return data;
}
