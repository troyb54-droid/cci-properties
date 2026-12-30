// Once an hour: looks at Netlify Forms' spam list, and for each message that
// Netlify held as spam since the last check, sends a short heads-up through the
// "held-alert" form, which emails CCI mail like every other form.
// It needs a Netlify personal access token saved as the environment variable
// NETLIFY_API_TOKEN on the ccirents project. Without one it does nothing.
import { getStore } from '@netlify/blobs';

const API = 'https://api.netlify.com/api/v1';
const SITE_URL = process.env.URL || 'https://ccirents.com';

export const summarize = (s) => {
  const d = s.data || {};
  const name = d.name || s.name || 'No name given';
  const lines = [
    'Netlify held a website message as spam. It did not email you.',
    '',
    'Form: ' + (s.form_name || '—'),
    'Sent: ' + (s.created_at || '—'),
    'Name: ' + name,
    'Email: ' + (d.email || s.email || '—'),
    'Mobile phone: ' + (d.phone || '—'),
    '',
    'Read it in Netlify: ccirents > Forms > ' + (s.form_name || 'contact') + ' > Spam submissions.',
    'If it is real, mark it as not spam there and reply from CCI mail.',
  ];
  return { name, message: lines.join('\n') };
};

export default async () => {
  const token = process.env.NETLIFY_API_TOKEN;
  const siteId = process.env.SITE_ID;
  if (!token || !siteId) { console.log('held-check: no NETLIFY_API_TOKEN, skipping'); return; }

  const seen = getStore({ name: 'held-alerted', consistency: 'strong' });
  const r = await fetch(API + '/sites/' + siteId + '/submissions?state=spam&per_page=100', {
    headers: { Authorization: 'Bearer ' + token },
  });
  if (!r.ok) { console.error('held-check: Netlify API answered', r.status); return; }
  const list = await r.json();

  for (const s of list) {
    if (!s || !s.id || s.form_name === 'held-alert') continue;
    if (await seen.getMetadata(s.id)) continue;
    const { name, message } = summarize(s);
    const body = new URLSearchParams({ 'form-name': 'held-alert', subject: 'Held as spam: website message from ' + name, name, message });
    const p = await fetch(SITE_URL + '/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() });
    if (p.ok) await seen.set(s.id, s.created_at || '');
    else console.error('held-check: alert post answered', p.status);
  }
};

export const config = { schedule: '@hourly' };
