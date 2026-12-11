import React, { useEffect, useState, useMemo } from 'react';
import {
  X,
  LogOut,
  Users,
  FileText,
  TrendingUp,
  Search,
  MessageCircle,
  Printer,
  Check,
  ShieldCheck,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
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
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRIMARY_OWNER_EMAIL,
} from '../lib/firebase';
import {
  CatalogOverride,
  MarketExchangeRates,
  QuoteStatus,
  SubmittedQuote,
} from '../types';
import { CATALOG_ITEMS } from '../data/ohyData';
import { formatAmountInCurrency, formatKwanza } from './CatalogModal';
import { ProformaView } from './ProformaView';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  fxRates: MarketExchangeRates | null;
  catalogOverrides: Record<string, CatalogOverride>;
}

const STATUS_LABELS: Record<QuoteStatus, string> = {
  novo: 'Novo',
  em_analise: 'Em Análise',
  visita_agendada: 'Visita Agendada',
  aprovado: 'Aprovado',
  concluido: 'Concluído',
};

const STATUS_STYLE: Record<QuoteStatus, string> = {
  novo: 'text-[#C8102E] bg-[#FEF2F2]',
  em_analise: 'text-[#92400E] bg-[#FFFBEB]',
  visita_agendada: 'text-[#1E40AF] bg-[#EFF6FF]',
  aprovado: 'text-[#166534] bg-[#F0FDF4]',
  concluido: 'text-[#141414] bg-[#F4F4F5]',
};

interface AdminMemberRecord {
  uid: string;
  email: string;
  name?: string;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  onClose,
  fxRates,
  catalogOverrides,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'quotes' | 'catalog' | 'team'>('quotes');
  const [quotes, setQuotes] = useState<SubmittedQuote[]>([]);
  const [quotesLoading, setQuotesLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<QuoteStatus | 'todos'>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProforma, setSelectedProforma] = useState<SubmittedQuote | null>(null);
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  // Catalog override form state
  const [priceEdits, setPriceEdits] = useState<Record<string, { price: string; note: string }>>({});
  const [catalogSavedId, setCatalogSavedId] = useState<string | null>(null);

  // Admin team state (for primary owner)
  const [teamMembers, setTeamMembers] = useState<AdminMemberRecord[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [teamError, setTeamError] = useState<string | null>(null);

  const isPrimaryOwner =
    Boolean(user?.emailVerified) && user?.email?.toLowerCase() === PRIMARY_OWNER_EMAIL;

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser || !nextUser.emailVerified) {
        setIsAuthorizedAdmin(false);
        setAuthReady(true);
        return;
      }

