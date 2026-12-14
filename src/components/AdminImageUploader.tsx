import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { auth } from '../lib/firebase';
import { COMPANY_INFO } from '../config/company';
import { OfficialMediaFrame } from './OfficialMediaFrame';

interface AdminImageUploaderProps {
  label: string;
  value: string;
  previewLabel: string;
  onChange: (nextUrl: string) => void;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível ler o ficheiro de imagem.'));
      el.src = objectUrl;
    });

    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Falha ao preparar a optimização da imagem.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const webp = canvas.toDataURL('image/webp', 0.84);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const AdminImageUploader: React.FC<AdminImageUploaderProps> = ({
  label,
  value,
  previewLabel,
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handlePickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setInfo(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Formato não suportado. Escolha uma fotografia JPG, PNG ou WebP.');
      e.target.value = '';
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('A fotografia original ultrapassa 15 MB.');
      e.target.value = '';
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError('Sessão expirada. Inicie sessão novamente.');
      return;
    }

    setUploading(true);
    try {
      const [dataUrl, idToken] = await Promise.all([
        compressImageToDataUrl(file),
        currentUser.getIdToken(),
      ]);

      const res = await fetch('/api/admin/upload-media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ base64Data: dataUrl }),
      });

      const payload = (await res.json()) as { url?: string; sizeKb?: number; error?: string };
      if (!res.ok || !payload.url) {
        throw new Error(payload.error || 'Não foi possível carregar a fotografia.');
      }

      onChange(payload.url);
      setInfo(`Fotografia carregada e optimizada (${payload.sizeKb ?? 0} KB). Clique em Guardar para publicar.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar fotografia.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#141414]">{label}</label>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setInfo(null);
              setError(null);
            }}
            className="inline-flex items-center gap-1 text-[11px] text-[#737373] hover:text-[#C8102E] cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Limpar foto</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        <div className="sm:col-span-4 rounded-lg overflow-hidden border border-[#E5E5E5] bg-white">
          <OfficialMediaFrame
            src={value || null}
            alt={previewLabel}
            label={previewLabel}
            sublabel="Sem foto associada"
            aspectClass="aspect-[4/3]"
          />
        </div>

        <div className="sm:col-span-8 space-y-2.5">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePickFile}
            className="hidden"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#141414] text-white text-xs font-medium rounded-lg hover:bg-[#262626] disabled:opacity-50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'A optimizar e enviar...' : 'Carregar do Dispositivo'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onChange(COMPANY_INFO.bannerUrl);
                setError(null);
                setInfo('Fotografia oficial da empresa seleccionada.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#D4D4D8] text-[#141414] text-xs font-medium rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#C8102E]" />
              <span>Usar Painel Oficial</span>
            </button>
          </div>

          <div>
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Ou cole um link externo (https://...) ou deixe vazio"
              className="w-full px-3 py-2 bg-white border border-[#D4D4D8] rounded-lg text-xs"
            />
          </div>

          {error && <p className="text-[11px] text-[#C8102E]">{error}</p>}
          {info && <p className="text-[11px] text-[#166534] font-medium">{info}</p>}
        </div>
      </div>
    </div>
  );
};
