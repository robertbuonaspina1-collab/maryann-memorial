// Everything under /desk is for the family only. Cloudflare Access asks for a one-time code by email first;
// this check makes sure the request really came through Access and the email is on the family list.
import { json } from '../_lib/util.js';
let CERTS = { at: 0, keys: [] };

function b64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
async function keys(team) {
  if (Date.now() - CERTS.at < 3600e3 && CERTS.keys.length) return CERTS.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`); const j = await r.json();
  CERTS = { at: Date.now(), keys: j.keys || [] }; return CERTS.keys;
}
function cookie(req, name) { const m = (req.headers.get('Cookie') || '').match(new RegExp('(?:^|; )' + name + '=([^;]+)')); return m ? m[1] : ''; }

export async function verifyAccess(request, env) {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ADMIN_EMAILS) return null;     // not set up: nobody gets in
  const token = request.headers.get('Cf-Access-Jwt-Assertion') || cookie(request, 'CF_Authorization');
  if (!token) return null;
  const [h, p, s] = token.split('.'); if (!h || !p || !s) return null;
  let head, body; try { head = JSON.parse(new TextDecoder().decode(b64u(h))); body = JSON.parse(new TextDecoder().decode(b64u(p))); } catch (e) { return null; }
  const jwk = (await keys(env.ACCESS_TEAM_DOMAIN)).find(k => k.kid === head.kid); if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(h + '.' + p)); if (!ok) return null;
  const aud = Array.isArray(body.aud) ? body.aud : [body.aud];
  if (!aud.includes(env.ACCESS_AUD)) return null;
  if (!body.exp || body.exp * 1000 < Date.now()) return null;
  if (body.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
  const email = String(body.email || '').toLowerCase();
  const allowed = String(env.ADMIN_EMAILS).toLowerCase().split(/[\s,]+/).filter(Boolean);
  return allowed.includes(email) ? email : null;
}

export async function onRequest(ctx) {
  const email = await verifyAccess(ctx.request, ctx.env);
  if (!email) {
    if (new URL(ctx.request.url).pathname.startsWith('/desk/api/')) return json({ ok: false, message: 'Not signed in.' }, 401);
    return new Response('This page is for the family. Please sign in through the link the family uses.', { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  ctx.data.email = email;
  const res = await ctx.next();
  const out = new Response(res.body, res); out.headers.set('Cache-Control', 'no-store'); out.headers.set('X-Robots-Tag', 'noindex'); return out;
}
