import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { SEED_LABS } from '../src/data/seedLabs.ts';
import type {
  FoodTestingLab,
  FssaiApprovalStatus,
  LabOwnership,
  LabRegion,
  TestingScope,
} from '../src/types/lab.ts';

const ALLOWED_APPROVAL_STATUSES: ReadonlySet<FssaiApprovalStatus> = new Set([
  'FSSAI Notified — Referral Lab (Sec. 43(2))',
  'FSSAI Notified — Primary Lab (Sec. 43(1))',
  'FSSAI Notified — State Public Food Lab',
  'Non-FSSAI Approved — NABL Accredited Private',
  'Non-FSSAI Approved — Unaccredited / Suspended',
]);

const ALLOWED_OWNERSHIPS: ReadonlySet<LabOwnership> = new Set([
  'Central Government / Apex',
  'State Government',
  'Private Commercial',
  'Institutional / University',
]);

const ALLOWED_REGIONS: ReadonlySet<LabRegion> = new Set([
  'North',
  'West',
  'South',
  'East',
  'Central',
  'North-East',
]);

const ALLOWED_SCOPES: ReadonlySet<TestingScope> = new Set([
  'Chemical',
  'Biological',
  'Radiological',
  'Packaging & Mechanical',
  'Pesticide & Heavy Metals',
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

function inferRegion(stateOrUT: string): LabRegion {
  const s = stateOrUT.toLowerCase();
  if (
    s.includes('haryana') ||
    s.includes('delhi') ||
    s.includes('punjab') ||
    s.includes('chandigarh') ||
    s.includes('himachal') ||
    s.includes('uttar') ||
    s.includes('jammu') ||
    s.includes('ladakh')
  ) {
    return 'North';
  }
  if (s.includes('maharashtra') || s.includes('gujarat') || s.includes('rajasthan') || s.includes('goa')) {
    return 'West';
  }
  if (
    s.includes('karnataka') ||
    s.includes('tamil') ||
    s.includes('kerala') ||
    s.includes('telangana') ||
    s.includes('andhra') ||
    s.includes('puducherry')
  ) {
    return 'South';
  }
  if (s.includes('bengal') || s.includes('odisha') || s.includes('bihar') || s.includes('jharkhand')) {
    return 'East';
  }
  if (s.includes('madhya') || s.includes('chhattisgarh')) {
    return 'Central';
  }
  return 'North-East';
}

export function createLabsDatabase(options: { dataDir: string }) {
  const router = express.Router();
  const labsPath = path.resolve(options.dataDir, 'labs-store.json');

  function ensureStore(): void {
    if (!labsPath.startsWith(options.dataDir + path.sep)) {
      throw new Error('Invalid labs store path');
    }
    if (!fs.existsSync(options.dataDir)) {
      fs.mkdirSync(options.dataDir, { recursive: true });
    }
    if (!fs.existsSync(labsPath)) {
      fs.writeFileSync(labsPath, JSON.stringify(SEED_LABS, null, 2), 'utf8');
    }
  }

  function readLabs(): FoodTestingLab[] {
    ensureStore();
    try {
      const raw = fs.readFileSync(labsPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as FoodTestingLab[];
      }
    } catch {
      // Fall back to curated directory seed
    }
    fs.writeFileSync(labsPath, JSON.stringify(SEED_LABS, null, 2), 'utf8');
    return [...SEED_LABS];
  }

  function writeLabs(labs: FoodTestingLab[]): void {
    ensureStore();
    fs.writeFileSync(labsPath, JSON.stringify(labs, null, 2), 'utf8');
  }

  function nextRegistryCode(labs: FoodTestingLab[]): string {
    let maxSeq = labs.length;
    for (const lab of labs) {
      const match = lab.registryCode.match(/(\d+)$/);
      if (match) {
        const n = Number.parseInt(match[1], 10);
        if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
      }
    }
    return `LAB-IN-${String(maxSeq + 1).padStart(3, '0')}`;
  }

  function computeStats(labs: FoodTestingLab[]) {
    const states = new Set(labs.map((l) => l.stateOrUT));
    return {
      total: labs.length,
      fssaiApproved: labs.filter((l) => l.isFssaiApproved).length,
      nonApproved: labs.filter((l) => !l.isFssaiApproved).length,
      referralLabs: labs.filter(
        (l) => l.approvalStatus === 'FSSAI Notified — Referral Lab (Sec. 43(2))'
      ).length,
      statePublicLabs: labs.filter(
        (l) => l.approvalStatus === 'FSSAI Notified — State Public Food Lab'
      ).length,
      formVIIAEligible: labs.filter((l) => l.canIssueFormVIIA).length,
      statesCovered: states.size,
    };
  }

  // 1. List all food testing labs with summary stats
  router.get('/labs', (_req, res) => {
    try {
      const labs = readLabs();
      res.json({
        labs,
        stats: computeStats(labs),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load food testing labs database.';
      res.status(500).json({ error: msg });
    }
  });

  // 2. Public JSON Feed of All-India Food Testing Labs
  router.get('/labs.json', (_req, res) => {
    const labs = readLabs();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      publisher: 'foodsafety.sadahaq.org',
      title: 'All-India Food Testing Laboratories Database (FSSAI Approved & Non-Approved under FSSA Section 43)',
      legalBasis:
        'Food Safety and Standards Act, 2006 (Sec. 40, 43, 46) & FSS (Recognition and Notification of Laboratories) Regulations, 2018',
      updatedAt: new Date().toISOString(),
      stats: computeStats(labs),
      labs,
    });
  });

  // 3. Downloadable CSV Export of All-India Food Testing Labs
  router.get('/labs.csv', (_req, res) => {
    const labs = readLabs();
    const headers = [
      'Registry Code',
      'Laboratory Name',
      'City',
      'State/UT',
      'Region',
      'Ownership',
      'FSSAI Approved',
      'Approval Classification',
      'NABL ISO/IEC 17025',
      'INFoLNET Linked',
      'Form VII-A Authorized',
      'Citizen Sec. 40 Testing',
      'FSSA Legal Basis',
      'Certifications Issued',
      'Testing Scopes',
      'Specialties',
      'Address',
      'Source URL',
    ];

    const rows = labs.map((lab) =>
      [
        lab.registryCode,
        lab.name,
        lab.city,
        lab.stateOrUT,
        lab.region,
        lab.ownership,
        lab.isFssaiApproved ? 'Yes' : 'No',
        lab.approvalStatus,
        lab.nablAccredited ? 'Yes' : 'No',
        lab.infolnetLinked ? 'Yes' : 'No',
        lab.canIssueFormVIIA ? 'Yes' : 'No',
        lab.acceptsCitizenSection40 ? 'Yes' : 'No',
        lab.fssaLegalBasis,
        lab.certificationsIssued.join(' ; '),
        lab.testingScopes.join(' ; '),
        lab.specialties.join(' ; '),
        lab.address,
        lab.sourceUrl,
      ]
        .map((cell) => escapeCsvCell(String(cell ?? '')))
        .join(',')
    );

    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="india-food-testing-labs-fssa-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  });

  // 4. Add a new approved or non-approved food testing laboratory record
  router.post('/labs', (req, res) => {
    try {
      const body = req.body ?? {};
      const name = sanitizeText(body.name, 200);
      const city = sanitizeText(body.city, 100);
      const stateOrUT = sanitizeText(body.stateOrUT, 80);
      const address = sanitizeText(body.address, 300) || `${city}, ${stateOrUT}`;
      const sourceUrlRaw = sanitizeText(body.sourceUrl, 500) || 'https://www.fssai.gov.in/cms/fssai-notified-laboratories.php';

      if (!name || name.length < 4) {
        res.status(400).json({ error: 'Laboratory name must be at least 4 characters.' });
        return;
      }
      if (!city || !stateOrUT) {
        res.status(400).json({ error: 'City and State/UT are required.' });
        return;
      }
      if (!isSafeHttpUrl(sourceUrlRaw)) {
        res.status(400).json({ error: 'Official verification URL must start with http:// or https://.' });
        return;
      }

      const approvalStatus: FssaiApprovalStatus = ALLOWED_APPROVAL_STATUSES.has(body.approvalStatus)
        ? body.approvalStatus
        : 'FSSAI Notified — Primary Lab (Sec. 43(1))';

      const isFssaiApproved = approvalStatus.startsWith('FSSAI Notified');
      const nablAccredited =
        typeof body.nablAccredited === 'boolean'
          ? body.nablAccredited
          : isFssaiApproved || approvalStatus === 'Non-FSSAI Approved — NABL Accredited Private';
      const canIssueFormVIIA = isFssaiApproved;
      const infolnetLinked = isFssaiApproved;

      const ownership: LabOwnership = ALLOWED_OWNERSHIPS.has(body.ownership)
        ? body.ownership
        : 'Private Commercial';

      const region: LabRegion = ALLOWED_REGIONS.has(body.region)
        ? body.region
        : inferRegion(stateOrUT);

      const rawScopes = Array.isArray(body.testingScopes)
        ? body.testingScopes
        : ['Chemical', 'Biological'];
      const testingScopes = rawScopes.filter((s: unknown): s is TestingScope =>
        ALLOWED_SCOPES.has(s as TestingScope)
      );

      const specialties = (
        typeof body.specialties === 'string'
          ? body.specialties.split(',')
          : Array.isArray(body.specialties)
          ? body.specialties
          : []
      )
        .map((s: unknown) => sanitizeText(s, 80))
        .filter(Boolean)
        .slice(0, 8);

      const certs = (
        typeof body.certificationsIssued === 'string'
          ? body.certificationsIssued.split('\n')
          : Array.isArray(body.certificationsIssued)
          ? body.certificationsIssued
          : []
      )
        .map((c: unknown) => sanitizeText(c, 160))
        .filter(Boolean)
        .slice(0, 6);

      const defaultCerts = isFssaiApproved
        ? [
            'Statutory Form VII-A Report of Food Analyst',
            'FoSCoS Mandatory FBO Compliance Certificate',
          ]
        : [
            'Internal QC / Private Commercial COA Only',
            'NOT Authorized for Statutory Form VII-A under FSSA Section 43',
          ];

      const labs = readLabs();
      const newLab: FoodTestingLab = {
        id: `lab-${crypto.randomBytes(6).toString('hex')}`,
        registryCode: nextRegistryCode(labs),
        name,
        city,
        stateOrUT,
        region,
        address,
        ownership,
        approvalStatus,
        isFssaiApproved,
        nablAccredited,
        nablCertRef:
          sanitizeText(body.nablCertRef, 140) ||
          (nablAccredited ? 'NABL ISO/IEC 17025 (Verify TC No.)' : 'Unaccredited (No NABL)'),
        infolnetLinked,
        fssaLegalBasis:
          sanitizeText(body.fssaLegalBasis, 220) ||
          (isFssaiApproved
            ? 'Section 43(1), FSSA 2006 · FSS (Recognition & Notification of Laboratories) Reg. 2018'
            : 'Non-Notified under FSSA Section 43 — Private/Informal QC Only'),
        canIssueFormVIIA,
        acceptsCitizenSection40:
          typeof body.acceptsCitizenSection40 === 'boolean'
            ? body.acceptsCitizenSection40 && isFssaiApproved
            : isFssaiApproved &&
              approvalStatus !== 'FSSAI Notified — Referral Lab (Sec. 43(2))',
        certificationsIssued: certs.length > 0 ? certs : defaultCerts,
        testingScopes: testingScopes.length > 0 ? testingScopes : ['Chemical'],
        specialties: specialties.length > 0 ? specialties : ['General Food & Water Testing'],
        contactInfo: sanitizeText(body.contactInfo, 180) || `${city}, ${stateOrUT}`,
        sourcePortal: new URL(sourceUrlRaw).hostname.replace(/^www\./, ''),
        sourceUrl: sourceUrlRaw,
        legalAdvisoryNote:
          sanitizeText(body.legalAdvisoryNote, 450) ||
          (isFssaiApproved
            ? 'Authorized to issue Form VII-A reports within valid NABL ISO/IEC 17025 scope.'
            : 'Not FSSAI-notified under Section 43; reports are not admissible as statutory Form VII-A certificates under FSSA.'),
        verifiedAt: new Date().toISOString(),
        discoveredVia: 'Editorial Entry',
      };

      labs.unshift(newLab);
      writeLabs(labs);

      res.status(201).json({
        lab: newLab,
        stats: computeStats(labs),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to register laboratory.';
      res.status(500).json({ error: msg });
    }
  });

  // 5. Update a laboratory's FSSAI approval status (e.g. Gazette notification or suspension)
  router.patch('/labs/:id', (req, res) => {
    try {
      const id = sanitizeText(req.params.id, 100);
      const approvalStatus = req.body?.approvalStatus as FssaiApprovalStatus | undefined;

      if (!approvalStatus || !ALLOWED_APPROVAL_STATUSES.has(approvalStatus)) {
        res.status(400).json({ error: 'Valid FSSAI approval classification is required.' });
        return;
      }

      const labs = readLabs();
      const idx = labs.findIndex((l) => l.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Laboratory record not found.' });
        return;
      }

      const isFssaiApproved = approvalStatus.startsWith('FSSAI Notified');
      labs[idx] = {
        ...labs[idx],
        approvalStatus,
        isFssaiApproved,
        canIssueFormVIIA: isFssaiApproved,
        infolnetLinked: isFssaiApproved,
        nablAccredited:
          isFssaiApproved || approvalStatus === 'Non-FSSAI Approved — NABL Accredited Private',
        verifiedAt: new Date().toISOString(),
      };
      writeLabs(labs);

      res.json({
        lab: labs[idx],
        stats: computeStats(labs),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update laboratory status.';
      res.status(500).json({ error: msg });
    }
  });

  // 6. Live Gemini Google Search Sweep for Food Testing Labs across any Indian State/City
  router.post('/labs/discover', async (req, res) => {
    try {
      const stateOrUT = sanitizeText(req.body?.stateOrUT, 80) || 'Haryana';
      const targetType = sanitizeText(req.body?.targetType, 80) || 'Both Approved & Non-Approved';
      const cityOrKeyword = sanitizeText(req.body?.cityOrKeyword, 120);

      const ai = getAiClient();
      const prompt = [
        `Search official FSSAI India (fssai.gov.in, infolnet.fssai.gov.in), NABL directory (nabl-india.org), and State FDA listings for real food testing laboratories operating in ${stateOrUT}, India${cityOrKeyword ? ` (focus: ${cityOrKeyword})` : ''}.`,
        `Target category: ${targetType}.`,
        `Accurately distinguish whether each laboratory is currently FSSAI-Notified under Section 43(1)/43(2) of FSSA 2006 (eligible for statutory Form VII-A reports) OR Non-FSSAI Approved (e.g., NABL-only private lab, de-notified/omitted branch, or unaccredited lab NOT eligible for Form VII-A).`,
        `Return ONLY a valid JSON object matching this exact structure:`,
        `{`,
        `  "summary": "1-2 sentence factual summary of the laboratories found.",`,
        `  "labs": [`,
        `    {`,
        `      "name": "Exact legal laboratory name",`,
        `      "city": "City name",`,
        `      "stateOrUT": "${stateOrUT}",`,
        `      "address": "Street/industrial area address",`,
        `      "ownership": "One of: Central Government / Apex | State Government | Private Commercial | Institutional / University",`,
        `      "approvalStatus": "One of: FSSAI Notified — Referral Lab (Sec. 43(2)) | FSSAI Notified — Primary Lab (Sec. 43(1)) | FSSAI Notified — State Public Food Lab | Non-FSSAI Approved — NABL Accredited Private | Non-FSSAI Approved — Unaccredited / Suspended",`,
        `      "nablAccredited": true,`,
        `      "nablCertRef": "NABL TC number if verified, otherwise ISO/IEC 17025 status note",`,
        `      "fssaLegalBasis": "Section 43(1)/43(2) FSSA 2006 or Non-Notified note",`,
        `      "certificationsIssued": ["Certificate type 1", "Certificate type 2"],`,
        `      "testingScopes": ["Chemical", "Biological"],`,
        `      "specialties": ["Dairy", "Spices", "Water"],`,
        `      "contactInfo": "Official phone/website/address note",`,
        `      "sourceUrl": "Official https:// source URL (prefer fssai.gov.in, nabl-india.org, or lab website)",`,
        `      "legalAdvisoryNote": "1-2 sentences on Form VII-A & FSSA quality certification validity"`,
        `    }`,
        `  ]`,
        `}`,
        `Return 3 to 5 genuinely verified laboratories from live web search results. Do not invent fake laboratories.`,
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
      const rawLabs = Array.isArray(parsed?.labs)
        ? (parsed.labs as Array<Record<string, unknown>>)
        : [];

      const existing = readLabs();
      const existingNames = new Set(
        existing.map((l) => l.name.toLowerCase().replace(/[^a-z0-9]/g, ''))
      );

      const added: FoodTestingLab[] = [];
      let skippedDuplicates = 0;

      for (const item of rawLabs) {
        const name = sanitizeText(item.name, 200);
        const city = sanitizeText(item.city, 100) || stateOrUT;
        if (!name || name.length < 4) continue;

        const norm = name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (existingNames.has(norm)) {
          skippedDuplicates += 1;
          continue;
        }
        existingNames.add(norm);

        const approvalStatus: FssaiApprovalStatus = ALLOWED_APPROVAL_STATUSES.has(
          item.approvalStatus as FssaiApprovalStatus
        )
          ? (item.approvalStatus as FssaiApprovalStatus)
          : 'FSSAI Notified — Primary Lab (Sec. 43(1))';

        const isFssaiApproved = approvalStatus.startsWith('FSSAI Notified');
        const nablAccredited =
          typeof item.nablAccredited === 'boolean'
            ? item.nablAccredited
            : isFssaiApproved || approvalStatus === 'Non-FSSAI Approved — NABL Accredited Private';

        const candidateUrl = sanitizeText(item.sourceUrl, 500);
        const validUrl = isSafeHttpUrl(candidateUrl)
          ? candidateUrl
          : groundingSources[0]?.url || 'https://www.fssai.gov.in/cms/fssai-notified-laboratories.php';

        const ownership: LabOwnership = ALLOWED_OWNERSHIPS.has(item.ownership as LabOwnership)
          ? (item.ownership as LabOwnership)
          : 'Private Commercial';

        const testingScopes = Array.isArray(item.testingScopes)
          ? item.testingScopes.filter((s): s is TestingScope =>
              ALLOWED_SCOPES.has(s as TestingScope)
            )
          : [];

        const certificationsIssued = Array.isArray(item.certificationsIssued)
          ? item.certificationsIssued
              .map((c) => sanitizeText(c, 160))
              .filter(Boolean)
              .slice(0, 6)
          : [];

        const specialties = Array.isArray(item.specialties)
          ? item.specialties
              .map((s) => sanitizeText(s, 80))
              .filter(Boolean)
              .slice(0, 8)
          : [];

        const resolvedState = sanitizeText(item.stateOrUT, 80) || stateOrUT;

        added.push({
          id: `lab-sweep-${crypto.randomBytes(5).toString('hex')}`,
          registryCode: nextRegistryCode([...added, ...existing]),
          name,
          city,
          stateOrUT: resolvedState,
          region: inferRegion(resolvedState),
          address: sanitizeText(item.address, 300) || `${city}, ${resolvedState}`,
          ownership,
          approvalStatus,
          isFssaiApproved,
          nablAccredited,
          nablCertRef:
            sanitizeText(item.nablCertRef, 140) ||
            (nablAccredited ? 'NABL ISO/IEC 17025 (Verify TC No. on INFoLNET)' : 'Non-NABL'),
          infolnetLinked: isFssaiApproved,
          fssaLegalBasis:
            sanitizeText(item.fssaLegalBasis, 220) ||
            (isFssaiApproved
              ? 'Section 43(1), FSSA 2006 · FSS (Recognition & Notification of Laboratories) Reg. 2018'
              : 'Non-Notified under FSSA Section 43 — Not Valid for Statutory Form VII-A'),
          canIssueFormVIIA: isFssaiApproved,
          acceptsCitizenSection40:
            isFssaiApproved && approvalStatus !== 'FSSAI Notified — Referral Lab (Sec. 43(2))',
          certificationsIssued:
            certificationsIssued.length > 0
              ? certificationsIssued
              : isFssaiApproved
              ? ['Statutory Form VII-A Report of Food Analyst', 'FoSCoS FBO Testing Report']
              : ['Internal QC Certificate Only (Not Form VII-A Eligible)'],
          testingScopes: testingScopes.length > 0 ? testingScopes : ['Chemical', 'Biological'],
          specialties: specialties.length > 0 ? specialties : ['General Food Analysis'],
          contactInfo: sanitizeText(item.contactInfo, 180) || `${city}, ${resolvedState}`,
          sourcePortal: new URL(validUrl).hostname.replace(/^www\./, ''),
          sourceUrl: validUrl,
          legalAdvisoryNote:
            sanitizeText(item.legalAdvisoryNote, 450) ||
            (isFssaiApproved
              ? 'Verify active NABL ISO/IEC 17025 scope and INFoLNET status before submitting statutory samples.'
              : 'Non-FSSAI approved for Section 43 regulatory reports; use an FSSAI-notified lab for Form VII-A or court filings.'),
          verifiedAt: new Date().toISOString(),
          discoveredVia: 'Live INFoLNET Sweep',
        });
      }

      const nextList = added.length > 0 ? [...added, ...existing] : existing;
      if (added.length > 0) {
        writeLabs(nextList);
      }

      res.json({
        added,
        skippedDuplicates,
        summary:
          sanitizeText(parsed?.summary, 400) ||
          (added.length > 0
            ? `Added ${added.length} verified food testing laboratory records for ${stateOrUT}.`
            : `No brand-new unique labs added for ${stateOrUT}; existing entries are already indexed.`),
        groundingSources,
        stats: computeStats(nextList),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Live laboratory discovery sweep failed.';
      const status =
        msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')
          ? 403
          : msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: msg });
    }
  });

  return { router, readLabs };
}
