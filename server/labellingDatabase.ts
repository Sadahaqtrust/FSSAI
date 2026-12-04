import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { SEED_LABELLING_RECORDS } from '../src/data/labellingTimeline.ts';
import type {
  LabellingInstrumentType,
  LabellingRecord,
  LegalStatus,
} from '../src/types/labelling.ts';

const ALLOWED_INSTRUMENT_TYPES: ReadonlySet<LabellingInstrumentType> = new Set([
  'Gazetted Regulation (Original)',
  'Gazetted Amendment',
  'Non-Gazetted Direction / Advisory',
  'Non-Gazetted E-Commerce Guideline',
  'Withdrawn / Superseded Advisory',
]);

const ALLOWED_LEGAL_STATUSES: ReadonlySet<LegalStatus> = new Set([
  'Active',
  'Upcoming Enforcement',
  'Superseded',
  'Withdrawn',
]);

let cachedAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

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

function escapeCsvCell(raw: string): string {
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    return typeof parsed === 'object' && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}

export function createLabellingDatabase(options: { dataDir: string }) {
  const router = express.Router();
  const labellingPath = path.resolve(options.dataDir, 'labelling-store.json');

  function ensureStore(): void {
    if (!labellingPath.startsWith(options.dataDir + path.sep)) {
      throw new Error('Invalid labelling store path');
    }
    if (!fs.existsSync(options.dataDir)) {
      fs.mkdirSync(options.dataDir, { recursive: true });
    }
    if (!fs.existsSync(labellingPath)) {
      fs.writeFileSync(
        labellingPath,
        JSON.stringify(SEED_LABELLING_RECORDS, null, 2),
        'utf8'
      );
    }
  }

  function readLabelling(): LabellingRecord[] {
    ensureStore();
    try {
      const raw = fs.readFileSync(labellingPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as LabellingRecord[];
      }
    } catch {
      // Re-seed if store file is malformed
    }
    fs.writeFileSync(
      labellingPath,
      JSON.stringify(SEED_LABELLING_RECORDS, null, 2),
      'utf8'
    );
    return [...SEED_LABELLING_RECORDS];
  }

  function writeLabelling(records: LabellingRecord[]): void {
    ensureStore();
    fs.writeFileSync(labellingPath, JSON.stringify(records, null, 2), 'utf8');
  }

  function nextVersionCode(records: LabellingRecord[], isGazetted: boolean): string {
    const prefix = isGazetted ? 'LBL-CUSTOM' : 'ECOM-NG';
    let maxSeq = records.filter((r) => r.versionCode.startsWith(prefix)).length;
    for (const r of records) {
      if (r.versionCode.startsWith(prefix)) {
        const match = r.versionCode.match(/(\d+)$/);
        if (match) {
          const n = Number.parseInt(match[1], 10);
          if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
        }
      }
    }
    return `${prefix}-${String(maxSeq + 1).padStart(3, '0')}`;
  }

  function computeStats(records: LabellingRecord[]) {
    return {
      total: records.length,
      gazetted: records.filter((r) => r.isGazetted).length,
      nonGazetted: records.filter((r) => !r.isGazetted).length,
      ecommerceCount: records.filter((r) => r.appliesToEcommerce).length,
      activeCount: records.filter((r) => r.legalStatus === 'Active').length,
      upcomingCount: records.filter((r) => r.legalStatus === 'Upcoming Enforcement').length,
    };
  }

  // 1. List all FSSAI Food Labelling regulations & Non-Gazetted E-Commerce guidelines
  router.get('/labelling', (_req, res) => {
    try {
      const records = readLabelling();
      res.json({
        records,
        stats: computeStats(records),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to load FSSAI food labelling regulations archive.';
      res.status(500).json({ error: msg });
    }
  });

  // 2. Public JSON Feed of FSSAI Labelling Chronology & Non-Gazetted E-Commerce Guidelines
  router.get('/labelling.json', (_req, res) => {
    const records = readLabelling();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      publisher: 'foodsafety.sadahaq.org',
      title:
        'FSSAI Food Labelling Regulations (2011–2026) & Non-Gazetted E-Commerce Marketplace Guidelines',
      legalScope:
        'FSS (Packaging & Labelling) Reg. 2011 -> FSS (Labelling & Display) Reg. 2020 & Amendments (2021–2026) + Non-Gazetted Sec. 16(5) E-Commerce Directives & Advisories',
      updatedAt: new Date().toISOString(),
      stats: computeStats(records),
      records,
    });
  });

  // 3. Formula-Injection-Safe CSV Export
  router.get('/labelling.csv', (_req, res) => {
    const records = readLabelling();
    const headers = [
      'Version Code',
      'Instrument Type',
      'Gazetted Notification',
      'E-Commerce Applicable',
      'Title',
      'Official Reference',
      'Issued Date',
      'Effective Date',
      'Legal Status',
      'Summary (English)',
      'Summary (Hindi)',
      'Key Mandates',
      'E-Commerce Impact',
      'Legal Enforceability Note',
      'Source URL',
    ];

    const rows = records.map((r) =>
      [
        r.versionCode,
        r.instrumentType,
        r.isGazetted ? 'Yes (Gazette of India)' : 'No (Non-Gazetted)',
        r.appliesToEcommerce ? 'Yes' : 'No',
        r.title,
        r.officialRef,
        r.issuedDate,
        r.effectiveDate,
        r.legalStatus,
        r.summaryEn,
        r.summaryHi,
        r.keyMandates.join(' ; '),
        r.ecommerceImpact ?? '',
        r.legalEnforceabilityNote,
        r.sourceUrl,
      ]
        .map((cell) => escapeCsvCell(String(cell ?? '')))
        .join(',')
    );

    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="fssai-labelling-ecommerce-archive-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`
    );
    res.send(csv);
  });

  // 4. Editorial manual entry for a newly issued FSSAI Labelling Amendment or Non-Gazetted Circular
  router.post('/labelling', (req, res) => {
    try {
      const body = req.body ?? {};
      const title = sanitizeText(body.title, 220);
      const officialRef = sanitizeText(body.officialRef, 180);
      const summaryEn = sanitizeText(body.summaryEn, 800);
      const summaryHi =
        sanitizeText(body.summaryHi, 800) ||
        'FSSAI द्वारा जारी खाद्य लेबलिंग या ई-कॉमर्स मार्केटप्लेस अनुपालन निर्देश।';
      const sourceUrlRaw =
        sanitizeText(body.sourceUrl, 500) ||
        'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php';

      if (!title || title.length < 6) {
        res
          .status(400)
          .json({ error: 'Regulation or circular title must be at least 6 characters.' });
        return;
      }
      if (!officialRef) {
        res.status(400).json({ error: 'Official Gazette / File / Advisory reference is required.' });
        return;
      }
      if (!summaryEn || summaryEn.length < 15) {
        res
          .status(400)
          .json({ error: 'Please enter a concise summary (at least 15 characters).' });
        return;
      }
      if (!isSafeHttpUrl(sourceUrlRaw)) {
        res.status(400).json({ error: 'Official source URL must begin with http:// or https://.' });
        return;
      }

      const instrumentType: LabellingInstrumentType = ALLOWED_INSTRUMENT_TYPES.has(
        body.instrumentType
      )
        ? body.instrumentType
        : 'Non-Gazetted E-Commerce Guideline';

      const isGazetted =
        typeof body.isGazetted === 'boolean'
          ? body.isGazetted
          : instrumentType === 'Gazetted Regulation (Original)' ||
            instrumentType === 'Gazetted Amendment';

      const legalStatus: LegalStatus = ALLOWED_LEGAL_STATUSES.has(body.legalStatus)
        ? body.legalStatus
        : 'Active';

      const appliesToEcommerce =
        typeof body.appliesToEcommerce === 'boolean'
          ? body.appliesToEcommerce
          : !isGazetted || instrumentType === 'Non-Gazetted E-Commerce Guideline';

      const issuedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.issuedDate ?? ''))
        ? String(body.issuedDate)
        : new Date().toISOString().slice(0, 10);

      const effectiveDate = sanitizeText(body.effectiveDate, 80) || issuedDate;

      const mandatesRaw = Array.isArray(body.keyMandates)
        ? body.keyMandates
        : typeof body.keyMandates === 'string'
        ? body.keyMandates.split('\n')
        : [];
      const keyMandates = mandatesRaw
        .map((m: unknown) => sanitizeText(m, 280))
        .filter((m: string) => m.length > 0)
        .slice(0, 8);

      const existing = readLabelling();
      const newRecord: LabellingRecord = {
        id: `lbl-${crypto.randomBytes(6).toString('hex')}`,
        versionCode:
          sanitizeText(body.versionCode, 32) || nextVersionCode(existing, isGazetted),
        instrumentType,
        isGazetted,
        appliesToEcommerce,
        title,
        officialRef,
        issuedDate,
        effectiveDate,
        legalStatus,
        summaryEn,
        summaryHi,
        keyMandates: keyMandates.length > 0 ? keyMandates : [summaryEn],
        ecommerceImpact: sanitizeText(body.ecommerceImpact, 400) || undefined,
        legalEnforceabilityNote:
          sanitizeText(body.legalEnforceabilityNote, 450) ||
          (isGazetted
            ? 'Notified in the Official Gazette of India under Section 92 of FSSA 2006; legally binding upon enforcement date.'
            : 'Issued without Official Gazette notification (Section 16(5) operational direction / executive advisory); enforced via licensing & inspection powers unless stayed or withdrawn.'),
        sourcePortal: new URL(sourceUrlRaw).hostname.replace(/^www\./, ''),
        sourceUrl: sourceUrlRaw,
        discoveredVia: 'Editorial Entry',
        updatedAt: new Date().toISOString(),
      };

      const nextList = [newRecord, ...existing];
      writeLabelling(nextList);

      res.status(201).json({
        record: newRecord,
        stats: computeStats(nextList),
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to save labelling circular record.';
      res.status(500).json({ error: msg });
    }
  });

  // 5. Live Gemini Google Search Sync for Latest FSSAI Labelling Amendments & Non-Gazetted E-Commerce Advisories
  router.post('/labelling/sync', async (req, res) => {
    try {
      const scope =
        sanitizeText(req.body?.scope, 90) || 'Both Gazetted & Non-Gazetted';
      const topic = sanitizeText(req.body?.topic, 160);

      const ai = getAiClient();
      const prompt = [
        `Search official FSSAI India sources (fssai.gov.in, Gazette of India egazette.gov.in, PIB pib.gov.in) and credible Indian regulatory reporting for genuine, verified FSSAI Food Labelling Regulations, Amendments (2011 through 2026), and Non-Gazetted FSSAI directions/advisories/guidelines issued for E-Commerce & Quick-Commerce Food Business Operators.`,
        `Target focus: ${scope}.`,
        topic ? `Specific keyword or regulation focus: ${topic}.` : '',
        `Clearly distinguish whether each item was formally published in the Gazette of India (isGazetted: true, Section 92 FSSA) OR issued without Gazette notification as an executive order/advisory/Section 16(5) direction (isGazetted: false).`,
        `Write original, concise plain-language summaries in BOTH English and natural Devanagari Hindi (do not copy statutory text verbatim).`,
        `Return ONLY a valid JSON object matching this exact schema:`,
        `{`,
        `  "summary": "1-2 sentence factual summary of the verified FSSAI labelling amendments or non-gazetted e-commerce circulars located.",`,
        `  "records": [`,
        `    {`,
        `      "title": "Exact official regulation amendment or circular title",`,
        `      "instrumentType": "One of: Gazetted Regulation (Original) | Gazetted Amendment | Non-Gazetted Direction / Advisory | Non-Gazetted E-Commerce Guideline | Withdrawn / Superseded Advisory",`,
        `      "isGazetted": true,`,
        `      "appliesToEcommerce": true,`,
        `      "officialRef": "Exact Gazette G.S.R. / F.No. / File Ref / Press Release date",`,
        `      "issuedDate": "YYYY-MM-DD",`,
        `      "effectiveDate": "Enforcement date or Immediate",`,
        `      "legalStatus": "One of: Active | Upcoming Enforcement | Superseded | Withdrawn",`,
        `      "summaryEn": "2-3 concise sentences in plain English",`,
        `      "summaryHi": "2-3 concise sentences in simple Devanagari Hindi",`,
        `      "keyMandates": ["Key rule or obligation 1", "Key rule 2", "Key rule 3"],`,
        `      "ecommerceImpact": "How this specifically impacts Amazon/Flipkart/Blinkit/Zepto/Swiggy/Zomato/BigBasket or D2C listings",`,
        `      "legalEnforceabilityNote": "1-2 sentences explaining Gazette vs non-gazetted legal standing",`,
        `      "sourceUrl": "Verified https:// URL (prefer fssai.gov.in, egazette.gov.in, or pib.gov.in)"`,
        `    }`,
        `  ]`,
        `}`,
        `Return 2 to 4 genuinely verified items discovered via Google Search. Do not invent fake circulars or fake URLs.`,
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

      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const groundingSources: Array<{ title: string; url: string }> = [];
      const seenUris = new Set<string>();
      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        if (isSafeHttpUrl(uri) && !seenUris.has(uri)) {
          seenUris.add(uri);
          groundingSources.push({
            title: sanitizeText(chunk?.web?.title, 150) || new URL(uri).hostname,
            url: uri,
          });
        }
      }

      const parsed = extractJsonObject(response.text ?? '');
      const rawRecords = Array.isArray(parsed?.records)
        ? (parsed.records as Array<Record<string, unknown>>)
        : [];

      const existing = readLabelling();
      const existingKeys = new Set(
        existing.map((r) => r.title.toLowerCase().replace(/[^a-z0-9]/g, ''))
      );

      const added: LabellingRecord[] = [];
      let skippedDuplicates = 0;

      for (const item of rawRecords) {
        const title = sanitizeText(item.title, 220);
        if (!title || title.length < 8) continue;

        const norm = title.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (existingKeys.has(norm)) {
          skippedDuplicates += 1;
          continue;
        }
        existingKeys.add(norm);

        const instrumentType: LabellingInstrumentType = ALLOWED_INSTRUMENT_TYPES.has(
          item.instrumentType as LabellingInstrumentType
        )
          ? (item.instrumentType as LabellingInstrumentType)
          : item.isGazetted
          ? 'Gazetted Amendment'
          : 'Non-Gazetted E-Commerce Guideline';

        const isGazetted =
          typeof item.isGazetted === 'boolean'
            ? item.isGazetted
            : instrumentType === 'Gazetted Regulation (Original)' ||
              instrumentType === 'Gazetted Amendment';

        const legalStatus: LegalStatus = ALLOWED_LEGAL_STATUSES.has(
          item.legalStatus as LegalStatus
        )
          ? (item.legalStatus as LegalStatus)
          : 'Active';

        const candidateUrl = sanitizeText(item.sourceUrl, 500);
        const validUrl = isSafeHttpUrl(candidateUrl)
          ? candidateUrl
          : groundingSources[0]?.url ||
            'https://www.fssai.gov.in/cms/food-safety-and-standards-regulations.php';

        const keyMandates = Array.isArray(item.keyMandates)
          ? item.keyMandates
              .map((m) => sanitizeText(m, 280))
              .filter(Boolean)
              .slice(0, 6)
          : [];

        const issuedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(item.issuedDate ?? ''))
          ? String(item.issuedDate)
          : new Date().toISOString().slice(0, 10);

        const summaryEn =
          sanitizeText(item.summaryEn, 700) ||
          'Verified FSSAI food labelling regulation or e-commerce compliance advisory.';

        added.push({
          id: `lbl-sync-${crypto.randomBytes(5).toString('hex')}`,
          versionCode: nextVersionCode([...added, ...existing], isGazetted),
          instrumentType,
          isGazetted,
          appliesToEcommerce:
            typeof item.appliesToEcommerce === 'boolean'
              ? item.appliesToEcommerce
              : !isGazetted,
          title,
          officialRef:
            sanitizeText(item.officialRef, 180) ||
            (isGazetted ? 'FSSAI Gazette Notification' : 'FSSAI Non-Gazetted Circular / Advisory'),
          issuedDate,
          effectiveDate: sanitizeText(item.effectiveDate, 80) || issuedDate,
          legalStatus,
          summaryEn,
          summaryHi:
            sanitizeText(item.summaryHi, 700) ||
            'FSSAI द्वारा जारी सत्यापित खाद्य लेबलिंग या ई-कॉमर्स मार्केटप्लेस अनुपालन निर्देश।',
          keyMandates: keyMandates.length > 0 ? keyMandates : [summaryEn],
          ecommerceImpact: sanitizeText(item.ecommerceImpact, 400) || undefined,
          legalEnforceabilityNote:
            sanitizeText(item.legalEnforceabilityNote, 450) ||
            (isGazetted
              ? 'Notified in the Gazette of India under Section 92 of FSSA 2006.'
              : 'Non-gazetted executive advisory / Section 16(5) operational direction issued without Gazette publication.'),
          sourcePortal: new URL(validUrl).hostname.replace(/^www\./, ''),
          sourceUrl: validUrl,
          discoveredVia: 'Live FSSAI Sync',
          updatedAt: new Date().toISOString(),
        });
      }

      const nextList = added.length > 0 ? [...added, ...existing] : existing;
      if (added.length > 0) {
        writeLabelling(nextList);
      }

      res.json({
        added,
        skippedDuplicates,
        summary:
          sanitizeText(parsed?.summary, 420) ||
          (added.length > 0
            ? `Synced ${added.length} newly verified FSSAI labelling / e-commerce circular records.`
            : 'Archive is already up to date with matching FSSAI labelling and e-commerce circulars.'),
        groundingSources,
        stats: computeStats(nextList),
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Live FSSAI labelling regulation sync failed.';
      const status =
        msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')
          ? 403
          : msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: msg });
    }
  });

  return { router, readLabelling };
}
