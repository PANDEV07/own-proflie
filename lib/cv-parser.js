// Shared CV parser for PDF extracted text, TXT/MD, and JSON resumes.

function cleanStr(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function toTitleCaseIfAllCaps(str) {
  const s = cleanStr(str);
  if (!s) return '';
  if (s === s.toUpperCase() && /[A-Z]/.test(s)) {
    return s
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return s;
}

const DATE_RANGE_RE =
  /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{4}\s*[-–—]\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{4}|Present|Now|Current)|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)\d{2}|Present|Now|Current))/i;

const SECTION_HEADINGS = [
  { key: 'about', re: /^(about(\s+me)?|summary|profile|professional\s+summary|objective|tentang(\s+saya)?)$/i },
  { key: 'pengalaman', re: /^(work\s+experiences?|experiences?|professional\s+experience|employment(\s+history)?|pengalaman(\s+kerja)?)$/i },
  { key: 'pendidikan', re: /^(education(\s+level)?|academic(\s+background)?|pendidikan|riwayat\s+pendidikan)$/i },
  { key: 'organisasi', re: /^(organisational\s+experiences?|organizational\s+experiences?|organizations?|leadership(\s+experience)?|organisasi)$/i },
  { key: 'skills', re: /^(skills.*|technical\s+skills?|keahlian|competencies)$/i },
  { key: 'contacts', re: /^(contact(\s+info(rmation)?)?|kontak)$/i }
];

function parseTimelineBlocks(lines, isEducation) {
  const items = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Pipe-delimited format: Role | Institution | Period | Description
    if (line.includes('|') && line.split('|').length >= 3) {
      if (current) items.push(current);
      const parts = line.replace(/^[-•*]\s*/, '').split('|').map(cleanStr);
      items.push({
        judul: parts[0] || '',
        institusi: parts[1] || '',
        periode: parts[2] || '',
        deskripsi: parts.slice(3).join(' | ')
      });
      current = null;
      continue;
    }

    const dm = line.match(DATE_RANGE_RE);
    const isBullet = /^[-•*▪▫]\s+/.test(line);

    if (dm && !isBullet) {
      if (current) items.push(current);
      const periode = dm[1].trim();
      const beforeDate = line.replace(dm[0], '').replace(/[-–—,\s]+$/, '').trim();
      current = {
        judul: '',
        institusi: beforeDate.replace(/\s*-\s*/, ' · '),
        periode,
        deskripsi: ''
      };
      continue;
    }

    if (!current) {
      current = { judul: line.replace(/^[-•*]\s*/, ''), institusi: '', periode: '', deskripsi: '' };
      continue;
    }

    if (!current.judul && !isBullet && line.length <= 90) {
      current.judul = line;
    } else {
      const cleanedBullet = line.replace(/^[-•*▪▫]\s*/, '• ');
      current.deskripsi = current.deskripsi
        ? current.deskripsi + '\n' + cleanedBullet
        : cleanedBullet;
    }
  }

  if (current) items.push(current);

  return items
    .map((item) => {
      if (isEducation && !item.judul && item.deskripsi) {
        const firstLine = item.deskripsi.split('\n')[0];
        return {
          ...item,
          judul: firstLine.replace(/^•\s*/, ''),
          deskripsi: item.deskripsi.split('\n').slice(1).join('\n')
        };
      }
      return item;
    })
    .filter((i) => i.judul || i.institusi);
}

