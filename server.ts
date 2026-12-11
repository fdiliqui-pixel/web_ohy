import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import net from 'net';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Headquarters coordinates: Palanca Nova, Kilamba Kiaxi, Luanda, Angola
const HQ_LAT = -8.8595;
const HQ_LON = 13.2682;

interface ExchangeRateCache {
  aoaPerUsd: number;
  aoaPerEur: number;
  eurPerUsd: number;
  source: string;
  updatedAt: string;
  fetchedAtMs: number;
}

let fxCache: ExchangeRateCache | null = null;
const FX_CACHE_TTL_MS = 30 * 60 * 1000;

interface ServerCatalogSpec {
  id: string;
  name: string;
  category: string;
  basePrice: number;
  leadTimeWeeks: number;
  presets: Record<string, number>;
}

const SERVER_CATALOG: Record<string, ServerCatalogSpec> = {
  'terreno-loteado-palanca': {
    id: 'terreno-loteado-palanca',
    name: 'Terreno Loteado Urbanizado',
    category: 'Terrenos',
    basePrice: 6500000,
    leadTimeWeeks: 2,
    presets: {
      '15 × 20 m (300 m²)': 0,
      '20 × 25 m (500 m²)': 4200000,
      '20 × 30 m (600 m²)': 7500000,
    },
  },
  'casa-inacabada-t3': {
    id: 'casa-inacabada-t3',
    name: 'Moradia T3 Inacabada (Estrutura)',
    category: 'Imóveis & Casas',
    basePrice: 18500000,
    leadTimeWeeks: 3,
    presets: {
      '135 m² / Lote 300 m²': 0,
      '175 m² / Lote 400 m²': 5500000,
    },
  },
  'vivenda-t4-chave-mao': {
    id: 'vivenda-t4-chave-mao',
    name: 'Vivenda T4 Arquitetura & Design',
    category: 'Imóveis & Casas',
    basePrice: 46000000,
    leadTimeWeeks: 18,
    presets: {
      '220 m² área bruta': 0,
      '310 m² área bruta': 14500000,
    },
  },
  'inertes-obra-m3': {
    id: 'inertes-obra-m3',
    name: 'Fornecimento de Inertes & Blocos',
    category: 'Inertes',
    basePrice: 280000,
    leadTimeWeeks: 1,
    presets: {
      '16 m³ (Areia ou Brita)': 0,
      '32 m³ + 1.000 un.': 690000,
      '80 m³ programados': 1100000,
    },
  },
  'construcao-civil-empreitada': {
    id: 'construcao-civil-empreitada',
    name: 'Empreitada de Construção Civil',
    category: 'Construção & Serviços',
    basePrice: 295000,
    leadTimeWeeks: 12,
    presets: {
      'Referência por m²': 0,
      '150 m² executados': 220000,
    },
  },
  'trabalhadores-eventuais': {
    id: 'trabalhadores-eventuais',
    name: 'Contratação de Trabalhadores Eventuais',
    category: 'Construção & Serviços',
    basePrice: 450000,
    leadTimeWeeks: 1,
    presets: {
      '5 profissionais × 6 dias': 0,
      '5 profissionais × 24 dias': 1250000,
      '10 profissionais × 24 dias': 2950000,
    },
  },
};

const SPEC_MULTIPLIERS: Record<string, { name: string; multiplier: number }> = {
  'padrao-base': { name: 'Modalidade Base / Execução Standard', multiplier: 1.0 },
  'acabamento-premium': { name: 'Acabamento Arquitetónico Superior', multiplier: 1.18 },
  'entrega-rapida': { name: 'Regime Acelerado / Turno Alargado', multiplier: 1.12 },
  'acompanhamento-tecnico': { name: 'Documentação & Topografia Incluída', multiplier: 1.05 },
};

