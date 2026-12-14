import { LanguageCode } from '../types';

export interface TranslationBundle {
  nav: {
    home: string;
    about: string;
    services: string;
    portfolio: string;
    contacts: string;
    news: string;
    quoteCta: string;
  };
  hero: {
    kicker: string;
    headline: string;
    btnServices: string;
    btnPortfolio: string;
    btnQuote: string;
  };
  common: {
    whatsappQuick: string;
    adminArea: string;
    nifLabel: string;
    reservedPhotoLabel: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  pt: {
    nav: {
      home: 'Início',
      about: 'Sobre Nós',
      services: 'Serviços',
      portfolio: 'Portfólio',
      contacts: 'Contactos',
      news: 'Novidades',
      quoteCta: 'Solicite um Orçamento',
    },
    hero: {
      kicker: 'OHY ANGOLA, LDA. · Arquitectura, Design e Serviços',
      headline:
        'Transformamos ideias em soluções. Construímos qualidade, valorizamos projectos e criamos oportunidades.',
      btnServices: 'Conheça os nossos serviços',
      btnPortfolio: 'Explore os nossos projectos',
      btnQuote: 'Solicite um orçamento',
    },
    common: {
      whatsappQuick: 'Falar no WhatsApp',
      adminArea: 'Painel Administrativo',
      nifLabel: 'NIF: 5171169195',
      reservedPhotoLabel: 'Espaço reservado para fotografia oficial (actualizável via Administração)',
    },
  },
  en: {
    nav: {
      home: 'Home',
      about: 'About Us',
      services: 'Services',
      portfolio: 'Portfolio',
      contacts: 'Contacts',
      news: 'News',
      quoteCta: 'Request a Quote',
    },
    hero: {
      kicker: 'OHY ANGOLA, LDA. · Architecture, Design & Services',
      headline:
        'We transform ideas into solutions. We build quality, add value to projects, and create opportunities.',
      btnServices: 'Explore our services',
      btnPortfolio: 'Explore our projects',
      btnQuote: 'Request a quote',
    },
    common: {
      whatsappQuick: 'Chat on WhatsApp',
      adminArea: 'Admin Panel',
      nifLabel: 'Tax ID (NIF): 5171169195',
      reservedPhotoLabel: 'Reserved space for official photography (updatable via Admin Panel)',
    },
  },
};
