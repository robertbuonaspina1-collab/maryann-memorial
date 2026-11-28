import { json, listItems } from '../_lib/util.js';
const PUBLIC = ['id', 'date', 'time', 'tz', 'church', 'address', 'intention', 'status', 'note', 'arrangedBy', 'link'];
export async function onRequestGet({ env }) {
  const all = await listItems(env.DB, 'masses');
  const masses = all.map(m => { const o = {}; PUBLIC.forEach(k => { if (m[k] != null) o[k] = m[k]; }); return o; });
  return json({ ok: true, masses }, 200, { 'Cache-Control': 'public, max-age=30' });
}
