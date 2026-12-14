import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Eye,
  FileText,
  FolderKanban,
  LogOut,
  Mail,
  MessageCircle,
  Newspaper,
  Plus,
  Settings,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import {
  ContactMessageItem,
  ContactStatus,
  MarketExchangeRates,
  NewsPostItem,
  PortfolioCategory,
  PortfolioProjectItem,
  QuoteStatus,
  ServiceItem,
  SiteSettings,
  SubmittedQuote,
} from '../types';
import {
  auth,
  db,
  FIREBASE_PROJECT_ID,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRIMARY_OWNER_EMAIL,
} from '../lib/firebase';
import { PORTFOLIO_CATEGORIES } from '../data/portfolioData';
import { COMPANY_INFO } from '../config/company';
import { buildWhatsAppDirectUrl, formatKwanza } from '../services/api';
import { OfficialMediaFrame } from '../components/OfficialMediaFrame';
import { ProformaView } from '../components/ProformaView';
import { AdminImageUploader } from '../components/AdminImageUploader';

interface AdminPageProps {
  services: ServiceItem[];
  projects: PortfolioProjectItem[];
  settings: SiteSettings;
  fxRates: MarketExchangeRates | null;
}

type AdminTab =
  | 'overview'
  | 'quotes'
  | 'messages'
  | 'services'
  | 'portfolio'
  | 'news'
  | 'settings'
  | 'team';

interface AdminMember {
  uid: string;
  email: string;
  name?: string;
}

const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  novo: 'Novo',
  em_analise: 'Em Análise',
  visita_agendada: 'Visita Agendada',
  aprovado: 'Aprovado',
  concluido: 'Concluído',
};

const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  nova: 'Nova',
  lida: 'Lida',
  respondida: 'Respondida',
};

const PORTFOLIO_EDIT_CATEGORIES = PORTFOLIO_CATEGORIES.filter(
  (c): c is Exclude<PortfolioCategory, 'Todos'> => c !== 'Todos'
);

