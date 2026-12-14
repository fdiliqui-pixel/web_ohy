import React from 'react';
import { Lock, Globe } from 'lucide-react';
import { AppRoute, LanguageCode, SiteSettings } from '../types';
import { COMPANY_INFO } from '../config/company';
import { TRANSLATIONS } from '../i18n/translations';
import { buildWhatsAppDirectUrl, isSafeHttpUrl } from '../services/api';

interface FooterProps {
  language: LanguageCode;
  settings: SiteSettings;
  onChangeLanguage: (lang: LanguageCode) => void;
  onNavigate: (path: AppRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({
  language,
  settings,
  onChangeLanguage,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];

  const handleNav = (e: React.MouseEvent, path: AppRoute) => {
    e.preventDefault();
    onNavigate(path);
  };

  const socialChannels = [
    { label: 'Facebook', url: settings.facebookUrl },
    { label: 'Instagram', url: settings.instagramUrl },
    { label: 'TikTok', url: settings.tiktokUrl },
    { label: 'LinkedIn', url: settings.linkedinUrl },
  ];

  return (
    <footer className="bg-[#141414] text-[#D4D4D8] border-t-2 border-[#C8102E] py-12 lg:py-16 no-print">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
          {/* Brand Summary */}
          <div className="md:col-span-4 space-y-3">
            <div className="inline-flex items-center gap-3 bg-white px-3 py-2 rounded-lg">
              <img
                src={COMPANY_INFO.logoUrl}
                alt="Logótipo oficial OHY ANGOLA"
                referrerPolicy="no-referrer"
                className="h-9 w-auto object-contain"
              />
            </div>
            <p className="text-xs font-semibold text-white">
              {COMPANY_INFO.brandName}
            </p>
            <p className="text-xs text-[#A3A3A3] leading-relaxed">
              {COMPANY_INFO.activityArea}
            </p>
            <p className="text-xs text-[#E5E5E5] font-medium">
              {COMPANY_INFO.slogan}
            </p>
          </div>

          {/* Institutional Contacts */}
          <div className="md:col-span-4 space-y-2 text-xs text-[#A3A3A3]">
            <p className="font-semibold text-white mb-2">Sede &amp; Contactos Oficiais</p>
            <p className="leading-relaxed">{COMPANY_INFO.address}</p>
            <p className="tabular-nums text-[#E5E5E5]">
              Telefones: {COMPANY_INFO.phonePrimary} · {COMPANY_INFO.phoneSecondary}
            </p>
            <p>
              E-mail:{' '}
              <a
                href={`mailto:${COMPANY_INFO.email}`}
                className="text-[#E5E5E5] underline underline-offset-2 hover:text-white"
              >
                {COMPANY_INFO.email}
              </a>
            </p>
            <p className="tabular-nums font-mono text-[#E5E5E5]">NIF: {COMPANY_INFO.nif}</p>
            <div className="pt-1">
              <a
                href={buildWhatsAppDirectUrl('Olá OHY ANGOLA, gostaria de solicitar informações.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-medium text-[#FCA5A5] hover:text-white underline underline-offset-4"
              >
                WhatsApp Business: {COMPANY_INFO.phonePrimary}
              </a>
            </div>
          </div>

          {/* Pages & Social Channels */}
          <div className="md:col-span-4 grid grid-cols-2 gap-6 text-xs text-[#A3A3A3]">
            <div className="space-y-2">
              <p className="font-semibold text-white mb-2">Navegação</p>
              <div className="flex flex-col gap-1.5">
                <a href="/" onClick={(e) => handleNav(e, '/')} className="hover:text-white">
                  {t.nav.home}
                </a>
                <a href="/sobre" onClick={(e) => handleNav(e, '/sobre')} className="hover:text-white">
                  {t.nav.about}
                </a>
                <a href="/servicos" onClick={(e) => handleNav(e, '/servicos')} className="hover:text-white">
                  {t.nav.services}
                </a>
                <a href="/portfolio" onClick={(e) => handleNav(e, '/portfolio')} className="hover:text-white">
                  {t.nav.portfolio}
                </a>
                <a href="/orcamento" onClick={(e) => handleNav(e, '/orcamento')} className="hover:text-white">
                  Orçamentos
                </a>
                <a href="/contactos" onClick={(e) => handleNav(e, '/contactos')} className="hover:text-white">
                  {t.nav.contacts}
                </a>
                <a href="/novidades" onClick={(e) => handleNav(e, '/novidades')} className="hover:text-white">
                  {t.nav.news}
                </a>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-white mb-2">Canais Digitais</p>
              <div className="flex flex-col gap-1.5">
                {socialChannels.map((s) =>
                  isSafeHttpUrl(s.url) ? (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#E5E5E5] hover:text-white underline underline-offset-2"
                    >
                      {s.label}
                    </a>
                  ) : (
                    <span key={s.label} className="text-[#737373]">
                      {s.label} · Espaço oficial
                    </span>
                  )
                )}
              </div>

              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => onChangeLanguage(language === 'pt' ? 'en' : 'pt')}
                  className="inline-flex items-center gap-1.5 text-[11px] text-[#D4D4D8] hover:text-white cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Idioma: {language === 'pt' ? 'PT (Angola)' : 'EN'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#737373]">
          <span>
            © {new Date().getFullYear()} {COMPANY_INFO.brandName} · NIF {COMPANY_INFO.nif} ·
            Palanca, Huíla, Angola
          </span>
          <a
            href="/admin"
            onClick={(e) => handleNav(e, '/admin')}
            className="inline-flex items-center gap-1.5 text-[#A3A3A3] hover:text-white transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{t.common.adminArea}</span>
          </a>
        </div>
      </div>
    </footer>
  );
};
