import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import net from 'net';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveServerPort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0) return cliPort;
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (
    Number.isInteger(envPort) &&
    envPort > 0 &&
    (!Number.isInteger(nginxPort) || envPort !== nginxPort)
  ) {
    return envPort;
  }
  return Number(process.env.DEFAULT_APP_PORT) || 3000;
}

const PORT = resolveServerPort();
const IS_PROD = process.env.NODE_ENV === 'production';

// Rate limiter for public submission endpoints (anti-abuse guard)
const SUBMISSION_RATE_WINDOW_MS = 10 * 60 * 1000;
const SUBMISSION_MAX_PER_WINDOW = 10;
const submissionBuckets = new Map<string, number[]>();

function isRateLimited(req: Request): boolean {
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') ||
    req.socket.remoteAddress ||
    'unknown';
  const now = Date.now();
  const timestamps = (submissionBuckets.get(ip) || []).filter(
    (t) => now - t < SUBMISSION_RATE_WINDOW_MS
  );
  if (timestamps.length >= SUBMISSION_MAX_PER_WINDOW) {
    submissionBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  submissionBuckets.set(ip, timestamps);
  return false;
}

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

let hqCoordsCache: { lat: number; lon: number; label: string } | null = null;

interface ServerCatalogSpec {
  id: string;
  name: string;
  category: string;
  basePrice: number;
  leadTimeWeeks: number;
  presets: Record<string, number>;
}

const VALID_SERVICE_NAMES = new Set([
  'Construção civil e obras públicas',
  'Arquitectura e design',
  'Acabamentos e remodelações',
  'Loteamento de terrenos',
  'Compra e venda de terrenos e imóveis',
  'Comercialização de inertes',
  'Aluguer de materiais de construção',
  'Contratação de trabalhadores eventuais',
  'Serviços especializados',
]);

const SERVER_CATALOG: Record<string, ServerCatalogSpec> = {
  'construcao-civil': {
    id: 'construcao-civil',
    name: 'Construção civil e obras públicas',
    category: 'Construção civil e obras públicas',
    basePrice: 295000,
    leadTimeWeeks: 12,
    presets: { 'Referência por m²': 0 },
  },
  'compra-venda-imoveis': {
    id: 'compra-venda-imoveis',
    name: 'Compra e venda de terrenos e imóveis',
    category: 'Compra e venda de terrenos e imóveis',
    basePrice: 6500000,
    leadTimeWeeks: 2,
    presets: { 'Lote de referência': 0 },
  },
  'comercializacao-inertes': {
    id: 'comercializacao-inertes',
    name: 'Comercialização de inertes',
    category: 'Comercialização de inertes',
    basePrice: 280000,
    leadTimeWeeks: 1,
    presets: { 'Carga de referência': 0 },
  },
  'trabalhadores-eventuais': {
    id: 'trabalhadores-eventuais',
    name: 'Contratação de trabalhadores eventuais',
    category: 'Contratação de trabalhadores eventuais',
    basePrice: 450000,
    leadTimeWeeks: 1,
    presets: { 'Equipa base / semana': 0 },
  },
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

  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as {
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

let cachedFirebaseTarget: {
  projectId: string;
  databaseId: string;
  apiKey: string;
} | null = null;
function getFirebaseTarget(): {
  projectId: string;
  databaseId: string;
  apiKey: string;
} | null {
  if (cachedFirebaseTarget) return cachedFirebaseTarget;
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as {
      projectId?: string;
      firestoreDatabaseId?: string;
      apiKey?: string;
    };
    if (raw.projectId && raw.firestoreDatabaseId && raw.apiKey) {
      cachedFirebaseTarget = {
        projectId: raw.projectId,
        databaseId: raw.firestoreDatabaseId,
        apiKey: raw.apiKey,
      };
      return cachedFirebaseTarget;
    }
  } catch {
    // Ignore config errors
  }
  return null;
}

async function verifyAdminBearerToken(authHeader?: string): Promise<{ uid: string; email: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) return null;
  const target = getFirebaseTarget();
  if (!target) return null;

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        target.apiKey
      )}`,
      {
        method: 'POST',
        signal: AbortSignal.timeout(5000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) return null;
    const data = (await lookupRes.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };
    const user = data?.users?.[0];
    if (!user?.localId || !user?.email || user.emailVerified !== true) return null;

    if (user.email === 'fdiliqui@gmail.com') {
      return { uid: user.localId, email: user.email };
    }

    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      target.projectId
    )}/databases/${encodeURIComponent(target.databaseId)}/documents/admins/${encodeURIComponent(
      user.localId
    )}`;
    const adminRes = await fetch(adminDocUrl, {
      signal: AbortSignal.timeout(4000),
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (adminRes.ok) {
      return { uid: user.localId, email: user.email };
    }
    return null;
  } catch {
    return null;
  }
}

