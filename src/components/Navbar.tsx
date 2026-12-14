import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppRoute, LanguageCode } from '../types';
import { COMPANY_INFO } from '../config/company';
import { TRANSLATIONS } from '../i18n/translations';

interface NavbarProps {
  currentPath: string;
  language: LanguageCode;
  onNavigate: (path: AppRoute) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPath, language, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = TRANSLATIONS[language];

  const navLinks: Array<{ label: string; path: AppRoute }> = [
    { label: t.nav.home, path: '/' },
    { label: t.nav.about, path: '/sobre' },
    { label: t.nav.services, path: '/servicos' },
    { label: t.nav.portfolio, path: '/portfolio' },
    { label: t.nav.contacts, path: '/contactos' },
  ];

  const isActive = (path: AppRoute) => {
    if (path === '/') return currentPath === '/';
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  const handleLinkClick = (e: React.MouseEvent, path: AppRoute) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-[#E5E5E5] no-print">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Identity with Official Logo */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8102E]"
        >
          <img
            src={COMPANY_INFO.logoUrl}
            alt="Logótipo oficial OHY ANGOLA"
            referrerPolicy="no-referrer"
            className="h-9 w-auto object-contain rounded-sm"
          />
          <span className="font-editorial text-xl font-bold tracking-tight text-[#141414]">
            OHY <span className="text-[#C8102E]">ANGOLA</span>
          </span>
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525252]"
        >
          {navLinks.map((link) => {
            const active = isActive(link.path);
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => handleLinkClick(e, link.path)}
                aria-current={active ? 'page' : undefined}
                className={`transition-colors whitespace-nowrap shrink-0 underline-offset-4 ${
                  active
                    ? 'text-[#C8102E] font-semibold underline'
                    : 'hover:text-[#141414] hover:underline'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('/orcamento');
            }}
            className="px-4 py-2 bg-[#C8102E] text-white text-xs font-medium rounded-lg hover:bg-[#A60D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.quoteCta}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-lg border border-[#E5E5E5] text-[#141414] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation */}
      {mobileOpen && (
        <nav
          aria-label="Menu móvel"
          className="md:hidden border-t border-[#E5E5E5] bg-white px-6 py-4 flex flex-col gap-2"
        >
          {navLinks.map((link) => {
            const active = isActive(link.path);
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => handleLinkClick(e, link.path)}
                className={`py-2.5 text-sm font-medium ${
                  active ? 'text-[#C8102E] font-semibold' : 'text-[#141414]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
          <a
            href="/novidades"
            onClick={(e) => handleLinkClick(e, '/novidades')}
            className="py-2.5 text-sm font-medium text-[#525252]"
          >
            {t.nav.news}
          </a>
        </nav>
      )}
    </header>
  );
};
