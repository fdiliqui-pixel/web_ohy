export type CurrencyCode = 'AOA' | 'USD' | 'EUR';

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

export type CatalogCategory =
  | 'Todos'
  | 'Terrenos'
  | 'Imóveis & Casas'
  | 'Inertes'
  | 'Construção & Serviços';

export type GalleryCategory =
  | 'Todos'
  | 'Construção Civil'
  | 'Casas Inacabadas'
  | 'Loteamentos'
  | 'Arquitetura & Design';

export type SpecOptionId =
  | 'padrao-base'
  | 'acabamento-premium'
  | 'entrega-rapida'
  | 'acompanhamento-tecnico';

export interface SpecOption {
  id: SpecOptionId;
  name: string;
  scope: string;
  swatchHex: string;
  priceMultiplier: number;
  notes: string;
}

export interface DimensionPreset {
  label: string;
  dimensions: string;
  priceDelta: number;
}

export type BlueprintType =
  | 'land-plot'
  | 'unfinished-house'
  | 'aggregates'
  | 'civil-work'
  | 'workforce';

export interface CatalogItem {
  id: string;
  name: string;
  category: Exclude<CatalogCategory, 'Todos'>;
  leadTimeLabel: string;
  leadTimeWeeks: number;
  basePrice: number;
  unitLabel: string;
  shortDescription: string;
  fullDescription: string;
  specifications: string[];
  imageUrl?: string;
  schematicType?: BlueprintType;
  availableSpecs: SpecOptionId[];
  dimensionPresets: DimensionPreset[];
  availabilityNote: string;
}

export interface CatalogOverride {
  catalogId: string;
  basePrice: number;
  availabilityNote: string;
}

export interface GalleryProject {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, 'Todos'>;
  location: string;
  year: string;
  areaSqm: number;
  durationWeeks: number;
  summary: string;
  materials: string[];
  imageUrl?: string;
  schematicType?: BlueprintType;
  imageAlt: string;
  clientQuote: {
    text: string;
    author: string;
    role: string;
    organization: string;
  };
  suggestedCatalogIds: string[];
}

export interface QuoteLineItem {
  lineId: string;
  catalogId: string;
  name: string;
  category: string;
  specId: SpecOptionId;
  specName: string;
  dimensions: string;
  unitPrice: number;
  quantity: number;
  leadTimeWeeks: number;
}

export interface QuoteFormData {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  projectType:
    | 'Construção Civil'
    | 'Compra de Terreno / Lote'
    | 'Casa Inacabada / Imóvel'
    | 'Fornecimento de Inertes'
    | 'Contratação de Trabalhadores';
  desiredTimeline: 'Imediato (15–30 dias)' | '1–3 meses' | 'Flexível';
  installationRegion:
    | 'Luanda · Kilamba Kiaxi / Palanca'
    | 'Luanda · Talatona / Belas / Camama'
    | 'Luanda · Viana / Cacuaco'
    | 'Outras Províncias de Angola';
  notes: string;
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

export interface BusinessDivision {
  slug: string;
  code: string;
  title: string;
  subtitle: string;
  summary: string;
  coverage: string;
  typicalTimeline: string;
  deliverables: string[];
  projectType: QuoteFormData['projectType'];
  schematicType: BlueprintType;
  imageUrl?: string;
  catalogIds: string[];
  galleryIds: string[];
}
