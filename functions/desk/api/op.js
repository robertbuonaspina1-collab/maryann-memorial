import { json, nowIso, clean, getItem, putItem } from '../../_lib/util.js';
const STATES = ['new', 'family-only', 'declined', 'approved', 'auto-published'];
function massFrom(ev) {
  const id = clean(ev.id, 120); if (!/^[\w.-]+$/.test(id)) return null;
  const o = { id }; ['date', 'time', 'tz', 'church', 'address', 'intention', 'status', 'note', 'arrangedBy', 'link'].forEach(k => { if (ev[k] != null) o[k] = clean(ev[k], 400); });
  return o.date && o.church ? o : null;
}
export async function onRequestPost({ request, env, data }) {
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, message: 'Bad request' }, 400); }
  const db = env.DB, id = clean(b.id, 120), by = data.email;
  switch (b.op) {
    case 'approveMemory': {
      const it = await getItem(db, 'inbox', id); if (!it) return json({ ok: false, message: 'Not found' }, 404);
      await putItem(db, 'memories', id, { name: clean(b.name, 120) || it.name, relationship: it.relationship || '', year: it.year || '', text: clean(b.text, 8000) || it.text, original: it.text, createdAt: it.createdAt, approvedAt: nowIso(), approvedBy: by, status: 'published', source: 'form' });
      await putItem(db, 'inbox', id, { ...it, state: 'approved' }); break;
    }
    case 'setInboxState': {
      if (!STATES.includes(b.state)) return json({ ok: false, message: 'Bad state' }, 400);
      const it = await getItem(db, 'inbox', id); if (!it) return json({ ok: false, message: 'Not found' }, 404);
      await putItem(db, 'inbox', id, { ...it, state: b.state }); break;
    }
    case 'approveMass': {
      const it = await getItem(db, 'inbox', id); const ev = massFrom(b.ev || {}); if (!it || !ev) return json({ ok: false, message: 'Not found' }, 404);
      await putItem(db, 'masses', ev.id, ev); await putItem(db, 'inbox', id, { ...it, state: 'approved' }); break;
    }
    case 'saveMass': { const ev = massFrom(b.ev || {}); if (!ev) return json({ ok: false, message: 'Bad Mass' }, 400); await putItem(db, 'masses', ev.id, ev); break; }
    case 'setMemoryStatus': {
      if (!['published', 'hidden'].includes(b.status)) return json({ ok: false, message: 'Bad status' }, 400);
      const m = await getItem(db, 'memories', id); if (!m) return json({ ok: false, message: 'Not found' }, 404);
      await putItem(db, 'memories', id, { ...m, status: b.status }); break;
    }
    case 'editMemory': {
      const m = await getItem(db, 'memories', id); if (!m) return json({ ok: false, message: 'Not found' }, 404);
      await putItem(db, 'memories', id, { ...m, name: clean(b.name, 120) || m.name, text: clean(b.text, 8000) || m.text, original: m.original || m.text, editedAt: nowIso(), editedBy: by }); break;
    }
    default: return json({ ok: false, message: 'Unknown action' }, 400);
  }
  return json({ ok: true });
}
