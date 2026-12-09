import { put } from '@vercel/blob';
import { metric } from '@vercel/functions';
import {
  getCloudState,
  saveCloudState,
  verifyAdminPin,
  hasBlobConfig,
  jsonResponse
} from '../lib/sqlite-store.js';
import {
  parsePlainTextCv,
  parseJsonCv,
  mergeParsedCvIntoProfile
} from '../lib/cv-parser.js';

const MAX_CV_BYTES = 3.5 * 1024 * 1024; // Safe under Vercel 4.5 MB Function payload cap (base64 overhead)

function sanitizeFilename(name) {
  return String(name || 'resume.pdf')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100);
}

export async function POST(request) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const auth = verifyAdminPin(request, body.pin);
    if (!auth.ok) {
      metric('portfolio.cv_uploaded', 1, { outcome: 'unauthorized' });
      return jsonResponse({ ok: false, error: auth.error }, auth.status);
    }

    if (!hasBlobConfig()) {
      return jsonResponse({ ok: false, error: 'Vercel Blob storage is not configured.' }, 503);
    }

    const filename = sanitizeFilename(body.filename || 'resume.pdf');
    const mimeType = String(body.mimeType || 'application/pdf');
    const contentBase64 = String(body.contentBase64 || '');
    const extractedText = String(body.extractedText || '');
    const autoParse = body.autoParse !== false;

    if (!contentBase64) {
      return jsonResponse({ ok: false, error: 'Missing CV file content.' }, 400);
    }

    const fileBuffer = Buffer.from(contentBase64, 'base64');
    if (fileBuffer.length === 0 || fileBuffer.length > MAX_CV_BYTES) {
      return jsonResponse({ ok: false, error: 'CV file must be between 1 B and 3.5 MB.' }, 400);
    }

    // 1. Upload CV file publicly to Vercel Blob (global CDN)
    const blobPath = `portfolio/cv/${Date.now()}-${filename}`;
    const cvBlob = await put(blobPath, fileBuffer, {
      access: 'public',
      addRandomSuffix: false,
      contentType: mimeType
    });

    // 2. Load current cloud profile (or fallback to client-supplied baseline)
    const existing = await getCloudState();
    let baseProfil = existing.profil || body.currentProfil || {};
    let updatedFields = [];

    // 3. Auto-parse CV text/JSON into structured profile & timeline
    if (autoParse) {
      const lower = filename.toLowerCase();
      if (lower.endsWith('.json') || mimeType.includes('json')) {
        const text = extractedText || fileBuffer.toString('utf8');
        const parsed = parseJsonCv(text);
        const merged = mergeParsedCvIntoProfile(baseProfil, parsed);
        baseProfil = merged.profil;
        updatedFields = merged.updatedFields;
      } else {
        const text = extractedText || (mimeType.startsWith('text/') ? fileBuffer.toString('utf8') : '');
        if (text.trim()) {
          const parsed = parsePlainTextCv(text);
          const merged = mergeParsedCvIntoProfile(baseProfil, parsed);
          baseProfil = merged.profil;
          updatedFields = merged.updatedFields;
        }
      }
    }

    // 4. Persist updated SQLite binary + state snapshot to Vercel Blob
    const cvMeta = {
      filename,
      mimeType,
      sizeBytes: fileBuffer.length,
      url: cvBlob.url,
      uploadedAt: new Date().toISOString()
    };

    const saved = await saveCloudState({ profil: baseProfil, cv: cvMeta });

    metric('portfolio.cv_uploaded', 1, { outcome: 'success', parsed_fields: String(updatedFields.length) });
    return jsonResponse({
      ok: true,
      ...saved,
      updatedFields
    });
  } catch (err) {
    metric('portfolio.cv_uploaded', 1, { outcome: 'error' });
    return jsonResponse({ ok: false, error: err.message || 'Failed to upload CV' }, 500);
  } finally {
    metric('portfolio.cv_upload.duration_ms', Math.round(performance.now() - startedAt));
  }
}

export async function DELETE(request) {
  try {
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const auth = verifyAdminPin(request, body.pin);
    if (!auth.ok) {
      return jsonResponse({ ok: false, error: auth.error }, auth.status);
    }

    const existing = await getCloudState();
    const baseProfil = existing.profil || body.currentProfil;
    if (!baseProfil) {
      return jsonResponse({ ok: true, cv: null });
    }

    const saved = await saveCloudState({ profil: baseProfil, cv: null });
    return jsonResponse({ ok: true, ...saved });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Failed to restore default CV' }, 500);
  }
}
