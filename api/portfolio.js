import { metric } from '@vercel/functions';
import {
  getCloudState,
  saveCloudState,
  verifyAdminPin,
  jsonResponse
} from '../lib/sqlite-store.js';

export async function GET() {
  const startedAt = performance.now();
  try {
    const state = await getCloudState();
    metric('portfolio.read', 1, { outcome: 'success', initialized: String(state.initialized) });
    return jsonResponse({ ok: true, ...state });
  } catch (err) {
    metric('portfolio.read', 1, { outcome: 'error' });
    return jsonResponse({ ok: false, error: err.message || 'Failed to read cloud portfolio' }, 500);
  } finally {
    metric('portfolio.read.duration_ms', Math.round(performance.now() - startedAt));
  }
}

export async function POST(request) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const auth = verifyAdminPin(request, body.pin);
    if (!auth.ok) {
      metric('portfolio.updated', 1, { outcome: 'unauthorized' });
      return jsonResponse({ ok: false, error: auth.error }, auth.status);
    }

    if (!body.profil || typeof body.profil !== 'object') {
      return jsonResponse({ ok: false, error: 'Missing profil object in request body.' }, 400);
    }

    const existing = await getCloudState();
    const cvToKeep = body.cv !== undefined ? body.cv : existing.cv || null;
    const saved = await saveCloudState({ profil: body.profil, cv: cvToKeep });

    metric('portfolio.updated', 1, { outcome: 'success' });
    return jsonResponse({ ok: true, ...saved });
  } catch (err) {
    metric('portfolio.updated', 1, { outcome: 'error' });
    return jsonResponse({ ok: false, error: err.message || 'Failed to save portfolio' }, 500);
  } finally {
    metric('portfolio.updated.duration_ms', Math.round(performance.now() - startedAt));
  }
}