function parseSkillsLines(lines) {
  const hard = [];
  const soft = [];
  let mode = 'hard';

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) continue;

    if (/soft\s*skills?\s*:/i.test(line)) {
      mode = 'soft';
      line = line.replace(/^[-•*]?\s*soft\s*skills?\s*:\s*/i, '').trim();
    } else if (/hard\s*skills?\s*:/i.test(line)) {
      mode = 'hard';
      line = line.replace(/^[-•*]?\s*hard\s*skills?\s*:\s*/i, '').trim();
    }

    if (!line) continue;
    const cleaned = line.replace(/^[-•*▪▫]\s*/, '').trim();
    if (!cleaned) continue;

    // Split by comma only if line doesn't contain parenthesized comma list like "Microsoft Office (Word, Excel, PowerPoint)"
    const parts = /\([^)]*,[^)]*\)/.test(cleaned)
      ? [cleaned]
      : cleaned.split(/[;|•]|,(?![^()]*\))/).map(cleanStr).filter(Boolean);

    for (const skill of parts) {
      const normalized = skill.replace(/^Languange\s*:/i, 'Language:').trim();
      if (normalized.length > 0 && normalized.length <= 80) {
        if (mode === 'soft') soft.push(normalized);
        else hard.push(normalized);
      }
    }
  }

  return {
    hard: [...new Set(hard)],
    soft: [...new Set(soft)]
  };
}

