// POST /api/ask — same-origin write gateway.
// The browser can no longer post to ntfy directly (ntfy rejects requests that
// carry an Origin header and the rejection has no CORS headers), so the app
// posts here and this Function forwards server-side.
const ALLOWED_TYPES = new Set(['decision', 'hire', 'question', 'stock']);
const ALLOWED_ACTIONS = new Set(['watch_add', 'watch_remove', 'close', 'bought', 'sold']);
const ALLOWED_TITLES = new Set(['office-decision', 'office-hire', 'office-question', 'office-stock']);
const MAX_BODY = 4000;
const TOPIC = 'https://ntfy.sh/egal-office-q-1a71c131fd0aa1e6';

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('origin') || '';
  const site = request.headers.get('sec-fetch-site') || '';
  if (origin && !/^https:\/\/([a-z0-9-]+\.)?my-trades\.pages\.dev$/.test(origin)) return json({ ok: false, error: 'forbidden' }, 403);
  if (site && site !== 'same-origin') return json({ ok: false, error: 'forbidden' }, 403);

  const raw = await request.text();
  if (!raw || raw.length > MAX_BODY) return json({ ok: false, error: 'bad_size' }, 413);

  let msg;
  try { msg = JSON.parse(raw); } catch { return json({ ok: false, error: 'bad_json' }, 400); }
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return json({ ok: false, error: 'bad_shape' }, 400);
  if (!ALLOWED_TYPES.has(String(msg.type || ''))) return json({ ok: false, error: 'bad_type' }, 400);
  if (msg.type === 'stock' && !ALLOWED_ACTIONS.has(String(msg.action || ''))) return json({ ok: false, error: 'bad_action' }, 400);
  if (msg.type === 'stock' && !/^[A-Z]{2,10}$/.test(String(msg.ticker || ''))) return json({ ok: false, error: 'bad_ticker' }, 400);

  const title = String(request.headers.get('title') || '');
  if (!ALLOWED_TITLES.has(title)) return json({ ok: false, error: 'bad_title' }, 400);

  let upstream;
  try {
    upstream = await fetch((env && env.NTFY_URL) || TOPIC, {
      method: 'POST',
      headers: { Title: title, 'Content-Type': 'text/plain; charset=utf-8' },
      body: raw,
    });
  } catch { return json({ ok: false, error: 'upstream_unreachable' }, 502); }
  if (!upstream.ok) return json({ ok: false, error: 'upstream_' + upstream.status }, 502);
  return json({ ok: true });
}

export async function onRequest({ request }) {
  return json({ ok: false, error: 'method_not_allowed' }, request.method === 'OPTIONS' ? 204 : 405);
}
