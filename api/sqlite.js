import { getCloudState, jsonResponse } from '../lib/sqlite-store.js';

export async function GET() {
  try {
    const state = await getCloudState();
    if (!state.sqliteUrl) {
      return jsonResponse({ ok: false, error: 'Cloud SQLite database has not been created yet.' }, 404);
    }

    const resp = await fetch(state.sqliteUrl, { cache: 'no-store' });
    if (!resp.ok) {
      return jsonResponse({ ok: false, error: 'Failed to fetch SQLite binary from Vercel Blob.' }, 502);
    }

    const arrayBuf = await resp.arrayBuffer();
    return new Response(arrayBuf, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-sqlite3',
        'Content-Disposition': 'attachment; filename="rangga-portfolio.sqlite"',
        'Cache-Control': 'no-store, max-age=0'
      }
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || 'Failed to download SQLite database' }, 500);
  }
}