export function parsePlainTextCv(text) {
  const lines = String(text || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const result = {
    namaLengkap: '',
    peran: '',
    lokasi: '',
    tentang: '',
    keahlian: [],
    softSkills: [],
    pengalaman: [],
    pendidikan: [],
    organisasi: [],
    kontak: []
  };

  if (!lines.length) return result;

  const buckets = {
    header: [],
    about: [],
    pengalaman: [],
    pendidikan: [],
    organisasi: [],
    skills: [],
    contacts: []
  };

  let currentSec = 'header';
  for (const line of lines) {
    const normalizedHeading = line.replace(/^#+\s*/, '').replace(/:$/, '').trim();
    const matched = SECTION_HEADINGS.find((h) => h.re.test(normalizedHeading));
    if (matched) {
      currentSec = matched.key;
      continue;
    }
    buckets[currentSec].push(line);
  }

  // Extract contacts from whole text
  const fullText = lines.join('\n');
  const seen = new Set();
  const pushContact = (label, value, url) => {
    const key = (value || url).toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    result.kontak.push({ label, value, url });
  };

  const emailMatch = fullText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (emailMatch) pushContact('Email', emailMatch[0], 'mailto:' + emailMatch[0]);

  const phoneMatch = fullText.match(/(?:\+62|08)\d[\d\s-]{7,13}\d/);
  if (phoneMatch) {
    const rawPhone = phoneMatch[0].replace(/\s+/g, '');
    let waDigits = rawPhone.replace(/\D/g, '');
    if (waDigits.startsWith('0')) waDigits = '62' + waDigits.slice(1);
    pushContact('WhatsApp / Phone', rawPhone, 'https://wa.me/' + waDigits);
  }

  const liMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_.-]+/i);
  if (liMatch) {
    const cleanLi = liMatch[0].replace(/^https?:\/\/(www\.)?/i, '');
    pushContact('LinkedIn', cleanLi, 'https://www.' + cleanLi);
  }

  const ghMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_.-]+/i);
  if (ghMatch) {
    const cleanGh = ghMatch[0].replace(/^https?:\/\/(www\.)?/i, '');
    pushContact('GitHub', cleanGh, 'https://' + cleanGh);
  }

  // Header analysis: name + summary paragraph
  const headerTextLines = [];
  for (const line of buckets.header) {
    if (!result.namaLengkap && line.length <= 65 && !line.includes('@') && !/linkedin\.com|github\.com/i.test(line)) {
      result.namaLengkap = toTitleCaseIfAllCaps(line.replace(/^#+\s*/, ''));
      continue;
    }
    if (line.includes('@') || /linkedin\.com|github\.com/i.test(line) || /^(?:\+62|08)\d/.test(line)) {
      continue;
    }
    headerTextLines.push(line);
  }

  if (buckets.about.length) {
    result.tentang = buckets.about.join(' ');
  } else if (headerTextLines.length) {
    result.tentang = headerTextLines.join(' ');
  }

  // Timeline sections
  result.pengalaman = parseTimelineBlocks(buckets.pengalaman, false);
  result.pendidikan = parseTimelineBlocks(buckets.pendidikan, true);
  result.organisasi = parseTimelineBlocks(buckets.organisasi, false);

  // Reverse work experiences if oldest-first (e.g., Aug 2023 -> Oct 2025 - Present)
  if (
    result.pengalaman.length > 1 &&
    /present|now|current/i.test(result.pengalaman[result.pengalaman.length - 1].periode) &&
    !/present|now|current/i.test(result.pengalaman[0].periode)
  ) {
    result.pengalaman.reverse();
  }

  // Infer current role from newest experience if present
  if (result.pengalaman.length && result.pengalaman[0].judul) {
    result.peran = result.pengalaman[0].judul;
  }

  // Skills
  const skills = parseSkillsLines(buckets.skills);
  result.keahlian = skills.hard;
  result.softSkills = skills.soft;

  return result;
}

export function parseJsonCv(rawText) {
  const raw = JSON.parse(rawText);
  const basics = raw.basics || {};
  return {
    namaLengkap: cleanStr(raw.namaLengkap || raw.name || basics.name),
    namaPanggilan: cleanStr(raw.namaPanggilan || raw.nickname),
    peran: cleanStr(raw.peran || raw.role || basics.label),
    lokasi: cleanStr(raw.lokasi || raw.location || (basics.location && basics.location.city)),
    tagline: cleanStr(raw.tagline),
    tentang: cleanStr(raw.tentang || raw.about || raw.summary || basics.summary),
    keahlian: Array.isArray(raw.keahlian) ? raw.keahlian.map(cleanStr).filter(Boolean) : [],
    softSkills: Array.isArray(raw.softSkills) ? raw.softSkills.map(cleanStr).filter(Boolean) : [],
    pengalaman: Array.isArray(raw.pengalaman) ? raw.pengalaman : [],
    pendidikan: Array.isArray(raw.pendidikan) ? raw.pendidikan : [],
    organisasi: Array.isArray(raw.organisasi) ? raw.organisasi : [],
    kontak: Array.isArray(raw.kontak) ? raw.kontak : []
  };
}

export function mergeParsedCvIntoProfile(currentProfil, parsed) {
  const merged = { ...currentProfil };
  const updatedFields = [];

  const setIfPresent = (key, val) => {
    if (typeof val === 'string' && val.trim()) {
      merged[key] = val.trim();
      updatedFields.push(key);
    } else if (Array.isArray(val) && val.length > 0) {
      merged[key] = val;
      updatedFields.push(key);
    }
  };

  setIfPresent('namaLengkap', parsed.namaLengkap);
  setIfPresent('namaPanggilan', parsed.namaPanggilan);
  setIfPresent('lokasi', parsed.lokasi);
  setIfPresent('tagline', parsed.tagline);
  setIfPresent('tentang', parsed.tentang);
  setIfPresent('keahlian', parsed.keahlian);
  setIfPresent('softSkills', parsed.softSkills);
  setIfPresent('pengalaman', parsed.pengalaman);
  setIfPresent('pendidikan', parsed.pendidikan);
  setIfPresent('organisasi', parsed.organisasi);

  if (parsed.peran) {
    // Keep "Web Developer" flair if previously set and role doesn't mention it, or use parsed role
    merged.peran = parsed.peran;
    updatedFields.push('peran');
  }

  // Merge contacts without losing existing GitHub link if CV PDF omits GitHub
  if (Array.isArray(parsed.kontak) && parsed.kontak.length > 0) {
    const existingGh = (currentProfil.kontak || []).find((c) => /github/i.test(c.label) || /github\.com/i.test(c.url));
    const hasGh = parsed.kontak.some((c) => /github/i.test(c.label) || /github\.com/i.test(c.url));
    merged.kontak = !hasGh && existingGh ? [...parsed.kontak, existingGh] : parsed.kontak;
    updatedFields.push('kontak');
  }

  return { profil: merged, updatedFields };
}
