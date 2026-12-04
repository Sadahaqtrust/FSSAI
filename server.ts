import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { SEED_ADS } from './src/data/seedAds.ts';
import { createFssaAgentRouter } from './server/fssaAgent.ts';
import { createLabsDatabase } from './server/labsDatabase.ts';
import { createLabellingDatabase } from './server/labellingDatabase.ts';
import type {
  AdCategory,
  AuthorityScope,
  CampaignMedium,
  FoodSafetyAd,
  GroundingSource,
  PublishStatus,
} from './src/types/ad.ts';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'ads-store.json');

const ALLOWED_CATEGORIES: ReadonlySet<AdCategory> = new Set([
  'Consumer Awareness Campaign',
  'Public Notice & Advisory',
  'Advertising & Claims Directive',
  'Adulteration & Recall Alert',
  'Licensing & FBO Compliance',
]);

const ALLOWED_MEDIUMS: ReadonlySet<CampaignMedium> = new Set([
  'Print & Gazette',
  'Television & Radio',
  'Digital & Social Media',
  'Outdoor & Transit',
  'Official Portal Notice',
]);

const ALLOWED_STATUSES: ReadonlySet<PublishStatus> = new Set([
  'Published',
  'In Review',
  'Archived',
]);

function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.trim().length === 0 || raw.length > 1000) {
    return false;
  }
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function ensureStoreFile(): void {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path configuration');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(SEED_ADS, null, 2), 'utf8');
  }
}

function readAds(): FoodSafetyAd[] {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as FoodSafetyAd[];
    }
  } catch {
    // Re-seed if store file is malformed
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(SEED_ADS, null, 2), 'utf8');
  return [...SEED_ADS];
}

function writeAds(ads: FoodSafetyAd[]): void {
  ensureStoreFile();
  fs.writeFileSync(STORE_PATH, JSON.stringify(ads, null, 2), 'utf8');
}

