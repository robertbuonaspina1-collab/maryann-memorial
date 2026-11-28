// Shared helpers for the memorial site's API (Cloudflare Pages Functions + D1 + KV).
export function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
}
export function nowIso() { return new Date().toISOString(); }
export function sid(prefix) { return prefix + Date.now().toString(36) + crypto.getRandomValues(new Uint32Array(1))[0].toString(36); }
export function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max); }

// The same checks the page runs; the server's answer is the one that counts.
export function screen(text, name) {
  const t = (text || '').trim(), reasons = [];
  if (t.length < 12) reasons.push('short');
  if (/(https?:\/\/|www\.)\S+/i.test(t) || /\b\S+\.(com|net|org|ru|info|biz|xyz)\b/i.test(t)) reasons.push('link');
  if (/(.)\1{9,}/.test(t)) reasons.push('repeat');
  const letters = t.replace(/[^A-Za-z]/g, '');
  if (letters.length > 40 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7) reasons.push('caps');
  if (/\b(viagra|casino|crypto|bitcoin|loan offer|seo services|click here)\b/i.test(t)) reasons.push('spam-word');
  if (/[<>]/.test(t + (name || ''))) reasons.push('markup');
  return reasons;
}

export async function getItem(db, coll, id) {
  const r = await db.prepare('SELECT data FROM items WHERE coll = ?1 AND id = ?2').bind(coll, id).first();
  return r ? JSON.parse(r.data) : null;
}
export async function putItem(db, coll, id, data) {
  const t = nowIso();
  await db.prepare('INSERT INTO items (coll, id, data, status, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ' +
    'ON CONFLICT (coll, id) DO UPDATE SET data = excluded.data, status = excluded.status, updated_at = excluded.updated_at')
    .bind(coll, id, JSON.stringify(data), data.status || data.state || null, data.createdAt || t, t).run();
}
export async function listItems(db, coll, status) {
  const q = status
    ? db.prepare('SELECT id, data FROM items WHERE coll = ?1 AND status = ?2 ORDER BY created_at DESC').bind(coll, status)
    : db.prepare('SELECT id, data FROM items WHERE coll = ?1 ORDER BY created_at DESC').bind(coll);
  const { results } = await q.all();
  return (results || []).map(r => Object.assign({ id: r.id }, JSON.parse(r.data)));
}
