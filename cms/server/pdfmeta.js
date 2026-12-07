// Reads article metadata from a PDF: title, authors, abstract, keywords, DOI, pages, journal, volume/number/year.
// Uses the text layer (font sizes + position) first, then the PDF's document properties as a fallback.
// Scanned PDFs without a text layer return little or nothing; the CMS flags those fields for manual entry.
import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const ws = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const norm = (s) => ws(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// ---- text layer -> lines with font size -----------------------------------
async function readLines(doc, maxPages) {
  const pages = [];
  for (let n = 1; n <= Math.min(doc.numPages, maxPages); n++) {
    const page = await doc.getPage(n);
    const [, , , pageHeight] = page.view;
    const { items } = await page.getTextContent();
    const rows = [];
    for (const it of items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4];
      const size = Math.round(Math.max(it.height, Math.hypot(it.transform[2], it.transform[3])) * 10) / 10;
      // superscripts sit ~0.35em above the baseline: keep them on the same line
      let row = rows.find((r) => Math.abs(r.y - y) < Math.max(2, Math.max(r.size, size) * 0.45));
      if (!row) rows.push(row = { y, size, items: [] });
      if (size > row.size) { row.size = size; row.y = y; }
      row.items.push({ x, y, w: it.width, str: it.str, size });
    }
    const lines = rows.sort((a, b) => b.y - a.y).map((r) => {
      r.items.sort((a, b) => a.x - b.x);
      // main font size of the line = size of most characters
      const bySize = {};
      for (const it of r.items) bySize[it.size] = (bySize[it.size] || 0) + it.str.length;
      const size = Number(Object.entries(bySize).sort((a, b) => b[1] - a[1])[0][0]);
      let text = '', end = null;
      for (const it of r.items) {
        // drop superscript markers (1, 2,*, a, †) — small text of a few characters
        const raised = it.y - r.y > size * 0.15;
        if (ws(it.str).length <= 4 && (it.size < size * 0.75 || (raised && it.size < size * 0.95))) { end = it.x + it.w; continue; }
        if (end !== null && it.x - end > it.size * 0.15 && !text.endsWith(' ') && !it.str.startsWith(' ')) text += ' ';
        text += it.str; end = it.x + it.w;
      }
      return { text: ws(text), size, y: r.y, top: r.y > pageHeight * 0.92, bottom: r.y < pageHeight * 0.08 };
    });
    pages.push(lines.filter((l) => l.text));
  }
  return pages;
}

