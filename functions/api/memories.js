import { json, listItems } from '../_lib/util.js';
// Published memories only, without private fields.
export async function onRequestGet({ env }) {
  const all = await listItems(env.DB, 'memories', 'published');
  const memories = all.filter(m => m.text).map(m => ({ id: m.id, name: m.name || '', relationship: m.relationship || '', year: m.year || '', text: m.text, createdAt: m.createdAt || '', status: 'published' }));
  return json({ ok: true, memories }, 200, { 'Cache-Control': 'public, max-age=30' });
}
