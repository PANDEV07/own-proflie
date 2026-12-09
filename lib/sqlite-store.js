// SQLite (sqlite/sqlite via sql.js WASM) + Vercel Blob persistence layer
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { put, list } from '@vercel/blob';
import initSqlJs from 'sql.js';

const require = createRequire(import.meta.url);

export const STATE_BLOB_PATH = 'portfolio/state.json';
export const SQLITE_BLOB_PATH = 'portfolio/database.sqlite';

export const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    nama_lengkap TEXT DEFAULT '',
    nama_panggilan TEXT DEFAULT '',
    peran TEXT DEFAULT '',
    lokasi TEXT DEFAULT '',
    tagline TEXT DEFAULT '',
    tentang TEXT DEFAULT '',
    foto TEXT DEFAULT '',
    github_username TEXT DEFAULT '',
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kategori TEXT DEFAULT 'hard',
    name TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS timeline (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kategori TEXT NOT NULL CHECK (kategori IN ('pendidikan', 'pengalaman', 'organisasi')),
    judul TEXT NOT NULL,
    institusi TEXT DEFAULT '',
    periode TEXT DEFAULT '',
    deskripsi TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS github_repos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    html_url TEXT NOT NULL,
    homepage TEXT DEFAULT '',
    language TEXT DEFAULT '',
    stargazers_count INTEGER DEFAULT 0,
    forks_count INTEGER DEFAULT 0,
    updated_at TEXT DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    label TEXT NOT NULL,
    value TEXT NOT NULL,
    url TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS cv_files (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER DEFAULT 0,
    blob_url TEXT NOT NULL,
    uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`;

let sqlPromise = null;

async function getSqlEngine() {
  if (!sqlPromise) {
    const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
    const wasmBinary = fs.readFileSync(wasmPath);
    sqlPromise = initSqlJs({ wasmBinary });
  }
  return sqlPromise;
}

function sha256(str) {
  return crypto.createHash('sha256').update(String(str || ''), 'utf8').digest();
}

export function verifyAdminPin(request, bodyPin) {
  const configured = process.env.ADMIN_PIN;
  if (!configured) {
    return { ok: false, status: 503, error: 'ADMIN_PIN is not configured on the server.' };
  }
  const provided = request.headers.get('x-admin-pin') || bodyPin || '';
  if (!provided) {
    return { ok: false, status: 401, error: 'Admin PIN is required.' };
  }
  const a = sha256(configured);
  const b = sha256(provided);
  if (!crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'Invalid Admin PIN.' };
  }
  return { ok: true };
}

export function hasBlobConfig() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function getCloudState() {
  if (!hasBlobConfig()) {
    return { initialized: false, cloudEnabled: false };
  }

  const { blobs } = await list({ prefix: 'portfolio/' });
  const stateBlob = blobs.find((b) => b.pathname === STATE_BLOB_PATH);
  const sqliteBlob = blobs.find((b) => b.pathname === SQLITE_BLOB_PATH);

  if (!stateBlob) {
    return {
      initialized: false,
      cloudEnabled: true,
      sqliteUrl: sqliteBlob ? sqliteBlob.url : null
    };
  }

  const resp = await fetch(stateBlob.url, { cache: 'no-store' });
  if (!resp.ok) {
    return { initialized: false, cloudEnabled: true };
  }
  const payload = await resp.json();
  return {
    initialized: true,
    cloudEnabled: true,
    profil: payload.profil || null,
    cv: payload.cv || null,
    sqliteUrl: sqliteBlob ? sqliteBlob.url : payload.sqliteUrl || null,
    sqliteVersion: payload.sqliteVersion || '3.x',
    updatedAt: payload.updatedAt || stateBlob.uploadedAt
  };
}

export async function buildSqliteBinary({ profil, cv }) {
  const SQL = await getSqlEngine();
  const db = new SQL.Database();
  db.run(SCHEMA_SQL);

  const verRes = db.exec('SELECT sqlite_version();');
  const sqliteVersion = verRes[0] && verRes[0].values[0] ? String(verRes[0].values[0][0]) : '3.x';

  db.run('BEGIN TRANSACTION;');
  try {
    db.run(
      `INSERT INTO profile (id, nama_lengkap, nama_panggilan, peran, lokasi, tagline, tentang, foto, github_username, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP);`,
      [
        profil.namaLengkap || '',
        profil.namaPanggilan || '',
        profil.peran || '',
        profil.lokasi || '',
        profil.tagline || '',
        profil.tentang || '',
        profil.foto || '',
        profil.githubUsername || 'PANDEV07'
      ]
    );

    let sOrder = 0;
    (profil.keahlian || []).forEach((s) => {
      db.run("INSERT INTO skills (kategori, name, sort_order) VALUES ('hard', ?, ?);", [String(s), sOrder++]);
    });
    (profil.softSkills || []).forEach((s) => {
      db.run("INSERT INTO skills (kategori, name, sort_order) VALUES ('soft', ?, ?);", [String(s), sOrder++]);
    });

    let tOrder = 0;
    (profil.pengalaman || []).forEach((i) => {
      db.run(
        "INSERT INTO timeline (kategori, judul, institusi, periode, deskripsi, sort_order) VALUES ('pengalaman', ?, ?, ?, ?, ?);",
        [i.judul || '', i.institusi || '', i.periode || '', i.deskripsi || '', tOrder++]
      );
    });
    (profil.pendidikan || []).forEach((i) => {
      db.run(
        "INSERT INTO timeline (kategori, judul, institusi, periode, deskripsi, sort_order) VALUES ('pendidikan', ?, ?, ?, ?, ?);",
        [i.judul || '', i.institusi || '', i.periode || '', i.deskripsi || '', tOrder++]
      );
    });
    (profil.organisasi || []).forEach((i) => {
      db.run(
        "INSERT INTO timeline (kategori, judul, institusi, periode, deskripsi, sort_order) VALUES ('organisasi', ?, ?, ?, ?, ?);",
        [i.judul || '', i.institusi || '', i.periode || '', i.deskripsi || '', tOrder++]
      );
    });

    (profil.proyek || []).forEach((r) => {
      db.run(
        'INSERT INTO github_repos (name, description, html_url, homepage, language, stargazers_count, forks_count, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);',
        [
          r.name || '',
          r.description || '',
          r.html_url || '',
          r.homepage || '',
          r.language || '',
          Number(r.stargazers_count) || 0,
          Number(r.forks_count) || 0,
          r.updated_at || ''
        ]
      );
    });

    (profil.kontak || []).forEach((c, idx) => {
      db.run('INSERT INTO contacts (label, value, url, sort_order) VALUES (?, ?, ?, ?);', [
        c.label || 'Contact',
        c.value || '',
        c.url || '',
        idx
      ]);
    });

    if (cv && cv.url) {
      db.run(
        'INSERT INTO cv_files (id, filename, mime_type, size_bytes, blob_url, uploaded_at) VALUES (1, ?, ?, ?, ?, CURRENT_TIMESTAMP);',
        [cv.filename || 'resume.pdf', cv.mimeType || 'application/pdf', Number(cv.sizeBytes) || 0, cv.url]
      );
    }

    db.run("INSERT INTO settings (key, value) VALUES ('storage', 'vercel-blob-sqlite');");
    db.run('COMMIT;');

    const binary = db.export();
    db.close();
    return { binary, sqliteVersion };
  } catch (err) {
    db.run('ROLLBACK;');
    db.close();
    throw err;
  }
}

export async function saveCloudState({ profil, cv }) {
  if (!hasBlobConfig()) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured on the server.');
  }

  const { binary, sqliteVersion } = await buildSqliteBinary({ profil, cv });
  const updatedAt = new Date().toISOString();

  const sqliteBlob = await put(SQLITE_BLOB_PATH, Buffer.from(binary), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/x-sqlite3',
    cacheControlMaxAge: 0
  });

  const payload = {
    profil,
    cv: cv || null,
    sqliteUrl: sqliteBlob.url,
    sqliteVersion,
    updatedAt
  };

  await put(STATE_BLOB_PATH, JSON.stringify(payload), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 0
  });

  return payload;
}

export function jsonResponse(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store, max-age=0'
    }
  });
}
