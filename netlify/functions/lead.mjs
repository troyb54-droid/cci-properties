// Every message sent from a ccirents.com form (contact, waitlist, review, tour,
// referral, move-in date picks) comes here first.
//   1. A full copy is saved in Netlify Blobs (store "leads"). Netlify's spam filter
//      can't hide it there. To read: Netlify > ccirents > Data & Storage > Blobs > leads.
//   2. The message is then passed on to Netlify Forms, which emails CCI mail for
//      every message that its spam filter lets through.
// The page falls back to posting straight to Netlify Forms if this function fails.
// Nothing here is readable from a public address.
import { getStore } from '@netlify/blobs';

const FORMS = new Set(['contact', 'tour', 'referral', 'application']);
const MAX_FIELD = 5000;

export const storeName = (context) => {
  const c = context && context.deploy && context.deploy.context;
  return c === 'production' ? 'leads' : 'leads-preview';
};

export default async (req, context) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  let params;
  try { params = new URLSearchParams(await req.text()); } catch (e) { return new Response('Bad request', { status: 400 }); }

  const form = params.get('form-name') || '';
  if (!FORMS.has(form)) return new Response('Unknown form', { status: 400 });

  const fields = {};
  for (const [k, v] of params) {
    if (k === 'form-name' || k === 'bot-field') continue;
    fields[k] = String(v).slice(0, MAX_FIELD);
  }
  const bot = !!(params.get('bot-field') || '').trim();
  const at = new Date().toISOString();
  const key = at.replace(/[:.]/g, '-') + '-' + Math.random().toString(36).slice(2, 8);

  // 1. Keep a copy first, so nothing is lost even if Netlify Forms flags it.
  let saved = false;
  try {
    await getStore({ name: storeName(context), consistency: 'strong' }).setJSON(key, {
      at, form, bot, fields,
      from: { country: context && context.geo && context.geo.country && context.geo.country.code || '', referrer: req.headers.get('referer') || '' },
    });
    saved = true;
  } catch (e) {
    console.error('lead: could not save copy', e);
  }

  // Bots that fill the hidden field get no further, as before.
  if (bot) return Response.json({ ok: true });

  // 2. Pass it on to Netlify Forms (same names and fields the page always sent).
  let forwarded = false;
  try {
    const body = new URLSearchParams({ 'form-name': form, ...fields });
    const origin = new URL(req.url).origin;
    const r = await fetch(origin + '/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    forwarded = r.ok;
    if (!r.ok) console.error('lead: Netlify Forms answered', r.status);
  } catch (e) {
    console.error('lead: could not pass on to Netlify Forms', e);
  }

  // If neither worked, tell the page so it can fall back.
  if (!saved && !forwarded) return new Response('Not delivered', { status: 502 });
  return Response.json({ ok: true, saved, forwarded });
};

export const config = { path: '/api/lead' };
