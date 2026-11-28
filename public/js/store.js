/* Storage for memories, Mass notices and family review.
   Three modes, chosen at load:
   - "claude": the page is open as a Claude artifact and keeps data in the artifact's database.
   - "remote": MEMORIAL_CONFIG.remoteEndpoint points at the family's own web endpoint (see backend/apps-script).
   - "none":   nothing to save to; forms explain that instead of pretending. */
(function () {
  'use strict';
  var CFG = window.MEMORIAL_CONFIG || {};
  var S = { mode: 'none', db: null, user: null, assets: null, downloads: null, uid: null, isAdmin: false };
  function withTimeout(p, ms) { return Promise.race([Promise.resolve(p).catch(function () { return null; }), new Promise(function (r) { setTimeout(function () { r(null); }, ms); })]); }
  function sid(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function nowIso() { return new Date().toISOString(); }
  function refused(e) { var c = String((e && (e.code || e.status || e.message)) || ''); return /invalid|not[-_ ]?found|permission|forbidden|denied|unauth|40[134]/i.test(c); }

  S.ready = (async function () {
    if (CFG.api) {                                   // the family's own site (maryannbuonaspina.com)
      S.mode = 'site'; S.uid = 'web';
      if (CFG.desk) { try { var r = await fetch('/desk/api/me', { credentials: 'same-origin', cache: 'no-store' }); var j = r.ok ? await r.json() : null; S.isAdmin = !!(j && j.ok); S.adminEmail = j && j.email; } catch (e) { S.isAdmin = false; } }
      return S;
    }
    if (CFG.remoteEndpoint) { S.mode = 'remote'; return S; }
    var cl = window.claude;
    if (!cl || typeof cl.use !== 'function') return S;
    var got = await Promise.all([withTimeout(cl.use('db'), 11000), withTimeout(cl.use('user'), 11000), withTimeout(cl.use('assets'), 11000), withTimeout(cl.use('downloads'), 11000)]);
    S.db = got[0]; S.user = got[1]; S.assets = got[2]; S.downloads = got[3];
    if (S.user) {
      try { S.uid = await S.user.id(); } catch (e) { S.uid = null; }
      try { S.isAdmin = !!(await S.user.canEdit()); } catch (e) { S.isAdmin = false; }
    }
    if (S.db) S.mode = 'claude';
    return S;
  })();

  /* ---- basic checks run before a memory is shown without review ---- */
  S.screen = function (text, name) {
    var t = (text || '').trim(), reasons = [];
    if (t.length < 12) reasons.push('short');
    if (/(https?:\/\/|www\.)\S+/i.test(t) || /\b\S+\.(com|net|org|ru|info|biz|xyz)\b/i.test(t)) reasons.push('link');
    if (/(.)\1{9,}/.test(t)) reasons.push('repeat');
    var letters = t.replace(/[^A-Za-z]/g, ''); if (letters.length > 40 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7) reasons.push('caps');
    if (/\b(viagra|casino|crypto|bitcoin|loan offer|seo services|click here)\b/i.test(t)) reasons.push('spam-word');
    if (/[<>]/.test(t + (name || ''))) reasons.push('markup');
    return reasons;
  };

  async function writeItem(coll, uid, id, data) {
    var ref = S.db.doc(coll + '/' + uid);
    var snap = await ref.get();
    var patch = { items: {} }; patch.items[id] = data;
    if (snap.exists) await ref.update(patch); else await ref.set(patch);
  }
  async function uploadFile(file) {
    if (!file) return null;
    if (file.size > 20 * 1024 * 1024) throw { userMessage: 'That file is larger than 20 MB. Please choose a smaller one or leave it out.' };
    if (!S.assets) return { failed: true };
    try { var a = await S.assets.upload(file); return { id: a.id, type: a.contentType || file.type, name: file.name, size: a.sizeBytes || file.size }; }
    catch (e) { return { failed: true }; }
  }

  /* ---- the family's own site: same-origin API, spam check by Cloudflare Turnstile ---- */
  var TS = { loading: null, widgets: {} };
  function loadTurnstile() {
    if (!CFG.turnstileSiteKey) return Promise.resolve(null);
    if (TS.loading) return TS.loading;
    TS.loading = new Promise(function (res) {
      window.__tsReady = function () { res(window.turnstile || null); };
      var sc = document.createElement('script'); sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__tsReady&render=explicit'; sc.async = true; sc.defer = true;
      sc.onerror = function () { res(null); }; document.head.appendChild(sc);
    });
    return TS.loading;
  }
  S.mountCheck = function (beforeId, key) {          // puts the "you are human" check above a send button
    if (S.mode !== 'site' || !CFG.turnstileSiteKey) return;
    var btn = document.getElementById(beforeId); if (!btn || TS.widgets[key] !== undefined) return;
    var box = document.createElement('div'); box.className = 'tscheck'; box.style.margin = '6px 0 10px';
    var host = btn.parentNode; host.parentNode.insertBefore(box, host);
    TS.widgets[key] = null;
    loadTurnstile().then(function (t) { if (t) TS.widgets[key] = t.render(box, { sitekey: CFG.turnstileSiteKey, theme: 'light', size: 'flexible' }); });
  };
  function tsToken(key) { var t = window.turnstile, w = TS.widgets[key]; try { return t && w != null ? t.getResponse(w) || '' : ''; } catch (e) { return ''; } }
  function tsReset(key) { var t = window.turnstile, w = TS.widgets[key]; try { if (t && w != null) t.reset(w); } catch (e) { } }
  async function sitePost(kind, payload, file) {
    var fd = new FormData();
    fd.append('kind', kind); fd.append('data', JSON.stringify(payload)); fd.append('check', tsToken(kind));
    if (file) { if (file.size > 20 * 1024 * 1024) throw { userMessage: 'That file is larger than 20 MB. Please choose a smaller one or leave it out.' }; fd.append('file', file, file.name); }
    var r, j = null;
    try { r = await fetch(CFG.api + '/submit', { method: 'POST', body: fd }); j = await r.json(); } catch (e) { j = null; }
    tsReset(kind);
    if (!r || !r.ok || !j || !j.ok) throw { userMessage: (j && j.message) || 'This could not be sent. Please check your connection and try again in a moment.' };
    return j;
  }
  async function siteGet(path) { var r = await fetch(path, { credentials: 'same-origin', cache: 'no-store' }); if (!r.ok) throw new Error('http ' + r.status); return r.json(); }
  async function deskOp(op, body) {
    var r = await fetch('/desk/api/op', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ op: op }, body)) });
    var j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok || !j || !j.ok) throw new Error((j && j.message) || 'save failed');
    S.refresh(); return j;
  }
  var WATCH = { memories: [], masses: [], inbox: [] };
  S.refresh = function () {
    if (S.mode !== 'site') return;
    WATCH.memories.forEach(function (cb) { loadMemories(cb); });
    WATCH.masses.forEach(function (cb) { loadMasses(cb); });
    WATCH.inbox.forEach(function (cb) { loadInbox(cb); });
  };
  function loadMemories(cb) { siteGet(CFG.api + '/memories').then(function (j) { cb(((j && j.memories) || []).map(function (m) { return Object.assign({ ref: { kind: 'memories', id: m.id } }, m); })); }).catch(function () { cb([]); }); }
  function loadMasses(cb) { siteGet(CFG.api + '/masses').then(function (j) { cb((j && j.masses) || []); }).catch(function () { cb([]); }); }
  function loadInbox(cb) { siteGet('/desk/api/inbox').then(function (j) { cb(((j && j.inbox) || []).map(function (it) { return Object.assign({ uid: 'web' }, it); })); }).catch(function () { cb([]); }); }

  /* ---- public: submit a memory. Resolves {state:'published'|'held'|'family', fileNote} or throws {userMessage}. ---- */
  S.submitMemory = async function (m, file) {
    await S.ready;
    var reasons = S.screen(m.text, m.name);
    var auto = m.visibility === 'public' && reasons.length === 0;
    if (S.mode === 'remote') {
      var r = await fetch(CFG.remoteEndpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'memory', memory: m }) });
      var j = await r.json(); if (!j || !j.ok) throw { userMessage: 'The memory could not be saved. Please try again in a moment.' };
      return { state: j.state || 'held', fileNote: file ? 'Files cannot be sent through this form yet; the family will be in touch if you left an email.' : '' };
    }
    if (S.mode === 'site') {
      var res = await sitePost('memory', m, file);
      return { state: res.state || 'held', fileNote: res.fileNote || '' };
    }
    if (S.mode !== 'claude' || !S.uid) throw { userMessage: 'This copy of the site cannot save memories yet.' };
    var id = sid('m'), created = nowIso();
    var asset = null, fileNote = '';
    if (file) { asset = await uploadFile(file); if (asset && asset.failed) { asset = null; fileNote = 'Your words were saved, but the file could not be attached here. Please send it to the family another way.'; } }
    var pub = { name: m.name, relationship: m.relationship || '', year: m.year || '', text: m.text, createdAt: created, status: 'published', source: 'form' };
    var priv = { type: 'memory', name: m.name, relationship: m.relationship || '', year: m.year || '', text: m.text, email: m.email || '', visibility: m.visibility, consent: !!m.consent, createdAt: created,
      state: auto ? 'auto-published' : (m.visibility === 'family' ? 'family-only' : 'new'), heldFor: reasons, asset: asset };
    try {
      await writeItem('inbox', S.uid, id, priv);          // the family's private copy is saved first
      if (auto) await writeItem('guestbook', S.uid, id, pub);
    } catch (e) {
      throw { userMessage: refused(e) ? 'This preview only accepts memories from people the family has invited as contributors.' : 'The memory could not be saved. Please try again in a moment.' };
    }
    return { state: auto ? 'published' : (m.visibility === 'family' ? 'family' : 'held'), fileNote: fileNote };
  };

  S.submitMass = async function (x, file) {
    await S.ready;
    if (S.mode === 'remote') {
      var r = await fetch(CFG.remoteEndpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'mass', mass: x }) });
      var j = await r.json(); if (!j || !j.ok) throw { userMessage: 'The details could not be saved. Please try again in a moment.' };
      return { state: 'held', fileNote: '' };
    }
    if (S.mode === 'site') {
      var res2 = await sitePost('mass', x, file);
      return { state: 'held', fileNote: res2.fileNote || '' };
    }
    if (S.mode !== 'claude' || !S.uid) throw { userMessage: 'This copy of the site cannot save submissions yet.' };
    var asset = null, fileNote = '';
    if (file) { asset = await uploadFile(file); if (asset && asset.failed) { asset = null; fileNote = 'The details were saved, but the card photo could not be attached here.'; } }
    var data = Object.assign({ type: 'mass', createdAt: nowIso(), state: 'new', asset: asset }, x);
    try { await writeItem('inbox', S.uid, sid('x'), data); }
    catch (e) { throw { userMessage: refused(e) ? 'This preview only accepts submissions from people the family has invited as contributors.' : 'The details could not be saved. Please try again in a moment.' }; }
    return { state: 'held', fileNote: fileNote };
  };

  /* ---- public reads ---- */
  S.watchMemories = function (cb) {
    var parts = { approved: [], guest: [] };
    function emit() {
      var all = parts.approved.concat(parts.guest).filter(function (m) { return m.status === 'published' && m.text; });
      all.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      cb(all);
    }
    S.ready.then(function () {
      if (S.mode === 'remote') {
        fetch(CFG.remoteEndpoint + '?action=memories').then(function (r) { return r.json(); }).then(function (j) { parts.approved = (j && j.memories) || []; emit(); }).catch(function () { emit(); });
        return;
      }
      if (S.mode === 'site') { var f = function (l) { parts.approved = l; parts.guest = []; emit(); }; WATCH.memories.push(f); loadMemories(f); return; }
      if (S.mode !== 'claude') { emit(); return; }
      S.db.collection('memories').onSnapshot(function (q) {
        parts.approved = q.docs.map(function (d) { var x = d.data() || {}; return Object.assign({ ref: { kind: 'memories', id: d.id } }, x); }); emit();
      }, function () { emit(); });
      S.db.collection('guestbook').onSnapshot(function (q) {
        var out = [];
        q.docs.forEach(function (d) { var items = (d.data() || {}).items || {}; Object.keys(items).forEach(function (k) { out.push(Object.assign({ ref: { kind: 'guestbook', uid: d.id, id: k } }, items[k])); }); });
        parts.guest = out; emit();
      }, function () { emit(); });
    });
  };
  S.watchMasses = function (cb) {
    S.ready.then(function () {
      if (S.mode === 'remote') { fetch(CFG.remoteEndpoint + '?action=masses').then(function (r) { return r.json(); }).then(function (j) { cb((j && j.masses) || []); }).catch(function () { cb([]); }); return; }
      if (S.mode === 'site') { WATCH.masses.push(cb); loadMasses(cb); return; }
      if (S.mode !== 'claude') { cb([]); return; }
      S.db.collection('masses').onSnapshot(function (q) { cb(q.docs.map(function (d) { return Object.assign({ id: d.id }, d.data() || {}); })); }, function () { cb([]); });
    });
  };

  /* ---- family desk (editors only; the database refuses these for anyone else) ---- */
  S.watchInbox = function (cb) {
    if (S.mode === 'site') { if (!S.isAdmin) { cb([]); return; } WATCH.inbox.push(cb); loadInbox(cb); return; }
    if (S.mode !== 'claude' || !S.isAdmin) { cb([]); return; }
    S.db.collection('inbox').onSnapshot(function (q) {
      var out = [];
      q.docs.forEach(function (d) { var items = (d.data() || {}).items || {}; Object.keys(items).forEach(function (k) { out.push(Object.assign({ uid: d.id, id: k }, items[k])); }); });
      out.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
      cb(out);
    }, function () { cb([]); });
  };
  S.watchCards = function (cb) {
    if (S.mode === 'site') { cb([]); return; }           // the wake's memory cards stay in the family's private records
    if (S.mode !== 'claude' || !S.isAdmin) { cb([]); return; }
    S.db.collection('cards').onSnapshot(function (q) { cb(q.docs.map(function (d) { return Object.assign({ id: d.id }, d.data() || {}); })); }, function () { cb([]); });
  };
  function patchItem(coll, uid, id, fields) { var p = { items: {} }; p.items[id] = fields; return S.db.doc(coll + '/' + uid).update(p); }
  var SITE_ADMIN = {
    approveInboxMemory: function (it, name, text) { return deskOp('approveMemory', { id: it.id, name: name, text: text }); },
    setInboxState: function (it, state) { return deskOp('setInboxState', { id: it.id, state: state }); },
    approveMass: function (it, ev) { return deskOp('approveMass', { id: it.id, ev: ev }); },
    saveMass: function (ev) { return deskOp('saveMass', { ev: ev }); },
    approveCard: function () { return Promise.reject(new Error('cards are not kept on this site')); },
    setCardStatus: function () { return Promise.reject(new Error('cards are not kept on this site')); },
    setMemoryStatus: function (m, st) { return deskOp('setMemoryStatus', { id: m.ref.id, status: st }); },
    editMemory: function (m, name, text) { return deskOp('editMemory', { id: m.ref.id, name: name, text: text }); }
  };
  var CLAUDE_ADMIN = {
    approveInboxMemory: async function (it, name, text) {
      await S.db.doc('memories/' + it.id).set({ name: name || it.name, relationship: it.relationship || '', year: it.year || '', text: text || it.text, original: it.text, createdAt: it.createdAt, approvedAt: nowIso(), status: 'published', source: 'form' });
      await patchItem('inbox', it.uid, it.id, { state: 'approved' });
    },
    setInboxState: function (it, state) { return patchItem('inbox', it.uid, it.id, { state: state }); },
    approveMass: async function (it, ev) { await S.db.doc('masses/' + ev.id).set(ev); await patchItem('inbox', it.uid, it.id, { state: 'approved' }); },
    saveMass: function (ev) { return S.db.doc('masses/' + ev.id).set(ev); },
    approveCard: async function (c, name) {
      await S.db.doc('memories/card-' + c.id).set({ name: name, relationship: '', year: '2026', text: c.message, original: c.message, createdAt: '2026-11-22T12:00:00.000Z', approvedAt: nowIso(), status: 'published', source: 'memory card' });
      await S.db.doc('cards/' + c.id).update({ pubStatus: 'approved', publicName: name });
    },
    setCardStatus: function (c, st) { return S.db.doc('cards/' + c.id).update({ pubStatus: st }); },
    setMemoryStatus: function (m, st) {
      if (m.ref.kind === 'memories') return S.db.doc('memories/' + m.ref.id).update({ status: st });
      return patchItem('guestbook', m.ref.uid, m.ref.id, { status: st });
    },
    editMemory: function (m, name, text) {
      var f = { name: name, text: text, original: m.original || m.text, editedAt: nowIso() };
      if (m.ref.kind === 'memories') return S.db.doc('memories/' + m.ref.id).update(f);
      return patchItem('guestbook', m.ref.uid, m.ref.id, f);
    }
  };
  S.admin = new Proxy({}, { get: function (t, k) { return (S.mode === 'site' ? SITE_ADMIN : CLAUDE_ADMIN)[k]; } });
  S.saveFile = async function (filename, text, mime) {
    await S.ready;
    if (S.mode === 'claude') {
      if (!S.downloads) return 'unavailable';
      try { await S.downloads.save({ filename: filename, data: text }); return 'saved'; }
      catch (e) { return (e && e.code) || 'unavailable'; }
    }
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' })); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); return 'saved'; } catch (e) { return 'unavailable'; }
  };
  /* Hand a file that is part of the site (a PDF score, the booklet) to the visitor. Resolves 'saved', 'link' (let the browser follow the link) or an error code. */
  S.saveSiteFile = async function (url, filename) {
    await S.ready;
    if (S.mode !== 'claude' || !S.downloads) return 'link';
    try { var r = await fetch(url); if (!r.ok) return 'unavailable'; var blob = await r.blob(); await S.downloads.save({ filename: filename, data: blob }); return 'saved'; }
    catch (e) { return (e && e.code) || 'unavailable'; }
  };
  window.MemorialStore = S;
})();
