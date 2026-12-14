import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppDirectUrl } from '../services/api';

export const FloatingWhatsApp: React.FC = () => {
  return (
    <a
      href={buildWhatsAppDirectUrl(
        'Olá OHY ANGOLA, LDA. Visitei o vosso website e gostaria de falar com a equipa.'
      )}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com a OHY ANGOLA no WhatsApp"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 bg-[#166534] text-white text-xs font-semibold rounded-full shadow-lg hover:bg-[#14532D] transition-transform hover:scale-[1.03] no-print"
    >
      <MessageCircle className="w-4 h-4 shrink-0" />
      <span className="hidden sm:inline whitespace-nowrap">WhatsApp OHY ANGOLA</span>
    </a>
  );
};