const REGION_LOGISTICS_FEE: Record<string, number> = {
  'Luanda · Kilamba Kiaxi / Palanca': 45000,
  'Luanda · Talatona / Belas / Camama': 65000,
  'Luanda · Viana / Cacuaco': 75000,
  'Outras Províncias de Angola': 220000,
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    if (net.isIP(host)) {
      if (
        host.startsWith('10.') ||
        host.startsWith('127.') ||
        host.startsWith('192.168.') ||
        host.startsWith('169.254.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchLiveExchangeRates(): Promise<ExchangeRateCache> {
  if (fxCache && Date.now() - fxCache.fetchedAtMs < FX_CACHE_TTL_MS) {
    return fxCache;
  }

  // Primary Market API: Open ExchangeRate-API
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        result?: string;
        time_last_update_utc?: string;
        rates?: Record<string, number>;
      };
      const aoa = data?.rates?.AOA;
      const eur = data?.rates?.EUR;
      if (typeof aoa === 'number' && aoa > 0 && typeof eur === 'number' && eur > 0) {
        fxCache = {
          aoaPerUsd: Number(aoa.toFixed(2)),
          aoaPerEur: Number((aoa / eur).toFixed(2)),
          eurPerUsd: Number(eur.toFixed(4)),
          source: 'ExchangeRate-API (Mercado Aberto)',
          updatedAt: data.time_last_update_utc || new Date().toISOString(),
          fetchedAtMs: Date.now(),
        };
        return fxCache;
      }
    }
  } catch {
    // Fall through to secondary API
  }

  // Secondary Market API: Fawazahmed0 Currency CDN
  const fallbackRes = await fetch(
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
    {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    }
  );
  if (fallbackRes.ok) {
    const data = (await fallbackRes.json()) as {
      date?: string;
      usd?: Record<string, number>;
    };
    const aoa = data?.usd?.aoa;
    const eur = data?.usd?.eur;
    if (typeof aoa === 'number' && aoa > 0 && typeof eur === 'number' && eur > 0) {
      fxCache = {
        aoaPerUsd: Number(aoa.toFixed(2)),
        aoaPerEur: Number((aoa / eur).toFixed(2)),
        eurPerUsd: Number(eur.toFixed(4)),
        source: 'Currency API CDN',
        updatedAt: data.date || new Date().toISOString(),
        fetchedAtMs: Date.now(),
      };
      return fxCache;
    }
  }

  throw new Error('Market FX APIs unreachable');
}

function formatKwanzaServer(val: number): string {
  return `${new Intl.NumberFormat('pt-AO', { maximumFractionDigits: 0 }).format(val)} Kz`;
}

let cachedFirebaseTarget: { projectId: string; databaseId: string } | null = null;
function getFirebaseTarget(): { projectId: string; databaseId: string } | null {
  if (cachedFirebaseTarget) return cachedFirebaseTarget;
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as {
      projectId?: string;
      firestoreDatabaseId?: string;
    };
    if (raw.projectId && raw.firestoreDatabaseId) {
      cachedFirebaseTarget = {
        projectId: raw.projectId,
        databaseId: raw.firestoreDatabaseId,
      };
      return cachedFirebaseTarget;
    }
  } catch {
    // Ignore config read errors and use defaults
  }
  return null;
}

