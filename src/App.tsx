import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Menu,
  X,
  ArrowUpRight,
  Clock,
  Phone,
  Mail,
  MapPin,
  Navigation,
  RefreshCw,
  Lock,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  BusinessDivision,
  CatalogCategory,
  CatalogItem,
  CatalogOverride,
  CurrencyCode,
  GalleryCategory,
  GalleryProject,
  LogisticsEstimate,
  MarketExchangeRates,
  QuoteFormData,
  QuoteLineItem,
  SpecOptionId,
  SubmittedQuote,
} from './types';
import {
  BUSINESS_DIVISIONS,
  CATALOG_ITEMS,
  COMPANY_INFO,
  GALLERY_PROJECTS,
  PROCESS_STEPS,
  SPEC_OPTIONS,
} from './data/ohyData';
import { SafeImage } from './components/SafeImage';
import { ArchitecturalDrawing } from './components/ArchitecturalDrawing';
import {
  CatalogModal,
  formatAmountInCurrency,
} from './components/CatalogModal';
import { GalleryLightbox } from './components/GalleryLightbox';
import { QuoteDrawer } from './components/QuoteDrawer';
import { ProformaView } from './components/ProformaView';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { FaqAndLocationSection } from './components/FaqAndLocationSection';
import { DivisionPageView } from './components/DivisionPageView';
import { ErrorBoundary } from './components/ErrorBoundary';

const QUOTE_ITEMS_STORAGE_KEY = 'ohy_angola_quote_items_v1';
const SUBMITTED_QUOTES_STORAGE_KEY = 'ohy_angola_submitted_quotes_v1';

const INITIAL_FORM: QuoteFormData = {
  fullName: '',
  email: '',
  phone: '',
  city: '',
  projectType: 'Construção Civil',
  desiredTimeline: '1–3 meses',
  installationRegion: 'Luanda · Kilamba Kiaxi / Palanca',
  notes: '',
};

const REGION_LOGISTICS_FEE: Record<QuoteFormData['installationRegion'], number> = {
  'Luanda · Kilamba Kiaxi / Palanca': 45000,
  'Luanda · Talatona / Belas / Camama': 65000,
  'Luanda · Viana / Cacuaco': 75000,
  'Outras Províncias de Angola': 220000,
};