function detectImageExtension(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

async function fetchLiveServicePrices(): Promise<Record<string, number>> {
  const target = getFirebaseTarget();
  if (!target) return {};
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      target.projectId
    )}/databases/${encodeURIComponent(target.databaseId)}/documents/services?pageSize=50`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(3000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return {};
    const data = (await res.json()) as {
      documents?: Array<{
        name?: string;
        fields?: {
          slug?: { stringValue?: string };
          referencePriceAoa?: { integerValue?: string; doubleValue?: number };
        };
      }>;
    };
    const map: Record<string, number> = {};
    for (const docItem of data.documents ?? []) {
      const slug =
        docItem.fields?.slug?.stringValue ||
        (docItem.name ? docItem.name.split('/').pop() : '');
      const rawPrice =
        docItem.fields?.referencePriceAoa?.integerValue ??
        docItem.fields?.referencePriceAoa?.doubleValue;
      const numeric = Number(rawPrice);
      if (slug && Number.isFinite(numeric) && numeric >= 1000 && numeric <= 2000000000) {
        map[slug] = Math.round(numeric);
      }
    }
    return map;
  } catch {
    return {};
  }
}

async function geocodeAngolaLocation(
  queryStr: string
): Promise<{ lat: number; lon: number; displayName: string } | null> {
  const nominatimUrl = new URL('https://nominatim.openstreetmap.org/search');
  nominatimUrl.searchParams.set('q', queryStr);
  nominatimUrl.searchParams.set('countrycodes', 'ao');
  nominatimUrl.searchParams.set('format', 'json');
  nominatimUrl.searchParams.set('limit', '1');

  const res = await fetch(nominatimUrl.toString(), {
    signal: AbortSignal.timeout(6500),
    headers: {
      'User-Agent': 'OhyAngolaCorporateWeb/2.0 (ohyangola2015@gmail.com)',
      Accept: 'application/json',
    },
  });
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
  }>;
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const lat = Number(rows[0].lat);
  const lon = Number(rows[0].lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return { lat, lon, displayName: rows[0].display_name };
}

async function resolveHqCoordinates(): Promise<{ lat: number; lon: number; label: string } | null> {
  if (hqCoordsCache) return hqCoordsCache;
  const candidates = ['Palanca, Huíla, Angola', 'Lubango, Huíla, Angola'];
  for (const cand of candidates) {
    const found = await geocodeAngolaLocation(cand);
    if (found) {
      hqCoordsCache = {
        lat: found.lat,
        lon: found.lon,
        label: 'Sede OHY ANGOLA (Palanca Nova, Província da Huíla)',
      };
      return hqCoordsCache;
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req: Request, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=()');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'ohy-angola-web',
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const proto =
      (typeof req.headers['x-forwarded-proto'] === 'string'
        ? req.headers['x-forwarded-proto'].split(',')[0].trim()
        : '') || req.protocol;
    const host = req.get('host') || 'localhost:3000';
    const baseUrl = `${proto}://${host}`;
    const paths = [
      '/',
      '/sobre',
      '/servicos',
      '/servicos/construcao-civil',
      '/servicos/arquitetura-design',
      '/servicos/acabamentos-remodelacoes',
      '/servicos/loteamento-terrenos',
      '/servicos/compra-venda-imoveis',
      '/servicos/comercializacao-inertes',
      '/servicos/aluguer-materiais',
      '/servicos/trabalhadores-eventuais',
      '/servicos/servicos-especializados',
      '/portfolio',
      '/orcamento',
      '/contactos',
      '/novidades',
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
      .map((p) => `  <url><loc>${baseUrl}${p}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  const uploadsDir = path.resolve(__dirname, 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use(
    '/uploads',
    express.static(uploadsDir, {
      maxAge: '7d',
      fallthrough: true,
    })
  );

  // Route-scoped 2.5MB JSON parser for authenticated admin image uploads
  app.post(
    '/api/admin/upload-media',
    express.json({ limit: '2500kb' }),
    async (req: Request, res: Response) => {
      const adminUser = await verifyAdminBearerToken(req.headers.authorization);
      if (!adminUser) {
        res.status(401).json({
          error: 'Sessão administrativa inválida ou sem permissão para carregar fotografias.',
        });
        return;
      }

      const rawBase64 = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';
      if (!rawBase64) {
        res.status(400).json({ error: 'Ficheiro de imagem em falta.' });
        return;
      }

      const cleanedBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      let buffer: Buffer;
      try {
        buffer = Buffer.from(cleanedBase64, 'base64');
      } catch {
        res.status(400).json({ error: 'Conteúdo de imagem inválido.' });
        return;
      }

      if (buffer.length < 32 || buffer.length > 1600 * 1024) {
        res.status(400).json({
          error: 'A imagem comprimida excede o limite de 1,5 MB ou está corrompida.',
        });
        return;
      }

      const ext = detectImageExtension(buffer);
      if (!ext) {
        res.status(400).json({
          error: 'Formato inválido. Utilize apenas fotografias JPG, PNG ou WebP.',
        });
        return;
      }

      const safeFileName = `ohy_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const targetPath = path.join(uploadsDir, safeFileName);
      fs.writeFileSync(targetPath, buffer);

      res.status(201).json({
        url: `/uploads/${safeFileName}`,
        sizeKb: Math.round(buffer.length / 1024),
        uploadedBy: adminUser.email,
      });
    }
  );

  app.use(express.json({ limit: '150kb' }));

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
    if (rawQuery.length < 2 || rawQuery.length > 140) {
      res.status(400).json({
        error: 'Indique uma localização válida em Angola (2 a 140 caracteres).',
      });
      return;
    }

    const sanitizedQuery = rawQuery.replace(/[^\p{L}\p{N}\s,.-]/gu, '');
    if (sanitizedQuery.length < 2) {
      res.status(400).json({ error: 'Formato de localização inválido.' });
      return;
    }

    try {
      const [origin, dest] = await Promise.all([
        resolveHqCoordinates(),
        geocodeAngolaLocation(sanitizedQuery),
      ]);

      if (!dest) {
        res.status(404).json({
          error: `Não encontrámos "${sanitizedQuery}" no mapa de Angola. Inclua o município ou província (ex.: Lubango, Huíla).`,
        });
        return;
      }

      if (!origin) {
        res.status(503).json({
          error: 'Não foi possível obter a referência de rota no momento.',
        });
        return;
      }

      let distanceKm = 0;
      let durationMin = 0;
      let routeMethod = 'OSRM Rota Rodoviária';

      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${dest.lon},${dest.lat}?overview=false`;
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
        // Fallback to geodesic distance
      }

      if (distanceKm === 0) {
        const straightKm = haversineKm(origin.lat, origin.lon, dest.lat, dest.lon);
        distanceKm = Math.max(1, Math.round(straightKm * 1.25 * 10) / 10);
        durationMin = Math.max(10, Math.round((distanceKm / 45) * 60));
        routeMethod = 'Distância Geográfica Estimada';
      }

      let logisticsFeeAoa = 35000;
      if (distanceKm > 15 && distanceKm <= 60) {
        logisticsFeeAoa = 35000 + Math.round((distanceKm - 15) * 2000);
      } else if (distanceKm > 60) {
        logisticsFeeAoa = 125000 + Math.round((distanceKm - 60) * 2400);
      }
      logisticsFeeAoa = Math.round(logisticsFeeAoa / 500) * 500;

      res.json({
        resolvedAddress: dest.displayName,
        lat: dest.lat,
        lon: dest.lon,
        distanceKm,
        durationMin,
        routeMethod,
        logisticsFeeAoa,
        originLabel: origin.label,
        source: 'OpenStreetMap Nominatim + OSRM',
      });
    } catch {
      res.status(503).json({
        error: 'Serviço de geolocalização indisponível no momento.',
      });
    }
  });

  // 3. Server-Verified Quote Submission
  app.post('/api/quotes/submit', async (req: Request, res: Response) => {
    if (isRateLimited(req)) {
      res.status(429).json({
        error: 'Muitos pedidos seguidos. Aguarde alguns minutos antes de tentar novamente.',
      });
      return;
    }

    const body = req.body ?? {};
    const customer = body.customer ?? {};
    if (typeof customer.honeypot === 'string' && customer.honeypot.trim().length > 0) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }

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

    const attachmentRaw = body.attachmentMeta;
    const attachmentName =
      attachmentRaw && typeof attachmentRaw.name === 'string'
        ? attachmentRaw.name.trim().slice(0, 160)
        : null;
    const attachmentType =
      attachmentRaw && typeof attachmentRaw.type === 'string'
        ? attachmentRaw.type.trim().slice(0, 80)
        : null;
    const attachmentSizeKb =
      attachmentRaw &&
      typeof attachmentRaw.sizeKb === 'number' &&
      Number.isFinite(attachmentRaw.sizeKb) &&
      attachmentRaw.sizeKb >= 0 &&
      attachmentRaw.sizeKb <= 10240
        ? Math.round(attachmentRaw.sizeKb)
        : null;

    const fullName = typeof customer.fullName === 'string' ? customer.fullName.trim() : '';
    const email = typeof customer.email === 'string' ? customer.email.trim() : '';
    const phone = typeof customer.phone === 'string' ? customer.phone.trim() : '';
    const city = typeof customer.city === 'string' ? customer.city.trim() : '';
    const projectType = VALID_SERVICE_NAMES.has(String(customer.projectType))
      ? String(customer.projectType)
      : 'Construção civil e obras públicas';
    const desiredTimeline =
      typeof customer.desiredTimeline === 'string' &&
      ['Imediato (15–30 dias)', '1–3 meses', 'Flexível'].includes(customer.desiredTimeline)
        ? customer.desiredTimeline
        : '1–3 meses';
    const installationRegion =
      typeof customer.installationRegion === 'string' && customer.installationRegion.trim().length >= 3
        ? customer.installationRegion.trim().slice(0, 100)
        : 'Província da Huíla (Sede Palanca Nova)';
    const notes = typeof customer.notes === 'string' ? customer.notes.trim().slice(0, 2000) : '';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const digits = phone.replace(/\D/g, '');

    if (fullName.length < 3 || !emailRegex.test(email) || digits.length < 9 || city.length < 2) {
      res.status(400).json({
        error: 'Dados do cliente inválidos. Verifique nome, e-mail, telefone e localização.',
      });
      return;
    }

    if (rawItems.length === 0 && notes.length < 10) {
      res.status(400).json({
        error: 'Descreva com mais detalhe o serviço pretendido (mínimo 10 caracteres).',
      });
      return;
    }

    const livePrices = await fetchLiveServicePrices();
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
      const catId = String(raw?.catalogId || '');
      const catalogItem = SERVER_CATALOG[catId];
      if (!catalogItem) continue;
      const basePrice = livePrices[catId] ?? catalogItem.basePrice;
      const qtyRaw = Number(raw?.quantity);
      const quantity = Number.isInteger(qtyRaw) && qtyRaw >= 1 && qtyRaw <= 500 ? qtyRaw : 1;
      verifiedItems.push({
        lineId: `${catalogItem.id}__ref`,
        catalogId: catalogItem.id,
        name: catalogItem.name,
        category: catalogItem.category,
        specId: 'padrao-base',
        specName: 'Referência Técnica OHY ANGOLA',
        dimensions: String(raw?.dimensions || 'Sob especificação').slice(0, 80),
        unitPrice: basePrice,
        quantity,
        leadTimeWeeks: catalogItem.leadTimeWeeks,
      });
    }

    const subtotal = verifiedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const logisticsFee = verifiedItems.length > 0 ? customLogisticsFee ?? 0 : 0;

    const isPureRealEstate = projectType === 'Compra e venda de terrenos e imóveis';
    const ivaRate = isPureRealEstate ? 0 : 0.14;
    const ivaAmount = verifiedItems.length > 0 ? Math.round((subtotal + logisticsFee) * ivaRate) : 0;
    const totalEstimated = subtotal + logisticsFee + ivaAmount;
    const maxLeadTimeWeeks =
      verifiedItems.length > 0
        ? Math.max(...verifiedItems.map((i) => i.leadTimeWeeks))
        : 2;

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
      attachmentName,
      attachmentType,
      attachmentSizeKb,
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
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          signal: AbortSignal.timeout(5000),
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: ['ohyangola2015@gmail.com', email],
            subject: `Pedido de Orçamento #${referenceId} — OHY ANGOLA, LDA.`,
            text: `Referência: #${referenceId}\nCliente: ${fullName}\nTelefone: ${phone}\nE-mail: ${email}\nServiço: ${projectType}\nLocalização: ${city}\nPrazo: ${desiredTimeline}\n${
              attachmentName ? `Anexo indicado: ${attachmentName} (${attachmentSizeKb ?? 0} KB)\n` : ''
            }\nDescrição:\n${notes}`,
          }),
        });
        emailSent = mailRes.ok;
      } catch {
        emailSent = false;
      }
    }

    const waLines = [
      `*PEDIDO DE ORÇAMENTO #${referenceId} — OHY ANGOLA, LDA.*`,
      `NIF: 5171169195 | Validade ref.: ${validUntil}`,
      `Cliente: ${fullName}`,
      `Tel: ${phone} | E-mail: ${email}`,
      `Serviço: ${projectType}`,
      `Localização do projecto: ${city}`,
      `Prazo pretendido: ${desiredTimeline}`,
    ];
    if (verifiedItems.length > 0) {
      waLines.push(`Valor de referência estimado: ${formatKwanzaServer(totalEstimated)}`);
    }
    if (attachmentName) {
      waLines.push(`Documento/Foto indicado: ${attachmentName}`);
    }
    if (notes) {
      waLines.push('', `Descrição: ${notes}`);
    }

    const whatsappUrl = `https://wa.me/244922555353?text=${encodeURIComponent(waLines.join('\n'))}`;

    res.status(201).json({
      receipt,
      whatsappUrl,
      dispatchStatus: { webhookSent, emailSent },
    });
  });

  // 4. Direct Contact Message Submission
  app.post('/api/contact/submit', async (req: Request, res: Response) => {
    if (isRateLimited(req)) {
      res.status(429).json({
        error: 'Muitos envios seguidos. Por favor aguarde alguns minutos.',
      });
      return;
    }

    const body = req.body ?? {};
    if (typeof body.honeypot === 'string' && body.honeypot.trim().length > 0) {
      res.status(400).json({ error: 'Submissão inválida.' });
      return;
    }

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const digits = phone.replace(/\D/g, '');
    if (
      fullName.length < 3 ||
      digits.length < 9 ||
      !emailRegex.test(email) ||
      subject.length < 3 ||
      message.length < 10
    ) {
      res.status(400).json({
        error: 'Preencha corretamente nome, telefone, e-mail, assunto e mensagem.',
      });
      return;
    }

    let webhookSent = false;
    let emailSent = false;

    const webhookUrl = process.env.QUOTE_WEBHOOK_URL?.trim();
    if (webhookUrl && isSafeWebhookUrl(webhookUrl)) {
      try {
        const whRes = await fetch(webhookUrl, {
          method: 'POST',
          signal: AbortSignal.timeout(5000),
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'ohy_contact_submitted',
            contact: { fullName, phone, email, subject, message },
          }),
        });
        webhookSent = whRes.ok;
      } catch {
        webhookSent = false;
      }
    }

    const resendKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail = process.env.QUOTE_FROM_EMAIL?.trim() || 'contacto@ohyangola.ao';
    if (resendKey) {
      try {
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          signal: AbortSignal.timeout(5000),
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: ['ohyangola2015@gmail.com'],
            reply_to: email,
            subject: `[Contacto Website] ${subject} — ${fullName}`,
            text: `Nome: ${fullName}\nTelefone: ${phone}\nE-mail: ${email}\nAssunto: ${subject}\n\nMensagem:\n${message}`,
          }),
        });
        emailSent = mailRes.ok;
      } catch {
        emailSent = false;
      }
    }

    const waText = `*CONTACTO WEBSITE — OHY ANGOLA, LDA.*\nNome: ${fullName}\nTel: ${phone} | E-mail: ${email}\nAssunto: ${subject}\n\nMensagem:\n${message}`;
    const whatsappUrl = `https://wa.me/244922555353?text=${encodeURIComponent(waText)}`;

    res.status(201).json({
      ok: true,
      whatsappUrl,
      dispatchStatus: { webhookSent, emailSent },
    });
  });

  if (!IS_PROD) {
    const disableHmr =
      process.env.DISABLE_HMR === 'true' || Boolean(process.env.K_SERVICE);
    let vitePromise: ReturnType<typeof import('vite')['createServer']> | null = null;
    const getVite = () => {
      if (!vitePromise) {
        vitePromise = import('vite').then(({ createServer: createViteServer }) =>
          createViteServer({
            server: {
              middlewareMode: true,
              allowedHosts: true,
              hmr: !disableHmr,
              watch: disableHmr ? null : {},
            },
            appType: 'spa',
          })
        );
        vitePromise.catch((err) => {
          console.error('Failed to initialize Vite dev middleware:', err);
        });
      }
      return vitePromise;
    };

    app.use(async (req: Request, res: Response, next) => {
      try {
        const vite = await getVite();
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`OHY ANGOLA server running on http://0.0.0.0:${PORT}`);
      void getVite();
    });
    const shutdown = () => {
      server.close(() => process.exit(0));
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`OHY ANGOLA server running on http://0.0.0.0:${PORT}`);
    });
    const shutdown = () => {
      server.close(() => process.exit(0));
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
