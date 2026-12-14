export type CurrencyCode = 'AOA' | 'USD' | 'EUR';
export type LanguageCode = 'pt' | 'en';

export type AppRoute =
  | '/'
  | '/sobre'
  | '/servicos'
  | `/servicos/${string}`
  | '/portfolio'
  | '/orcamento'
  | '/contactos'
  | '/novidades'
  | '/admin';

export interface MarketExchangeRates {
  aoaPerUsd: number;
  aoaPerEur: number;
  eurPerUsd: number;
  source: string;
  updatedAt: string;
}

export interface LogisticsEstimate {
  resolvedAddress: string;
  lat: number;
  lon: number;
  distanceKm: number;
  durationMin: number;
  routeMethod: string;
  logisticsFeeAoa: number;
  originLabel: string;
  source: string;
}

export type ServiceName =
  | 'Construção civil e obras públicas'
  | 'Arquitectura e design'
  | 'Acabamentos e remodelações'
  | 'Loteamento de terrenos'
  | 'Compra e venda de terrenos e imóveis'
  | 'Comercialização de inertes'
  | 'Aluguer de materiais de construção'
  | 'Contratação de trabalhadores eventuais'
  | 'Serviços especializados';

export type PortfolioCategory =
  | 'Todos'
  | 'Construção civil'
  | 'Arquitectura'
  | 'Design'
  | 'Acabamentos e remodelações'
  | 'Projectos imobiliários'
  | 'Terrenos e loteamentos'
  | 'Granito e mármore'
  | 'Outros serviços especializados';

export interface ServiceItem {
  id: string;
  slug: string;
  code: string;
  name: ServiceName | string;
  shortDescription: string;
  fullDescription: string;
  solutions: string[];
  imageUrl?: string | null;
  referencePriceAoa?: number | null;
  unitLabel?: string | null;
  leadTimeLabel?: string | null;
  active: boolean;
  order: number;
}

export interface PortfolioProjectItem {
  id: string;
  title: string;
  category: Exclude<PortfolioCategory, 'Todos'>;
  description: string;
  imageUrl?: string | null;
  locationNote?: string | null;
  isOfficialShowcase?: boolean;
  order: number;
}

export interface NewsPostItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  body: string;
  published: boolean;
  createdAt?: string;
}

export interface SiteSettings {
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  linkedinUrl: string;
  whatsappPrimary: string;
  officeHours: string;
  institutionalNotice: string;
}

export interface QuoteFormData {
  fullName: string;
  phone: string;
  email: string;
  projectType: ServiceName;
  city: string;
  desiredTimeline: 'Imediato (15–30 dias)' | '1–3 meses' | 'Flexível';
  installationRegion: string;
  notes: string;
  honeypot?: string;
}

export interface AttachmentMetadata {
  name: string;
  type: string;
  sizeKb: number;
}

export interface QuoteLineItem {
  lineId: string;
  catalogId: string;
  name: string;
  category: string;
  specId: string;
  specName: string;
  dimensions: string;
  unitPrice: number;
  quantity: number;
  leadTimeWeeks: number;
}

export type QuoteStatus =
  | 'novo'
  | 'em_analise'
  | 'visita_agendada'
  | 'aprovado'
  | 'concluido';

export interface SubmittedQuote {
  docId?: string;
  referenceId: string;
  createdAt: string;
  validUntil: string;
  items: QuoteLineItem[];
  subtotal: number;
  logisticsFee: number;
  ivaRate: number;
  ivaAmount: number;
  totalEstimated: number;
  maxLeadTimeWeeks: number;
  distanceKm?: number | null;
  resolvedAddress?: string | null;
  attachmentName?: string | null;
  attachmentType?: string | null;
  attachmentSizeKb?: number | null;
  currencyUsed?: CurrencyCode;
  status?: QuoteStatus;
  adminNotes?: string;
  whatsappUrl?: string;
  dispatchStatus?: {
    webhookSent: boolean;
    emailSent: boolean;
  };
  customer: QuoteFormData;
}

export type ContactStatus = 'nova' | 'lida' | 'respondida';

export interface ContactMessageItem {
  docId?: string;
  fullName: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNotes?: string;
  createdAt: string;
}
