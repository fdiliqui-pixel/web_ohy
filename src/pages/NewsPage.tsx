import React from 'react';
import { ArrowRight, Newspaper } from 'lucide-react';
import { AppRoute, NewsPostItem, SiteSettings } from '../types';
import { COMPANY_INFO } from '../config/company';

interface NewsPageProps {
  news: NewsPostItem[];
  settings: SiteSettings;
  onNavigate: (path: AppRoute) => void;
}

export const NewsPage: React.FC<NewsPageProps> = ({ news, settings, onNavigate }) => {
  const publishedPosts = news.filter((n) => n.published);

  return (
    <div className="bg-[#FAFAFA] pb-16 min-h-[70vh]">
      <section className="bg-white border-b border-[#E5E5E5] py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E]">
            Comunicação Corporativa · {COMPANY_INFO.brandName}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414]">
            Novidades &amp; Comunicados
          </h1>
          <p className="text-sm sm:text-base text-[#525252] max-w-2xl leading-relaxed">
            Espaço preparado para partilha de notícias, comunicados institucionais e actualizações
            dos projectos da OHY ANGOLA, gerido directamente pelo Painel Administrativo.
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-6 lg:px-10 pt-10 space-y-6">
        {settings.institutionalNotice && (
          <div className="bg-white border border-[#C8102E]/40 rounded-xl p-6 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C8102E]">
              Aviso Institucional
            </p>
            <p className="text-sm text-[#141414] leading-relaxed">{settings.institutionalNotice}</p>
          </div>
        )}

        {publishedPosts.length === 0 ? (
          <div className="bg-white border border-[#E5E5E5] rounded-xl p-10 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#FAFAFA] border border-[#E5E5E5] flex items-center justify-center mx-auto text-[#C8102E]">
              <Newspaper className="w-5 h-5" />
            </div>
            <div className="space-y-1.5 max-w-lg mx-auto">
              <h2 className="font-editorial text-2xl font-bold text-[#141414]">
                Espaço preparado para futuras publicações
              </h2>
              <p className="text-xs sm:text-sm text-[#525252] leading-relaxed">
                Ainda não foram publicadas notícias oficiais neste canal. A administração pode
                criar e publicar artigos em tempo real através do Painel Administrativo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/contactos')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg hover:bg-[#A60D25] cursor-pointer"
            >
              <span>Entrar em contacto</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedPosts.map((post) => (
              <article
                key={post.id}
                className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold uppercase tracking-wider text-[#C8102E]">
                      {post.category}
                    </span>
                    {post.createdAt && <span className="text-[#737373]">{post.createdAt}</span>}
                  </div>
                  <h2 className="font-editorial text-2xl font-bold text-[#141414] leading-snug">
                    {post.title}
                  </h2>
                  <p className="text-xs font-medium text-[#404040] leading-relaxed">
                    {post.summary}
                  </p>
                  <p className="text-xs text-[#525252] leading-relaxed whitespace-pre-line pt-1">
                    {post.body}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