function AppContent() {
  // Currency & Market FX API state
  const [currency, setCurrency] = useState<CurrencyCode>('AOA');
  const [fxRates, setFxRates] = useState<MarketExchangeRates | null>(null);
  const [fxLoading, setFxLoading] = useState(false);
  const [fxError, setFxError] = useState<string | null>(null);

  // Logistics Geocoding API state
  const [logisticsEstimate, setLogisticsEstimate] = useState<LogisticsEstimate | null>(null);
  const [logisticsLoading, setLogisticsLoading] = useState(false);
  const [logisticsError, setLogisticsError] = useState<string | null>(null);

  // Firestore live catalog overrides
  const [catalogOverrides, setCatalogOverrides] = useState<Record<string, CatalogOverride>>({});

  // Admin modal state (supports direct #admin anchor too)
  const [isAdminOpen, setIsAdminOpen] = useState(() =>
    typeof window !== 'undefined' && window.location.hash === '#admin'
  );

  // Dedicated division page state (supports #divisao/<slug> URLs)
  const [activeDivisionSlug, setActiveDivisionSlug] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const match = window.location.hash.match(/^#divisao\/([a-z0-9-]+)$/);
    return match ? match[1] : null;
  });

  // Catalog state
  const [catalogCategory, setCatalogCategory] = useState<CatalogCategory>('Todos');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogSort, setCatalogSort] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [activeCatalogModal, setActiveCatalogModal] = useState<CatalogItem | null>(null);

  // Gallery state
  const [galleryCategory, setGalleryCategory] = useState<GalleryCategory>('Todos');
  const [activeLightbox, setActiveLightbox] = useState<GalleryProject | null>(null);

  // Modality explorer state
  const [activeSpecId, setActiveSpecId] = useState<SpecOptionId>('padrao-base');

  // Quote state
  const [quoteItems, setQuoteItems] = useState<QuoteLineItem[]>(() => {
    try {
      const saved = localStorage.getItem(QUOTE_ITEMS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as QuoteLineItem[]) : [];
    } catch {
      return [];
    }
  });
  const [submittedQuotes, setSubmittedQuotes] = useState<SubmittedQuote[]>(() => {
    try {
      const saved = localStorage.getItem(SUBMITTED_QUOTES_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as SubmittedQuote[]) : [];
    } catch {
      return [];
    }
  });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [recentAddedName, setRecentAddedName] = useState<string | null>(null);

  // Form & Submission state
  const [formData, setFormData] = useState<QuoteFormData>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof QuoteFormData, string>>>({});
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<SubmittedQuote | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const quoteSectionRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const fetchMarketRates = async () => {
    setFxLoading(true);
    setFxError(null);
    try {
      const res = await fetch('/api/market/exchange-rates');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Cotação cambial indisponível.');
      }
      setFxRates(data as MarketExchangeRates);
    } catch (err) {
      setFxError(
        err instanceof Error ? err.message : 'Não foi possível carregar o câmbio de mercado.'
      );
      setCurrency('AOA');
    } finally {
      setFxLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketRates();
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const h = window.location.hash;
      const divMatch = h.match(/^#divisao\/([a-z0-9-]+)$/);
      setActiveDivisionSlug(divMatch ? divMatch[1] : null);
      if (h === '#admin') {
        setIsAdminOpen(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Subscribe to live catalog price/availability overrides from Firestore
  useEffect(() => {
    const q = query(collection(db, 'catalog_overrides'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: Record<string, CatalogOverride> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          next[d.id] = {
            catalogId: String(data.catalogId || d.id),
            basePrice: Number(data.basePrice || 0),
            availabilityNote: String(data.availabilityNote || ''),
          };
        });
        setCatalogOverrides(next);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'catalog_overrides');
      }
    );
    return unsub;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(QUOTE_ITEMS_STORAGE_KEY, JSON.stringify(quoteItems));
    } catch {
      // Ignore storage errors
    }
  }, [quoteItems]);

  useEffect(() => {
    try {
      localStorage.setItem(SUBMITTED_QUOTES_STORAGE_KEY, JSON.stringify(submittedQuotes));
    } catch {
      // Ignore storage errors
    }
  }, [submittedQuotes]);

  const effectiveCatalog = useMemo(() => {
    return CATALOG_ITEMS.map((item) => {
      const ov = catalogOverrides[item.id];
      if (!ov) return item;
      return {
        ...item,
        basePrice: ov.basePrice > 0 ? ov.basePrice : item.basePrice,
        availabilityNote: ov.availabilityNote || item.availabilityNote,
      };
    });
  }, [catalogOverrides]);

  const handleSelectCurrency = (next: CurrencyCode) => {
    if (next !== 'AOA' && !fxRates) {
      fetchMarketRates();
    }
    setCurrency(next);
  };

  const handleCalculateLogistics = async (overrideCity?: string) => {
    const queryStr = (overrideCity ?? formData.city).trim();
    if (queryStr.length < 2) {
      setLogisticsError('Escreva o bairro, município ou província antes de calcular a rota.');
      return;
    }

    if (overrideCity) {
      setFormData((prev) => ({ ...prev, city: overrideCity }));
    }

    setLogisticsLoading(true);
    setLogisticsError(null);
    try {
      const res = await fetch('/api/market/logistics-estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationQuery: queryStr }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Não foi possível calcular a rota rodoviária.');
      }
      setLogisticsEstimate(data as LogisticsEstimate);
      setFormErrors((prev) => ({ ...prev, city: undefined }));
    } catch (err) {
      setLogisticsError(
        err instanceof Error ? err.message : 'Erro ao consultar geolocalização.'
      );
    } finally {
      setLogisticsLoading(false);
    }
  };

  const filteredCatalog = useMemo(() => {
    const qStr = catalogSearch.trim().toLowerCase();
    const list = effectiveCatalog.filter((item) => {
      const matchesCat = catalogCategory === 'Todos' || item.category === catalogCategory;
      const matchesSearch =
        !qStr ||
        item.name.toLowerCase().includes(qStr) ||
        item.shortDescription.toLowerCase().includes(qStr) ||
        item.specifications.some((m) => m.toLowerCase().includes(qStr));
      return matchesCat && matchesSearch;
    });

    if (catalogSort === 'price-asc') {
      return [...list].sort((a, b) => a.basePrice - b.basePrice);
    }
    if (catalogSort === 'price-desc') {
      return [...list].sort((a, b) => b.basePrice - a.basePrice);
    }
    return list;
  }, [effectiveCatalog, catalogCategory, catalogSearch, catalogSort]);

  const filteredGallery = useMemo(() => {
    return GALLERY_PROJECTS.filter(
      (p) => galleryCategory === 'Todos' || p.category === galleryCategory
    );
  }, [galleryCategory]);

  const totalQuoteCount = quoteItems.reduce((sum, item) => sum + item.quantity, 0);
  const quoteSubtotal = quoteItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const activeLogisticsFee =
    quoteItems.length > 0
      ? logisticsEstimate?.logisticsFeeAoa ?? REGION_LOGISTICS_FEE[formData.installationRegion]
      : 0;

  // Live IVA calculation matching server rules
  const hasTaxableServices =
    quoteItems.length === 0
      ? formData.projectType === 'Construção Civil' ||
        formData.projectType === 'Fornecimento de Inertes' ||
        formData.projectType === 'Contratação de Trabalhadores'
      : quoteItems.some(
          (i) => i.category === 'Inertes' || i.category === 'Construção & Serviços'
        );
  const previewIvaRate = hasTaxableServices ? 0.14 : 0;
  const previewIvaAmount = Math.round((quoteSubtotal + activeLogisticsFee) * previewIvaRate);
  const totalEstimated = quoteSubtotal + activeLogisticsFee + previewIvaAmount;

  const maxLeadTimeWeeks =
    quoteItems.length > 0
      ? Math.max(...quoteItems.map((i) => i.leadTimeWeeks))
      : 4;

  const formatPrice = (aoaAmount: number) =>
    formatAmountInCurrency(aoaAmount, currency, fxRates);

  const handleAddToQuote = ({
    item,
    specId,
    dimensions,
    unitPrice,
    quantity,
  }: {
    item: CatalogItem;
    specId: SpecOptionId;
    dimensions: string;
    unitPrice: number;
    quantity: number;
  }) => {
    const specName =
      SPEC_OPTIONS.find((f) => f.id === specId)?.name ?? 'Modalidade Base';
    const lineId = `${item.id}__${specId}__${dimensions}`;

    setQuoteItems((prev) => {
      const existing = prev.find((i) => i.lineId === lineId);
      if (existing) {
        return prev.map((i) =>
          i.lineId === lineId ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          lineId,
          catalogId: item.id,
          name: item.name,
          category: item.category,
          specId,
          specName,
          dimensions,
          unitPrice,
          quantity,
          leadTimeWeeks: item.leadTimeWeeks,
        },
      ];
    });

    setLastReceipt(null);
    setRecentAddedName(item.name);
    window.setTimeout(() => {
      setRecentAddedName((curr) => (curr === item.name ? null : curr));
    }, 3200);
  };

  const handleQuickAdd = (item: CatalogItem) => {
    const defaultSpecId = item.availableSpecs[0];
    const defaultPreset = item.dimensionPresets[0];
    handleAddToQuote({
      item,
      specId: defaultSpecId,
      dimensions: defaultPreset.dimensions,
      unitPrice: item.basePrice,
      quantity: 1,
    });
  };

  const handleUpdateQty = (lineId: string, delta: number) => {
    setQuoteItems((prev) =>
      prev
        .map((item) =>
          item.lineId === lineId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (lineId: string) => {
    setQuoteItems((prev) => prev.filter((item) => item.lineId !== lineId));
  };

  const scrollToQuoteForm = () => {
    quoteSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 450);
  };

  const handleRequestSimilarQuote = (project: GalleryProject) => {
    project.suggestedCatalogIds.forEach((cid) => {
      const item = effectiveCatalog.find((c) => c.id === cid);
      if (item) {
        handleQuickAdd(item);
      }
    });

    const mappedType: QuoteFormData['projectType'] =
      project.category === 'Loteamentos'
        ? 'Compra de Terreno / Lote'
        : project.category === 'Casas Inacabadas'
        ? 'Casa Inacabada / Imóvel'
        : 'Construção Civil';

    setFormData((prev) => ({
      ...prev,
      projectType: mappedType,
      notes: `Referência ao projeto "${project.title}" (${project.location}, ${project.areaSqm} m²). Solicito proposta técnica semelhante.`,
    }));
    setLastReceipt(null);
    scrollToQuoteForm();
  };

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof QuoteFormData, string>> = {};
    if (formData.fullName.trim().length < 3) {
      errors.fullName = 'Indique o seu nome completo.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Introduza um endereço de email válido.';
    }
    const digits = formData.phone.replace(/\D/g, '');
    if (digits.length < 9) {
      errors.phone = 'Indique um número angolano ou internacional válido (+244...).';
    }
    if (formData.city.trim().length < 2) {
      errors.city = 'Indique o município, bairro ou província.';
    }
    if (quoteItems.length === 0 && formData.notes.trim().length < 10) {
      errors.notes =
        'Como não adicionou itens do catálogo, descreva brevemente o terreno, imóvel, inertes ou equipa pretendida.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validateForm()) return;

    setSubmitLoading(true);
    try {
      const res = await fetch('/api/quotes/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: formData,
          items: quoteItems,
          customLogisticsFee: logisticsEstimate ? logisticsEstimate.logisticsFeeAoa : null,
          distanceKm: logisticsEstimate ? logisticsEstimate.distanceKm : null,
          resolvedAddress: logisticsEstimate ? logisticsEstimate.resolvedAddress : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Não foi possível registar o pedido no servidor.');
      }

      const receipt: SubmittedQuote = {
        ...(data.receipt as SubmittedQuote),
        currencyUsed: currency,
        status: 'novo',
        whatsappUrl:
          typeof data.whatsappUrl === 'string' &&
          data.whatsappUrl.startsWith('https://wa.me/')
            ? data.whatsappUrl
            : undefined,
        dispatchStatus: data.dispatchStatus,
      };

      // Persist quote in Firestore for Admin Dashboard & Usage Metrics
      const quoteDocPath = `quotes/${receipt.referenceId}`;
      try {
        await setDoc(doc(db, 'quotes', receipt.referenceId), {
          referenceId: receipt.referenceId,
          fullName: receipt.customer.fullName,
          email: receipt.customer.email,
          phone: receipt.customer.phone,
          city: receipt.customer.city,
          projectType: receipt.customer.projectType,
          desiredTimeline: receipt.customer.desiredTimeline,
          installationRegion: receipt.customer.installationRegion,
          notes: receipt.customer.notes,
          items: receipt.items.slice(0, 20),
          subtotal: receipt.subtotal,
          logisticsFee: receipt.logisticsFee,
          ivaRate: receipt.ivaRate,
          ivaAmount: receipt.ivaAmount,
          totalEstimated: receipt.totalEstimated,
          maxLeadTimeWeeks: receipt.maxLeadTimeWeeks,
          distanceKm: receipt.distanceKm ?? null,
          resolvedAddress: receipt.resolvedAddress ?? null,
          currencyUsed: currency,
          status: 'novo',
          validUntil: receipt.validUntil,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (fsError) {
        handleFirestoreError(fsError, OperationType.CREATE, quoteDocPath);
      }

      setSubmittedQuotes((prev) => [receipt, ...prev]);
      setLastReceipt(receipt);
      setQuoteItems([]);
      setLogisticsEstimate(null);
      setFormData(INITIAL_FORM);
      setFormErrors({});
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Erro ao submeter pedido de orçamento.'
      );
    } finally {
      setSubmitLoading(false);
    }
  };

  const activeDivision = useMemo(
    () => BUSINESS_DIVISIONS.find((d) => d.slug === activeDivisionSlug) ?? null,
    [activeDivisionSlug]
  );

  const handleOpenDivision = (slug: string) => {
    setActiveDivisionSlug(slug);
    if (typeof window !== 'undefined') {
      window.location.hash = `#divisao/${slug}`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCloseDivision = (targetSectionId?: string) => {
    setActiveDivisionSlug(null);
    if (typeof window !== 'undefined') {
      if (targetSectionId) {
        window.location.hash = targetSectionId;
        window.setTimeout(() => {
          document.getElementById(targetSectionId.replace('#', ''))?.scrollIntoView({
            behavior: 'smooth',
          });
        }, 50);
      } else {
        history.replaceState(null, '', window.location.pathname + window.location.search);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleRequestDivisionQuote = (division: BusinessDivision) => {
    setFormData((prev) => ({
      ...prev,
      projectType: division.projectType,
      notes:
        prev.notes ||
        `Pedido na Divisão "${division.title}": solicito proposta técnica e orçamento.`,
    }));
    setLastReceipt(null);
    setActiveDivisionSlug(null);
    window.setTimeout(() => {
      scrollToQuoteForm();
    }, 60);
  };

  const activeSpec =
    SPEC_OPTIONS.find((f) => f.id === activeSpecId) ?? SPEC_OPTIONS[0];

  const catalogCategories: CatalogCategory[] = [
    'Todos',
    'Terrenos',
    'Imóveis & Casas',
    'Inertes',
    'Construção & Serviços',
  ];
  const galleryCategories: GalleryCategory[] = [
    'Todos',
    'Construção Civil',
    'Casas Inacabadas',
    'Loteamentos',
    'Arquitetura & Design',
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#141414]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-[#E5E5E5]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#inicio"
            onClick={(e) => {
              if (activeDivision) {
                e.preventDefault();
                handleCloseDivision('#inicio');
              }
            }}
            className="flex items-baseline gap-0.5 text-2xl tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8102E]"
          >
            <span className="font-sans font-bold text-[#C8102E] lowercase tracking-tighter">
              ohy
            </span>
            <span className="font-editorial font-bold text-[#141414] tracking-tight">
              ANGOLA
            </span>
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525252]"
          >
            <a
              href="#divisoes"
              onClick={(e) => {
                if (activeDivision) {
                  e.preventDefault();
                  handleCloseDivision('#divisoes');
                }
              }}
              className="hover:text-[#141414] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Divisões
            </a>
            <a
              href="#catalogo"
              onClick={(e) => {
                if (activeDivision) {
                  e.preventDefault();
                  handleCloseDivision('#catalogo');
                }
              }}
              className="hover:text-[#141414] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Catálogo
            </a>
            <a
              href="#galeria"
              onClick={(e) => {
                if (activeDivision) {
                  e.preventDefault();
                  handleCloseDivision('#galeria');
                }
              }}
              className="hover:text-[#141414] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Portfólio
            </a>
            <a
              href="#orcamento"
              onClick={(e) => {
                if (activeDivision) {
                  e.preventDefault();
                  handleCloseDivision('#orcamento');
                }
              }}
              className="hover:text-[#141414] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Orçamentos
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="px-4 py-2 bg-[#C8102E] text-white text-xs font-medium rounded-lg hover:bg-[#A60D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              {totalQuoteCount > 0
                ? `Orçamento (${totalQuoteCount})`
                : 'Pedir Orçamento'}
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-label={mobileNavOpen ? 'Fechar menu' : 'Abrir menu'}
              className="md:hidden w-10 h-10 flex items-center justify-center rounded-lg border border-[#E5E5E5] text-[#141414] cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-[#E5E5E5] bg-white px-6 py-4 flex flex-col gap-3">
            <a
              href="#divisoes"
              onClick={(e) => {
                setMobileNavOpen(false);
                if (activeDivision) {
                  e.preventDefault();
                  handleCloseDivision('#divisoes');
                }
              }}
              className="py-2 text-sm font-medium text-[#141414]"
            >
              Divisões de Negócio
            </a>
            <a
              href="#catalogo"
              onClick={(e) => {
                setMobileNavOpen(false);
                if (activeDivision) {
                  e.preventDefault();
                  handleCloseDivision('#catalogo');
                }
              }}
              className="py-2 text-sm font-medium text-[#141414]"
            >
              Catálogo
            </a>
            <a
              href="#galeria"
              onClick={(e) => {
                setMobileNavOpen(false);
                if (activeDivision) {
                  e.preventDefault();
                  handleCloseDivision('#galeria');
                }
              }}
              className="py-2 text-sm font-medium text-[#141414]"
            >
              Portfólio de Projetos
            </a>
            <a
              href="#orcamento"
              onClick={(e) => {
                setMobileNavOpen(false);
                if (activeDivision) {
                  e.preventDefault();
                  handleCloseDivision('#orcamento');
                }
              }}
              className="py-2 text-sm font-medium text-[#141414]"
            >
              Formulário de Orçamento
            </a>
          </div>
        )}
      </header>

      {/* Non-blocking status notification */}
      {recentAddedName && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 bg-[#141414] text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-4 text-xs"
        >
          <span>
            <strong>{recentAddedName}</strong> adicionado ao orçamento.
          </span>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="underline underline-offset-2 font-medium text-[#FCA5A5] hover:text-white cursor-pointer whitespace-nowrap"
          >
            Ver lista
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeDivision ? (
          <DivisionPageView
            division={activeDivision}
            allDivisions={BUSINESS_DIVISIONS}
            catalogItems={effectiveCatalog}
            galleryProjects={GALLERY_PROJECTS}
            currency={currency}
            fxRates={fxRates}
            onSelectDivision={handleOpenDivision}
            onClose={() => handleCloseDivision()}
            onConfigureItem={(item) => setActiveCatalogModal(item)}
            onQuickAdd={handleQuickAdd}
            onOpenProject={(proj) => setActiveLightbox(proj)}
            onRequestDivisionQuote={handleRequestDivisionQuote}
          />
        ) : (
          <>
        {/* SECTION 1: HERO & CORPORATE IDENTITY */}
        <section id="inicio" className="bg-white border-b border-[#E5E5E5]">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-1">
                <div>
                  <p className="text-xs sm:text-sm font-medium text-[#C8102E] mb-3">
                    Ohy Angola, LDA · Arquitetura, Design &amp; Serviços
                  </p>
                  <h1 className="font-editorial font-bold text-[clamp(2.5rem,4.5vw,4rem)] leading-[1.03] tracking-tight text-[#141414] mb-5">
                    Construção civil, loteamentos, imóveis e obras em Angola.
                  </h1>
                  <p className="text-base text-[#404040] leading-relaxed max-w-xl mb-8">
                    Atuamos na construção civil, loteamento e venda de terrenos, comercialização de
                    imóveis e casas inacabadas, fornecimento de inertes e contratação de
                    trabalhadores eventuais com emissão de Fatura Proforma online.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href="#catalogo"
                    className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Explorar Catálogo</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#orcamento"
                    className="inline-flex items-center gap-2 px-5 py-3.5 border border-[#D4D4D8] text-[#141414] text-sm font-medium rounded-lg hover:bg-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Solicitar Proforma Online</span>
                  </a>
                </div>
              </div>

              {/* Right Column: Official Brand Identity Showcase */}
              <div className="lg:col-span-6 flex flex-col gap-4">
                <div className="rounded-xl overflow-hidden border border-[#E5E5E5] bg-[#5B0808]">
                  <SafeImage
                    src={COMPANY_INFO.bannerUrl}
                    alt="Identidade visual Ohy Angola com obras de construção civil, casas inacabadas e contactos oficiais"
                    className="w-full h-auto object-cover"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA]">
                  <div className="sm:col-span-5 h-20 rounded-lg bg-white border border-[#E5E5E5] overflow-hidden flex items-center justify-center">
                    <img
                      src={COMPANY_INFO.logoUrl}
                      alt="Logótipo oficial Ohy Angola"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain scale-[1.85]"
                    />
                  </div>
                  <div className="sm:col-span-7 text-xs space-y-1.5 text-[#404040]">
                    <p className="font-semibold text-[#141414] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                      <span>Palanca Nova · Edifício Cláudio Lunguêmbia</span>
                    </p>
                    <p className="tabular-nums flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                      <span>+244 922 555 353 / +244 923 322 143</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                      <span>Ohyangola2015@gmail.com · NIF 5171169195</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width 4-column Corporate Specs Strip */}
            <div className="mt-12 lg:mt-14 pt-8 border-t border-[#E5E5E5] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              <div>
                <p className="font-mono text-xl sm:text-2xl font-medium text-[#141414] tabular-nums">
                  AOA · USD · EUR
                </p>
                <p className="text-xs sm:text-sm text-[#525252] mt-1">
                  Conversão cambial de mercado ligada via API em tempo real
                </p>
              </div>
              <div>
                <p className="font-mono text-xl sm:text-2xl font-medium text-[#141414] tabular-nums">
                  Proforma A4 + IVA
                </p>
                <p className="text-xs sm:text-sm text-[#525252] mt-1">
                  Discriminação fiscal de 14% IVA e validade de 15 dias em PDF
                </p>
              </div>
              <div>
                <p className="font-mono text-xl sm:text-2xl font-medium text-[#141414] tabular-nums">
                  Rota Rodoviária
                </p>
                <p className="text-xs sm:text-sm text-[#525252] mt-1">
                  Geolocalização OpenStreetMap e frete a partir da Palanca Nova
                </p>
              </div>
              <div>
                <p className="font-mono text-xl sm:text-2xl font-medium text-[#C8102E] tabular-nums">
                  NIF 5171169195
                </p>
                <p className="text-xs sm:text-sm text-[#525252] mt-1">
                  Ohy Angola, LDA · Registo persistente e envio WhatsApp
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1B: PÁGINAS DEDICADAS POR DIVISÃO */}
        <section id="divisoes" className="py-14 lg:py-20 bg-[#FAFAFA] border-b border-[#E5E5E5]">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9">
              <div>
                <p className="text-xs font-semibold text-[#C8102E] mb-2">
                  Divisões Ohy Angola
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414] tracking-tight">
                  Aceda à página dedicada de cada divisão
                </h2>
              </div>
              <p className="text-xs text-[#525252] max-w-sm">
                Cada área possui uma página própria com âmbito técnico, entregáveis, catálogo e
                portfólio específico.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {BUSINESS_DIVISIONS.map((div) => (
                <button
                  key={div.slug}
                  type="button"
                  onClick={() => handleOpenDivision(div.slug)}
                  className="group text-left bg-white border border-[#E5E5E5] rounded-xl p-6 hover:border-[#C8102E] transition-colors flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-3">
                      <span className="font-mono font-semibold text-[#C8102E]">
                        DIVISÃO {div.code}
                      </span>
                      <span className="text-[#737373]">{div.typicalTimeline}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#141414] group-hover:text-[#C8102E] transition-colors mb-1.5">
                      {div.title}
                    </h3>
                    <p className="text-xs text-[#525252] leading-relaxed">{div.summary}</p>
                  </div>
                  <div className="pt-3 border-t border-[#F4F4F5] flex items-center justify-between text-xs font-medium text-[#141414]">
                    <span>Abrir página da divisão</span>
                    <ArrowRight className="w-4 h-4 text-[#C8102E] transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 2: CATÁLOGO */}
        <section id="catalogo" className="py-16 lg:py-24 border-b border-[#E5E5E5]">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-semibold text-[#C8102E] mb-2">
                  01. Catálogo Comercial &amp; Técnico
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414] tracking-tight">
                  Terrenos, casas, inertes e serviços de construção
                </h2>
              </div>

              {/* Currency Switcher connected to Market FX API */}
              <div className="flex flex-col items-start lg:items-end gap-1.5">
                <div
                  className="flex items-center gap-1 p-1 bg-[#EFEFEF] rounded-lg"
                  role="group"
                  aria-label="Moeda de apresentação de valores"
                >
                  {(['AOA', 'USD', 'EUR'] as CurrencyCode[]).map((code) => {
                    const active = currency === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleSelectCurrency(code)}
                        className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-[#141414] shadow-xs'
                            : 'text-[#525252] hover:text-[#141414]'
                        }`}
                      >
                        {code === 'AOA' ? 'Kz (AOA)' : code === 'USD' ? 'USD ($)' : 'EUR (€)'}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[#525252] font-mono tabular-nums">
                  {fxLoading ? (
                    <span>A consultar taxa de câmbio de mercado...</span>
                  ) : fxRates ? (
                    <span>
                      1 USD = {fxRates.aoaPerUsd} Kz · 1 EUR = {fxRates.aoaPerEur} Kz
                    </span>
                  ) : (
                    <span>{fxError || 'Valores base em Kwanzas (AOA)'}</span>
                  )}
                  <button
                    type="button"
                    onClick={fetchMarketRates}
                    aria-label="Atualizar câmbio de mercado"
                    className="text-[#525252] hover:text-[#141414] cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${fxLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 mb-8 border-b border-[#E5E5E5]">
              <div
                className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFEFEF] rounded-lg w-fit"
                role="tablist"
                aria-label="Filtrar catálogo por categoria"
              >
                {catalogCategories.map((cat) => {
                  const active = catalogCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCatalogCategory(cat)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#141414] shadow-xs'
                          : 'text-[#525252] hover:text-[#141414]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Pesquisar terreno, casa, areia..."
                    aria-label="Pesquisar no catálogo"
                    className="w-full sm:w-64 pl-9 pr-3.5 py-2 bg-white border border-[#D4D4D8] rounded-lg text-xs text-[#141414] placeholder:text-[#737373] focus:outline-none focus:border-[#141414]"
                  />
                </div>

                <select
                  value={catalogSort}
                  onChange={(e) =>
                    setCatalogSort(e.target.value as 'featured' | 'price-asc' | 'price-desc')
                  }
                  aria-label="Ordenar catálogo"
                  className="px-3.5 py-2 bg-white border border-[#D4D4D8] rounded-lg text-xs text-[#141414] focus:outline-none focus:border-[#141414] cursor-pointer"
                >
                  <option value="featured">Ordem recomendada</option>
                  <option value="price-asc">Valor: menor para maior</option>
                  <option value="price-desc">Valor: maior para menor</option>
                </select>
              </div>
            </div>

            {/* Catalog 3-Column Grid */}
            {filteredCatalog.length === 0 ? (
              <div className="py-16 text-center bg-white rounded-xl border border-[#E5E5E5]">
                <p className="text-sm text-[#141414] font-medium mb-2">
                  Nenhum item encontrado para &ldquo;{catalogSearch}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCatalogCategory('Todos');
                    setCatalogSearch('');
                  }}
                  className="text-xs underline underline-offset-4 text-[#C8102E] cursor-pointer"
                >
                  Repor filtros do catálogo
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {filteredCatalog.map((item) => (
                  <article
                    key={item.id}
                    className="group bg-white border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveCatalogModal(item)}
                      className="aspect-[4/3] w-full bg-[#F4F4F5] overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8102E]"
                      aria-label={`Ver detalhes de ${item.name}`}
                    >
                      {item.imageUrl ? (
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.name}
                          fallbackTitle={item.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <ArchitecturalDrawing
                          type={item.schematicType || 'civil-work'}
                          title={item.name}
                        />
                      )}
                    </button>

                    <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#525252] mb-2">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.leadTimeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.availabilityNote}</span>
                        </div>

                        <h3 className="text-lg font-semibold text-[#141414] mb-2">
                          {item.name}
                        </h3>

                        <p className="text-sm text-[#404040] leading-relaxed">
                          {item.shortDescription}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#F4F4F5] flex items-center justify-between gap-3">
                        <div>
                          <span className="block text-[11px] text-[#737373]">
                            Desde ({item.unitLabel})
                          </span>
                          <span className="text-base font-semibold font-mono tabular-nums text-[#141414]">
                            {formatPrice(item.basePrice)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveCatalogModal(item)}
                            className="px-3 py-2 text-xs font-medium text-[#404040] border border-[#D4D4D8] rounded-lg hover:text-[#141414] hover:border-[#737373] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Configurar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickAdd(item)}
                            className="px-3.5 py-2 text-xs font-medium bg-[#141414] text-white rounded-lg hover:bg-[#C8102E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            + Orçamento
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 3: GALERIA DE OBRAS */}
        <section id="galeria" className="py-16 lg:py-24 bg-[#F4F4F5] border-b border-[#E5E5E5]">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-semibold text-[#C8102E] mb-2">
                  02. Galeria de Obras &amp; Projetos
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414] tracking-tight">
                  Intervenções em Luanda: da fundação ao design
                </h2>
              </div>

              <div
                className="flex flex-wrap items-center gap-1.5 p-1 bg-[#E4E4E7] rounded-lg w-fit"
                role="tablist"
                aria-label="Filtrar galeria por área"
              >
                {galleryCategories.map((cat) => {
                  const active = galleryCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setGalleryCategory(cat)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#141414] shadow-xs'
                          : 'text-[#525252] hover:text-[#141414]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
              {filteredGallery.map((project) => (
                <article
                  key={project.id}
                  className="bg-white border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setActiveLightbox(project)}
                    className="aspect-[16/10] w-full bg-[#EAEAEA] overflow-hidden relative group cursor-pointer text-left"
                    aria-label={`Ampliar projeto ${project.title}`}
                  >
                    {project.imageUrl ? (
                      <SafeImage
                        src={project.imageUrl}
                        alt={project.imageAlt}
                        fallbackTitle={project.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <ArchitecturalDrawing
                        type={project.schematicType || 'civil-work'}
                        title={project.title}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex items-end justify-between p-6">
                      <div className="text-white">
                        <div className="flex items-center gap-2 text-xs text-white/80 mb-1">
                          <span>{project.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.location}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{project.areaSqm} m²</span>
                        </div>
                        <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-white tracking-tight">
                          {project.title}
                        </h3>
                      </div>
                      <span className="w-9 h-9 rounded-lg bg-white text-[#141414] flex items-center justify-center shrink-0">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </div>
                  </button>

                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <p className="text-sm text-[#404040] leading-relaxed">
                      {project.summary}
                    </p>
                    <div className="pt-4 border-t border-[#E5E5E5] flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-[#525252] tabular-nums">
                        Execução em {project.durationWeeks} semanas · {project.year}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveLightbox(project)}
                        className="text-xs font-semibold text-[#C8102E] underline underline-offset-4 hover:text-[#141414] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Ver Ficha &amp; Testemunho
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: PROCESSO & MODALIDADES */}
        <section id="processo" className="py-16 lg:py-24 bg-white border-b border-[#E5E5E5]">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold text-[#C8102E] mb-2">
                  03. Processo &amp; Prestação de Serviços
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414] tracking-tight mb-8">
                  Como executamos a sua obra ou aquisição
                </h2>

                <div className="divide-y divide-[#E5E5E5] border-t border-b border-[#E5E5E5]">
                  {PROCESS_STEPS.map((step) => (
                    <div
                      key={step.step}
                      className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline"
                    >
                      <span className="sm:col-span-2 font-mono text-xs font-medium text-[#C8102E] tabular-nums">
                        {step.step}.
                      </span>
                      <div className="sm:col-span-10">
                        <h3 className="text-base font-semibold text-[#141414] mb-1">
                          {step.title}
                        </h3>
                        <p className="text-sm text-[#404040] leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl p-6 sm:p-8">
                <p className="text-xs font-semibold text-[#C8102E] mb-1">
                  Modalidades Técnicas
                </p>
                <h3 className="font-editorial text-3xl font-bold text-[#141414] mb-3 tracking-tight">
                  Níveis de serviço &amp; entrega
                </h3>
                <p className="text-xs text-[#525252] mb-5 leading-relaxed">
                  Selecione uma modalidade para consultar o âmbito incluído e o impacto no valor
                  final do orçamento.
                </p>

                <div className="grid grid-cols-2 gap-2.5 mb-6">
                  {SPEC_OPTIONS.map((spec) => {
                    const active = spec.id === activeSpecId;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => setActiveSpecId(spec.id)}
                        className={`flex items-center gap-2.5 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-white border-[#C8102E] text-[#141414]'
                            : 'bg-white border-[#E5E5E5] text-[#525252] hover:border-[#A3A3A3]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-xs shrink-0"
                          style={{ backgroundColor: spec.swatchHex }}
                        />
                        <span className="text-xs font-medium truncate">
                          {spec.name.split('/')[0].trim()}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="bg-white border border-[#E5E5E5] rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#141414]">
                      {activeSpec.name}
                    </span>
                    <span className="text-xs font-mono font-medium tabular-nums text-[#C8102E]">
                      {activeSpec.priceMultiplier === 1
                        ? 'Referência base'
                        : `+${Math.round((activeSpec.priceMultiplier - 1) * 100)}%`}
                    </span>
                  </div>
                  <p className="text-xs text-[#737373]">{activeSpec.scope}</p>
                  <p className="text-xs text-[#404040] leading-relaxed">
                    {activeSpec.notes}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: ORÇAMENTOS ONLINE + PROFORMA PDF + IVA */}
        <section
          id="orcamento"
          ref={quoteSectionRef}
          className="py-16 lg:py-24 bg-[#FAFAFA]"
        >
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 no-print">
              <div>
                <p className="text-xs font-semibold text-[#C8102E] mb-2">
                  04. Orçamentos Online &amp; Fatura Proforma
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414] tracking-tight">
                  Solicite a sua Proforma com IVA e frete reais
                </h2>
              </div>

              {submittedQuotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowHistory((s) => !s)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#D4D4D8] rounded-lg bg-white text-[#141414] hover:bg-[#F4F4F5] transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                >
                  <Clock className="w-3.5 h-3.5 text-[#C8102E]" />
                  <span>
                    {showHistory
                      ? 'Ocultar Meus Pedidos'
                      : `Meus Pedidos Enviados (${submittedQuotes.length})`}
                  </span>
                </button>
              )}
            </div>

            {showHistory && submittedQuotes.length > 0 && (
              <div className="mb-10 p-6 bg-white border border-[#E5E5E5] rounded-xl no-print">
                <h3 className="text-sm font-semibold text-[#141414] mb-4">
                  Os Seus Pedidos Recentes neste Navegador
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {submittedQuotes.map((q) => (
                    <div
                      key={q.referenceId}
                      className="p-4 bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#525252] mb-1">
                          <span className="font-mono font-semibold text-[#141414]">
                            #{q.referenceId}
                          </span>
                          <span>{q.createdAt}</span>
                        </div>
                        <p className="text-xs font-medium text-[#141414]">
                          {q.customer.projectType} · {q.customer.city}
                        </p>
                        <p className="text-xs text-[#525252] mt-1 tabular-nums">
                          {q.items.length > 0
                            ? `${q.items.reduce((a, b) => a + b.quantity, 0)} item(ns) · ${formatPrice(q.totalEstimated)}`
                            : 'Pedido personalizado sob consulta'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLastReceipt(q);
                          setShowHistory(false);
                        }}
                        className="text-xs font-medium text-[#C8102E] underline underline-offset-4 text-left cursor-pointer"
                      >
                        Abrir Proforma PDF
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {lastReceipt ? (
              <ProformaView
                receipt={lastReceipt}
                fxRates={fxRates}
                onCreateNew={() => setLastReceipt(null)}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column: Selected Items, Live FX, Geocoded Logistics & IVA */}
                <div className="lg:col-span-5 bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-7 space-y-6">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-editorial text-2xl font-bold text-[#141414]">
                      Resumo da Proforma
                    </h3>
                    <div
                      className="flex items-center gap-1 p-0.5 bg-[#F4F4F5] rounded-md"
                      role="group"
                      aria-label="Selecionar moeda da estimativa"
                    >
                      {(['AOA', 'USD', 'EUR'] as CurrencyCode[]).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => handleSelectCurrency(code)}
                          className={`px-2 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                            currency === code
                              ? 'bg-white text-[#141414] font-semibold shadow-2xs'
                              : 'text-[#525252] hover:text-[#141414]'
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>

                  {quoteItems.length === 0 ? (
                    <div className="p-5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] space-y-3">
                      <p className="text-xs text-[#525252] leading-relaxed">
                        Nenhum item do catálogo selecionado. Pode escolher terrenos, casas
                        inacabadas, inertes ou equipas acima, ou descrever diretamente o seu
                        pedido no formulário ao lado.
                      </p>
                      <a
                        href="#catalogo"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] underline underline-offset-4"
                      >
                        <span>Selecionar itens no catálogo</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {quoteItems.map((item) => (
                        <div
                          key={item.lineId}
                          className="p-4 bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-[#141414]">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-[#525252]">
                                {item.specName} · {item.dimensions}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.lineId)}
                              aria-label={`Remover ${item.name}`}
                              className="p-1 text-[#737373] hover:text-[#C8102E] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-[#E5E5E5]">
                            <div className="flex items-center border border-[#D4D4D8] rounded bg-white">
                              <button
                                type="button"
                                onClick={() => handleUpdateQty(item.lineId, -1)}
                                aria-label="Diminuir quantidade"
                                className="w-7 h-7 flex items-center justify-center text-[#525252] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-6 text-center text-xs font-mono tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateQty(item.lineId, 1)}
                                aria-label="Aumentar quantidade"
                                className="w-7 h-7 flex items-center justify-center text-[#525252] cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-xs font-mono font-medium tabular-nums text-[#141414]">
                              {formatPrice(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {logisticsEstimate && (
                    <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] text-xs space-y-1">
                      <div className="flex items-center justify-between font-medium text-[#141414]">
                        <span>Rota calculada ({logisticsEstimate.routeMethod})</span>
                        <span className="font-mono tabular-nums text-[#C8102E]">
                          {logisticsEstimate.distanceKm} km · ~{logisticsEstimate.durationMin} min
                        </span>
                      </div>
                      <p className="text-[11px] text-[#525252] line-clamp-2">
                        Destino: {logisticsEstimate.resolvedAddress}
                      </p>
                    </div>
                  )}

                  <div className="pt-4 border-t border-[#E5E5E5] space-y-2.5 text-xs">
                    <div className="flex justify-between text-[#525252]">
                      <span>Subtotal selecionado</span>
                      <span className="font-mono tabular-nums">
                        {formatPrice(quoteSubtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#525252]">
                      <span>
                        Logística &amp; deslocação{' '}
                        {logisticsEstimate ? `(${logisticsEstimate.distanceKm} km)` : ''}
                      </span>
                      <span className="font-mono tabular-nums">
                        {quoteItems.length > 0 ? formatPrice(activeLogisticsFee) : 'Sob consulta'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#525252]">
                      <span>
                        {previewIvaRate > 0
                          ? 'IVA (14% Angola)'
                          : 'IVA (0% · Imobiliário / SISA)'}
                      </span>
                      <span className="font-mono tabular-nums">
                        {quoteItems.length > 0 ? formatPrice(previewIvaAmount) : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#525252]">
                      <span>Validade &amp; mobilização</span>
                      <span className="font-mono tabular-nums">
                        15 dias · {maxLeadTimeWeeks} sem.
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline pt-3 border-t border-[#E5E5E5]">
                      <span className="font-semibold text-[#141414]">
                        Total Proforma
                      </span>
                      <span className="text-xl font-semibold font-mono tabular-nums text-[#C8102E]">
                        {quoteItems.length > 0 ? formatPrice(totalEstimated) : 'Sob consulta'}
                      </span>
                    </div>
                    {fxRates && quoteItems.length > 0 && (
                      <p className="text-[11px] text-[#737373] font-mono tabular-nums text-right">
                        Taxa {fxRates.source}: 1 USD = {fxRates.aoaPerUsd} Kz
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Column: Validated Request Form */}
                <form
                  onSubmit={handleSubmitQuote}
                  noValidate
                  className="lg:col-span-7 bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8 space-y-5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="quote-fullName"
                        className="block text-xs font-semibold text-[#141414] mb-1.5"
                      >
                        Nome completo *
                      </label>
                      <input
                        ref={nameInputRef}
                        id="quote-fullName"
                        type="text"
                        value={formData.fullName}
                        onChange={(e) =>
                          setFormData({ ...formData, fullName: e.target.value })
                        }
                        placeholder="Ex.: Paulo Domingos"
                        className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[#FAFAFA] text-[#141414] focus:outline-none focus:border-[#141414] ${
                          formErrors.fullName ? 'border-[#C8102E]' : 'border-[#D4D4D8]'
                        }`}
                      />
                      {formErrors.fullName && (
                        <p className="text-xs text-[#C8102E] mt-1">{formErrors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="quote-email"
                        className="block text-xs font-semibold text-[#141414] mb-1.5"
                      >
                        Email *
                      </label>
                      <input
                        id="quote-email"
                        type="email"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        placeholder="cliente@email.ao"
                        className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[#FAFAFA] text-[#141414] focus:outline-none focus:border-[#141414] ${
                          formErrors.email ? 'border-[#C8102E]' : 'border-[#D4D4D8]'
                        }`}
                      />
                      {formErrors.email && (
                        <p className="text-xs text-[#C8102E] mt-1">{formErrors.email}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="quote-phone"
                        className="block text-xs font-semibold text-[#141414] mb-1.5"
                      >
                        Telefone / WhatsApp *
                      </label>
                      <input
                        id="quote-phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                        placeholder="+244 922 000 000"
                        className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[#FAFAFA] text-[#141414] tabular-nums focus:outline-none focus:border-[#141414] ${
                          formErrors.phone ? 'border-[#C8102E]' : 'border-[#D4D4D8]'
                        }`}
                      />
                      {formErrors.phone && (
                        <p className="text-xs text-[#C8102E] mt-1">{formErrors.phone}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="quote-city"
                        className="block text-xs font-semibold text-[#141414] mb-1.5"
                      >
                        Local da Obra / Entrega (Geolocalização API) *
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="quote-city"
                          type="text"
                          value={formData.city}
                          onChange={(e) =>
                            setFormData({ ...formData, city: e.target.value })
                          }
                          placeholder="Ex.: Talatona, Luanda"
                          className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[#FAFAFA] text-[#141414] focus:outline-none focus:border-[#141414] ${
                            formErrors.city ? 'border-[#C8102E]' : 'border-[#D4D4D8]'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleCalculateLogistics()}
                          disabled={logisticsLoading}
                          title="Calcular distância real a partir da Palanca Nova"
                          className="px-3 py-2.5 bg-[#141414] text-white text-xs font-medium rounded-lg hover:bg-[#C8102E] disabled:opacity-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>{logisticsLoading ? '...' : 'Frete km'}</span>
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {['Talatona, Luanda', 'Viana, Luanda', 'Kilamba, Luanda', 'Benguela'].map(
                          (preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => handleCalculateLogistics(preset)}
                              className="text-[11px] text-[#525252] underline underline-offset-2 hover:text-[#C8102E] cursor-pointer"
                            >
                              {preset.split(',')[0]}
                            </button>
                          )
                        )}
                      </div>
                      {formErrors.city && (
                        <p className="text-xs text-[#C8102E] mt-1">{formErrors.city}</p>
                      )}
                      {logisticsError && (
                        <p className="text-xs text-[#C8102E] mt-1">{logisticsError}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div>
                      <label
                        htmlFor="quote-projectType"
                        className="block text-xs font-semibold text-[#141414] mb-1.5"
                      >
                        Serviço Pretendido
                      </label>
                      <select
                        id="quote-projectType"
                        value={formData.projectType}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            projectType: e.target.value as QuoteFormData['projectType'],
                          })
                        }
                        className="w-full px-3 py-2.5 rounded-lg border border-[#D4D4D8] text-sm bg-[#FAFAFA] text-[#141414] focus:outline-none focus:border-[#141414]"
                      >
                        <option value="Construção Civil">Construção Civil</option>
                        <option value="Compra de Terreno / Lote">Compra de Terreno / Lote</option>
                        <option value="Casa Inacabada / Imóvel">Casa Inacabada / Imóvel</option>
                        <option value="Fornecimento de Inertes">Fornecimento de Inertes</option>
                        <option value="Contratação de Trabalhadores">
                          Contratação de Trabalhadores
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="quote-region"
                        className="block text-xs font-semibold text-[#141414] mb-1.5"
                      >
                        Zona Tarifária Base
                      </label>
                      <select
                        id="quote-region"
                        value={formData.installationRegion}
                        onChange={(e) => {
                          setLogisticsEstimate(null);
                          setFormData({
                            ...formData,
                            installationRegion: e.target
                              .value as QuoteFormData['installationRegion'],
                          });
                        }}
                        className="w-full px-3 py-2.5 rounded-lg border border-[#D4D4D8] text-sm bg-[#FAFAFA] text-[#141414] focus:outline-none focus:border-[#141414]"
                      >
                        <option value="Luanda · Kilamba Kiaxi / Palanca">
                          Luanda · Kilamba Kiaxi / Palanca
                        </option>
                        <option value="Luanda · Talatona / Belas / Camama">
                          Luanda · Talatona / Belas / Camama
                        </option>
                        <option value="Luanda · Viana / Cacuaco">
                          Luanda · Viana / Cacuaco
                        </option>
                        <option value="Outras Províncias de Angola">
                          Outras Províncias de Angola
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="quote-timeline"
                        className="block text-xs font-semibold text-[#141414] mb-1.5"
                      >
                        Prazo Pretendido
                      </label>
                      <select
                        id="quote-timeline"
                        value={formData.desiredTimeline}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            desiredTimeline: e.target
                              .value as QuoteFormData['desiredTimeline'],
                          })
                        }
                        className="w-full px-3 py-2.5 rounded-lg border border-[#D4D4D8] text-sm bg-[#FAFAFA] text-[#141414] focus:outline-none focus:border-[#141414]"
                      >
                        <option value="Imediato (15–30 dias)">Imediato (15–30 dias)</option>
                        <option value="1–3 meses">1–3 meses</option>
                        <option value="Flexível">Flexível</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="quote-notes"
                      className="block text-xs font-semibold text-[#141414] mb-1.5"
                    >
                      Descrição técnica, medidas do terreno ou número de trabalhadores
                    </label>
                    <textarea
                      id="quote-notes"
                      rows={4}
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData({ ...formData, notes: e.target.value })
                      }
                      placeholder="Ex.: Preciso de 2 carradas de areia lavada na Palanca, ou orçamento para concluir uma moradia T3 de 150 m²..."
                      className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-[#FAFAFA] text-[#141414] focus:outline-none focus:border-[#141414] ${
                        formErrors.notes ? 'border-[#C8102E]' : 'border-[#D4D4D8]'
                      }`}
                    />
                    {formErrors.notes && (
                      <p className="text-xs text-[#C8102E] mt-1">{formErrors.notes}</p>
                    )}
                  </div>

                  {submitError && (
                    <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#C8102E]">
                      {submitError}
                    </div>
                  )}

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <p className="text-xs text-[#525252]">
                      Emissão imediata de Proforma PDF + registo na base de dados.
                    </p>
                    <button
                      type="submit"
                      disabled={submitLoading}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{submitLoading ? 'A registar Proforma...' : 'Emitir Proforma Oficial'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </section>

        {/* SECTION 6: FAQ & HEADQUARTERS MAP */}
        <FaqAndLocationSection />
          </>
        )}
      </main>

      {/* Quiet Footer with discreet Admin Access */}
      <footer className="bg-[#141414] text-[#D4D4D8] border-t-2 border-[#C8102E] py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
            <div className="md:col-span-5">
              <div className="flex items-baseline gap-0.5 text-2xl mb-2">
                <span className="font-sans font-bold text-[#EF4444] lowercase tracking-tighter">
                  ohy
                </span>
                <span className="font-editorial font-bold text-white tracking-tight">
                  ANGOLA
                </span>
              </div>
              <p className="text-[11px] font-mono tracking-wider text-[#A3A3A3] mb-3">
                {COMPANY_INFO.tagline}
              </p>
              <p className="text-xs text-[#A3A3A3] leading-relaxed max-w-sm">
                Construção civil, loteamento de terrenos, vendas de imóveis e inertes,
                vendas de casas inacabadas e contratação de trabalhadores eventuais.
              </p>
            </div>

            <div className="md:col-span-4 space-y-2 text-xs text-[#A3A3A3]">
              <p className="font-semibold text-white mb-2">Sede &amp; Contactos Oficiais</p>
              <p>{COMPANY_INFO.address}</p>
              <p className="tabular-nums">
                Tel / WhatsApp: {COMPANY_INFO.phonePrimary} · {COMPANY_INFO.phoneSecondary}
              </p>
              <p>Email: {COMPANY_INFO.email}</p>
              <p className="tabular-nums">
                Facebook: {COMPANY_INFO.facebook} · NIF: {COMPANY_INFO.nif}
              </p>
            </div>

            <div className="md:col-span-3 space-y-2 text-xs text-[#A3A3A3]">
              <p className="font-semibold text-white mb-2">Navegação</p>
              <div className="flex flex-col gap-1.5">
                <a
                  href="#divisoes"
                  onClick={(e) => {
                    if (activeDivision) {
                      e.preventDefault();
                      handleCloseDivision('#divisoes');
                    }
                  }}
                  className="hover:text-white transition-colors"
                >
                  Páginas por Divisão
                </a>
                <a
                  href="#catalogo"
                  onClick={(e) => {
                    if (activeDivision) {
                      e.preventDefault();
                      handleCloseDivision('#catalogo');
                    }
                  }}
                  className="hover:text-white transition-colors"
                >
                  Catálogo de Serviços &amp; Imóveis
                </a>
                <a
                  href="#galeria"
                  onClick={(e) => {
                    if (activeDivision) {
                      e.preventDefault();
                      handleCloseDivision('#galeria');
                    }
                  }}
                  className="hover:text-white transition-colors"
                >
                  Portfólio Visual de Projetos
                </a>
                <a
                  href="#orcamento"
                  onClick={(e) => {
                    if (activeDivision) {
                      e.preventDefault();
                      handleCloseDivision('#orcamento');
                    }
                  }}
                  className="hover:text-white transition-colors"
                >
                  Formulário de Orçamento &amp; Proforma
                </a>
                <a
                  href="#faq-localizacao"
                  onClick={(e) => {
                    if (activeDivision) {
                      e.preventDefault();
                      handleCloseDivision('#faq-localizacao');
                    }
                  }}
                  className="hover:text-white transition-colors"
                >
                  Perguntas Frequentes &amp; Mapa
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#737373]">
            <span>© 2026 Ohy Angola, LDA. Todos os direitos reservados.</span>
            <div className="flex items-center gap-4">
              <span className="tabular-nums">NIF: {COMPANY_INFO.nif} · Luanda, Angola</span>
              <button
                type="button"
                onClick={() => setIsAdminOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#A3A3A3] hover:text-white transition-colors cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span>Área Administrativa</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Modals & Drawers */}
      <CatalogModal
        item={activeCatalogModal}
        currency={currency}
        fxRates={fxRates}
        onClose={() => setActiveCatalogModal(null)}
        onAddToQuote={handleAddToQuote}
      />

      <GalleryLightbox
        project={activeLightbox}
        onClose={() => setActiveLightbox(null)}
        onRequestSimilarQuote={handleRequestSimilarQuote}
      />

      <QuoteDrawer
        isOpen={isDrawerOpen}
        currency={currency}
        fxRates={fxRates}
        onClose={() => setIsDrawerOpen(false)}
        items={quoteItems}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onProceedToForm={scrollToQuoteForm}
      />

      <AdminDashboardModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        fxRates={fxRates}
        catalogOverrides={catalogOverrides}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