async function fetchLiveCatalogOverrides(): Promise<Record<string, number>> {
  const target = getFirebaseTarget();
  if (!target) return {};
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      target.projectId
    )}/databases/${encodeURIComponent(target.databaseId)}/documents/catalog_overrides?pageSize=50`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(3000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return {};
    const data = (await res.json()) as {
      documents?: Array<{
        name?: string;
        fields?: {
          catalogId?: { stringValue?: string };
          basePrice?: { integerValue?: string; doubleValue?: number };
        };
      }>;
    };
    const overrides: Record<string, number> = {};
    for (const docItem of data.documents ?? []) {
      const id =
        docItem.fields?.catalogId?.stringValue ||
        (docItem.name ? docItem.name.split('/').pop() : '');
      const rawPrice =
        docItem.fields?.basePrice?.integerValue ?? docItem.fields?.basePrice?.doubleValue;
      const numeric = Number(rawPrice);
      if (id && Number.isFinite(numeric) && numeric >= 1000 && numeric <= 2000000000) {
        overrides[id] = Math.round(numeric);
      }
    }
    return overrides;
  } catch {
    return {};
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // 1. Live FX Market API Proxy (AOA / USD / EUR)
  app.get('/api/market/exchange-rates', async (_req: Request, res: Response) => {
    try {
      const rates = await fetchLiveExchangeRates();
      res.json(rates);
    } catch {
      res.status(503).json({
        error: 'Não foi possível obter a cotação cambial em tempo real no momento.',
        code: 'FX_UNAVAILABLE',
      });
    }
  });

  // 2. Geocoding & Road Logistics API Proxy (OpenStreetMap Nominatim + OSRM)
  app.post('/api/market/logistics-estimate', async (req: Request, res: Response) => {
    const rawQuery = typeof req.body?.locationQuery === 'string' ? req.body.locationQuery.trim() : '';
    if (rawQuery.length < 2 || rawQuery.length > 120) {
      res.status(400).json({
        error: 'Indique uma localização válida em Angola (2 a 120 caracteres).',
      });
      return;
    }

    const sanitizedQuery = rawQuery.replace(/[^\p{L}\p{N}\s,.-]/gu, '');
    if (sanitizedQuery.length < 2) {
      res.status(400).json({ error: 'Formato de localização inválido.' });
      return;
    }

    try {
      const nominatimUrl = new URL('https://nominatim.openstreetmap.org/search');
      nominatimUrl.searchParams.set('q', sanitizedQuery);
      nominatimUrl.searchParams.set('countrycodes', 'ao');
      nominatimUrl.searchParams.set('format', 'json');
      nominatimUrl.searchParams.set('addressdetails', '1');
      nominatimUrl.searchParams.set('limit', '1');

      const geoRes = await fetch(nominatimUrl.toString(), {
        signal: AbortSignal.timeout(6500),
        headers: {
          'User-Agent': 'OhyAngolaQuotingApp/1.0 (Ohyangola2015@gmail.com)',
          Accept: 'application/json',
        },
      });

      if (!geoRes.ok) {
        res.status(502).json({
          error: 'Serviço de geolocalização indisponível no momento.',
        });
        return;
      }

      const geoResults = (await geoRes.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
      }>;

      if (!Array.isArray(geoResults) || geoResults.length === 0) {
        res.status(404).json({
          error: `Não encontrámos "${sanitizedQuery}" em Angola. Tente incluir o município ou província (ex.: Talatona, Luanda).`,
        });
        return;
      }

      const destLat = Number(geoResults[0].lat);
      const destLon = Number(geoResults[0].lon);
      const resolvedAddress = geoResults[0].display_name;

      let distanceKm = 0;
      let durationMin = 0;
      let routeMethod = 'OSRM Rota Rodoviária';

      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${HQ_LON},${HQ_LAT};${destLon},${destLat}?overview=false`;
        const routeRes = await fetch(osrmUrl, {
          signal: AbortSignal.timeout(6500),
          headers: { Accept: 'application/json' },
        });
        if (routeRes.ok) {
          const routeJson = (await routeRes.json()) as {
            code?: string;
            routes?: Array<{ distance: number; duration: number }>;
          };
          const firstRoute = routeJson?.routes?.[0];
          if (routeJson?.code === 'Ok' && firstRoute) {
            distanceKm = Math.max(1, Math.round((firstRoute.distance / 1000) * 10) / 10);
            durationMin = Math.max(5, Math.round(firstRoute.duration / 60));
          }
        }
      } catch {
        // Fallback to geodesic distance with road factor
      }

      if (distanceKm === 0) {
        const straightKm = haversineKm(HQ_LAT, HQ_LON, destLat, destLon);
        distanceKm = Math.max(1, Math.round(straightKm * 1.28 * 10) / 10);
        durationMin = Math.max(10, Math.round((distanceKm / 42) * 60));
        routeMethod = 'Distância Rodoviária Estimada';
      }

      // Transparent Angolan construction logistics pricing formula from Palanca Nova HQ
      let logisticsFeeAoa = 35000;
      if (distanceKm > 10 && distanceKm <= 45) {
        logisticsFeeAoa = 35000 + Math.round((distanceKm - 10) * 2200);
      } else if (distanceKm > 45) {
        logisticsFeeAoa = 112000 + Math.round((distanceKm - 45) * 2600);
      }
      // Round to nearest 500 Kz
      logisticsFeeAoa = Math.round(logisticsFeeAoa / 500) * 500;

      res.json({
        resolvedAddress,
        lat: destLat,
        lon: destLon,
        distanceKm,
        durationMin,
        routeMethod,
        logisticsFeeAoa,
        originLabel: 'Sede Ohy Angola (Palanca Nova, Luanda)',
        source: 'OpenStreetMap Nominatim + OSRM',
      });
    } catch {
      res.status(503).json({
        error: 'Não foi possível calcular a rota rodoviária neste momento.',
      });
    }
  });

  // 3. Server-Verified Quote Submission & Optional CRM/Email Webhook Dispatch
  app.post('/api/quotes/submit', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const customer = body.customer ?? {};
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const customLogisticsFee =
      typeof body.customLogisticsFee === 'number' &&
      Number.isFinite(body.customLogisticsFee) &&
      body.customLogisticsFee >= 0 &&
      body.customLogisticsFee <= 15000000
        ? Math.round(body.customLogisticsFee)
        : null;
    const distanceKm =
      typeof body.distanceKm === 'number' && Number.isFinite(body.distanceKm)
        ? body.distanceKm
        : null;
    const resolvedAddress =
      typeof body.resolvedAddress === 'string' ? body.resolvedAddress.slice(0, 200) : null;

    const fullName = typeof customer.fullName === 'string' ? customer.fullName.trim() : '';
    const email = typeof customer.email === 'string' ? customer.email.trim() : '';
    const phone = typeof customer.phone === 'string' ? customer.phone.trim() : '';
    const city = typeof customer.city === 'string' ? customer.city.trim() : '';
    const projectType =
      typeof customer.projectType === 'string' ? customer.projectType.trim() : 'Construção Civil';
    const desiredTimeline =
      typeof customer.desiredTimeline === 'string' ? customer.desiredTimeline.trim() : '1–3 meses';
    const installationRegion =
      typeof customer.installationRegion === 'string'
        ? customer.installationRegion.trim()
        : 'Luanda · Kilamba Kiaxi / Palanca';
    const notes = typeof customer.notes === 'string' ? customer.notes.trim().slice(0, 1500) : '';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const digits = phone.replace(/\D/g, '');

    if (fullName.length < 3 || !emailRegex.test(email) || digits.length < 9 || city.length < 2) {
      res.status(400).json({
        error: 'Dados do cliente inválidos. Verifique nome, email, telefone e localidade.',
      });
      return;
    }

    if (rawItems.length === 0 && notes.length < 10) {
      res.status(400).json({
        error: 'Selecione pelo menos um item do catálogo ou descreva o serviço pretendido.',
      });
      return;
    }

    // Recompute prices server-side from authoritative catalog + live admin overrides
    const liveOverrides = await fetchLiveCatalogOverrides();
    const verifiedItems: Array<{
      lineId: string;
      catalogId: string;
      name: string;
      category: string;
      specId: string;
      specName: string;
      dimensions: string;
      unitPrice: number;
      quantity: number;
      leadTimeWeeks: number;
    }> = [];

    for (const raw of rawItems.slice(0, 20)) {
      const catalogItem = SERVER_CATALOG[String(raw?.catalogId || '')];
      const specInfo = SPEC_MULTIPLIERS[String(raw?.specId || 'padrao-base')] ?? SPEC_MULTIPLIERS['padrao-base'];
      if (!catalogItem) continue;

      const effectiveBasePrice = liveOverrides[catalogItem.id] ?? catalogItem.basePrice;
      const dimensionsStr = String(raw?.dimensions || '');
      const presetDelta = catalogItem.presets[dimensionsStr] ?? 0;
      const qtyRaw = Number(raw?.quantity);
      const quantity = Number.isInteger(qtyRaw) && qtyRaw >= 1 && qtyRaw <= 500 ? qtyRaw : 1;
      const unitPrice = Math.round((effectiveBasePrice + presetDelta) * specInfo.multiplier);

      verifiedItems.push({
        lineId: `${catalogItem.id}__${String(raw?.specId || 'padrao-base')}__${dimensionsStr}`,
        catalogId: catalogItem.id,
        name: catalogItem.name,
        category: catalogItem.category,
        specId: String(raw?.specId || 'padrao-base'),
        specName: specInfo.name,
        dimensions: dimensionsStr || Object.keys(catalogItem.presets)[0],
        unitPrice,
        quantity,
        leadTimeWeeks: catalogItem.leadTimeWeeks,
      });
    }

    const subtotal = verifiedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const logisticsFee =
      verifiedItems.length > 0
        ? customLogisticsFee ?? (REGION_LOGISTICS_FEE[installationRegion] ?? 65000)
        : 0;

    // Angolan tax logic: 14% IVA on services, construction & aggregates; 0% IVA on pure land/property sale (subject to SISA)
    const hasTaxableServicesOrGoods =
      verifiedItems.length === 0
        ? projectType === 'Construção Civil' ||
          projectType === 'Fornecimento de Inertes' ||
          projectType === 'Contratação de Trabalhadores'
        : verifiedItems.some(
            (i) => i.category === 'Inertes' || i.category === 'Construção & Serviços'
          );

    const ivaRate = hasTaxableServicesOrGoods ? 0.14 : 0;
    const ivaAmount = Math.round((subtotal + logisticsFee) * ivaRate);
    const totalEstimated = subtotal + logisticsFee + ivaAmount;
    const maxLeadTimeWeeks =
      verifiedItems.length > 0
        ? Math.max(...verifiedItems.map((i) => i.leadTimeWeeks))
        : 4;

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const referenceId = `OHY-2026-${randomCode}`;
    const now = new Date();
    const validUntilDate = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
    const createdAt = now.toLocaleDateString('pt-AO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const validUntil = validUntilDate.toLocaleDateString('pt-AO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    const receipt = {
      referenceId,
      createdAt,
      validUntil,
      items: verifiedItems,
      subtotal,
      logisticsFee,
      ivaRate,
      ivaAmount,
      totalEstimated,
      maxLeadTimeWeeks,
      distanceKm,
      resolvedAddress,
      customer: {
        fullName,
        email,
        phone,
        city,
        projectType,
        desiredTimeline,
        installationRegion,
        notes,
      },
    };

    // Optional real integrations via server-side env vars
    let webhookSent = false;
    let emailSent = false;

    const webhookUrl = process.env.QUOTE_WEBHOOK_URL?.trim();
    if (webhookUrl && isSafeWebhookUrl(webhookUrl)) {
      try {
        const whRes = await fetch(webhookUrl, {
          method: 'POST',
          signal: AbortSignal.timeout(5000),
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'ohy_quote_submitted', receipt }),
        });
        webhookSent = whRes.ok;
      } catch {
        webhookSent = false;
      }
    }

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail = process.env.QUOTE_FROM_EMAIL?.trim() || 'orcamentos@ohyangola.ao';
    if (resendKey) {
      try {
        const lines = verifiedItems
          .map(
            (i) =>
              `- ${i.quantity}x ${i.name} (${i.specName}, ${i.dimensions}): ${formatKwanzaServer(
                i.unitPrice * i.quantity
              )}`
          )
          .join('\n');
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          signal: AbortSignal.timeout(5000),
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: ['Ohyangola2015@gmail.com', email],
            subject: `Proforma #${referenceId} — Ohy Angola, LDA`,
            text: `Fatura Proforma #${referenceId} (Validade: ${validUntil})\nCliente: ${fullName} (${phone})\nLocal: ${city}\n\n${lines}\n\nIVA (${Math.round(ivaRate * 100)}%): ${formatKwanzaServer(ivaAmount)}\nTotal: ${formatKwanzaServer(totalEstimated)}\nNotas: ${notes}`,
          }),
        });
        emailSent = mailRes.ok;
      } catch {
        emailSent = false;
      }
    }

    // Build real WhatsApp Business dispatch URL
    const waLines = [
      `*PROFORMA #${referenceId} — OHY ANGOLA, LDA*`,
      `NIF: 5171169195 | Validade: ${validUntil}`,
      `Cliente: ${fullName}`,
      `Tel: ${phone} | Email: ${email}`,
      `Local: ${city} (${installationRegion})`,
      `Serviço: ${projectType} | Prazo: ${desiredTimeline}`,
    ];
    if (verifiedItems.length > 0) {
      waLines.push('', '*Itens Selecionados:*');
      verifiedItems.forEach((item) => {
        waLines.push(
          `• ${item.quantity}x ${item.name} (${item.dimensions}) = ${formatKwanzaServer(
            item.unitPrice * item.quantity
          )}`
        );
      });
      waLines.push(`Logística/Mobilização: ${formatKwanzaServer(logisticsFee)}`);
      waLines.push(
        ivaRate > 0
          ? `IVA (14%): ${formatKwanzaServer(ivaAmount)}`
          : 'Regime Fiscal: Transmissão Imobiliária (SISA aplicável)'
      );
      waLines.push(`*Total Proforma: ${formatKwanzaServer(totalEstimated)}*`);
    }
    if (notes) {
      waLines.push('', `Notas: ${notes}`);
    }

    const whatsappUrl = `https://wa.me/244922555353?text=${encodeURIComponent(waLines.join('\n'))}`;

    res.status(201).json({
      receipt,
      whatsappUrl,
      dispatchStatus: {
        webhookSent,
        emailSent,
      },
    });
  });

  if (!IS_PROD) {
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: process.env.DISABLE_HMR !== 'true',
          watch: process.env.DISABLE_HMR === 'true' ? null : {},
        },
        appType: 'spa',
      })
    );
    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
    });
    app.use(async (req: Request, res: Response, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ohy Angola server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
