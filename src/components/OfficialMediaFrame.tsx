import React, { useState } from 'react';
import { Camera } from 'lucide-react';

interface OfficialMediaFrameProps {
  src?: string | null;
  alt: string;
  label: string;
  sublabel?: string;
  aspectClass?: string;
  className?: string;
  fit?: 'cover' | 'contain';
}

function isSafeMediaSrc(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const OfficialMediaFrame: React.FC<OfficialMediaFrameProps> = ({
  src,
  alt,
  label,
  sublabel = 'Espaço reservado para fotografia oficial (actualizável pelo Painel Administrativo)',
  aspectClass = 'aspect-[4/3]',
  className = '',
  fit = 'cover',
}) => {
  const [failed, setFailed] = useState(false);
  const validSrc = isSafeMediaSrc(src) && !failed;

  if (!validSrc) {
    return (
      <div
        className={`${aspectClass} w-full bg-[#F4F4F5] border-b border-[#E5E5E5] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      >
        <div className="w-11 h-11 rounded-lg bg-white border border-[#E5E5E5] flex items-center justify-center mb-3 text-[#C8102E]">
          <Camera className="w-5 h-5" />
        </div>
        <p className="text-xs font-semibold text-[#141414] max-w-xs mb-1">{label}</p>
        <p className="text-[11px] text-[#737373] max-w-xs leading-relaxed">{sublabel}</p>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} w-full bg-[#F4F4F5] overflow-hidden ${className}`}>
      <img
        src={src!}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full ${fit === 'contain' ? 'object-contain bg-white' : 'object-cover'}`}
      />
    </div>
  );
};
