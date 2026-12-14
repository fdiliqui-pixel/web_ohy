import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  AppRoute,
  CurrencyCode,
  LanguageCode,
  MarketExchangeRates,
  NewsPostItem,
  PortfolioCategory,
  PortfolioProjectItem,
  ServiceItem,
  SiteSettings,
} from './types';
import { COMPANY_INFO, DEFAULT_SITE_SETTINGS } from './config/company';
import { DEFAULT_SERVICES } from './data/servicesData';
import { DEFAULT_PORTFOLIO_PROJECTS } from './data/portfolioData';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { fetchMarketRatesApi } from './services/api';
import { updatePageSeo } from './services/seo';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { QuotePage } from './pages/QuotePage';
import { ContactPage } from './pages/ContactPage';
import { NewsPage } from './pages/NewsPage';
import { AdminPage } from './pages/AdminPage';

function parseLocation(): { pathname: string; searchParams: URLSearchParams } {
  if (typeof window === 'undefined') {
    return { pathname: '/', searchParams: new URLSearchParams() };
  }
  return {
    pathname: window.location.pathname || '/',
    searchParams: new URLSearchParams(window.location.search),
  };
}

function AppShell() {
  const [loc, setLoc] = useState(() => parseLocation());
  const [language, setLanguage] = useState<LanguageCode>('pt');
  const [currency, setCurrency] = useState<CurrencyCode>('AOA');
  const [fxRates, setFxRates] = useState<MarketExchangeRates | null>(null);

  const [servicesOverrideMap, setServicesOverrideMap] = useState<Record<string, ServiceItem>>({});
  const [firestoreProjects, setFirestoreProjects] = useState<PortfolioProjectItem[]>([]);
  const [publishedNews, setPublishedNews] = useState<NewsPostItem[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    const onPopState = () => {
      setLoc(parseLocation());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load FX rates silently
  useEffect(() => {
    let mounted = true;
    fetchMarketRatesApi()
      .then((rates) => {
        if (mounted) setFxRates(rates);
      })
      .catch(() => {
        // Keep AOA display when live FX unavailable
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Subscribe to Firestore services
  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'services'), limit(50)),
      (snap) => {
        const next: Record<string, ServiceItem> = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          next[d.id] = {
            id: d.id,
            slug: String(data.slug || d.id),
            code: String(data.code || '01'),
            name: String(data.name || ''),
            shortDescription: String(data.shortDescription || ''),
            fullDescription: String(data.fullDescription || ''),
            solutions: Array.isArray(data.solutions) ? data.solutions.map(String) : [],
            imageUrl: data.imageUrl ? String(data.imageUrl) : null,
            referencePriceAoa:
              typeof data.referencePriceAoa === 'number' ? data.referencePriceAoa : null,
            unitLabel: data.unitLabel ? String(data.unitLabel) : null,
            leadTimeLabel: data.leadTimeLabel ? String(data.leadTimeLabel) : null,
            active: data.active !== false,
            order: Number(data.order ?? 99),
          };
        });
        setServicesOverrideMap(next);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'services')
    );
    return () => unsub();
  }, []);

  // Subscribe to Firestore portfolio projects
  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'projects'), limit(80)),
      (snap) => {
        const rows: PortfolioProjectItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            category: data.category as Exclude<PortfolioCategory, 'Todos'>,
            description: String(data.description || ''),
            imageUrl: data.imageUrl ? String(data.imageUrl) : null,
            locationNote: data.locationNote ? String(data.locationNote) : null,
            isOfficialShowcase: Boolean(data.isOfficialShowcase),
            order: Number(data.order ?? 99),
          };
        });
        setFirestoreProjects(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'projects')
    );
    return () => unsub();
  }, []);

  // Subscribe to published news posts only (respects public security rule constraint)
  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'news'), where('published', '==', true), limit(30)),
      (snap) => {
        const rows: NewsPostItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            category: String(data.category || 'Comunicado'),
            summary: String(data.summary || ''),
            body: String(data.body || ''),
            published: true,
          };
        });
        setPublishedNews(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'news')
    );
    return () => unsub();
  }, []);

  // Subscribe to editable institutional settings & social media links
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'site_settings', 'public'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        setSiteSettings({
          facebookUrl: String(data.facebookUrl || ''),
          instagramUrl: String(data.instagramUrl || ''),
          tiktokUrl: String(data.tiktokUrl || ''),
          linkedinUrl: String(data.linkedinUrl || ''),
          whatsappPrimary: String(data.whatsappPrimary || COMPANY_INFO.phonePrimary),
          officeHours: String(data.officeHours || DEFAULT_SITE_SETTINGS.officeHours),
          institutionalNotice: String(data.institutionalNotice || ''),
        });
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'site_settings/public')
    );
    return () => unsub();
  }, []);

  // Merge defaults with live Firestore edits
  const mergedServices = useMemo<ServiceItem[]>(() => {
    const map = new Map<string, ServiceItem>();
    DEFAULT_SERVICES.forEach((s) => map.set(s.id, s));
    Object.values(servicesOverrideMap).forEach((srv) => map.set(srv.id, srv));
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [servicesOverrideMap]);

  const mergedProjects = useMemo<PortfolioProjectItem[]>(() => {
    const map = new Map<string, PortfolioProjectItem>();
    DEFAULT_PORTFOLIO_PROJECTS.forEach((p) => map.set(p.id, p));
    firestoreProjects.forEach((p) => map.set(p.id, p));
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [firestoreProjects]);

  const navigate = (targetPath: AppRoute) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', targetPath);
      setLoc(parseLocation());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Dynamic Page SEO Updates
  useEffect(() => {
    const p = loc.pathname;
    if (p === '/sobre') {
      updatePageSeo({
        title: 'Sobre Nós · OHY ANGOLA, LDA. | Huíla, Angola',
        description:
          'Conheça a OHY ANGOLA, LDA.: missão, visão, valores e áreas de actuação em Arquitectura, Design, Construção Civil e Imobiliário na Palanca, Huíla.',
      });
    } else if (p === '/servicos') {
      updatePageSeo({
        title: 'Serviços · OHY ANGOLA, LDA.',
        description:
          'Construção civil, arquitectura e design, acabamentos, loteamentos, compra e venda de imóveis, inertes, aluguer de materiais e trabalhadores eventuais.',
      });
    } else if (p.startsWith('/servicos/')) {
      const slug = p.replace('/servicos/', '');
      const srv = mergedServices.find((s) => s.slug === slug);
      updatePageSeo({
        title: srv
          ? `${srv.name} · OHY ANGOLA, LDA.`
          : 'Detalhes do Serviço · OHY ANGOLA, LDA.',
        description:
          srv?.shortDescription ||
          'Detalhes técnicos de serviços prestados pela OHY ANGOLA, LDA.',
      });
    } else if (p === '/portfolio') {
      updatePageSeo({
        title: 'Portfólio de Projectos · OHY ANGOLA, LDA.',
        description:
          'Registo oficial de obras, arquitectura, design, acabamentos, imóveis, terrenos e trabalhos em pedra da OHY ANGOLA, LDA.',
      });
    } else if (p === '/orcamento') {
      updatePageSeo({
        title: 'Solicitar Orçamento · OHY ANGOLA, LDA.',
        description:
          'Peça um orçamento técnico para construção, arquitectura, acabamentos, terrenos, imóveis ou serviços da OHY ANGOLA, LDA.',
      });
    } else if (p === '/contactos') {
      updatePageSeo({
        title: 'Contactos · OHY ANGOLA, LDA. | Palanca, Huíla',
        description:
          'Contacte a OHY ANGOLA, LDA.: +244 922 555 353, +244 923 322 143, ohyangola2015@gmail.com. Sede em Palanca Nova, Edifício Cláudio Lungêmbia, Huíla.',
      });
    } else if (p === '/novidades') {
      updatePageSeo({
        title: 'Novidades & Comunicados · OHY ANGOLA, LDA.',
        description: 'Comunicados oficiais e actualizações institucionais da OHY ANGOLA, LDA.',
      });
    } else if (p === '/admin') {
      updatePageSeo({
        title: 'Painel Administrativo · OHY ANGOLA, LDA.',
        description: 'Gestão institucional protegida da OHY ANGOLA, LDA.',
      });
    } else {
      updatePageSeo({
        title: 'OHY ANGOLA, LDA. — Arquitectura, Design, Construção Civil e Serviços',
        description:
          'OHY ANGOLA, LDA. — Arquitectura, Design, Construção Civil, Imobiliário e Prestação de Serviços em Palanca Nova, Província da Huíla, Angola. NIF 5171169195.',
      });
    }
  }, [loc.pathname, mergedServices]);

  const renderPage = () => {
    const path = loc.pathname;
    if (path === '/' || path === '') {
      return (
        <HomePage
          services={mergedServices}
          projects={mergedProjects}
          currency={currency}
          fxRates={fxRates}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/sobre') {
      return <AboutPage onNavigate={navigate} />;
    }
    if (path === '/servicos') {
      return (
        <ServicesPage
          services={mergedServices}
          currency={currency}
          fxRates={fxRates}
          onChangeCurrency={setCurrency}
          onNavigate={navigate}
        />
      );
    }
    if (path.startsWith('/servicos/')) {
      const slug = path.slice('/servicos/'.length);
      return (
        <ServiceDetailPage
          slug={slug}
          services={mergedServices}
          currency={currency}
          fxRates={fxRates}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/portfolio') {
      return <PortfolioPage projects={mergedProjects} onNavigate={navigate} />;
    }
    if (path === '/orcamento') {
      return (
        <QuotePage
          services={mergedServices}
          currency={currency}
          fxRates={fxRates}
          initialServiceName={loc.searchParams.get('servico')}
          onChangeCurrency={setCurrency}
        />
      );
    }
    if (path === '/contactos') {
      return (
        <ContactPage
          settings={siteSettings}
          initialSubject={loc.searchParams.get('assunto')}
        />
      );
    }
    if (path === '/novidades') {
      return (
        <NewsPage
          news={publishedNews}
          settings={siteSettings}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/admin') {
      return (
        <AdminPage
          services={mergedServices}
          projects={mergedProjects}
          settings={siteSettings}
          fxRates={fxRates}
        />
      );
    }

    // Fallback to HomePage for unknown SPA paths
    return (
      <HomePage
        services={mergedServices}
        projects={mergedProjects}
        currency={currency}
        fxRates={fxRates}
        onNavigate={navigate}
      />
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#141414]">
      <Navbar currentPath={loc.pathname} language={language} onNavigate={navigate} />
      <main className="flex-1">{renderPage()}</main>
      <Footer
        language={language}
        settings={siteSettings}
        onChangeLanguage={setLanguage}
        onNavigate={navigate}
      />
      <FloatingWhatsApp />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