// ---- field rules ------------------------------------------------------------
const RE = {
  abstract: /^\s*(abstract|summary)\b\s*[:.\-—–]?\s*/i,
  keywords: /^\s*(key\s*-?\s*words?|index\s+terms)\s*[:：.\-—–]*\s*/i,
  section: /^\s*((\d+|[IVX]+)\s*\.?\s+)?(introduction|background|methods?|materials|results)\b/i,
  affiliation: /(universit|institut|department|faculty|college|school|academy|laborator|cent(er|re)\b|corresponding|e-?mail|@)/i,
  doi: /\b(10\.\d{4,9}\/[^\s"<>]+)/i,
  volNo: /vol(?:ume)?\.?\s*(\d+)\s*[,;:]?\s*(?:no|issue|iss|number|n°)\.?\s*(\d+)/i,
  pages: /\bpp?\.?\s*(\d+)\s*[-–—]\s*(\d+)/i,
  year: /\b(19[5-9]\d|20\d\d)\b/,
  junkTitle: /^(microsoft word|untitled|document\d*$)|\.(docx?|pdf|tex|indd)$/i,
};

function cleanAuthors(s) {
  return ws(String(s)
    .replace(/\s+and\s+|\s*&\s*/gi, ', ')
    .replace(/[*†‡§¶#]+/g, '')
    .replace(/(\p{L})\s?\d+(,\d+)*(?=\s*(,|$))/gu, '$1') // inline markers: Rossi1, Lin2,3
    .replace(/\s*,\s*,+/g, ',')
    .replace(/^,|,$/g, ''))
    .split(/\s*,\s*/).filter((n) => n && /\p{L}/u.test(n)).join(', ');
}

const titleCase = (s) => (s === s.toUpperCase() && /[A-Z]{4}/.test(s)
  ? s.toLowerCase().replace(/(^|[\s:(\-—–])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
    .replace(/\b(A|An|And|As|At|By|For|From|In|Into|Of|On|Or|The|To|With)\b/g, (w, _x, i) => (i === 0 ? w : w.toLowerCase()))
    .replace(/: (\p{Ll})/gu, (m, c) => `: ${c.toUpperCase()}`)
  : s);

function collectUntil(lines, start, stop, maxChars = 4000) {
  const parts = [];
  for (let i = start; i < lines.length; i++) {
    if (stop(lines[i], i)) break;
    parts.push(lines[i].text);
    if (parts.join(' ').length > maxChars) break;
  }
  return ws(parts.join(' ').replace(/(\p{Ll})- (\p{Ll})/gu, '$1$2'));
}

/**
 * @param {string} file   path to the PDF
 * @param {{ journals?: {id,name,issn}[], folder?: string }} ctx
 */
export async function extractMetadata(file, { journals = [], folder = '' } = {}) {
  const out = { title: null, authors: null, abstract: null, keywords: null, doi: null, pages: null,
    journal_id: null, volume: null, number: null, year: null, published_at: null, page_count: null, found: [] };
  const set = (k, v) => { v = typeof v === 'string' ? ws(v) : v; if (v !== null && v !== undefined && v !== '' && out[k] == null) { out[k] = v; out.found.push(k); } };

  let doc;
  try {
    doc = await getDocument({ data: new Uint8Array(fs.readFileSync(file)), isEvalSupported: false, useSystemFonts: true, verbosity: 0 }).promise;
  } catch (err) {
    out.error = `Could not read PDF: ${err.message}`;
    return out;
  }
  out.page_count = doc.numPages;
  const info = (await doc.getMetadata().catch(() => null))?.info || {};
  const pages = await readLines(doc, 2);
  const first = pages[0] || [];
  const allText = pages.flat().map((l) => l.text).join('\n');
  const edgeText = pages.flat().filter((l) => l.top || l.bottom).map((l) => l.text).join('\n');

  // Journal: ISSN match is the strongest signal, then the longest journal name found in the text.
  const textNorm = norm(allText);
  const byIssn = journals.find((j) => j.issn && allText.includes(j.issn));
  const byName = journals.filter((j) => j.name && textNorm.includes(norm(j.name))).sort((a, b) => b.name.length - a.name.length)[0];
  set('journal_id', (byIssn || byName)?.id ?? null);

  // Volume / number / year / pages / DOI — prefer running heads and footers, then anywhere on the first pages.
  for (const src of [edgeText, allText]) {
    const vn = RE.volNo.exec(src);
    if (vn) { set('volume', Number(vn[1])); set('number', Number(vn[2])); }
    const near = vn ? src.slice(vn.index, vn.index + 60) : '';
    const y = RE.year.exec(near) || (src === edgeText ? RE.year.exec(src) : null);
    if (y) set('year', Number(y[1]));
    const pp = RE.pages.exec(src);
    if (pp && Number(pp[2]) >= Number(pp[1])) set('pages', `${pp[1]}-${pp[2]}`);
  }
  const doi = RE.doi.exec(allText) || RE.doi.exec(info.Subject || '');
  if (doi) set('doi', doi[1].replace(/[.,;)\]]+$/, ''));

  // Body lines of page 1, without running heads/footers and journal mastheads.
  const isMasthead = (l) => RE.volNo.test(l.text) || /\bissn\b/i.test(l.text) || /^(journal|proceedings|transactions)\b/i.test(l.text)
    || journals.some((j) => norm(l.text).includes(norm(j.name)));
  const body = first.filter((l) => !l.top && !l.bottom && !isMasthead(l));
  const absIdx = body.findIndex((l) => RE.abstract.test(l.text));
  const kwIdx = body.findIndex((l) => RE.keywords.test(l.text));
  const secIdx = body.findIndex((l) => RE.section.test(l.text) && l.text.length < 60);
  const headEnd = [absIdx, kwIdx, secIdx].filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? Math.min(body.length, 12);

  // Title: the largest text before the abstract; consecutive lines in the same size.
  const head = body.slice(0, headEnd);
  if (head.length) {
    const max = Math.max(...head.map((l) => l.size));
    const bodySize = (() => { const c = {}; for (const l of first) c[l.size] = (c[l.size] || 0) + l.text.length; return Number(Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || 0); })();
    if (max > bodySize + 0.5) {
      const start = head.findIndex((l) => Math.abs(l.size - max) < 0.6);
      let end = start;
      while (end + 1 < head.length && Math.abs(head[end + 1].size - max) < 0.6) end++;
      const title = head.slice(start, end + 1).map((l) => l.text).join(' ');
      if (title.length >= 8 && title.length <= 400) set('title', titleCase(title.replace(/[*†]+$/, '')));
      // Authors: the next lines until affiliations, a blank-size change or the abstract.
      const names = [];
      for (let i = end + 1; i < head.length && names.length < 3; i++) {
        const l = head[i];
        if (RE.affiliation.test(l.text) || /^\s*(\d|[a-f*†])\s*\p{L}/u.test(l.text) && RE.affiliation.test(l.text)) break;
        if (l.size > max - 0.5) break;
        if (names.length && Math.abs(l.size - head[i - 1].size) > 0.6) break;
        if (/\d{4}|received|accepted|published|doi/i.test(l.text)) break;
        if (!/\p{L}{2}/u.test(l.text)) continue;
        names.push(l.text);
      }
      const authors = cleanAuthors(names.join(', '));
      if (authors && authors.length < 500) set('authors', authors);
    }
  }

  // Abstract: text after the "Abstract" heading until keywords / first section / a bigger heading.
  if (absIdx >= 0) {
    const firstLine = body[absIdx].text.replace(RE.abstract, '');
    const rest = collectUntil(body, absIdx + 1, (l) => RE.keywords.test(l.text) || (RE.section.test(l.text) && l.text.length < 60));
    const abstract = ws(`${firstLine} ${rest}`);
    if (abstract.length > 40) set('abstract', abstract);
  }
  // Keywords: rest of the "Keywords" line (+ a continuation line), split on ; or ,
  if (kwIdx >= 0) {
    let kw = body[kwIdx].text.replace(RE.keywords, '');
    const next = body[kwIdx + 1];
    if (next && !RE.section.test(next.text) && Math.abs(next.size - body[kwIdx].size) < 0.6 && /[,;]\s*$/.test(kw)) kw += ` ${next.text}`;
    const list = kw.split(/\s*[;,·•]\s*/).map((k) => k.replace(/[.\s]+$/, '')).filter((k) => k && k.length < 80);
    if (list.length) set('keywords', list.join(', '));
  }

  // Fallbacks: document properties.
  if (info.Title && !RE.junkTitle.test(ws(info.Title)) && ws(info.Title).length >= 8) set('title', info.Title);
  if (info.Author && !/^(user|admin|author|owner|unknown)$/i.test(ws(info.Author))) set('authors', cleanAuthors(info.Author));
  if (info.Keywords) set('keywords', String(info.Keywords).split(/\s*[;,]\s*/).filter(Boolean).join(', '));

  // Folder named like 2026-12 or 2026_12 gives year and publication month.
  const m = /^(\d{4})[-_. ]?(\d{1,2})\b/.exec(folder);
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) {
    set('year', Number(m[1]));
    set('published_at', `${m[1]}-${String(m[2]).padStart(2, '0')}-01`);
  }
  if (!allText.trim()) out.error = 'No text layer (scanned PDF?) — enter the details by hand.';
  await doc.destroy();
  return out;
}
