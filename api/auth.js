import { metric } from '@vercel/functions';
import { verifyAdminPin, jsonResponse } from '../lib/sqlite-store.js';

export async function POST(request) {
  try {
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const auth = verifyAdminPin(request, body.pin);
    if (!auth.ok) {
      metric('portfolio.admin_auth', 1, { outcome: 'rejected' });
      return jsonResponse({ ok: false, error: auth.error }, auth.status);
    }

    metric('portfolio.admin_auth', 1, { outcome: 'success' });
    return jsonResponse({ ok: true });
  } catch (err) {
    metric('portfolio.admin_auth', 1, { outcome: 'error' });
    return jsonResponse({ ok: false, error: err.message || 'Auth check failed' }, 500);
  }
}