      if (nextUser.email?.toLowerCase() === PRIMARY_OWNER_EMAIL) {
        setIsAuthorizedAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAuthorizedAdmin(adminSnap.exists());
      } catch {
        setIsAuthorizedAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Load quotes in real time when authorized admin opens panel
  useEffect(() => {
    if (!isOpen || !authReady || !isAuthorizedAdmin) return;

    setQuotesLoading(true);
    const q = query(
      collection(db, 'quotes'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list: SubmittedQuote[] = snapshot.docs.map((d) => {
          const data = d.data();
          const createdTimestamp = data.createdAt?.toDate
            ? data.createdAt.toDate()
            : new Date();
          return {
            docId: d.id,
            referenceId: String(data.referenceId || d.id),
            createdAt: createdTimestamp.toLocaleDateString('pt-AO', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }),
            validUntil: String(data.validUntil || ''),
            items: Array.isArray(data.items) ? data.items : [],
            subtotal: Number(data.subtotal || 0),
            logisticsFee: Number(data.logisticsFee || 0),
            ivaRate: Number(data.ivaRate || 0),
            ivaAmount: Number(data.ivaAmount || 0),
            totalEstimated: Number(data.totalEstimated || 0),
            maxLeadTimeWeeks: Number(data.maxLeadTimeWeeks || 4),
            distanceKm: typeof data.distanceKm === 'number' ? data.distanceKm : null,
            resolvedAddress: data.resolvedAddress || null,
            currencyUsed: data.currencyUsed || 'AOA',
            status: (data.status as QuoteStatus) || 'novo',
            adminNotes: typeof data.adminNotes === 'string' ? data.adminNotes : '',
            customer: {
              fullName: String(data.fullName || ''),
              email: String(data.email || ''),
              phone: String(data.phone || ''),
              city: String(data.city || ''),
              projectType: data.projectType || 'Construção Civil',
              desiredTimeline: data.desiredTimeline || '1–3 meses',
              installationRegion:
                data.installationRegion || 'Luanda · Kilamba Kiaxi / Palanca',
              notes: String(data.notes || ''),
            },
          };
        });
        setQuotes(list);
        setQuotesLoading(false);
      },
      (error) => {
        setQuotesLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'quotes');
      }
    );

    return unsub;
  }, [isOpen, authReady, isAuthorizedAdmin]);

  // Load team members if primary owner
  useEffect(() => {
    if (!isOpen || !isPrimaryOwner) return;
    const q = query(collection(db, 'admins'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setTeamMembers(
          snap.docs.map((d) => ({
            uid: d.id,
            email: String(d.data().email || ''),
            name: d.data().name ? String(d.data().name) : undefined,
          }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'admins');
      }
    );
    return unsub;
  }, [isOpen, isPrimaryOwner]);

  // Sync catalog price editor defaults
  useEffect(() => {
    const map: Record<string, { price: string; note: string }> = {};
    CATALOG_ITEMS.forEach((item) => {
      const ov = catalogOverrides[item.id];
      map[item.id] = {
        price: String(ov?.basePrice ?? item.basePrice),
        note: ov?.availabilityNote ?? item.availabilityNote,
      };
    });
    setPriceEdits(map);
  }, [catalogOverrides, isOpen]);

  const metrics = useMemo(() => {
    const totalQuotes = quotes.length;
    const uniqueClients = new Set(
      quotes.map((q) => (q.customer.email || q.customer.phone).trim().toLowerCase())
    ).size;
    const totalVolumeAoa = quotes.reduce((sum, q) => sum + (q.totalEstimated || 0), 0);
    const pendingCount = quotes.filter((q) => q.status === 'novo').length;

    const byCategory: Record<string, number> = {};
    quotes.forEach((q) => {
      const key = q.customer.projectType || 'Outro';
      byCategory[key] = (byCategory[key] || 0) + 1;
    });
    const topCategory =
      Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

    return { totalQuotes, uniqueClients, totalVolumeAoa, pendingCount, topCategory };
  }, [quotes]);

  const filteredQuotes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return quotes.filter((q) => {
      const matchesStatus = statusFilter === 'todos' || q.status === statusFilter;
      const matchesTerm =
        !term ||
        q.referenceId.toLowerCase().includes(term) ||
        q.customer.fullName.toLowerCase().includes(term) ||
        q.customer.city.toLowerCase().includes(term) ||
        q.customer.phone.toLowerCase().includes(term);
      return matchesStatus && matchesTerm;
    });
  }, [quotes, statusFilter, searchTerm]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Erro ao iniciar sessão com Google.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateQuoteStatus = async (qItem: SubmittedQuote, newStatus: QuoteStatus) => {
    if (!qItem.docId) return;
    setSavingId(qItem.docId);
    const path = `quotes/${qItem.docId}`;
    try {
      await updateDoc(doc(db, 'quotes', qItem.docId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveAdminNotes = async (qItem: SubmittedQuote) => {
    if (!qItem.docId) return;
    setSavingId(qItem.docId);
    const path = `quotes/${qItem.docId}`;
    try {
      await updateDoc(doc(db, 'quotes', qItem.docId), {
        adminNotes: notesDraft.trim().slice(0, 1500),
        updatedAt: serverTimestamp(),
      });
      setEditingNotesId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveCatalogOverride = async (catalogId: string) => {
    const edit = priceEdits[catalogId];
    if (!edit) return;
    const numericPrice = Number(edit.price);
    if (!Number.isFinite(numericPrice) || numericPrice < 1000) return;

    const path = `catalog_overrides/${catalogId}`;
    try {
      await setDoc(doc(db, 'catalog_overrides', catalogId), {
        catalogId,
        basePrice: Math.round(numericPrice),
        availabilityNote: edit.note.trim().slice(0, 80) || 'Disponível',
        updatedAt: serverTimestamp(),
      });
      setCatalogSavedId(catalogId);
      window.setTimeout(() => {
        setCatalogSavedId((curr) => (curr === catalogId ? null : curr));
      }, 2200);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const handleAddAdminMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamError(null);
    const uid = newAdminUid.trim();
    const email = newAdminEmail.trim().toLowerCase();
    if (!/^[a-zA-Z0-9_-]{6,128}$/.test(uid)) {
      setTeamError('O UID do utilizador Firebase deve ter entre 6 e 128 caracteres válidos.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setTeamError('Indique um email válido.');
      return;
    }
    const path = `admins/${uid}`;
    try {
      await setDoc(doc(db, 'admins', uid), {
        email,
        ...(newAdminName.trim() ? { name: newAdminName.trim().slice(0, 100) } : {}),
        createdAt: serverTimestamp(),
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const handleRemoveAdminMember = async (uid: string) => {
    const path = `admins/${uid}`;
    try {
      await deleteDoc(doc(db, 'admins', uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const buildClientWhatsAppLink = (qItem: SubmittedQuote): string => {
    const cleanDigits = qItem.customer.phone.replace(/\D/g, '');
    const targetPhone = cleanDigits.startsWith('244') ? cleanDigits : `244${cleanDigits}`;
    const msg = `Olá ${qItem.customer.fullName}, daqui fala a equipa técnica da Ohy Angola, LDA relativamente ao seu Orçamento #${qItem.referenceId} (${qItem.customer.projectType} · ${qItem.customer.city}).`;
    return `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Área Administrativa Ohy Angola"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl bg-[#FAFAFA] border border-[#E5E5E5] rounded-xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-6 py-4 bg-white border-b border-[#E5E5E5] flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#C8102E]" />
            <div>
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#141414]">
                Área Administrativa · Ohy Angola
              </h2>
              <p className="text-xs text-[#525252]">
                {user
                  ? `Sessão iniciada: ${user.email}`
                  : 'Acesso reservado à gestão e equipa técnica'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D4D4D8] rounded-lg text-[#404040] hover:text-[#141414] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sair</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar área administrativa"
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E5E5E5] text-[#141414] hover:bg-[#F4F4F5] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!authReady ? (
            <div className="py-16 text-center text-sm text-[#525252]">
              A verificar autenticação...
            </div>
          ) : !user ? (
            <div className="max-w-md mx-auto py-12 text-center space-y-5">
              <h3 className="font-editorial text-3xl font-bold text-[#141414]">
                Entrar no Painel de Gestão
              </h3>
              <p className="text-sm text-[#525252] leading-relaxed">
                Entre com a conta Google autorizada (<strong>{PRIMARY_OWNER_EMAIL}</strong>) para
                aceder ao histórico de orçamentos, total de clientes e gestão de preços.
              </p>
              {authError && (
                <p className="text-xs text-[#C8102E] bg-[#FEF2F2] p-3 rounded-lg border border-[#FECACA]">
                  {authError}
                </p>
              )}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authLoading}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#C8102E] text-white text-sm font-medium rounded-lg hover:bg-[#A60D25] disabled:opacity-60 cursor-pointer"
              >
                <span>{authLoading ? 'A abrir Google...' : 'Entrar com Google'}</span>
              </button>
            </div>
          ) : !isAuthorizedAdmin ? (
            <div className="max-w-md mx-auto py-12 text-center space-y-4">
              <h3 className="font-editorial text-2xl font-bold text-[#141414]">
                Acesso Não Autorizado
              </h3>
              <p className="text-sm text-[#525252]">
                A conta <strong>{user.email}</strong> não tem permissões de administrador na Ohy
                Angola. Inicie sessão com <strong>{PRIMARY_OWNER_EMAIL}</strong>.
              </p>
              <p className="text-[11px] font-mono text-[#737373]">UID: {user.uid}</p>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="px-4 py-2 bg-[#141414] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                Trocar de Conta
              </button>
            </div>
          ) : selectedProforma ? (
            <div>
              <div className="mb-4 no-print">
                <button
                  type="button"
                  onClick={() => setSelectedProforma(null)}
                  className="text-xs font-medium text-[#C8102E] underline underline-offset-4 cursor-pointer"
                >
                  ← Voltar à lista de orçamentos
                </button>
              </div>
              <ProformaView receipt={selectedProforma} fxRates={fxRates} />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Live Usage & Revenue KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E5E5E5] rounded-xl p-4">
                  <div className="flex items-center justify-between text-xs text-[#525252] mb-1">
                    <span>Orçamentos Recebidos</span>
                    <FileText className="w-4 h-4 text-[#C8102E]" />
                  </div>
                  <p className="font-mono text-2xl font-semibold text-[#141414] tabular-nums">
                    {metrics.totalQuotes}
                  </p>
                  <p className="text-[11px] text-[#737373] mt-1 tabular-nums">
                    {metrics.pendingCount} novo(s) por responder
                  </p>
                </div>

                <div className="bg-white border border-[#E5E5E5] rounded-xl p-4">
                  <div className="flex items-center justify-between text-xs text-[#525252] mb-1">
                    <span>Clientes Únicos</span>
                    <Users className="w-4 h-4 text-[#C8102E]" />
                  </div>
                  <p className="font-mono text-2xl font-semibold text-[#141414] tabular-nums">
                    {metrics.uniqueClients}
                  </p>
                  <p className="text-[11px] text-[#737373] mt-1">
                    Utilizadores distintos do serviço
                  </p>
                </div>

                <div className="bg-white border border-[#E5E5E5] rounded-xl p-4">
                  <div className="flex items-center justify-between text-xs text-[#525252] mb-1">
                    <span>Volume Orçamentado</span>
                    <TrendingUp className="w-4 h-4 text-[#C8102E]" />
                  </div>
                  <p className="font-mono text-xl sm:text-2xl font-semibold text-[#141414] tabular-nums">
                    {formatKwanza(metrics.totalVolumeAoa)}
                  </p>
                  {fxRates && (
                    <p className="text-[11px] text-[#737373] mt-1 font-mono tabular-nums">
                      ≈ {formatAmountInCurrency(metrics.totalVolumeAoa, 'USD', fxRates)}
                    </p>
                  )}
                </div>

                <div className="bg-white border border-[#E5E5E5] rounded-xl p-4">
                  <span className="block text-xs text-[#525252] mb-1">Serviço Mais Pedido</span>
                  <p className="text-sm font-semibold text-[#141414] leading-snug">
                    {metrics.topCategory}
                  </p>
                  <p className="text-[11px] text-[#737373] mt-1">
                    Baseado nos pedidos registados
                  </p>
                </div>
              </div>

              {/* Admin Tabs */}
              <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E5E5] pb-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('quotes')}
                  className={`px-4 py-2 text-xs font-medium rounded-lg cursor-pointer ${
                    activeTab === 'quotes'
                      ? 'bg-[#141414] text-white'
                      : 'bg-white border border-[#E5E5E5] text-[#525252] hover:text-[#141414]'
                  }`}
                >
                  Histórico de Orçamentos ({quotes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className={`px-4 py-2 text-xs font-medium rounded-lg cursor-pointer ${
                    activeTab === 'catalog'
                      ? 'bg-[#141414] text-white'
                      : 'bg-white border border-[#E5E5E5] text-[#525252] hover:text-[#141414]'
                  }`}
                >
                  Preços do Catálogo
                </button>
                {isPrimaryOwner && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('team')}
                    className={`px-4 py-2 text-xs font-medium rounded-lg cursor-pointer ${
                      activeTab === 'team'
                        ? 'bg-[#141414] text-white'
                        : 'bg-white border border-[#E5E5E5] text-[#525252] hover:text-[#141414]'
                    }`}
                  >
                    Equipa Autorizada ({teamMembers.length + 1})
                  </button>
                )}
              </div>

              {/* Tab 1: Quotes Table & Management */}
              {activeTab === 'quotes' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(['todos', 'novo', 'em_analise', 'visita_agendada', 'aprovado', 'concluido'] as const).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`px-3 py-1.5 text-xs rounded-md border cursor-pointer ${
                              statusFilter === st
                                ? 'bg-[#C8102E] text-white border-[#C8102E]'
                                : 'bg-white text-[#525252] border-[#E5E5E5]'
                            }`}
                          >
                            {st === 'todos' ? 'Todos' : STATUS_LABELS[st]}
                          </button>
                        )
                      )}
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Filtrar cliente, ref., bairro..."
                        className="pl-8 pr-3 py-1.5 bg-white border border-[#D4D4D8] rounded-lg text-xs text-[#141414] w-full sm:w-60"
                      />
                    </div>
                  </div>

                  {quotesLoading ? (
                    <div className="py-12 text-center text-xs text-[#525252]">
                      A carregar histórico do Firestore...
                    </div>
                  ) : filteredQuotes.length === 0 ? (
                    <div className="py-12 text-center bg-white border border-[#E5E5E5] rounded-xl text-xs text-[#525252]">
                      Nenhum orçamento encontrado para este filtro.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredQuotes.map((qItem) => {
                        const status = qItem.status || 'novo';
                        const isEditingNotes = editingNotesId === qItem.docId;
                        return (
                          <div
                            key={qItem.docId || qItem.referenceId}
                            className="bg-white border border-[#E5E5E5] rounded-xl p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-mono font-semibold text-[#141414]">
                                    #{qItem.referenceId}
                                  </span>
                                  <span className="text-[#737373]">·</span>
                                  <span className="text-[#525252]">{qItem.createdAt}</span>
                                  <span className="text-[#737373]">·</span>
                                  <span
                                    className={`px-2 py-0.5 rounded font-medium ${STATUS_STYLE[status]}`}
                                  >
                                    {STATUS_LABELS[status]}
                                  </span>
                                </div>
                                <p className="text-sm font-semibold text-[#141414]">
                                  {qItem.customer.fullName} ·{' '}
                                  <span className="font-normal text-[#525252]">
                                    {qItem.customer.projectType} em {qItem.customer.city}
                                  </span>
                                </p>
                                <p className="text-xs text-[#525252] tabular-nums">
                                  Tel: {qItem.customer.phone} · Email: {qItem.customer.email}
                                  {qItem.distanceKm ? ` · Rota: ${qItem.distanceKm} km` : ''}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-sm font-semibold tabular-nums text-[#C8102E] mr-2">
                                  {qItem.totalEstimated > 0
                                    ? formatKwanza(qItem.totalEstimated)
                                    : 'Sob consulta'}
                                </span>

                                <select
                                  value={status}
                                  disabled={savingId === qItem.docId}
                                  onChange={(e) =>
                                    handleUpdateQuoteStatus(qItem, e.target.value as QuoteStatus)
                                  }
                                  aria-label={`Estado de ${qItem.referenceId}`}
                                  className="px-2.5 py-1.5 border border-[#D4D4D8] rounded-lg text-xs bg-[#FAFAFA] text-[#141414] cursor-pointer"
                                >
                                  {Object.entries(STATUS_LABELS).map(([k, label]) => (
                                    <option key={k} value={k}>
                                      {label}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  onClick={() => setSelectedProforma(qItem)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#D4D4D8] rounded-lg text-xs font-medium text-[#141414] hover:bg-[#F4F4F5] cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Proforma</span>
                                </button>

                                <a
                                  href={buildClientWhatsAppLink(qItem)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#166534] text-white rounded-lg text-xs font-medium hover:bg-[#14532D]"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  <span>WhatsApp</span>
                                </a>
                              </div>
                            </div>

                            {/* Admin Internal Notes */}
                            <div className="pt-2 border-t border-[#F4F4F5] text-xs">
                              {isEditingNotes ? (
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <input
                                    type="text"
                                    value={notesDraft}
                                    onChange={(e) => setNotesDraft(e.target.value)}
                                    placeholder="Nota interna da equipa (ex.: Visita marcada para sexta 10h)..."
                                    className="flex-1 px-3 py-1.5 border border-[#D4D4D8] rounded-md text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSaveAdminNotes(qItem)}
                                    className="px-3 py-1.5 bg-[#141414] text-white rounded-md text-xs font-medium cursor-pointer"
                                  >
                                    Guardar Nota
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingNotesId(null)}
                                    className="px-3 py-1.5 border border-[#D4D4D8] rounded-md text-xs cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between gap-2 text-[#525252]">
                                  <span>
                                    <strong className="text-[#141414]">Nota interna:</strong>{' '}
                                    {qItem.adminNotes || 'Sem anotações'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingNotesId(qItem.docId || null);
                                      setNotesDraft(qItem.adminNotes || '');
                                    }}
                                    className="text-[#C8102E] underline underline-offset-2 cursor-pointer shrink-0"
                                  >
                                    Editar nota
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Live Catalog Price Overrides */}
              {activeTab === 'catalog' && (
                <div className="space-y-3">
                  <p className="text-xs text-[#525252]">
                    Atualize os valores base em Kwanzas ou a nota de disponibilidade; as alterações
                    refletem-se imediatamente no catálogo público.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {CATALOG_ITEMS.map((item) => {
                      const edit = priceEdits[item.id] || {
                        price: String(item.basePrice),
                        note: item.availabilityNote,
                      };
                      const saved = catalogSavedId === item.id;
                      return (
                        <div
                          key={item.id}
                          className="bg-white border border-[#E5E5E5] rounded-xl p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-[#141414]">{item.name}</h4>
                            <span className="text-[11px] text-[#525252]">{item.category}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] text-[#525252] mb-1">
                                Preço Base (Kz)
                              </label>
                              <input
                                type="number"
                                min={1000}
                                value={edit.price}
                                onChange={(e) =>
                                  setPriceEdits((prev) => ({
                                    ...prev,
                                    [item.id]: { ...edit, price: e.target.value },
                                  }))
                                }
                                className="w-full px-3 py-1.5 border border-[#D4D4D8] rounded-md text-xs font-mono tabular-nums"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#525252] mb-1">
                                Disponibilidade
                              </label>
                              <input
                                type="text"
                                value={edit.note}
                                onChange={(e) =>
                                  setPriceEdits((prev) => ({
                                    ...prev,
                                    [item.id]: { ...edit, note: e.target.value },
                                  }))
                                }
                                className="w-full px-3 py-1.5 border border-[#D4D4D8] rounded-md text-xs"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            {saved && (
                              <span className="text-xs text-[#166534] inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> Guardado
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleSaveCatalogOverride(item.id)}
                              className="px-3.5 py-1.5 bg-[#141414] text-white text-xs font-medium rounded-lg hover:bg-[#C8102E] cursor-pointer"
                            >
                              Atualizar no Site
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab 3: Team Access (Owner Only) */}
              {activeTab === 'team' && isPrimaryOwner && (
                <div className="space-y-5">
                  <div className="bg-white border border-[#E5E5E5] rounded-xl p-5">
                    <p className="text-xs font-semibold text-[#141414] mb-1">
                      Administrador Principal
                    </p>
                    <p className="text-xs text-[#525252]">
                      {PRIMARY_OWNER_EMAIL} (Acesso permanente de proprietário)
                    </p>
                  </div>

                  <form
                    onSubmit={handleAddAdminMember}
                    className="bg-white border border-[#E5E5E5] rounded-xl p-5 space-y-3"
                  >
                    <h4 className="text-sm font-semibold text-[#141414]">
                      Autorizar Membro da Equipa Ohy Angola
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={newAdminUid}
                        onChange={(e) => setNewAdminUid(e.target.value)}
                        placeholder="UID Firebase do colaborador"
                        className="px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs font-mono"
                      />
                      <input
                        type="email"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="Email Google do colaborador"
                        className="px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="Nome / Cargo (opcional)"
                        className="px-3 py-2 border border-[#D4D4D8] rounded-lg text-xs"
                      />
                    </div>
                    {teamError && <p className="text-xs text-[#C8102E]">{teamError}</p>}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#C8102E] text-white text-xs font-medium rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar Administrador</span>
                    </button>
                  </form>

                  {teamMembers.length > 0 && (
                    <div className="bg-white border border-[#E5E5E5] rounded-xl divide-y divide-[#E5E5E5]">
                      {teamMembers.map((m) => (
                        <div
                          key={m.uid}
                          className="p-4 flex items-center justify-between gap-4 text-xs"
                        >
                          <div>
                            <p className="font-medium text-[#141414]">
                              {m.email} {m.name ? `· ${m.name}` : ''}
                            </p>
                            <p className="font-mono text-[11px] text-[#737373]">{m.uid}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveAdminMember(m.uid)}
                            className="p-2 text-[#737373] hover:text-[#C8102E] cursor-pointer"
                            aria-label={`Remover ${m.email}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
