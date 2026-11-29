// Reads CCI's public Buildium rentals page and returns the units listed there,
// so ccirents.com shows what is listed in Buildium without anyone editing the site.
// GET /.netlify/functions/buildium-listings
//   -> { ok:true, listings:[{ address, listingId, avail }] }   avail = 'YYYY-MM-DD' or 'now' or ''
//   -> { ok:false, error }   when Buildium can't be read; the site then keeps its built-in list.
// Netlify's CDN keeps each answer for 15 minutes, so a change in Buildium shows within about that.

const BASE = 'https://cci2002.managebuilding.com';
const LIST = BASE + '/Resident/public/rentals';
const UA = 'ccirents.com listings sync (+https://ccirents.com)';

const strip = (html) => String(html || '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&#0?35;/g, '#').replace(/&amp;/g, '&')
  .replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/\s+/g, ' ').trim();

async function getText(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'text/html' }, signal: ctrl.signal, redirect: 'follow' });
    if (!r.ok) throw new Error('HTTP ' + r.status + ' from ' + url);
    return await r.text();
  } finally { clearTimeout(t); }
}

// Pulls each listing (id + address) from the rentals list page.
export function parseList(html) {
  const out = new Map();
  const re = /<a\b[^>]*href="[^"]*\/Resident\/public\/rentals\/(\d+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const id = Number(m[1]);
    const h = /<h3\b[^>]*>([\s\S]*?)<\/h3>/i.exec(m[2]);
    const address = strip(h ? h[1] : '');
    if (id && address && !out.has(id)) out.set(id, address);
  }
  return [...out].map(([listingId, address]) => ({ listingId, address }));
}

// Reads "Available 6/5/2027" (or "Available now") from a listing page.
export function parseAvail(html) {
  const text = strip(html);
  const d = /\bAvailable\s+(?:on\s+)?(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/i.exec(text);
  if (d) {
    let y = Number(d[3]); if (y < 100) y += 2000;
    return y + '-' + String(d[1]).padStart(2, '0') + '-' + String(d[2]).padStart(2, '0');
  }
  if (/\bAvailable\s+(now|immediately)\b/i.test(text)) return 'now';
  return '';
}

export async function readBuildium() {
  const html = await getText(LIST);
  // The page must look like Buildium's rentals page, or we don't trust an empty result.
  if (!/Resident\/public\/rentals/i.test(html) || !/<h1\b[^>]*>\s*Rentals\s*<\/h1>/i.test(html)) {
    throw new Error('rentals page did not look as expected');
  }
  const found = parseList(html);
  const listings = await Promise.all(found.map(async (l) => {
    try { return { ...l, avail: parseAvail(await getText(LIST + '/' + l.listingId)) }; }
    catch { return { ...l, avail: '' }; }
  }));
  return listings;
}

let memo = null; // { at, body } kept while this function instance stays warm

export default async (req) => {
  const debug = new URL(req.url).searchParams.has('debug');
  let body;
  if (!debug && memo && Date.now() - memo.at < 15 * 60 * 1000) {
    body = memo.body;
  } else {
    try {
      body = { ok: true, checkedAt: new Date().toISOString(), listings: await readBuildium() };
      memo = { at: Date.now(), body };
    } catch (e) {
      body = { ok: false, checkedAt: new Date().toISOString(), error: String(e && e.message || e) };
    }
  }
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' };
  if (body.ok && !debug) headers['Netlify-CDN-Cache-Control'] = 'public, durable, s-maxage=900, stale-while-revalidate=3600';
  else headers['Netlify-CDN-Cache-Control'] = 'no-store';
  return new Response(JSON.stringify(body), { status: 200, headers });
};