function nextAccessionNo(ads: FoodSafetyAd[]): string {
  const year = new Date().getFullYear();
  let maxSeq = ads.length;
  for (const ad of ads) {
    const match = ad.accessionNo.match(/(\d+)$/);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `SH-FSSA-${year}-${String(maxSeq + 1).padStart(3, '0')}`;
}

function computeStats(ads: FoodSafetyAd[]) {
  const published = ads.filter((a) => a.status === 'Published').length;
  const inReview = ads.filter((a) => a.status === 'In Review').length;
  const centralCount = ads.filter((a) => a.authorityScope === 'Central (FSSAI)').length;
  const stateCount = ads.filter((a) => a.authorityScope === 'State FDA').length;
  const stateSet = new Set(
    ads
      .filter((a) => a.stateOrUT !== 'All India (Central)')
      .map((a) => a.stateOrUT)
  );
  return {
    total: ads.length,
    published,
    inReview,
    centralCount,
    stateCount,
    statesCovered: stateSet.size,
  };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractJsonBlock(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBracket = candidate.indexOf('{');
  const firstArray = candidate.indexOf('[');
  let start = -1;
  if (firstBracket !== -1 && (firstArray === -1 || firstBracket < firstArray)) {
    start = firstBracket;
  } else if (firstArray !== -1) {
    start = firstArray;
  }
  if (start === -1) return null;
  const end = candidate.lastIndexOf(candidate[start] === '[' ? ']' : '}');
  if (end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function createApp() {
  const app = express();
  const smallJson = express.json({ limit: '1mb' });
  app.use((req, res, next) => {
    if (req.path === '/api/agent/transcribe') {
      next();
      return;
    }
    smallJson(req, res, next);
  });

  // Mount All-India Food Testing Labs Database (FSSAI Approved & Non-Approved)
  const labsDb = createLabsDatabase({ dataDir: DATA_DIR });
  app.use('/api', labsDb.router);

  // Mount FSSAI Food Labelling (2011–2026) & Non-Gazetted E-Commerce Guidelines Archive
  const labellingDb = createLabellingDatabase({ dataDir: DATA_DIR });
  app.use('/api', labellingDb.router);

  // Mount FSSA Bare Acts, Rules & Haryana Bilingual Voice/Text AI Agent routes
  app.use(
    '/api',
    createFssaAgentRouter({
      dataDir: DATA_DIR,
      readAds,
      readLabs: labsDb.readLabs,
      readLabelling: labellingDb.readLabelling,
    })
  );

  // 1. List aggregated advertisements with optional filtering
  app.get('/api/ads', (req, res) => {
    try {
      const allAds = readAds();
      const scope = sanitizeText(req.query.scope, 40);
      const state = sanitizeText(req.query.state, 60);
      const category = sanitizeText(req.query.category, 60);
      const status = sanitizeText(req.query.status, 30);
      const q = sanitizeText(req.query.q, 120).toLowerCase();

      const filtered = allAds.filter((ad) => {
        if (scope && scope !== 'All' && ad.authorityScope !== scope) return false;
        if (state && state !== 'All' && ad.stateOrUT !== state) return false;
        if (category && category !== 'All' && ad.category !== category) return false;
        if (status && status !== 'All' && ad.status !== status) return false;
        if (q) {
          const hay = [
            ad.title,
            ad.campaignTagline ?? '',
            ad.authorityName,
            ad.stateOrUT,
            ad.category,
            ad.fssaReference,
            ad.summary,
            ad.accessionNo,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      res.json({
        ads: filtered,
        stats: computeStats(allAds),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load archive';
      res.status(500).json({ error: message });
    }
  });

  // 2. Submit a manually verified FSSAI / State FDA advertisement
  app.post('/api/ads', (req, res) => {
    try {
      const body = req.body ?? {};
      const title = sanitizeText(body.title, 200);
      const authorityName = sanitizeText(body.authorityName, 160);
      const stateOrUT = sanitizeText(body.stateOrUT, 80) || 'All India (Central)';
      const summary = sanitizeText(body.summary, 600);
      const fullText = sanitizeText(body.fullText, 3000) || summary;
      const fssaReference =
        sanitizeText(body.fssaReference, 240) ||
        'Food Safety and Standards Act, 2006 (Bill 2005)';
      const sourceUrlRaw = sanitizeText(body.sourceUrl, 500);

      if (!title || title.length < 6) {
        res.status(400).json({ error: 'Advertisement title must be at least 6 characters.' });
        return;
      }
      if (!authorityName) {
        res.status(400).json({ error: 'Issuing authority name is required.' });
        return;
      }
      if (!summary || summary.length < 15) {
        res.status(400).json({ error: 'Please provide a concise summary (at least 15 characters).' });
        return;
      }
      if (!isSafeHttpUrl(sourceUrlRaw)) {
        res.status(400).json({ error: 'A valid http:// or https:// official source URL is required.' });
        return;
      }

      const authorityScope: AuthorityScope =
        body.authorityScope === 'State FDA' || stateOrUT !== 'All India (Central)'
          ? 'State FDA'
          : 'Central (FSSAI)';

      const category: AdCategory = ALLOWED_CATEGORIES.has(body.category)
        ? body.category
        : 'Public Notice & Advisory';

      const medium: CampaignMedium = ALLOWED_MEDIUMS.has(body.medium)
        ? body.medium
        : 'Official Portal Notice';

      const status: PublishStatus = ALLOWED_STATUSES.has(body.status)
        ? body.status
        : 'Published';

      const directivesRaw = Array.isArray(body.keyDirectives)
        ? body.keyDirectives
        : typeof body.keyDirectives === 'string'
        ? body.keyDirectives.split('\n')
        : [];
      const keyDirectives = directivesRaw
        .map((d: unknown) => sanitizeText(d, 260))
        .filter((d: string) => d.length > 0)
        .slice(0, 8);

      const publishedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.publishedDate ?? ''))
        ? String(body.publishedDate)
        : new Date().toISOString().slice(0, 10);

      const sourcePortal = new URL(sourceUrlRaw).hostname.replace(/^www\./, '');

      const ads = readAds();
      const newAd: FoodSafetyAd = {
        id: `ad-${crypto.randomBytes(6).toString('hex')}`,
        accessionNo: nextAccessionNo(ads),
        title,
        campaignTagline: sanitizeText(body.campaignTagline, 180) || undefined,
        authorityName,
        authorityScope,
        stateOrUT,
        category,
        medium,
        fssaReference,
        publishedDate,
        effectivePeriod: sanitizeText(body.effectivePeriod, 120) || 'Active Statutory Notice',
        summary,
        fullText,
        keyDirectives: keyDirectives.length > 0 ? keyDirectives : [summary],
        targetAudience: sanitizeText(body.targetAudience, 160) || 'Consumers & Food Business Operators',
        sourcePortal,
        sourceUrl: sourceUrlRaw,
        status,
        featuredTier: 'standard',
        verifiedAt: new Date().toISOString(),
        discoveredVia: 'Editorial Submission',
      };

      ads.unshift(newAd);
      writeAds(ads);

      res.status(201).json({
        ad: newAd,
        stats: computeStats(ads),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save notice';
      res.status(500).json({ error: message });
    }
  });

  // 3. Update publishing status (Published / In Review / Archived)
  app.patch('/api/ads/:id', (req, res) => {
    try {
      const id = sanitizeText(req.params.id, 100);
      const status = req.body?.status as PublishStatus | undefined;

      if (!status || !ALLOWED_STATUSES.has(status)) {
        res.status(400).json({ error: 'Valid status (Published, In Review, Archived) is required.' });
        return;
      }

      const ads = readAds();
      const idx = ads.findIndex((a) => a.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Advertisement record not found.' });
        return;
      }

      ads[idx] = {
        ...ads[idx],
        status,
        verifiedAt: new Date().toISOString(),
      };
      writeAds(ads);

      res.json({
        ad: ads[idx],
        stats: computeStats(ads),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update status';
      res.status(500).json({ error: message });
    }
  });

  // 4. Delete a record
  app.delete('/api/ads/:id', (req, res) => {
    try {
      const id = sanitizeText(req.params.id, 100);
      const ads = readAds();
      const filtered = ads.filter((a) => a.id !== id);
      if (filtered.length === ads.length) {
        res.status(404).json({ error: 'Advertisement record not found.' });
        return;
      }
      writeAds(filtered);
      res.json({ deletedId: id, stats: computeStats(filtered) });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete record';
      res.status(500).json({ error: message });
    }
  });

  // 5. Live Gemini Google Search Grounding Sweep for FSSAI & State FDA Advertisements
  app.post('/api/aggregate', async (req, res) => {
    try {
      const jurisdiction = sanitizeText(req.body?.jurisdiction, 80) || 'All India (Central)';
      const categoryFocus = sanitizeText(req.body?.categoryFocus, 80) || 'All Advertisements & Notices';
      const keywords = sanitizeText(req.body?.keywords, 160);

      const ai = getGeminiClient();

      const targetAuthorityPrompt =
        jurisdiction === 'All India (Central)'
          ? 'Food Safety and Standards Authority of India (FSSAI India, fssai.gov.in, eatrightindia.gov.in, pib.gov.in)'
          : `State Food and Drug Administration / Food Safety Department of ${jurisdiction}, India (and related FSSAI notices applicable to ${jurisdiction})`;

      const prompt = [
        `Search the live web for genuine, verifiable official public advertisements, consumer awareness campaigns, statutory public notices, adulteration alerts, and regulatory advertising directives issued by ${targetAuthorityPrompt} under the Food Safety and Standards Act, 2006 (introduced as Bill 2005 / FSSA).`,
        categoryFocus !== 'All Advertisements & Notices'
          ? `Focus especially on: ${categoryFocus}.`
          : '',
        keywords ? `Additional topic keywords: ${keywords}.` : '',
        `Return ONLY a valid JSON object (no extra commentary before or after) matching this structure:`,
        `{`,
        `  "sweepSummary": "1-2 sentence factual summary of what official notices/advertisements were located.",`,
        `  "items": [`,
        `    {`,
        `      "title": "Exact official campaign or public notice headline",`,
        `      "campaignTagline": "Official slogan or short deck if present",`,
        `      "authorityName": "Exact central or state issuing authority name",`,
        `      "stateOrUT": "${jurisdiction}",`,
        `      "category": "One of: Consumer Awareness Campaign | Public Notice & Advisory | Advertising & Claims Directive | Adulteration & Recall Alert | Licensing & FBO Compliance",`,
        `      "medium": "One of: Print & Gazette | Television & Radio | Digital & Social Media | Outdoor & Transit | Official Portal Notice",`,
        `      "fssaReference": "Specific FSS Act section or FSS Regulation cited",`,
        `      "publishedDate": "YYYY-MM-DD (best verified date from source)",`,
        `      "effectivePeriod": "e.g. Ongoing Campaign or Specific Date/Season",`,
        `      "summary": "2-3 concise sentences summarizing the public advertisement or notice",`,
        `      "fullText": "Detailed 1-paragraph editorial summary of the official advertisement content and statutory context",`,
        `      "keyDirectives": ["Actionable takeaway 1", "Actionable takeaway 2", "Actionable takeaway 3"],`,
        `      "targetAudience": "Who the advertisement addresses",`,
        `      "sourceUrl": "Official https:// source URL (prefer .gov.in, fssai.gov.in, pib.gov.in, or credible news report)"`,
        `    }`,
        `  ]`,
        `}`,
        `Include 3 to 5 distinct, genuinely verified items found via Google Search. Do not invent fake notices or fake URLs.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const responseText = response.text ?? '';

      // Extract grounded web sources returned by Google Search tool
      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const groundingSources: GroundingSource[] = [];
      const seenUris = new Set<string>();
      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (isSafeHttpUrl(uri) && !seenUris.has(uri)) {
          seenUris.add(uri);
          groundingSources.push({
            title: sanitizeText(title, 160) || new URL(uri).hostname,
            url: uri,
          });
        }
      }

      const parsed = extractJsonBlock(responseText) as {
        sweepSummary?: string;
        items?: Array<Record<string, unknown>>;
      } | null;

      const rawItems = Array.isArray(parsed?.items) ? parsed.items : [];
      const existingAds = readAds();
      const existingTitles = new Set(
        existingAds.map((a) => a.title.toLowerCase().replace(/[^a-z0-9]/g, ''))
      );

      const added: FoodSafetyAd[] = [];
      let skippedDuplicates = 0;

      for (const raw of rawItems) {
        const title = sanitizeText(raw.title, 200);
        if (!title || title.length < 8) continue;

        const normKey = title.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (existingTitles.has(normKey)) {
          skippedDuplicates += 1;
          continue;
        }
        existingTitles.add(normKey);

        const fallbackUrl =
          groundingSources[0]?.url || 'https://www.fssai.gov.in/';
        const candidateUrl = sanitizeText(raw.sourceUrl, 500);
        const validUrl = isSafeHttpUrl(candidateUrl) ? candidateUrl : fallbackUrl;
        const sourcePortal = new URL(validUrl).hostname.replace(/^www\./, '');

        const stateOrUT = sanitizeText(raw.stateOrUT, 80) || jurisdiction;
        const authorityScope: AuthorityScope =
          stateOrUT === 'All India (Central)' ? 'Central (FSSAI)' : 'State FDA';

        const category: AdCategory = ALLOWED_CATEGORIES.has(raw.category as AdCategory)
          ? (raw.category as AdCategory)
          : 'Public Notice & Advisory';

        const medium: CampaignMedium = ALLOWED_MEDIUMS.has(raw.medium as CampaignMedium)
          ? (raw.medium as CampaignMedium)
          : 'Official Portal Notice';

        const directives = Array.isArray(raw.keyDirectives)
          ? raw.keyDirectives
              .map((d) => sanitizeText(d, 260))
              .filter((d) => d.length > 0)
              .slice(0, 6)
          : [];

        const publishedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.publishedDate ?? ''))
          ? String(raw.publishedDate)
          : new Date().toISOString().slice(0, 10);

        const summary =
          sanitizeText(raw.summary, 600) ||
          'Official food safety public notice aggregated from verified web sources.';

        const newAd: FoodSafetyAd = {
          id: `sweep-${crypto.randomBytes(6).toString('hex')}`,
          accessionNo: nextAccessionNo([...added, ...existingAds]),
          title,
          campaignTagline: sanitizeText(raw.campaignTagline, 180) || undefined,
          authorityName:
            sanitizeText(raw.authorityName, 160) ||
            (authorityScope === 'Central (FSSAI)'
              ? 'Food Safety and Standards Authority of India (FSSAI)'
              : `State Food & Drug Administration, ${stateOrUT}`),
          authorityScope,
          stateOrUT,
          category,
          medium,
          fssaReference:
            sanitizeText(raw.fssaReference, 240) ||
            'Food Safety and Standards Act, 2006 (Bill 2005)',
          publishedDate,
          effectivePeriod: sanitizeText(raw.effectivePeriod, 120) || 'Active Statutory Notice',
          summary,
          fullText: sanitizeText(raw.fullText, 3000) || summary,
          keyDirectives: directives.length > 0 ? directives : [summary],
          targetAudience:
            sanitizeText(raw.targetAudience, 160) || 'Consumers & Food Business Operators',
          sourcePortal,
          sourceUrl: validUrl,
          status: 'In Review',
          featuredTier: 'standard',
          verifiedAt: new Date().toISOString(),
          discoveredVia: 'Live Search Sweep',
          groundingSources: groundingSources.slice(0, 5),
        };

        added.push(newAd);
      }

      if (added.length > 0) {
        const updated = [...added, ...existingAds];
        writeAds(updated);
      }

      res.json({
        added,
        skippedDuplicates,
        groundingSources,
        sweepSummary:
          sanitizeText(parsed?.sweepSummary, 500) ||
          (added.length > 0
            ? `Aggregated ${added.length} verified food safety advertisements and notices for ${jurisdiction}.`
            : `Completed live web sweep for ${jurisdiction}. Review attached grounding sources or refine keywords.`),
        jurisdiction,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Live web aggregation sweep failed.';
      const status =
        msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')
          ? 403
          : msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({
        error: msg,
        hint:
          status === 403
            ? 'Please verify your GEMINI_API_KEY in Settings > Secrets.'
            : status === 429
            ? 'API quota reached. Please retry shortly or check your billing tier in Settings > Secrets.'
            : undefined,
      });
    }
  });

  // 6. Public JSON Syndication Feed for foodsafety.sadahaq.org
  app.get('/api/feed.json', (_req, res) => {
    const published = readAds().filter((a) => a.status === 'Published');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      publisher: 'foodsafety.sadahaq.org',
      title: 'FSSAI India & State FDA Official Advertisements Feed (FSSA 2005/2006)',
      updatedAt: new Date().toISOString(),
      count: published.length,
      items: published.map((ad) => ({
        id: ad.id,
        accessionNo: ad.accessionNo,
        title: ad.title,
        tagline: ad.campaignTagline ?? null,
        authority: ad.authorityName,
        scope: ad.authorityScope,
        stateOrUT: ad.stateOrUT,
        category: ad.category,
        medium: ad.medium,
        fssaReference: ad.fssaReference,
        publishedDate: ad.publishedDate,
        summary: ad.summary,
        keyDirectives: ad.keyDirectives,
        sourceUrl: ad.sourceUrl,
      })),
    });
  });

  // 7. Public RSS 2.0 XML Syndication Feed for foodsafety.sadahaq.org
  app.get('/api/feed.xml', (_req, res) => {
    const published = readAds().filter((a) => a.status === 'Published');
    const itemsXml = published
      .map(
        (ad) => `    <item>
      <guid isPermaLink="false">${escapeXml(ad.accessionNo)}</guid>
      <title>${escapeXml(ad.title)}</title>
      <link>${escapeXml(ad.sourceUrl)}</link>
      <pubDate>${new Date(ad.publishedDate).toUTCString()}</pubDate>
      <category>${escapeXml(ad.category)}</category>
      <author>${escapeXml(ad.authorityName)}</author>
      <description>${escapeXml(`${ad.stateOrUT} — ${ad.summary} (${ad.fssaReference})`)}</description>
    </item>`
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>foodsafety.sadahaq.org — FSSAI &amp; State FDA Advertisement Gazette</title>
    <link>https://foodsafety.sadahaq.org</link>
    <description>Aggregated official advertisements, awareness campaigns, and statutory notices issued by FSSAI India and State Food &amp; Drug Departments under FSSA (2005/2006).</description>
    <language>en-in</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.send(xml);
  });

  // Frontend serving (Vite middleware in dev, static dist in production)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`foodsafety.sadahaq.org server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
