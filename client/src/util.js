// Date-only values ("2026-09-10") are calendar dates: parse them as local dates, not UTC midnight,
// otherwise they show one day early in timezones behind UTC.
const toDate = (d) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d).slice(0, 10));
  return m && String(d).length <= 10 ? new Date(+m[1], m[2] - 1, +m[3]) : new Date(d);
};
export const fmtDate = (d) => (d ? toDate(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '');
export const issueLabel = (i) => `Vol. ${i.volume}, No. ${i.number} (${i.year})`;
// "2026.9.10." — the dotted date style used on the home page lists.
export const fmtDot = (d) => {
  if (!d) return '';
  const t = toDate(d);
  return Number.isNaN(t.getTime()) ? '' : `${t.getFullYear()}.${t.getMonth() + 1}.${t.getDate()}.`;
};
// "Kim Un Nam, et al" — first author, plus "et al" when there are more.
export const firstAuthor = (s = '') => {
  const names = String(s).split(/\s*(?:[,;&]|\band\b)\s*/).filter(Boolean);
  return names.length > 1 ? `${names[0]}, et al` : names[0] || '';
};
