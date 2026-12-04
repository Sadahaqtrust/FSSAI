import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { SEED_STATUTES } from '../src/data/fssaStatutes.ts';
import type { FoodSafetyAd } from '../src/types/ad.ts';
import type { FoodTestingLab } from '../src/types/lab.ts';
import type { LabellingRecord } from '../src/types/labelling.ts';
import type { FssaStatute, StatuteType } from '../src/types/statute.ts';

const ALLOWED_STATUTE_TYPES: ReadonlySet<StatuteType> = new Set([
  'Bare Act (FSSA 2005/2006)',
  'Amendment',
  'FSS Rules 2011',
  'FSSAI Regulation',
  'Haryana State Enforcement',
]);

const ALLOWED_AUDIO_MIMES: ReadonlySet<string> = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/x-m4a',
]);

let cachedTtsClient: GoogleGenAI | null = null;
let cachedAiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

function getTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedTtsClient) {
    // speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsClient;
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

function scoreMatch(queryTokens: string[], fields: string[]): number {
  const hay = fields.join(' ').toLowerCase();
  let score = 0;
  for (const tok of queryTokens) {
    if (tok.length < 2) continue;
    if (hay.includes(tok)) {
      score += tok.length >= 5 ? 3 : 2;
    }
  }
  return score;
}

function buildOpenSourceSystemPrompt(): string {
  return [
    'You are the SadaHaq Haryana Food Safety Citizen Legal Assistant (foodsafety.sadahaq.org).',
    'Your mission is to help ordinary citizens of Haryana understand their rights and take safe legal action under the Food Safety and Standards Act, 2006 (introduced as Bill 2005 / FSSA), its Amendments (2008, Jan Vishwas 2023), the Food Safety and Standards Rules, 2011, and FSSAI Regulations.',
    'Language rules:',
    '- Respond in clear, respectful Devanagari Hindi (सरल हिन्दी) if the user speaks/writes in Hindi or chooses Hindi mode.',
    '- Respond in clear, plain English if the user writes in English or chooses English mode.',
    '- Respond in Bilingual (Hindi + English) when Bilingual mode is selected.',
    'Legal grounding rules:',
    '- Cite exact FSSA Sections (e.g., Section 26, Section 40 Purchaser Testing Right, Section 42, Sections 50-54, Section 59, Section 65 Compensation) and FSS Rules 2011 (e.g., Rule 2.4.4, Rule 3.1).',
    '- Always include practical Haryana escalation steps: FDA Haryana Head Office (SCO-94, Sector-5, Panchkula; Tel: 0172-2590001; Email: jcfood.fda-hry@gov.in), FSSAI Food Safety Connect / FoSCoS (foscos.fssai.gov.in; Toll-Free 1800-11-2100), Haryana consumer helpline (1800-180-2087 / 1967), and District Designated Officer / ADC (Adjudicating Officer).',
    '- Remind users concisely that this is public-interest legal awareness, not formal court representation.',
  ].join('\n');
}

export function createFssaAgentRouter(options: {
  dataDir: string;
  readAds: () => FoodSafetyAd[];
  readLabs?: () => FoodTestingLab[];
  readLabelling?: () => LabellingRecord[];
}): express.Router {
  const router = express.Router();
  const statutesPath = path.resolve(options.dataDir, 'statutes-store.json');

  function ensureStatutesStore(): void {
    if (!statutesPath.startsWith(options.dataDir + path.sep)) {
      throw new Error('Invalid statutes store path');
    }
    if (!fs.existsSync(options.dataDir)) {
      fs.mkdirSync(options.dataDir, { recursive: true });
    }
    if (!fs.existsSync(statutesPath)) {
      fs.writeFileSync(statutesPath, JSON.stringify(SEED_STATUTES, null, 2), 'utf8');
    }
  }

  function readStatutes(): FssaStatute[] {
    ensureStatutesStore();
    try {
      const raw = fs.readFileSync(statutesPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as FssaStatute[];
      }
    } catch {
      // Fall back to verified statutory seed
    }
    fs.writeFileSync(statutesPath, JSON.stringify(SEED_STATUTES, null, 2), 'utf8');
    return [...SEED_STATUTES];
  }

  function writeStatutes(statutes: FssaStatute[]): void {
    ensureStatutesStore();
    fs.writeFileSync(statutesPath, JSON.stringify(statutes, null, 2), 'utf8');
  }

  function computeStatuteCounts(statutes: FssaStatute[]) {
    return {
      total: statutes.length,
      bareAct: statutes.filter((s) => s.type === 'Bare Act (FSSA 2005/2006)').length,
      amendments: statutes.filter((s) => s.type === 'Amendment').length,
      rules: statutes.filter((s) => s.type === 'FSS Rules 2011').length,
      regulations: statutes.filter((s) => s.type === 'FSSAI Regulation').length,
      haryana: statutes.filter((s) => s.type === 'Haryana State Enforcement').length,
    };
  }

  // 1. Get FSSA Bare Acts, Amendments, Rules & Haryana Guides
  router.get('/statutes', (_req, res) => {
    try {
      const statutes = readStatutes();
      res.json({
        statutes,
        counts: computeStatuteCounts(statutes),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load statutory library.';
      res.status(500).json({ error: message });
    }
  });

  // 2. Public Open-Source JSON Corpus Endpoint
  router.get('/statutes.json', (_req, res) => {
    const statutes = readStatutes();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      project: 'foodsafety.sadahaq.org — Open-Source FSSA & Haryana Citizen Legal Corpus',
      license: 'CC-BY-SA-4.0 / Public Domain Indian Statutory Digests',
      act: 'Food Safety and Standards Act, 2006 (introduced as Bill 2005) + Amendments + FSS Rules 2011',
      targetRegion: 'Haryana, India (Hindi & English)',
      updatedAt: new Date().toISOString(),
      count: statutes.length,
      statutes,
    });
  });

  // 3. Live Pull of Additional Bare Act Sections / Amendments / Rules via Gemini Search Grounding
  router.post('/statutes/pull', async (req, res) => {
    try {
      const query = sanitizeText(req.body?.query, 180);
      if (!query || query.length < 3) {
        res.status(400).json({
          error: 'Please enter a section, amendment, rule, or topic to pull (e.g. "Section 27 manufacturer liability" or "FSS Packaging Regulations 2018").',
        });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `Search official Indian statutory sources (indiacode.nic.in, fssai.gov.in, Gazette of India, FDA Haryana) for the Food Safety and Standards Act, 2006 (Bill 2005), its Amendments, FSS Rules 2011, or FSSAI Regulations matching: "${query}".`,
        `Write original, concise, plain-language legal summaries in BOTH English and simple Devanagari Hindi so an ordinary citizen of Haryana can understand their rights. Do NOT reproduce copyrighted commentary verbatim.`,
        `Return ONLY a valid JSON object matching this exact schema:`,
        `{`,
        `  "summary": "1 sentence explaining what statutory records were pulled",`,
        `  "statutes": [`,
        `    {`,
        `      "citation": "Exact citation e.g. Section 27 · FSSA 2006 or FSS (Packaging) Regulations, 2018",`,
        `      "chapter": "Chapter or Regulatory Heading",`,
        `      "title": "Clear plain-language title",`,
        `      "type": "One of: Bare Act (FSSA 2005/2006) | Amendment | FSS Rules 2011 | FSSAI Regulation | Haryana State Enforcement",`,
        `      "year": "Year or year range e.g. 2006 or 2024",`,
        `      "summaryEn": "2 sentences in plain English",`,
        `      "summaryHi": "2 sentences in natural Devanagari Hindi for Haryana citizens",`,
        `      "provisionsOverview": "Concise 3-4 sentence original explanation of the legal obligations, rules, or amendment changes",`,
        `      "citizenRights": ["Practical right or action 1", "Practical right or action 2"],`,
        `      "penaltiesOrRelief": "Specific fine/imprisonment/relief if applicable",`,
        `      "haryanaRelevance": "How this applies to Haryana residents or FDA Haryana enforcement",`,
        `      "sourceUrl": "Official https:// URL (prefer indiacode.nic.in or fssai.gov.in)",`,
        `      "tags": ["keyword1", "keyword2", "keyword3"]`,
        `    }`,
        `  ]`,
        `}`,
        `Return 1 to 3 genuinely verified statutory entries.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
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
      const rawItems = Array.isArray(parsed?.statutes)
        ? (parsed.statutes as Array<Record<string, unknown>>)
        : [];

      const existing = readStatutes();
      const existingKeys = new Set(
        existing.map((s) => s.citation.toLowerCase().replace(/[^a-z0-9]/g, ''))
      );

      const added: FssaStatute[] = [];
      for (const item of rawItems) {
        const citation = sanitizeText(item.citation, 140);
        const title = sanitizeText(item.title, 180);
        if (!citation || !title) continue;

        const key = citation.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);

        const candidateUrl = sanitizeText(item.sourceUrl, 500);
        const validUrl = isSafeHttpUrl(candidateUrl)
          ? candidateUrl
          : groundingSources[0]?.url || 'https://www.fssai.gov.in/cms/act-2006.php';

        const type: StatuteType = ALLOWED_STATUTE_TYPES.has(item.type as StatuteType)
          ? (item.type as StatuteType)
          : 'Bare Act (FSSA 2005/2006)';

        const citizenRights = Array.isArray(item.citizenRights)
          ? item.citizenRights
              .map((r) => sanitizeText(r, 240))
              .filter(Boolean)
              .slice(0, 5)
          : [];

        const tags = Array.isArray(item.tags)
          ? item.tags
              .map((t) => sanitizeText(t, 40).toLowerCase())
              .filter(Boolean)
              .slice(0, 8)
          : [];

        added.push({
          id: `statute-${crypto.randomBytes(5).toString('hex')}`,
          citation,
          chapter: sanitizeText(item.chapter, 140) || 'FSSA Statutory Compendium',
          title,
          type,
          year: sanitizeText(item.year, 24) || '2025',
          summaryEn:
            sanitizeText(item.summaryEn, 450) ||
            'Official Food Safety and Standards Act provision pulled from verified legal sources.',
          summaryHi:
            sanitizeText(item.summaryHi, 450) ||
            'खाद्य सुरक्षा एवं मानक अधिनियम (FSSA) के अंतर्गत नागरिक सुरक्षा प्रावधान।',
          provisionsOverview:
            sanitizeText(item.provisionsOverview, 1200) ||
            sanitizeText(item.summaryEn, 450),
          citizenRights:
            citizenRights.length > 0
              ? citizenRights
              : ['Consult local Haryana Food Safety Officer or lodge grievance on FoSCoS.'],
          penaltiesOrRelief: sanitizeText(item.penaltiesOrRelief, 240) || undefined,
          haryanaRelevance:
            sanitizeText(item.haryanaRelevance, 320) ||
            'Enforced across all 22 districts of Haryana by FDA Haryana.',
          sourceUrl: validUrl,
          tags,
          pulledVia: 'Live Legal Pull',
          updatedAt: new Date().toISOString(),
        });
      }

      const nextList = added.length > 0 ? [...added, ...existing] : existing;
      if (added.length > 0) {
        writeStatutes(nextList);
      }

      res.json({
        added,
        summary:
          sanitizeText(parsed?.summary, 300) ||
          (added.length > 0
            ? `Pulled ${added.length} verified FSSA statutory records into the AI knowledge base.`
            : 'Matching provisions are already present in the local statutory corpus.'),
        groundingSources,
        counts: computeStatuteCounts(nextList),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to pull statutory provisions.';
      const status =
        msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')
          ? 403
          : msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: msg });
    }
  });

  // 4. Haryana Bilingual Hindi / English Text & Voice AI Legal Agent (Grounded in Bare Acts + Ads)
  router.post('/agent/chat', async (req, res) => {
    try {
      const message = sanitizeText(req.body?.message, 1500);
      if (!message) {
        res.status(400).json({ error: 'Please enter or speak a food safety question.' });
        return;
      }

      const languagePref: 'hi' | 'en' | 'bilingual' =
        req.body?.language === 'hi' ||
        req.body?.language === 'en' ||
        req.body?.language === 'bilingual'
          ? req.body.language
          : 'bilingual';

      const district = sanitizeText(req.body?.district, 60) || 'Haryana (All 22 Districts)';
      const useWebSearch = Boolean(req.body?.useWebSearch);
      const historyRaw = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

      const statutes = readStatutes();
      const publishedAds = options.readAds().filter((a) => a.status === 'Published');

      // Retrieve top grounded statutory provisions + Haryana protocol + relevant ads
      const queryTokens = message
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter(Boolean);

      const scoredStatutes = statutes
        .map((s) => ({
          statute: s,
          score:
            scoreMatch(queryTokens, [
              s.citation,
              s.title,
              s.summaryEn,
              s.summaryHi,
              s.provisionsOverview,
              ...s.tags,
            ]) + (s.id === 'haryana-fda-citizen-action-protocol' ? 3 : 0),
        }))
        .sort((a, b) => b.score - a.score);

      const topStatutes = scoredStatutes.slice(0, 7).map((x) => x.statute);
      if (!topStatutes.some((s) => s.id === 'haryana-fda-citizen-action-protocol')) {
        const haryanaDoc = statutes.find((s) => s.id === 'haryana-fda-citizen-action-protocol');
        if (haryanaDoc) topStatutes.push(haryanaDoc);
      }

      const topAds = publishedAds
        .map((ad) => ({
          ad,
          score: scoreMatch(queryTokens, [
            ad.title,
            ad.summary,
            ad.category,
            ad.fssaReference,
            ad.stateOrUT,
          ]),
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((x) => x.ad);

      const allLabs = options.readLabs ? options.readLabs() : [];
      const topLabs = allLabs
        .map((lab) => ({
          lab,
          score:
            scoreMatch(queryTokens, [
              lab.name,
              lab.city,
              lab.stateOrUT,
              lab.approvalStatus,
              ...lab.specialties,
              ...lab.certificationsIssued,
            ]) +
            (lab.stateOrUT.toLowerCase().includes('haryana') ||
            lab.city.toLowerCase().includes(district.toLowerCase())
              ? 2
              : 0),
        }))
        .filter((x) => x.score > 1)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((x) => x.lab);

      const allLabelling = options.readLabelling ? options.readLabelling() : [];
      const topLabelling = allLabelling
        .map((rec) => ({
          rec,
          score: scoreMatch(queryTokens, [
            rec.versionCode,
            rec.title,
            rec.officialRef,
            rec.instrumentType,
            rec.summaryEn,
            rec.summaryHi,
            rec.ecommerceImpact ?? '',
            rec.legalEnforceabilityNote,
            ...rec.keyMandates,
          ]),
        }))
        .filter((x) => x.score > 1)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((x) => x.rec);

      const contextBlock = [
        '--- VERIFIED FSSA BARE ACT, AMENDMENTS & RULES CORPUS ---',
        ...topStatutes.map(
          (s) =>
            `[${s.id}] ${s.citation} — ${s.title}\nEN: ${s.summaryEn}\nHI: ${s.summaryHi}\nDetails: ${s.provisionsOverview}\nRights: ${s.citizenRights.join(' | ')}\nPenalties/Relief: ${s.penaltiesOrRelief ?? 'As per Act'}\nHaryana Context: ${s.haryanaRelevance}`
        ),
        ...(topLabelling.length > 0
          ? [
              '--- FSSAI FOOD LABELLING REGULATIONS (2011–2026) & NON-GAZETTED E-COMMERCE GUIDELINES ---',
              ...topLabelling.map(
                (rec) =>
                  `${rec.versionCode} | ${rec.isGazetted ? 'GAZETTED REGULATION' : 'NON-GAZETTED DIRECTIVE / ADVISORY'} | Status: ${rec.legalStatus} | Issued: ${rec.issuedDate} | Effective: ${rec.effectiveDate} | ${rec.title} (${rec.officialRef})\nEN: ${rec.summaryEn}\nHI: ${rec.summaryHi}\nMandates: ${rec.keyMandates.join(' | ')}${rec.ecommerceImpact ? `\nE-Commerce Impact: ${rec.ecommerceImpact}` : ''}\nEnforceability: ${rec.legalEnforceabilityNote}`
              ),
            ]
          : []),
        ...(topLabs.length > 0
          ? [
              '--- VERIFIED FOOD TESTING LABORATORIES (FSSAI APPROVED & NON-APPROVED) ---',
              ...topLabs.map(
                (lab) =>
                  `${lab.registryCode} | ${lab.name} (${lab.city}, ${lab.stateOrUT}) | Status: ${lab.approvalStatus} | Form VII-A Eligible: ${lab.canIssueFormVIIA ? 'YES' : 'NO'} | Citizen Sec. 40: ${lab.acceptsCitizenSection40 ? 'YES' : 'NO'} | Certifications: ${lab.certificationsIssued.join('; ')} | Note: ${lab.legalAdvisoryNote}`
              ),
            ]
          : []),
        ...(topAds.length > 0
          ? [
              '--- RELEVANT OFFICIAL FSSAI / STATE FDA ADVERTISEMENTS ---',
              ...topAds.map(
                (ad) =>
                  `${ad.accessionNo} (${ad.authorityName}): ${ad.title} — ${ad.summary} (${ad.fssaReference})`
              ),
            ]
          : []),
      ].join('\n\n');

      const historyText = historyRaw
        .map((turn: unknown) => {
          if (typeof turn !== 'object' || turn === null) return '';
          const role = (turn as { role?: string }).role === 'assistant' ? 'Assistant' : 'Citizen';
          const txt = sanitizeText((turn as { text?: string }).text, 500);
          return txt ? `${role}: ${txt}` : '';
        })
        .filter(Boolean)
        .join('\n');

      const languageDirective =
        languagePref === 'hi'
          ? 'Respond primarily in simple, respectful Devanagari Hindi (सरल हिन्दी) suitable for voice read-aloud to an ordinary citizen of Haryana. You may include English section numbers like "Section 40" or "FDA Haryana" in brackets for clarity.'
          : languagePref === 'en'
          ? 'Respond in clear, simple, citizen-friendly English suitable for both reading and spoken voice guidance in Haryana.'
          : 'Respond bilingually: give a clear plain-language answer in simple Devanagari Hindi first, followed by a concise English summary, so both Hindi and English speakers in Haryana immediately understand.';

      const userPrompt = [
        `Citizen District in Haryana: ${district}`,
        `Requested Language Mode: ${languagePref}`,
        languageDirective,
        '',
        contextBlock,
        historyText ? `\nRecent conversation:\n${historyText}` : '',
        `\nCitizen's Question: ${message}`,
        '',
        `Return ONLY a valid JSON object (no markdown fences needed, or inside a single json block) with this exact structure:`,
        `{`,
        `  "reply": "Clear, empathetic, step-by-step guidance citing exact FSSA sections/rules and Haryana FDA helplines. Keep it crisp (120-220 words) so it sounds natural when spoken aloud.",`,
        `  "citedStatuteIds": ["matching id(s) from the corpus above, e.g. fssa-sec-40-purchaser-testing"],`,
        `  "haryanaActionSteps": ["Concrete step 1 for Haryana citizen", "Concrete step 2", "Concrete step 3"],`,
        `  "detectedLanguage": "hi | en | bilingual"`,
        `}`,
      ].join('\n');

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: buildOpenSourceSystemPrompt(),
          ...(useWebSearch ? { tools: [{ googleSearch: {} }] } : {}),
        },
      });

      const rawText = response.text ?? '';
      const parsed = extractJsonObject(rawText);

      const reply =
        typeof parsed?.reply === 'string' && parsed.reply.trim().length > 0
          ? parsed.reply.trim()
          : rawText.trim() ||
            'कृपया दोबारा प्रश्न पूछें। आप FDA हरियाणा (0172-2590001) या FSSAI हेल्पलाइन 1800-11-2100 पर भी संपर्क कर सकते हैं।';

      const citedIds = Array.isArray(parsed?.citedStatuteIds)
        ? parsed.citedStatuteIds.filter((id): id is string => typeof id === 'string')
        : [];

      const statuteMap = new Map(statutes.map((s) => [s.id, s]));
      const citedStatutes = citedIds
        .map((id) => statuteMap.get(id))
        .filter((s): s is FssaStatute => Boolean(s))
        .map((s) => ({ id: s.id, citation: s.citation, title: s.title }));

      // Ensure at least top matched statute is cited if model omitted IDs
      const finalCitations =
        citedStatutes.length > 0
          ? citedStatutes
          : topStatutes.slice(0, 2).map((s) => ({
              id: s.id,
              citation: s.citation,
              title: s.title,
            }));

      const haryanaActionSteps = Array.isArray(parsed?.haryanaActionSteps)
        ? parsed.haryanaActionSteps
            .map((step) => sanitizeText(step, 220))
            .filter(Boolean)
            .slice(0, 4)
        : [];

      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const groundingSources: Array<{ title: string; url: string }> = [];
      const seenUris = new Set<string>();
      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        if (isSafeHttpUrl(uri) && !seenUris.has(uri)) {
          seenUris.add(uri);
          groundingSources.push({
            title: sanitizeText(chunk?.web?.title, 140) || new URL(uri).hostname,
            url: uri,
          });
        }
      }

      const detectedLanguage =
        parsed?.detectedLanguage === 'hi' ||
        parsed?.detectedLanguage === 'en' ||
        parsed?.detectedLanguage === 'bilingual'
          ? parsed.detectedLanguage
          : languagePref;

      res.json({
        reply,
        citedStatutes: finalCitations,
        haryanaActionSteps,
        groundingSources,
        detectedLanguage,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate legal guidance.';
      const status =
        msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')
          ? 403
          : msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: msg });
    }
  });

  // 5. Voice-to-Text Transcription (Hindi / English) via gemini-3.5-transcribe
  router.post(
    '/agent/transcribe',
    express.json({ limit: '10mb' }),
    async (req, res) => {
      try {
        const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
        const rawMime = sanitizeText(req.body?.mimeType, 60).split(';')[0].toLowerCase();
        const languageHint = sanitizeText(req.body?.language, 20);

        if (!audioBase64 || audioBase64.length < 100) {
          res.status(400).json({ error: 'Recorded audio is empty. Please speak clearly and try again.' });
          return;
        }
        if (audioBase64.length > 8_500_000) {
          res.status(413).json({ error: 'Voice clip is too long. Please keep recordings under 45 seconds.' });
          return;
        }

        const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';
        const ai = getAiClient();

        const hintPrompt =
          languageHint === 'hi'
            ? 'Transcribe this Indian citizen voice query accurately into natural Devanagari Hindi (preserving legal terms like FSSAI, FSSA, Section 40, Haryana if spoken). Output ONLY the clean transcript text.'
            : languageHint === 'en'
            ? 'Transcribe this Indian citizen voice query accurately into clean English (preserving food safety terms like FSSAI, FSSA, Haryana FDA). Output ONLY the clean transcript text.'
            : 'Transcribe this Hindi or English voice query from a citizen in Haryana accurately in the exact language spoken (Devanagari Hindi for Hindi speech, English for English speech). Output ONLY the clean transcript text.';

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
              { text: hintPrompt },
            ],
          },
        });

        const transcript = (response.text ?? '').trim();
        if (!transcript) {
          res.status(422).json({ error: 'Could not hear speech clearly. Please speak closer to the microphone.' });
          return;
        }

        res.json({ transcript });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Voice transcription failed.';
        res.status(500).json({ error: msg });
      }
    }
  );

  // 6. Text-to-Speech Voice Response (Hindi / English) via gemini-3.8-flash-lite-tts (v1beta)
  router.post('/agent/tts', async (req, res) => {
    try {
      const text = sanitizeText(req.body?.text, 1200);
      const language = sanitizeText(req.body?.language, 20);
      if (!text) {
        res.status(400).json({ error: 'Text is required for speech playback.' });
        return;
      }

      const ttsAi = getTtsClient();
      const style =
        language === 'hi'
          ? 'Warm, clear, respectful Indian public helpline advisor speaking natural Hindi'
          : 'Warm, clear, authoritative Indian public helpline advisor speaking clear Indian English';

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const audioBase64 =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!audioBase64) {
        res.status(502).json({ error: 'Speech engine did not return audio data.' });
        return;
      }

      // Unary gemini-3.8-flash-lite-tts returns a complete 24kHz WAV file
      res.json({
        audioBase64,
        mimeType: 'audio/wav',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice synthesis failed.';
      res.status(500).json({ error: msg });
    }
  });

  // 7. Open-Source Deployment Bundle (RAG JSON + Ollama Modelfile + System Prompt for Haryana Deployment)
  router.get('/agent/opensource-bundle', (_req, res) => {
    const statutes = readStatutes();
    const publishedAds = options.readAds().filter((a) => a.status === 'Published');
    const systemPrompt = buildOpenSourceSystemPrompt();

    const ollamaModelfile = `# Open-Source Haryana FSSA Citizen AI Agent (foodsafety.sadahaq.org)
# Compatible with Ollama (Llama 3.1 / Gemma 2 / Qwen 2.5 Hindi-English models)
FROM qwen2.5:7b-instruct
PARAMETER temperature 0.2
PARAMETER num_ctx 16384
SYSTEM """
${systemPrompt}
"""
`;

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      name: 'sadahaq-haryana-fssa-citizen-agent',
      version: '1.0.0',
      license: 'MIT (code & prompts) / CC-BY-SA-4.0 (statutory digests)',
      publisher: 'foodsafety.sadahaq.org',
      languages: ['hi-IN', 'en-IN'],
      targetBeneficiaries: 'Citizens of Haryana (all 22 districts)',
      exportedAt: new Date().toISOString(),
      recommendedOpenSourceStack: {
        llm: 'Qwen2.5-7B-Instruct / Gemma-2-9B-It / Llama-3.1-8B-Instruct via Ollama or vLLM',
        speechToText: 'Whisper Large-v3-Turbo / AI4Bharat IndicConformer (hi/en)',
        textToSpeech: 'AI4Bharat Indic-Parler-TTS / Piper TTS / Bhashini ULCA',
        ragVectorStore: 'ChromaDB / Qdrant / pgvector seeded with statutes[] + publishedAds[]',
      },
      systemPrompt,
      ollamaModelfile,
      statutesCount: statutes.length,
      publishedAdsCount: publishedAds.length,
      testingLabsCount: options.readLabs ? options.readLabs().length : 0,
      labellingRulesCount: options.readLabelling ? options.readLabelling().length : 0,
      statutes,
      labellingAndEcommerceRules: options.readLabelling ? options.readLabelling() : [],
      testingLabs: options.readLabs ? options.readLabs() : [],
      publishedAds: publishedAds.map((a) => ({
        accessionNo: a.accessionNo,
        title: a.title,
        authorityName: a.authorityName,
        stateOrUT: a.stateOrUT,
        category: a.category,
        fssaReference: a.fssaReference,
        summary: a.summary,
        keyDirectives: a.keyDirectives,
        sourceUrl: a.sourceUrl,
      })),
    });
  });

  return router;
}