function formatFirestoreDate(ts?: Timestamp | string | null): string {
  if (!ts) return '—';
  if (typeof ts === 'string') return ts;
  if (typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toLocaleDateString('pt-AO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return '—';
}

export const AdminPage: React.FC<AdminPageProps> = ({
  services,
  projects,
  settings,
  fxRates,
}) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isPrimaryOwner, setIsPrimaryOwner] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [quotes, setQuotes] = useState<SubmittedQuote[]>([]);
  const [quoteStatusFilter, setQuoteStatusFilter] = useState<'all' | QuoteStatus>('all');
  const [selectedQuote, setSelectedQuote] = useState<SubmittedQuote | null>(null);
  const [quoteStatusDraft, setQuoteStatusDraft] = useState<QuoteStatus>('novo');
  const [quoteNotesDraft, setQuoteNotesDraft] = useState('');

  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<ContactMessageItem | null>(null);
  const [msgStatusDraft, setMsgStatusDraft] = useState<ContactStatus>('nova');
  const [msgNotesDraft, setMsgNotesDraft] = useState('');

  const [allNews, setAllNews] = useState<NewsPostItem[]>([]);
  const [team, setTeam] = useState<AdminMember[]>([]);

  // Service Editor State
  const [srvForm, setSrvForm] = useState<{
    id: string;
    slug: string;
    code: string;
    name: string;
    shortDescription: string;
    fullDescription: string;
    solutionsText: string;
    imageUrl: string;
    referencePriceAoa: string;
    unitLabel: string;
    leadTimeLabel: string;
    active: boolean;
    order: number;
  }>({
    id: '',
    slug: '',
    code: '10',
    name: '',
    shortDescription: '',
    fullDescription: '',
    solutionsText: '',
    imageUrl: '',
    referencePriceAoa: '',
    unitLabel: '',
    leadTimeLabel: '',
    active: true,
    order: 10,
  });

  // Portfolio Project Editor State
  const [projForm, setProjForm] = useState<{
    id: string;
    title: string;
    category: Exclude<PortfolioCategory, 'Todos'>;
    description: string;
    imageUrl: string;
    locationNote: string;
    isOfficialShowcase: boolean;
    order: number;
  }>({
    id: '',
    title: '',
    category: 'Construção civil',
    description: '',
    imageUrl: '',
    locationNote: '',
    isOfficialShowcase: false,
    order: 10,
  });

  // News Editor State
  const [newsForm, setNewsForm] = useState<{
    id: string;
    title: string;
    category: string;
    summary: string;
    body: string;
    published: boolean;
  }>({
    id: '',
    title: '',
    category: 'Comunicado',
    summary: '',
    body: '',
    published: true,
  });

  // Settings Editor State
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  // Team Form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  const formatFirebaseAuthError = (err: unknown): { code: string; message: string } => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    if (code === 'auth/unauthorized-domain') {
      return {
        code,
        message: `O domínio "${host}" ainda não está autorizado no Firebase Authentication. Adicione este domínio na consola do Firebase (Authentication → Settings → Authorized domains).`,
      };
    }
    if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
      return {
        code,
        message:
          'O navegador bloqueou a janela de login Google. Clique em "Entrar por Redireccionamento" abaixo ou abra o painel numa nova aba.',
      };
    }
    if (code === 'auth/popup-closed-by-user') {
      return {
        code,
        message: 'A janela de autenticação Google foi fechada antes de concluir o acesso.',
      };
    }
    if (code === 'auth/operation-not-supported-in-this-environment') {
      return {
        code,
        message:
          'O armazenamento de sessão do navegador está restrito neste contexto incorporado. Abra o Painel Administrativo directamente numa nova aba do navegador.',
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        code,
        message: 'Falha de ligação ao Firebase Authentication. Verifique a internet e tente novamente.',
      };
    }
    const rawMsg = err instanceof Error ? err.message : 'Não foi possível iniciar sessão com o Google.';
    return { code, message: rawMsg };
  };

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const formatted = formatFirebaseAuthError(err);
      setAuthErrorCode(formatted.code || null);
      setAuthError(formatted.message);
    });

    const unsub = onAuthStateChanged(auth, async (current) => {
      setUser(current);
      setAuthError(null);
      setAuthErrorCode(null);
      if (!current) {
        setIsAuthorized(false);
        setIsPrimaryOwner(false);
        setAuthLoading(false);
        return;
      }

      const ownerMatch =
        (current.email || '').toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase() &&
        current.emailVerified === true;
      setIsPrimaryOwner(ownerMatch);

      if (ownerMatch) {
        setIsAuthorized(true);
        setAuthLoading(false);
        return;
      }

      if (!current.emailVerified) {
        setIsAuthorized(false);
        setAuthLoading(false);
        setAuthError('O seu e-mail Google precisa estar verificado.');
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'admins', current.uid));
        setIsAuthorized(snap.exists());
      } catch (err) {
        setIsAuthorized(false);
        const msg = err instanceof Error ? err.message : '';
        if (msg && !msg.includes('permission-denied') && !msg.includes('Missing or insufficient permissions')) {
          setAuthError(`Erro ao verificar permissão no Firestore: ${msg}`);
        }
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const reportSnapshotError = (err: unknown, path: string) => {
    try {
      handleFirestoreError(err, OperationType.LIST, path);
    } catch {
      // Logged structured JSON; surface friendly error in Admin UI
    }
    const detail = err instanceof Error ? err.message : String(err);
    setActionError(`Erro ao carregar dados de "${path}" no Firestore: ${detail}`);
  };

  useEffect(() => {
    if (!isAuthorized) return;

    const qQuotes = query(collection(db, 'quotes'), orderBy('createdAt', 'desc'), limit(100));
    const unsubQuotes = onSnapshot(
      qQuotes,
      (snap) => {
        const rows: SubmittedQuote[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            docId: d.id,
            referenceId: data.referenceId,
            createdAt: formatFirestoreDate(data.createdAt),
            validUntil: data.validUntil || '',
            items: Array.isArray(data.items) ? data.items : [],
            subtotal: Number(data.subtotal || 0),
            logisticsFee: Number(data.logisticsFee || 0),
            ivaRate: Number(data.ivaRate ?? 0.14),
            ivaAmount: Number(data.ivaAmount || 0),
            totalEstimated: Number(data.totalEstimated || 0),
            maxLeadTimeWeeks: Number(data.maxLeadTimeWeeks || 1),
            distanceKm: data.distanceKm ?? null,
            resolvedAddress: data.resolvedAddress ?? null,
            attachmentName: data.attachmentName ?? null,
            attachmentType: data.attachmentType ?? null,
            attachmentSizeKb: data.attachmentSizeKb ?? null,
            currencyUsed: data.currencyUsed || 'AOA',
            status: (data.status as QuoteStatus) || 'novo',
            adminNotes: data.adminNotes || '',
            customer: {
              fullName: data.fullName || '',
              email: data.email || '',
              phone: data.phone || '',
              city: data.city || '',
              projectType: data.projectType,
              desiredTimeline: data.desiredTimeline || '1–3 meses',
              installationRegion: data.installationRegion || '',
              notes: data.notes || '',
            },
          };
        });
        setQuotes(rows);
      },
      (err) => reportSnapshotError(err, 'quotes')
    );

    const qMsgs = query(
      collection(db, 'contact_messages'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unsubMsgs = onSnapshot(
      qMsgs,
      (snap) => {
        const rows: ContactMessageItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            docId: d.id,
            fullName: data.fullName || '',
            phone: data.phone || '',
            email: data.email || '',
            subject: data.subject || '',
            message: data.message || '',
            status: (data.status as ContactStatus) || 'nova',
            adminNotes: data.adminNotes || '',
            createdAt: formatFirestoreDate(data.createdAt),
          };
        });
        setMessages(rows);
      },
      (err) => reportSnapshotError(err, 'contact_messages')
    );

    const qNews = query(collection(db, 'news'), orderBy('createdAt', 'desc'), limit(50));
    const unsubNews = onSnapshot(
      qNews,
      (snap) => {
        const rows: NewsPostItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: data.title || '',
            category: data.category || 'Comunicado',
            summary: data.summary || '',
            body: data.body || '',
            published: Boolean(data.published),
            createdAt: formatFirestoreDate(data.createdAt),
          };
        });
        setAllNews(rows);
      },
      (err) => reportSnapshotError(err, 'news')
    );

    let unsubAdmins: (() => void) | undefined;
    if (isPrimaryOwner) {
      unsubAdmins = onSnapshot(
        query(collection(db, 'admins'), limit(50)),
        (snap) => {
          setTeam(
            snap.docs.map((d) => ({
              uid: d.id,
              email: String(d.data().email || ''),
              name: d.data().name ? String(d.data().name) : undefined,
            }))
          );
        },
        (err) => reportSnapshotError(err, 'admins')
      );
    }

    return () => {
      unsubQuotes();
      unsubMsgs();
      unsubNews();
      if (unsubAdmins) unsubAdmins();
    };
  }, [isAuthorized, isPrimaryOwner]);

  const notify = (msg: string) => {
    setActionError(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const fail = (msg: string) => {
    setFeedback(null);
    setActionError(msg);
  };

  const handleLogin = async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthErrorCode(formatted.code || null);
      setAuthError(formatted.message);
    }
  };

  const handleRedirectLogin = async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      setAuthErrorCode(formatted.code || null);
      setAuthError(formatted.message);
    }
  };

  const handleSaveQuoteUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuote?.docId) return;
    try {
      await updateDoc(doc(db, 'quotes', selectedQuote.docId), {
        status: quoteStatusDraft,
        adminNotes: quoteNotesDraft.slice(0, 1500),
        updatedAt: serverTimestamp(),
      });
      notify(`Orçamento #${selectedQuote.referenceId} actualizado.`);
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Erro ao actualizar orçamento.');
    }
  };

  const handleSaveMessageUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMessage?.docId) return;
    try {
      await updateDoc(doc(db, 'contact_messages', selectedMessage.docId), {
        status: msgStatusDraft,
        adminNotes: msgNotesDraft.slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
      notify('Mensagem de contacto actualizada.');
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Erro ao actualizar mensagem.');
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = (srvForm.slug || srvForm.name)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80);
    const id = (srvForm.id || cleanSlug).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
    if (!id || srvForm.name.trim().length < 3 || srvForm.shortDescription.trim().length < 10) {
      fail('Preencha nome (min. 3), descrição curta (min. 10) e descrição completa (min. 10).');
      return;
    }
    const solutions = srvForm.solutionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    if (solutions.length === 0) {
      fail('Indique pelo menos uma solução (uma por linha).');
      return;
    }
    const priceNum = Number(srvForm.referencePriceAoa);
    const referencePriceAoa =
      srvForm.referencePriceAoa.trim() !== '' && Number.isFinite(priceNum) && priceNum >= 0
        ? Math.round(priceNum)
        : null;

    try {
      await setDoc(doc(db, 'services', id), {
        slug: cleanSlug,
        code: srvForm.code.trim() || '01',
        name: srvForm.name.trim(),
        shortDescription: srvForm.shortDescription.trim(),
        fullDescription:
          srvForm.fullDescription.trim().length >= 10
            ? srvForm.fullDescription.trim()
            : srvForm.shortDescription.trim(),
        solutions,
        imageUrl: srvForm.imageUrl.trim() || null,
        referencePriceAoa,
        unitLabel: srvForm.unitLabel.trim() || null,
        leadTimeLabel: srvForm.leadTimeLabel.trim() || null,
        active: srvForm.active,
        order: Number(srvForm.order) || 1,
        updatedAt: serverTimestamp(),
      });
      notify(`Serviço "${srvForm.name}" guardado com sucesso.`);
      setSrvForm({
        id: '',
        slug: '',
        code: String(services.length + 1).padStart(2, '0'),
        name: '',
        shortDescription: '',
        fullDescription: '',
        solutionsText: '',
        imageUrl: '',
        referencePriceAoa: '',
        unitLabel: '',
        leadTimeLabel: '',
        active: true,
        order: services.length + 1,
      });
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Erro ao guardar serviço.');
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (projForm.title.trim().length < 3 || projForm.description.trim().length < 10) {
      fail('Indique título (mín. 3) e descrição (mín. 10 caracteres).');
      return;
    }
    const id =
      projForm.id.trim() ||
      `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const ref = doc(db, 'projects', id);
    try {
      const existingSnap = await getDoc(ref);
      const basePayload = {
        title: projForm.title.trim(),
        category: projForm.category,
        description: projForm.description.trim(),
        imageUrl: projForm.imageUrl.trim() || null,
        locationNote: projForm.locationNote.trim() || null,
        isOfficialShowcase: projForm.isOfficialShowcase,
        order: Number(projForm.order) || 1,
        updatedAt: serverTimestamp(),
      };
      if (existingSnap.exists()) {
        await updateDoc(ref, basePayload);
      } else {
        await setDoc(ref, { ...basePayload, createdAt: serverTimestamp() });
      }
      notify(`Projecto "${projForm.title}" publicado no portfólio.`);
      setProjForm({
        id: '',
        title: '',
        category: 'Construção civil',
        description: '',
        imageUrl: '',
        locationNote: '',
        isOfficialShowcase: false,
        order: projects.length + 1,
      });
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Erro ao guardar projecto.');
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'projects', id));
      notify('Projecto removido do Firestore.');
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Erro ao remover projecto.');
    }
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      newsForm.title.trim().length < 3 ||
      newsForm.summary.trim().length < 10 ||
      newsForm.body.trim().length < 10
    ) {
      fail('Preencha título, resumo (mín. 10) e corpo da notícia (mín. 10 caracteres).');
      return;
    }
    const id =
      newsForm.id.trim() ||
      `news_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const ref = doc(db, 'news', id);
    try {
      const existingSnap = await getDoc(ref);
      const payload = {
        title: newsForm.title.trim(),
        category: newsForm.category.trim() || 'Comunicado',
        summary: newsForm.summary.trim(),
        body: newsForm.body.trim(),
        published: newsForm.published,
        updatedAt: serverTimestamp(),
      };
      if (existingSnap.exists()) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      notify('Publicação guardada.');
      setNewsForm({
        id: '',
        title: '',
        category: 'Comunicado',
        summary: '',
        body: '',
        published: true,
      });
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Erro ao guardar publicação.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'site_settings', 'public'), {
        facebookUrl: settingsForm.facebookUrl.trim(),
        instagramUrl: settingsForm.instagramUrl.trim(),
        tiktokUrl: settingsForm.tiktokUrl.trim(),
        linkedinUrl: settingsForm.linkedinUrl.trim(),
        whatsappPrimary: settingsForm.whatsappPrimary.trim() || COMPANY_INFO.phonePrimary,
        officeHours: settingsForm.officeHours.trim(),
        institutionalNotice: settingsForm.institutionalNotice.trim(),
        updatedAt: serverTimestamp(),
      });
      notify('Definições institucionais e redes sociais guardadas.');
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Erro ao guardar definições.');
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    try {
      await setDoc(doc(db, 'admins', newAdminUid.trim()), {
        email: newAdminEmail.trim(),
        name: newAdminName.trim() || 'Administrador',
        createdAt: serverTimestamp(),
      });
      notify('Administrador adicionado.');
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Erro ao adicionar administrador.');
    }
  };

  const filteredQuotes = useMemo(() => {
    if (quoteStatusFilter === 'all') return quotes;
    return quotes.filter((q) => q.status === quoteStatusFilter);
  }, [quotes, quoteStatusFilter]);

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#FAFAFA] text-xs text-[#525252]">
        A verificar sessão administrativa...
      </div>
    );
  }

  if (!user || !isAuthorized) {
    return (
      <div className="min-h-[70vh] bg-[#FAFAFA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E5E5E5] rounded-xl p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#C8102E] flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-editorial text-3xl font-bold text-[#141414]">
              Painel Administrativo
            </h1>
            <p className="text-xs text-[#525252] leading-relaxed">
              Área reservada à gestão oficial da {COMPANY_INFO.brandName}. Autentique-se com uma
              conta Google autorizada para gerir serviços, projectos, orçamentos e contactos.
            </p>
          </div>

          {authError && (
            <div className="text-left text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] p-3.5 rounded-lg space-y-2">
              <p className="leading-relaxed">{authError}</p>
              {authErrorCode === 'auth/unauthorized-domain' && typeof window !== 'undefined' && (
                <div className="pt-1 space-y-1.5 border-t border-[#FECACA]">
                  <p className="font-mono text-[11px] bg-white px-2 py-1 rounded border border-[#FECACA] text-[#141414] break-all">
                    {window.location.hostname}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(window.location.hostname)}
                      className="underline font-semibold text-[#141414] cursor-pointer"
                    >
                      Copiar domínio
                    </button>
                    <a
                      href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold text-[#C8102E]"
                    >
                      Abrir Firebase Authorized Domains →
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}

          {user && !isAuthorized ? (
            <div className="space-y-3">
              <p className="text-xs text-[#991B1B] bg-[#FEF2F2] p-3 rounded-lg">
                A conta <strong>{user.email}</strong> (UID:{' '}
                <code className="font-mono">{user.uid}</code>) ainda não possui permissão
                administrativa. Entre com <strong>{PRIMARY_OWNER_EMAIL}</strong>.
              </p>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="w-full py-2.5 border border-[#D4D4D8] rounded-lg text-xs font-medium text-[#141414] cursor-pointer"
              >
                Terminar Sessão
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleLogin}
                className="w-full py-3 bg-[#141414] text-white text-xs font-semibold rounded-lg hover:bg-[#262626] transition-colors cursor-pointer"
              >
                Entrar com Google
              </button>

              {typeof window !== 'undefined' && window.self !== window.top ? (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full py-2.5 border border-[#D4D4D8] text-[#404040] text-xs font-medium rounded-lg hover:bg-[#F4F4F5] transition-colors text-center"
                >
                  Abrir Painel numa Nova Aba (recomendado)
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleRedirectLogin}
                  className="w-full py-2.5 border border-[#D4D4D8] text-[#404040] text-xs font-medium rounded-lg hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                >
                  Entrar por Redireccionamento (alternativa)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  const navTabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Resumo', icon: Eye },
    { id: 'quotes', label: `Orçamentos (${quotes.length})`, icon: FileText },
    { id: 'messages', label: `Mensagens (${messages.length})`, icon: Mail },
    { id: 'services', label: 'Serviços', icon: Briefcase },
    { id: 'portfolio', label: 'Portfólio & Fotos', icon: FolderKanban },
    { id: 'news', label: 'Novidades', icon: Newspaper },
    { id: 'settings', label: 'Institucional & Redes', icon: Settings },
    ...(isPrimaryOwner ? [{ id: 'team' as AdminTab, label: 'Equipa', icon: Users }] : []),
  ];

  return (
    <div className="bg-[#FAFAFA] min-h-screen pb-16">
      <div className="bg-[#141414] text-white border-b border-[#262626] py-5 no-print">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono text-[#FCA5A5]">
              ADMINISTRAÇÃO · {COMPANY_INFO.brandName}
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold">
              Centro de Gestão de Conteúdos &amp; Pedidos
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-[#D4D4D8]">{user.email}</span>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 pt-6 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-[#E5E5E5] pb-4 no-print">
          {navTabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#C8102E] text-white'
                    : 'bg-white border border-[#E5E5E5] text-[#404040] hover:border-[#141414]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div className="bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] rounded-lg px-4 py-3 text-xs flex items-center gap-2 no-print">
            <CheckCircle2 className="w-4 h-4" />
            <span>{feedback}</span>
          </div>
        )}
        {actionError && (
          <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-4 py-3 text-xs no-print">
            {actionError}
          </div>
        )}

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E5E5E5] rounded-xl p-5">
                <p className="text-xs text-[#525252]">Total de Orçamentos</p>
                <p className="font-editorial text-3xl font-bold text-[#141414] mt-1 tabular-nums">
                  {quotes.length}
                </p>
              </div>
              <div className="bg-white border border-[#E5E5E5] rounded-xl p-5">
                <p className="text-xs text-[#525252]">Orçamentos Novos</p>
                <p className="font-editorial text-3xl font-bold text-[#C8102E] mt-1 tabular-nums">
                  {quotes.filter((q) => q.status === 'novo').length}
                </p>
              </div>
              <div className="bg-white border border-[#E5E5E5] rounded-xl p-5">
                <p className="text-xs text-[#525252]">Mensagens de Contacto</p>
                <p className="font-editorial text-3xl font-bold text-[#141414] mt-1 tabular-nums">
                  {messages.length}
                </p>
              </div>
              <div className="bg-white border border-[#E5E5E5] rounded-xl p-5">
                <p className="text-xs text-[#525252]">Itens no Portfólio</p>
                <p className="font-editorial text-3xl font-bold text-[#141414] mt-1 tabular-nums">
                  {projects.length}
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded-xl p-6 text-xs text-[#404040] space-y-2">
              <p className="font-semibold text-sm text-[#141414]">
                Guia Rápido de Administração — {COMPANY_INFO.brandName}
              </p>
              <p>
                Utilize os separadores acima para gerir pedidos de orçamento, responder a mensagens
                de clientes, actualizar preços ou fotos dos 9 serviços, publicar novos trabalhos por
                categoria no portfólio, gerir comunicados e configurar os links oficiais das redes
                sociais sem alterar o código.
              </p>
            </div>
          </div>
        )}

        {/* QUOTES */}
        {tab === 'quotes' && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2 no-print">
              {(['all', 'novo', 'em_analise', 'visita_agendada', 'aprovado', 'concluido'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setQuoteStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                      quoteStatusFilter === st
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'bg-white text-[#525252] border-[#E5E5E5]'
                    }`}
                  >
                    {st === 'all' ? 'Todos' : QUOTE_STATUS_LABELS[st]}
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-white border border-[#E5E5E5] rounded-xl divide-y divide-[#E5E5E5] max-h-[650px] overflow-y-auto no-print">
                {filteredQuotes.length === 0 ? (
                  <p className="p-6 text-xs text-[#525252]">Nenhum pedido nesta filtragem.</p>
                ) : (
                  filteredQuotes.map((q) => (
                    <button
                      key={q.docId}
                      type="button"
                      onClick={() => {
                        setSelectedQuote(q);
                        setQuoteStatusDraft(q.status || 'novo');
                        setQuoteNotesDraft(q.adminNotes || '');
                      }}
                      className={`w-full text-left p-4 hover:bg-[#FAFAFA] cursor-pointer space-y-1 ${
                        selectedQuote?.docId === q.docId ? 'bg-[#FEF2F2]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-[#C8102E]">
                          #{q.referenceId}
                        </span>
                        <span className="text-[11px] font-medium text-[#404040]">
                          {QUOTE_STATUS_LABELS[q.status || 'novo']}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#141414]">
                        {q.customer.fullName}
                      </p>
                      <p className="text-xs text-[#525252]">{q.customer.projectType}</p>
                      <p className="text-[11px] text-[#737373]">
                        {q.customer.city} · {q.createdAt}
                        {q.totalEstimated > 0 ? ` · ${formatKwanza(q.totalEstimated)}` : ''}
                      </p>
                    </button>
                  ))
                )}
              </div>

              <div className="lg:col-span-7 space-y-6">
                {selectedQuote ? (
                  <>
                    <form
                      onSubmit={handleSaveQuoteUpdate}
                      className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4 no-print"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="font-editorial text-2xl font-bold text-[#141414]">
                          Gestão do Pedido #{selectedQuote.referenceId}
                        </h2>
                        <a
                          href={buildWhatsAppDirectUrl(
                            `Olá ${selectedQuote.customer.fullName}, sobre o seu pedido #${selectedQuote.referenceId} na OHY ANGOLA, LDA.: `
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#166534] text-white text-xs font-medium rounded-lg"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Responder WhatsApp</span>
                        </a>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#141414] mb-1">
                            Estado
                          </label>
                          <select
                            value={quoteStatusDraft}
                            onChange={(e) => setQuoteStatusDraft(e.target.value as QuoteStatus)}
                            className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs bg-white"
                          >
                            {Object.entries(QUOTE_STATUS_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#141414] mb-1">
                            Anexo indicado
                          </label>
                          <p className="text-xs text-[#525252] py-2">
                            {selectedQuote.attachmentName || 'Sem anexo'}
                          </p>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#141414] mb-1">
                          Notas Internas da Equipa
                        </label>
                        <textarea
                          rows={3}
                          value={quoteNotesDraft}
                          onChange={(e) => setQuoteNotesDraft(e.target.value)}
                          className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                        />
                      </div>

                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg cursor-pointer"
                      >
                        Guardar Estado &amp; Notas
                      </button>
                    </form>

                    <ProformaView receipt={selectedQuote} fxRates={fxRates} />
                  </>
                ) : (
                  <div className="bg-white border border-[#E5E5E5] rounded-xl p-10 text-center text-xs text-[#525252]">
                    Seleccione um pedido na lista para consultar detalhes, actualizar estado ou
                    imprimir o registo.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CONTACT MESSAGES */}
        {tab === 'messages' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-[#E5E5E5] rounded-xl divide-y divide-[#E5E5E5] max-h-[600px] overflow-y-auto">
              {messages.length === 0 ? (
                <p className="p-6 text-xs text-[#525252]">Ainda não existem mensagens recebidas.</p>
              ) : (
                messages.map((m) => (
                  <button
                    key={m.docId}
                    type="button"
                    onClick={() => {
                      setSelectedMessage(m);
                      setMsgStatusDraft(m.status);
                      setMsgNotesDraft(m.adminNotes || '');
                    }}
                    className={`w-full text-left p-4 hover:bg-[#FAFAFA] cursor-pointer space-y-1 ${
                      selectedMessage?.docId === m.docId ? 'bg-[#FEF2F2]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#C8102E]">
                        {CONTACT_STATUS_LABELS[m.status]}
                      </span>
                      <span className="text-[#737373]">{m.createdAt}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#141414]">{m.subject}</p>
                    <p className="text-xs text-[#525252]">
                      {m.fullName} · {m.phone}
                    </p>
                  </button>
                ))
              )}
            </div>

            <div className="lg:col-span-7">
              {selectedMessage ? (
                <form
                  onSubmit={handleSaveMessageUpdate}
                  className="bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E5E5]">
                    <div>
                      <h2 className="font-editorial text-2xl font-bold text-[#141414]">
                        {selectedMessage.subject}
                      </h2>
                      <p className="text-xs text-[#525252]">
                        {selectedMessage.fullName} · {selectedMessage.email} ·{' '}
                        {selectedMessage.phone}
                      </p>
                    </div>
                    <a
                      href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(
                        `Re: ${selectedMessage.subject} — OHY ANGOLA, LDA.`
                      )}`}
                      className="px-3.5 py-2 border border-[#D4D4D8] rounded-lg text-xs font-medium text-[#141414]"
                    >
                      Responder por E-mail
                    </a>
                  </div>

                  <div className="bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg p-4 text-xs text-[#141414] leading-relaxed whitespace-pre-line">
                    {selectedMessage.message}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#141414] mb-1">
                        Estado
                      </label>
                      <select
                        value={msgStatusDraft}
                        onChange={(e) => setMsgStatusDraft(e.target.value as ContactStatus)}
                        className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs bg-white"
                      >
                        {Object.entries(CONTACT_STATUS_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#141414] mb-1">
                      Registo de acompanhamento
                    </label>
                    <textarea
                      rows={2}
                      value={msgNotesDraft}
                      onChange={(e) => setMsgNotesDraft(e.target.value)}
                      className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Guardar Alterações
                  </button>
                </form>
              ) : (
                <div className="bg-white border border-[#E5E5E5] rounded-xl p-10 text-center text-xs text-[#525252]">
                  Seleccione uma mensagem para ler e actualizar o estado de atendimento.
                </div>
              )}
            </div>
          </div>
        )}

        {/* SERVICES CRUD */}
        {tab === 'services' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-[#E5E5E5] rounded-xl divide-y divide-[#E5E5E5]">
              <div className="p-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#141414]">
                  Serviços Actuais ({services.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSrvForm({
                      id: '',
                      slug: '',
                      code: String(services.length + 1).padStart(2, '0'),
                      name: '',
                      shortDescription: '',
                      fullDescription: '',
                      solutionsText: '',
                      imageUrl: '',
                      referencePriceAoa: '',
                      unitLabel: '',
                      leadTimeLabel: '',
                      active: true,
                      order: services.length + 1,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Novo Serviço</span>
                </button>
              </div>
              {services
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setSrvForm({
                        id: s.id,
                        slug: s.slug,
                        code: s.code,
                        name: s.name,
                        shortDescription: s.shortDescription,
                        fullDescription: s.fullDescription,
                        solutionsText: s.solutions.join('\n'),
                        imageUrl: s.imageUrl || '',
                        referencePriceAoa:
                          s.referencePriceAoa != null ? String(s.referencePriceAoa) : '',
                        unitLabel: s.unitLabel || '',
                        leadTimeLabel: s.leadTimeLabel || '',
                        active: s.active,
                        order: s.order,
                      })
                    }
                    className="w-full text-left p-4 hover:bg-[#FAFAFA] cursor-pointer space-y-1"
                  >
                    <div className="flex justify-between text-[11px]">
                      <span className="font-mono font-bold text-[#C8102E]">{s.code}</span>
                      <span className={s.active ? 'text-[#166534]' : 'text-[#737373]'}>
                        {s.active ? 'Visível' : 'Oculto'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#141414]">{s.name}</p>
                  </button>
                ))}
            </div>

            <form
              onSubmit={handleSaveService}
              className="lg:col-span-7 bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-editorial text-2xl font-bold text-[#141414]">
                {srvForm.id ? `Editar Serviço (${srvForm.code})` : 'Adicionar Serviço'}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Código</label>
                  <input
                    type="text"
                    value={srvForm.code}
                    onChange={(e) => setSrvForm((f) => ({ ...f, code: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Nome do Serviço *</label>
                  <input
                    type="text"
                    required
                    value={srvForm.name}
                    onChange={(e) => setSrvForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                  />
                </div>
              </div>

              <AdminImageUploader
                label="Fotografia do Serviço"
                value={srvForm.imageUrl}
                previewLabel={srvForm.name || 'Pré-visualização do serviço'}
                onChange={(nextUrl) => setSrvForm((f) => ({ ...f, imageUrl: nextUrl }))}
              />

              <div>
                <label className="block text-xs font-semibold mb-1">Descrição Curta *</label>
                <textarea
                  rows={2}
                  required
                  value={srvForm.shortDescription}
                  onChange={(e) => setSrvForm((f) => ({ ...f, shortDescription: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Descrição Completa *</label>
                <textarea
                  rows={3}
                  required
                  value={srvForm.fullDescription}
                  onChange={(e) => setSrvForm((f) => ({ ...f, fullDescription: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Principais Soluções (uma por linha) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={srvForm.solutionsText}
                  onChange={(e) => setSrvForm((f) => ({ ...f, solutionsText: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Preço Ref. (AOA)</label>
                  <input
                    type="number"
                    value={srvForm.referencePriceAoa}
                    onChange={(e) =>
                      setSrvForm((f) => ({ ...f, referencePriceAoa: e.target.value }))
                    }
                    placeholder="Opcional"
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Unidade</label>
                  <input
                    type="text"
                    value={srvForm.unitLabel}
                    onChange={(e) => setSrvForm((f) => ({ ...f, unitLabel: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Ordem</label>
                  <input
                    type="number"
                    value={srvForm.order}
                    onChange={(e) => setSrvForm((f) => ({ ...f, order: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={srvForm.active}
                  onChange={(e) => setSrvForm((f) => ({ ...f, active: e.target.checked }))}
                />
                <span>Serviço activo e visível no website</span>
              </label>

              <div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg cursor-pointer"
                >
                  Guardar Serviço
                </button>
              </div>
            </form>
          </div>
        )}

        {/* PORTFOLIO CRUD */}
        {tab === 'portfolio' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-3">
              {projects
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((p) => (
                  <div
                    key={p.id}
                    className="bg-white border border-[#E5E5E5] rounded-xl p-4 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-16 shrink-0 rounded-md overflow-hidden border border-[#E5E5E5]">
                        <OfficialMediaFrame
                          src={p.imageUrl}
                          alt={p.title}
                          label={p.category}
                          aspectClass="aspect-square"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-semibold text-[#C8102E]">{p.category}</p>
                        <p className="text-xs font-bold text-[#141414]">{p.title}</p>
                        <button
                          type="button"
                          onClick={() =>
                            setProjForm({
                              id: p.id,
                              title: p.title,
                              category: p.category,
                              description: p.description,
                              imageUrl: p.imageUrl || '',
                              locationNote: p.locationNote || '',
                              isOfficialShowcase: Boolean(p.isOfficialShowcase),
                              order: p.order,
                            })
                          }
                          className="text-[11px] font-semibold text-[#141414] underline cursor-pointer pt-1"
                        >
                          Editar / Adicionar Foto
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(p.id)}
                      aria-label="Remover projecto"
                      className="text-[#737373] hover:text-[#C8102E] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
            </div>

            <form
              onSubmit={handleSaveProject}
              className="lg:col-span-7 bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-bold text-[#141414]">
                  {projForm.id ? 'Editar Projecto / Fotografia' : 'Publicar Novo Projecto'}
                </h2>
                {projForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setProjForm({
                        id: '',
                        title: '',
                        category: 'Construção civil',
                        description: '',
                        imageUrl: '',
                        locationNote: '',
                        isOfficialShowcase: false,
                        order: projects.length + 1,
                      })
                    }
                    className="text-xs text-[#C8102E] underline cursor-pointer"
                  >
                    Criar Novo
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Título *</label>
                  <input
                    type="text"
                    required
                    value={projForm.title}
                    onChange={(e) => setProjForm((f) => ({ ...f, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Categoria *</label>
                  <select
                    value={projForm.category}
                    onChange={(e) =>
                      setProjForm((f) => ({
                        ...f,
                        category: e.target.value as Exclude<PortfolioCategory, 'Todos'>,
                      }))
                    }
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs bg-white"
                  >
                    {PORTFOLIO_EDIT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <AdminImageUploader
                label="Fotografia Real do Projecto"
                value={projForm.imageUrl}
                previewLabel={projForm.title || projForm.category}
                onChange={(nextUrl) => setProjForm((f) => ({ ...f, imageUrl: nextUrl }))}
              />

              <div>
                <label className="block text-xs font-semibold mb-1">Descrição *</label>
                <textarea
                  rows={3}
                  required
                  value={projForm.description}
                  onChange={(e) => setProjForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nota / Origem</label>
                  <input
                    type="text"
                    value={projForm.locationNote}
                    onChange={(e) => setProjForm((f) => ({ ...f, locationNote: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Ordem de exibição</label>
                  <input
                    type="number"
                    value={projForm.order}
                    onChange={(e) => setProjForm((f) => ({ ...f, order: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                Guardar no Portfólio
              </button>
            </form>
          </div>
        )}

        {/* NEWS CRUD */}
        {tab === 'news' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-[#E5E5E5] rounded-xl divide-y divide-[#E5E5E5]">
              {allNews.length === 0 ? (
                <p className="p-6 text-xs text-[#525252]">Nenhuma novidade criada ainda.</p>
              ) : (
                allNews.map((n) => (
                  <div key={n.id} className="p-4 flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setNewsForm({
                          id: n.id,
                          title: n.title,
                          category: n.category,
                          summary: n.summary,
                          body: n.body,
                          published: n.published,
                        })
                      }
                      className="text-left cursor-pointer space-y-1"
                    >
                      <span className="text-[11px] font-semibold text-[#C8102E]">
                        {n.category} · {n.published ? 'Publicada' : 'Rascunho'}
                      </span>
                      <p className="text-xs font-bold text-[#141414]">{n.title}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDoc(doc(db, 'news', n.id))}
                      aria-label="Apagar notícia"
                      className="text-[#737373] hover:text-[#C8102E] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSaveNews}
              className="lg:col-span-7 bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-editorial text-2xl font-bold text-[#141414]">
                Publicar Novidade / Comunicado
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Título *</label>
                  <input
                    type="text"
                    required
                    value={newsForm.title}
                    onChange={(e) => setNewsForm((f) => ({ ...f, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Categoria</label>
                  <input
                    type="text"
                    value={newsForm.category}
                    onChange={(e) => setNewsForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Resumo *</label>
                <textarea
                  rows={2}
                  required
                  value={newsForm.summary}
                  onChange={(e) => setNewsForm((f) => ({ ...f, summary: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Conteúdo *</label>
                <textarea
                  rows={4}
                  required
                  value={newsForm.body}
                  onChange={(e) => setNewsForm((f) => ({ ...f, body: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={newsForm.published}
                  onChange={(e) => setNewsForm((f) => ({ ...f, published: e.target.checked }))}
                />
                <span>Publicar imediatamente no website</span>
              </label>
              <div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg cursor-pointer"
                >
                  Guardar Publicação
                </button>
              </div>
            </form>
          </div>
        )}

        {/* SETTINGS & SOCIAL */}
        {tab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-[#E5E5E5] rounded-xl p-6 sm:p-8 max-w-3xl space-y-5"
          >
            <h2 className="font-editorial text-2xl font-bold text-[#141414]">
              Redes Sociais &amp; Informações Institucionais Editáveis
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Link Oficial Facebook</label>
                <input
                  type="url"
                  value={settingsForm.facebookUrl}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, facebookUrl: e.target.value }))}
                  placeholder="https://facebook.com/..."
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Link Oficial Instagram</label>
                <input
                  type="url"
                  value={settingsForm.instagramUrl}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, instagramUrl: e.target.value }))}
                  placeholder="https://instagram.com/..."
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Link Oficial TikTok</label>
                <input
                  type="url"
                  value={settingsForm.tiktokUrl}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, tiktokUrl: e.target.value }))}
                  placeholder="https://tiktok.com/@..."
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Link Oficial LinkedIn</label>
                <input
                  type="url"
                  value={settingsForm.linkedinUrl}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, linkedinUrl: e.target.value }))}
                  placeholder="https://linkedin.com/company/..."
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">WhatsApp Principal</label>
                <input
                  type="text"
                  value={settingsForm.whatsappPrimary}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, whatsappPrimary: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Horário / Atendimento</label>
                <input
                  type="text"
                  value={settingsForm.officeHours}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, officeHours: e.target.value }))}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Aviso Institucional (exibido em Novidades, se preenchido)
              </label>
              <textarea
                rows={3}
                value={settingsForm.institutionalNotice}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, institutionalNotice: e.target.value }))
                }
                className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg cursor-pointer"
            >
              Guardar Definições
            </button>
          </form>
        )}

        {/* TEAM */}
        {tab === 'team' && isPrimaryOwner && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-white border border-[#E5E5E5] rounded-xl divide-y divide-[#E5E5E5]">
              <div className="p-4 text-xs font-semibold text-[#141414]">
                Administradores Autorizados
              </div>
              <div className="p-4 text-xs">
                <p className="font-semibold text-[#141414]">{PRIMARY_OWNER_EMAIL}</p>
                <p className="text-[#166534]">Proprietário Principal</p>
              </div>
              {team.map((m) => (
                <div key={m.uid} className="p-4 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-[#141414]">{m.email}</p>
                    <p className="font-mono text-[11px] text-[#737373]">UID: {m.uid}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteDoc(doc(db, 'admins', m.uid))}
                    className="text-[#737373] hover:text-[#C8102E] p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddAdmin}
              className="lg:col-span-6 bg-white border border-[#E5E5E5] rounded-xl p-6 space-y-4"
            >
              <h2 className="font-editorial text-2xl font-bold text-[#141414]">
                Autorizar Novo Administrador
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">UID Firebase do Utilizador *</label>
                <input
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">E-mail Google *</label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nome</label>
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#C8102E] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                Autorizar Administrador
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
