import { json, nowIso, sid, clean, screen, putItem } from '../_lib/util.js';

const MAX_FILE = 20 * 1024 * 1024;
const FILE_TYPES = /^(image\/(jpeg|png|gif|webp|heic|heif)|application\/pdf|audio\/(mpeg|mp4|x-m4a|wav|x-wav|aac)|video\/(mp4|quicktime))$/;

async function checkHuman(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return { configured: false, ok: false };
  if (!token) return { configured: true, ok: false };
  const fd = new FormData(); fd.append('secret', env.TURNSTILE_SECRET); fd.append('response', token); if (ip) fd.append('remoteip', ip);
  try { const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: fd }); const j = await r.json(); return { configured: true, ok: !!j.success }; }
  catch (e) { return { configured: true, ok: false }; }
}

export async function onRequestPost({ request, env }) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > MAX_FILE + 200000) return json({ ok: false, message: 'That file is larger than 20 MB. Please choose a smaller one or leave it out.' }, 413);
  let form;
  try { form = await request.formData(); } catch (e) { return json({ ok: false, message: 'This could not be read. Please try again.' }, 400); }
  const kind = form.get('kind');
  let d; try { d = JSON.parse(String(form.get('data') || '{}')); } catch (e) { d = null; }
  if (!d || (kind !== 'memory' && kind !== 'mass')) return json({ ok: false, message: 'This could not be read. Please try again.' }, 400);

  const human = await checkHuman(env, String(form.get('check') || ''), request.headers.get('CF-Connecting-IP'));
  if (human.configured && !human.ok) return json({ ok: false, message: 'Please complete the check just above the button, then send again.' }, 400);

  // optional attachment, kept privately for the family
  let asset = null, fileNote = '';
  const file = form.get('file');
  if (file && typeof file === 'object' && file.size) {
    if (file.size > MAX_FILE) return json({ ok: false, message: 'That file is larger than 20 MB. Please choose a smaller one or leave it out.' }, 413);
    if (!FILE_TYPES.test(file.type || '')) { fileNote = 'Your words were saved, but that kind of file cannot be attached here. Please send it to the family another way.'; }
    else {
      const fid = sid('f');
      await env.UPLOADS.put(fid, file.stream(), { metadata: { type: file.type, name: clean(file.name, 120), size: file.size, at: nowIso() } });
      asset = { id: fid, type: file.type, name: clean(file.name, 120), size: file.size, url: '/desk/api/file/' + fid };
    }
  }

  const created = nowIso();
  if (kind === 'memory') {
    const m = { name: clean(d.name, 120), relationship: clean(d.relationship, 120), year: clean(d.year, 20), text: clean(d.text, 8000), email: clean(d.email, 200),
      visibility: d.visibility === 'family' ? 'family' : 'public', consent: !!d.consent };
    if (!m.name || !m.text) return json({ ok: false, message: 'Please add your name and your memory.' }, 400);
    const reasons = screen(m.text, m.name);
    const auto = m.visibility === 'public' && reasons.length === 0 && human.ok;      // without a working spam check, everything waits for the family
    const id = sid('m');
    await putItem(env.DB, 'inbox', id, { type: 'memory', ...m, createdAt: created, state: auto ? 'auto-published' : (m.visibility === 'family' ? 'family-only' : 'new'), heldFor: human.ok ? reasons : reasons.concat(['no spam check']), asset });
    if (auto) await putItem(env.DB, 'memories', id, { name: m.name, relationship: m.relationship, year: m.year, text: m.text, createdAt: created, status: 'published', source: 'form' });
    return json({ ok: true, state: auto ? 'published' : (m.visibility === 'family' ? 'family' : 'held'), fileNote });
  }
  const x = { church: clean(d.church, 200), date: clean(d.date, 10), time: clean(d.time, 5), tz: clean(d.tz, 40), intention: clean(d.intention, 300), name: clean(d.name, 120),
    contact: clean(d.contact, 200), showName: !!d.showName, note: clean(d.note, 1000) };
  if (!x.church || !/^\d{4}-\d{2}-\d{2}$/.test(x.date) || !x.name) return json({ ok: false, message: 'Please give the church, the date and your name.' }, 400);
  await putItem(env.DB, 'inbox', sid('x'), { type: 'mass', ...x, createdAt: created, state: 'new', asset });
  return json({ ok: true, state: 'held', fileNote });
}
