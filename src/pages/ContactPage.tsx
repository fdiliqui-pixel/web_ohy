import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { SiteSettings } from '../types';
import { COMPANY_INFO } from '../config/company';
import { buildWhatsAppDirectUrl, isSafeHttpUrl, submitContactApi } from '../services/api';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

interface ContactPageProps {
  settings: SiteSettings;
  initialSubject?: string | null;
}

export const ContactPage: React.FC<ContactPageProps> = ({ settings, initialSubject }) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(initialSubject || '');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => {
    if (initialSubject) {
      setSubject(`Pedido de informações: ${initialSubject}`);
    }
  }, [initialSubject]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sentResult, setSentResult] = useState<{ whatsappUrl: string } | null>(null);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const digits = phone.replace(/\D/g, '');
    if (fullName.trim().length < 3) next.fullName = 'Indique o seu nome (mínimo 3 caracteres).';
    if (digits.length < 9) next.phone = 'Indique um telefone válido (mínimo 9 dígitos).';
    if (!emailRegex.test(email.trim())) next.email = 'Indique um e-mail válido.';
    if (subject.trim().length < 3) next.subject = 'Indique o assunto (mínimo 3 caracteres).';
    if (message.trim().length < 10) next.message = 'Escreva a sua mensagem (mínimo 10 caracteres).';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const apiRes = await submitContactApi({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        honeypot,
      });

      const docId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      try {
        await setDoc(doc(db, 'contact_messages', docId), {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
          status: 'nova',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (fsErr) {
        try {
          handleFirestoreError(fsErr, OperationType.CREATE, `contact_messages/${docId}`);
        } catch {
          throw new Error(
            'Não foi possível guardar a mensagem na base de dados. Tente novamente.'
          );
        }
      }

      setSentResult({ whatsappUrl: apiRes.whatsappUrl });
      setFullName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Erro ao enviar mensagem. Verifique a ligação.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const socialChannels = [
    { name: 'Facebook', url: settings.facebookUrl },
    { name: 'Instagram', url: settings.instagramUrl },
    { name: 'TikTok', url: settings.tiktokUrl },
    { name: 'LinkedIn', url: settings.linkedinUrl },
  ];

  return (
    <div className="bg-[#FAFAFA] pb-16">
      <section className="bg-white border-b border-[#E5E5E5] py-12 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8102E]">
            Atendimento Institucional · {COMPANY_INFO.brandName}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#141414]">
            Contactos &amp; Localização
          </h1>
          <p className="text-sm sm:text-base text-[#525252] max-w-2xl leading-relaxed">
            Fale directamente com a equipa da {COMPANY_INFO.brandName} através dos telefones
            oficiais, WhatsApp Business, e-mail ou formulário de contacto.
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-6 lg:px-10 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Direct Contact Details */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-5">
            <h2 className="font-editorial text-2xl font-bold text-[#141414]">
              Canais Oficiais
            </h2>

            <div className="space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#141414]">Telefones Empresariais</p>
                  <p className="tabular-nums text-sm font-medium text-[#141414]">
                    <a href="tel:+244922555353" className="hover:text-[#C8102E]">
                      {COMPANY_INFO.phonePrimary}
                    </a>
                  </p>
                  <p className="tabular-nums text-sm font-medium text-[#141414]">
                    <a href="tel:+244923322143" className="hover:text-[#C8102E]">
                      {COMPANY_INFO.phoneSecondary}
                    </a>
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#141414]">E-mail Institucional</p>
                  <a
                    href={`mailto:${COMPANY_INFO.email}`}
                    className="text-sm font-medium text-[#141414] underline underline-offset-2 hover:text-[#C8102E]"
                  >
                    {COMPANY_INFO.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#C8102E] shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p className="font-semibold text-[#141414]">Sede Física</p>
                  <p className="text-[#404040] leading-relaxed">{COMPANY_INFO.address}</p>
                  <p className="font-mono text-[#141414] font-semibold">
                    NIF: {COMPANY_INFO.nif}
                  </p>
                  <a
                    href={COMPANY_INFO.osmSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#C8102E] font-semibold hover:underline"
                  >
                    <span>Pesquisar Palanca, Huíla no OpenStreetMap</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E5E5] flex flex-col sm:flex-row gap-2.5">
              <a
                href={buildWhatsAppDirectUrl(
                  'Olá OHY ANGOLA, gostaria de falar com a equipa comercial.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#166534] text-white text-xs font-medium rounded-lg hover:bg-[#14532D]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp (922 555 353)</span>
              </a>
              <a
                href={buildWhatsAppDirectUrl(
                  'Olá OHY ANGOLA, gostaria de solicitar informações.',
                  true
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#166534] text-[#166534] text-xs font-medium rounded-lg hover:bg-[#F0FDF4]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp (923 322 143)</span>
              </a>
            </div>
          </div>

          {/* Social Media Slots */}
          <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-3">
            <h3 className="font-editorial text-xl font-bold text-[#141414]">Redes Sociais</h3>
            <p className="text-xs text-[#525252]">
              Ligações oficiais geridas através do Painel Administrativo.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
              {socialChannels.map((ch) =>
                isSafeHttpUrl(ch.url) ? (
                  <a
                    key={ch.name}
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-3.5 py-2.5 border border-[#E5E5E5] rounded-lg font-semibold text-[#141414] hover:border-[#C8102E]"
                  >
                    <span>{ch.name}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#C8102E]" />
                  </a>
                ) : (
                  <div
                    key={ch.name}
                    className="px-3.5 py-2.5 border border-dashed border-[#D4D4D8] rounded-lg text-[#737373]"
                  >
                    <p className="font-medium text-[#404040]">{ch.name}</p>
                    <p className="text-[11px]">Por configurar</p>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8">
          {sentResult ? (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2.5 text-[#166534]">
                <CheckCircle2 className="w-6 h-6" />
                <h2 className="font-editorial text-2xl font-bold">Mensagem Enviada com Sucesso</h2>
              </div>
              <p className="text-sm text-[#404040] leading-relaxed">
                A sua mensagem foi registada no sistema da {COMPANY_INFO.brandName}. Caso pretenda
                acompanhamento imediato, pode igualmente encaminhá-la pelo WhatsApp Business.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={sentResult.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#166534] text-white text-xs font-medium rounded-lg hover:bg-[#14532D]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Abrir no WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSentResult(null)}
                  className="px-5 py-2.5 border border-[#D4D4D8] text-[#141414] text-xs font-medium rounded-lg hover:bg-[#F4F4F5] cursor-pointer"
                >
                  Enviar Nova Mensagem
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="border-b border-[#E5E5E5] pb-4 flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-bold text-[#141414]">
                  Enviar Mensagem
                </h2>
                <span className="text-[11px] text-[#737373]">* Obrigatório</span>
              </div>

              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-hp">Company URL</label>
                <input
                  id="contact-hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg p-3.5 flex items-start gap-2 text-xs"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#141414] mb-1.5">
                    Nome completo *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm"
                  />
                  {errors.fullName && <p className="text-[11px] text-[#C8102E] mt-1">{errors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#141414] mb-1.5">
                    Telefone *
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+244 9XX XXX XXX"
                    className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm"
                  />
                  {errors.phone && <p className="text-[11px] text-[#C8102E] mt-1">{errors.phone}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#141414] mb-1.5">
                    E-mail *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm"
                  />
                  {errors.email && <p className="text-[11px] text-[#C8102E] mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#141414] mb-1.5">
                    Assunto *
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm"
                  />
                  {errors.subject && <p className="text-[11px] text-[#C8102E] mt-1">{errors.subject}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#141414] mb-1.5">
                  Mensagem *
                </label>
                <textarea
                  id="contact-msg"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D4D4D8] rounded-lg text-sm"
                />
                {errors.message && <p className="text-[11px] text-[#C8102E] mt-1">{errors.message}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'A enviar...' : 'Enviar Mensagem'}</span>
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
