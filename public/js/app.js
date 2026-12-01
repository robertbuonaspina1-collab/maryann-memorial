(function () {
  'use strict';
  var Store = window.MemorialStore, CFG = window.MEMORIAL_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  /* ---------------- languages ---------------- */
  var LANGS = [['en', 'English'], ['es', 'Español'], ['it', 'Italiano'], ['pt', 'Português']];
  var LANG = (function () { try { var q = (location.search.match(/[?&]lang=(en|es|it|pt)\b/) || [])[1]; if (q) { localStorage.setItem('mb-lang', q); return q; } var s = localStorage.getItem('mb-lang'); return /^(en|es|it|pt)$/.test(s) ? s : 'en'; } catch (e) { return 'en'; } })();
  var I18N = {};
  function T(s) {
    if (LANG === 'en' || typeof s !== 'string') return s;
    var k = s.trim(); if (!k) return s; var v = TR(k, 0);
    return (v && v !== k) ? s.replace(k, v) : s;
  }
  /* Translation of text built from parts: dates, " · " lists and "{0}" templates kept in the i18n file. */
  var TPL = null, MON_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var DAY_BY = { es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], it: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], pt: ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'] };
  function compileTPL() {
    TPL = [];
    Object.keys(I18N).forEach(function (key) {
      if (!/\{[dt]?0\}/.test(key)) return;
      var kinds = [], re = '^' + key.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{([dt]?)(\d)\}/g, function (_, t) { kinds.push(t); return t === 'd' ? '(\\d+)' : '(.+?)'; }) + '$';
      TPL.push({ re: new RegExp(re), out: I18N[key], len: key.length, kinds: kinds });
    });
    TPL.sort(function (a, b) { return b.len - a.len; });
  }
  function time24(h, m, ap) { h = +h; if (ap === 'p.m.' && h < 12) h += 12; if (ap === 'a.m.' && h === 12) h = 0; return (LANG === 'en' ? h : (h < 10 ? '0' : '') + h) + ':' + m; }
  function trDate(k) {
    var M = '(' + MON_EN.join('|') + ')', m, mo;
    var dayName = function (d) { var i = DAY_EN.indexOf(d); return i < 0 ? null : DAY_BY[LANG][i]; };
    if ((m = k.match(new RegExp('^' + M + ' (\\d{1,2}), (\\d{4})$')))) return niceDate(m[3] + '-' + (MON_EN.indexOf(m[1]) + 1) + '-' + m[2], 'day');
    if ((m = k.match(new RegExp('^' + M + ' (\\d{4})$')))) return niceDate(m[2] + '-' + (MON_EN.indexOf(m[1]) + 1), 'month');
    if ((m = k.match(new RegExp('^' + M + ' (\\d{1,2})$')))) { mo = MONTHS[MON_EN.indexOf(m[1])]; return LANG === 'it' ? m[2] + ' ' + mo : m[2] + ' de ' + mo; }
    if ((m = k.match(new RegExp('^(' + DAY_EN.join('|') + '), ' + M + ' (\\d{1,2}), (\\d{4})(?:, (\\d{1,2}):(\\d\\d) (a\\.m\\.|p\\.m\\.|noon))?$')))) {
      var out = cap(dayName(m[1])) + ', ' + niceDate(m[4] + '-' + (MON_EN.indexOf(m[2]) + 1) + '-' + m[3], 'day');
      if (m[5]) out += ', ' + time24(m[5], m[6], m[7]) + (m[7] === 'noon' ? ' (' + { es: 'mediodía', it: 'mezzogiorno', pt: 'meio-dia' }[LANG] + ')' : '');
      return out;
    }
    if ((m = k.match(/^(\d{1,2}):(\d\d) (a\.m\.|p\.m\.)$/))) return time24(m[1], m[2], m[3]);
    if ((m = k.match(/^About (\d{4})$/))) return ABOUT + m[1];
    if ((m = k.match(/^(\d{4})s$/))) return { es: 'Años ', it: 'Anni ', pt: 'Anos ' }[LANG] + m[1];
    if ((m = k.match(/^(Early|Mid|Late|Early-to-mid|Mid-to-late) (\d{4})s$/i))) {
      var w = m[1].toLowerCase(), y = m[2];
      var P = { es: { early: 'Principios de los años ', mid: 'Mediados de los años ', late: 'Finales de los años ' }, it: { early: 'Inizio degli anni ', mid: 'Metà degli anni ', late: 'Fine degli anni ' }, pt: { early: 'Início dos anos ', mid: 'Meados dos anos ', late: 'Final dos anos ' } }[LANG];
      if (P[w]) return P[w] + y;
    }
    if ((m = k.match(/^(Spring|Summer|Fall|Autumn|Winter) (\d{4})$/))) {
      var S = { es: { Spring: 'Primavera', Summer: 'Verano', Fall: 'Otoño', Autumn: 'Otoño', Winter: 'Invierno' }, it: { Spring: 'Primavera', Summer: 'Estate', Fall: 'Autunno', Autumn: 'Autunno', Winter: 'Inverno' }, pt: { Spring: 'Primavera', Summer: 'Verão', Fall: 'Outono', Autumn: 'Outono', Winter: 'Inverno' } }[LANG];
      return S[m[1]] + (LANG === 'it' ? ' ' : ' de ') + m[2];
    }
    if ((m = k.match(/^(MB-[A-Z]+) no\. (\d+)$/))) return m[1] + { es: ' n.º ', it: ' n. ', pt: ' n.º ' }[LANG] + m[2];
    return null;
  }
  function TR(k, depth) {
    if (depth > 5) return null;
    var v = I18N[k]; if (v) return v;
    var d = trDate(k); if (d) return d;
    if (/ · |^· | ·$/.test(k)) {
      var parts = k.split(' · '), changed = false;
      parts = parts.map(function (p) {
        var lead = '', trail = '', core = p;
        if (/^· /.test(core)) { lead = '· '; core = core.slice(2); }
        if (/ ·$/.test(core)) { trail = ' ·'; core = core.slice(0, -2); }
        var t = core ? TR(core, depth + 1) : null; if (t && t !== core) { changed = true; return lead + t + trail; } return p;
      });
      if (changed) return parts.join(' · ');
    }
    if (TPL === null) compileTPL();
    for (var i = 0; i < TPL.length; i++) {
      var m = k.match(TPL[i].re); if (!m) continue;
      var out = TPL[i].out, ok = true;
      for (var g = 1; g < m.length && ok; g++) {
        var kind = TPL[i].kinds[g - 1], t2 = kind === 'd' ? null : TR(m[g], depth + 1);
        if (!t2 && kind === '' && !/^[\d:.,–\- ]+$/.test(m[g])) ok = false;
        out = out.split('{' + (g - 1) + '}').join(t2 || m[g]);
      }
      if (ok) return out;
    }
    if (/[.:]$/.test(k) && k.length > 1) { var b = TR(k.slice(0, -1), depth + 1); if (b) return b + k.slice(-1); }
    return null;
  }
  var TATTR = { 'aria-label': 1, placeholder: 1, title: 1, alt: 1 };
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v === null || v === undefined || v === false) return;
      if (LANG !== 'en' && typeof v === 'string' && (k === 'text' || TATTR[k])) v = T(v);
      if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'html') { n.innerHTML = v; if (LANG !== 'en') translateStatic(n); }
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(T(c)) : c); });
    return n;
  }
  function getJSON(path) { return fetch(path).then(function (r) { if (!r.ok) throw new Error(path); return r.json(); }); }
  var MONTHS_BY = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
    pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] };
  var MONTHS = MONTHS_BY[LANG];
  var ABOUT = { en: 'About ', es: 'Hacia ', it: 'Circa ', pt: 'Por volta de ' }[LANG];
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function niceDate(iso, precision) {
    if (!iso) return T('Date unknown');
    var p = String(iso).split('-'), y = p[0];
    if (precision === 'circa') return ABOUT + y;
    if (p.length >= 3 && precision !== 'year') {
      var d = +p[2], m = MONTHS[+p[1] - 1];
      if (LANG === 'en') return m + ' ' + d + ', ' + y;
      if (LANG === 'it') return d + ' ' + m + ' ' + y;
      return d + ' de ' + m + ' de ' + y;
    }
    if (p.length === 2) return LANG === 'en' ? MONTHS[+p[1] - 1] + ' ' + y : cap(MONTHS[+p[1] - 1]) + (LANG === 'it' ? ' ' : ' de ') + y;
    return y;
  }
  function showReview(item) { return item.status !== 'review' || CFG.showReviewItems || Store.isAdmin; }   // items awaiting review are shown to the family's editors only
  function reviewTag(item) { return item.status === 'review' ? el('span', { class: 'tag review', text: 'Awaiting family review' }) : null; }

  /* ---------------- router ---------------- */
  var PAGES = ['home', 'her-life', 'her-music', 'her-teaching', 'her-favorites', 'videos', 'piano-recordings', 'through-the-years', 'her-recipe', 'memories', 'husbands-tribute', 'funeral', 'masses', 'family-desk', 'piece'];
  var SITE_URL = 'https://maryannbuonaspina.com', DOC_TITLE = document.title;
  var ALIAS = { 'share-a-memory': 'memories', 'add-a-mass': 'masses', 'watch-and-listen': 'videos', 'recipe': 'her-recipe', 'eggplant-parmigiana': 'her-recipe', 'recipes': 'her-recipe', 'gingerbread-cookies': 'her-recipe', 'aunt-angel-pumpkin-cake': 'her-recipe' };
  // On the website each page has its own address (/funeral/, /music/psalm-116/) so a shared link previews that page; the artifact keeps #hash addresses.
  var ONSITE = /(^|\.)maryannbuonaspina\.com$|\.pages\.dev$/.test(location.hostname) && !/^\/desk(\/|$)/.test(location.pathname);
  function pathPage() { var m = /^\/([a-z0-9-]+)\/?$/.exec(location.pathname); return m && PAGES.indexOf(m[1]) >= 0 && m[1] !== 'piece' && m[1] !== 'family-desk' ? m[1] : ''; }
  function route() {
    var h = (location.hash ? location.hash.replace(/^#/, '') : (ONSITE ? pathPage() : '')) || 'home';
    var page = PAGES.indexOf(h) >= 0 ? h : (ALIAS[h] || null), target = null;
    var pm = /^music\/([a-z0-9-]+)\/?$/.exec(h) || (!location.hash && /\/music\/([a-z0-9-]+)\/?$/.exec(location.pathname));   // one piece: #music/<id>, or /music/<id> on the website
    if (pm) { page = 'piece'; if (window.__piece && !window.__piece(pm[1])) page = 'her-music'; }
    else if (page === 'piece') page = 'her-music';
    if (page !== 'piece') document.title = DOC_TITLE;
    if (!page) { var t = document.getElementById(h); var sec = t && t.closest ? t.closest('.page') : null; if (sec) { page = sec.id; target = t; } else page = 'home'; }
    else if (ALIAS[h]) target = document.getElementById(h);
    PAGES.forEach(function (p) { var s = $(p); if (s) s.classList.toggle('on', p === page); });
    document.querySelectorAll('nav.main a').forEach(function (a) { if (a.getAttribute('data-nav') === page || (page === 'husbands-tribute' && a.getAttribute('data-nav') === 'memories')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    stopMedia(page);
    if (target && /^track-/.test(target.id)) {   // a link to one recording: clear any filter that hides it and open its fold
      var all1 = $('recYears') && $('recYears').querySelector('.chip'), fold = target.closest('details');
      if (target.hidden || (target.closest('#recs, #recFlat') && target.closest('#recs, #recFlat').hidden)) { if (window.__recReset) window.__recReset(); else if (all1) all1.click(); }
      if (fold) fold.open = true;
    }
    if (target) setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 30); else window.scrollTo(0, 0);
    var known = h === 'home' || PAGES.indexOf(h) >= 0 || ALIAS[h] || target || page === 'piece';
    if (ONSITE && known && history.replaceState && page !== 'family-desk') {
      var path = page === 'home' ? '/' : page === 'piece' ? '/music/' + pm[1] + '/' : '/' + page + '/';
      var keep = location.hash && target && target.id !== page ? location.hash : '';
      if (location.pathname + location.hash !== path + keep) { try { history.replaceState(null, '', path + keep); } catch (e) { } }
    }
  }
  if (ONSITE) {
    // links inside the page are written as #name; on a page whose address is /funeral/ they would otherwise reload the site
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || a.target) return;
      var h = a.getAttribute('href'); if (h.length < 2) return;
      e.preventDefault(); if (location.hash === h) route(); else location.hash = h;
    });
    window.addEventListener('popstate', function () { if (!location.hash) route(); });
    document.querySelectorAll('nav.main a[data-nav]').forEach(function (a) { var n = a.getAttribute('data-nav'); a.addEventListener('contextmenu', function () { a.setAttribute('href', n === 'home' ? '/' : '/' + n + '/'); }); a.addEventListener('mouseleave', function () { a.setAttribute('href', '#' + n); }); });
  }
  function stopMedia(page) { document.querySelectorAll('video,audio').forEach(function (m) { var sec = m.closest('.page'); if (sec && sec.id !== page && !m.paused) m.pause(); }); }
  window.addEventListener('hashchange', route);

  /* ---------------- lightbox ---------------- */
  var LB = { list: [], i: 0 };
  function openLB(list, i) { LB.list = list; LB.i = i; drawLB(); var d = $('lb'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
  function drawLB() {
    var p = LB.list[LB.i]; if (!p) return;
    $('lbImg').src = p.src || ('media/photos/' + p.id + '.jpg'); $('lbImg').alt = p.alt || p.caption || '';
    $('lbCap').textContent = p.caption || ''; $('lbDate').textContent = p.dateLabel || '';
    $('lbCount').textContent = LB.list.length > 1 ? (LB.i + 1) + ' of ' + LB.list.length : '';
    $('lbPrev').style.visibility = $('lbNext').style.visibility = LB.list.length > 1 ? 'visible' : 'hidden';
  }
  function stepLB(d) { LB.i = (LB.i + d + LB.list.length) % LB.list.length; drawLB(); }
  $('lbClose').addEventListener('click', function () { $('lb').close(); });
  $('lbPrev').addEventListener('click', function () { stepLB(-1); });
  $('lbNext').addEventListener('click', function () { stepLB(1); });
  $('lb').addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') stepLB(-1); if (e.key === 'ArrowRight') stepLB(1); });
  $('lb').addEventListener('click', function (e) { if (e.target === $('lb')) $('lb').close(); });
  function photoLabel(p) { var DEC = { en: 'The ', es: 'Los años ', it: 'Gli anni ', pt: 'Os anos ' }[LANG]; return p.precision === 'undated' ? T('Date not yet known') : (p.precision === 'decade' ? DEC + (LANG === 'en' ? p.decade : String(p.decade).replace(/s$/, '')) : (p.precision === 'circa' ? ABOUT + p.year + T(' (approximate)') : niceDate(p.date, p.precision))); }
  function photoFigure(p, list, cls, big) {
    var idx = list.indexOf(p);
    return el('figure', { class: cls || 'ph' }, [
      el('button', { type: 'button', 'aria-label': 'Enlarge photograph: ' + p.caption, onclick: function () { openLB(list, idx); } }, [
        el('img', { src: big ? (p.src || ('media/photos/' + p.id + '.jpg')) : (p.thumb || ('media/thumbs/' + p.id + '.jpg')), alt: p.alt, loading: 'lazy', width: p.w, height: p.h })]),
      reviewTag(p),
      el('figcaption', { text: p.caption })]);
  }

  /* A free download of a file that is part of the site. On an ordinary website this is a plain download link; in the Claude preview the file is handed over through the preview's own save prompt. */
  function dlLink(label, url, cls, fname) {
    var name = fname || url.split('/').pop(), msg = el('span', { class: 'small muted', role: 'status' });
    var a = el('a', { class: cls || 'btn quiet sm', href: url, download: name, text: label });
    a.addEventListener('click', function (e) {
      if (!Store.downloads) return;                       // ordinary site: the browser downloads the file
      e.preventDefault(); msg.textContent = T(' Preparing…');
      Store.saveSiteFile(url, name).then(function (r) { msg.textContent = r === 'saved' ? ' Saved.' : (r === 'declined' ? ' Nothing was saved.' : (r === 'link' ? '' : ' This preview could not hand over the file. It downloads normally on the published site.')); });
    });
    return el('span', { class: 'dl' }, [a, msg]);
  }

  /* ---------------- pages ---------------- */
  var DATA = {};
  /* ---------------- page banners: one photo from her life at the top of each page ---------------- */
  var BANNERS = {
    'her-life': ['family-september-2024', '50% 55%'], 'her-music': ['singalong-2017', '50% 15%'], 'her-teaching': ['st-martins-directing-2000', '50% 45%'],
    'her-favorites': ['mb2-close-up-1970s', '50% 75%'], 'piano-recordings': ['christmas-piano-2015', '50% 28%'],
    'memories': ['christmas-2017', '50% 40%'],
    'funeral': ['grand-piano-2023', '50% 62%'], 'masses': ['red-blazer-2000', '50% 28%']
  };
  function renderBanners() {
    var byId = {}; (DATA.photos || []).forEach(function (p) { byId[p.id] = p; });
    Object.keys(BANNERS).forEach(function (pg) {
      var sec = $(pg), p = byId[BANNERS[pg][0]]; if (!sec || !p) return;
      var head = sec.querySelector('.pagehead'); if (!head || sec.querySelector('.pagebanner')) return;
      var src = p.src || ('media/photos/' + p.id + '.jpg');
      var fig = el('figure', { class: 'pagebanner' });
      fig.appendChild(el('button', { type: 'button', class: 'pbbtn', 'aria-label': 'Enlarge photo: ' + p.caption, onclick: function () { openLB([{ src: src, alt: p.alt, caption: p.caption }], 0); } },
        [el('img', { src: src, alt: p.alt, loading: pg === 'her-life' ? 'eager' : 'lazy', style: 'object-position:' + BANNERS[pg][1] })]));
      fig.appendChild(el('figcaption', { class: 'small muted', text: p.caption }));
      head.parentNode.insertBefore(fig, head);
    });
  }

  function renderHome() {
    $('intro').textContent = DATA.life.intro;
    var byId = DATA.photoById, pick = ['wedding-day', 'first-lesson', 'winter-concert-2015', 'dancing-2018'].map(function (id) { return byId[id]; }).filter(Boolean);
    var strip = $('homeStrip'); strip.replaceChildren();
    pick.forEach(function (p) { strip.appendChild(el('a', { href: '#through-the-years', 'aria-label': p.caption }, [el('img', { src: p.thumb || ('media/thumbs/' + p.id + '.jpg'), alt: p.alt, loading: 'lazy' })])); });
    var v = DATA.videos.filter(function (x) { return x.id === 'at-the-piano-2015'; })[0];
    if (v) $('homeVideo').appendChild(videoCard(v, true));
  }
  function renderLife() {
    var bio = $('bio'), plist = DATA.photos.filter(showReview);
    DATA.life.sections.forEach(function (s) {
      /* A section may name one "feature" photograph: it is shown large, across the full width, between the heading and the text. */
      var head = [s.years ? el('div', { class: 'yrs', text: s.years }) : null, el('h2', { text: s.title, id: 'life-' + s.id })];
      var fp = s.feature ? DATA.photoById[s.feature] : null; if (fp && !showReview(fp)) fp = null;
      var text = el('div', null, fp ? [] : head);
      s.paragraphs.forEach(function (p) { text.appendChild(el('p', { html: p })); });
      if (s.audio) {
        var la = el('audio', { controls: true, preload: 'none', src: s.audio.src, 'aria-label': s.audio.caption, style: 'width:100%;max-width:340px;display:block;margin-top:.4rem' });
        la.addEventListener('play', function () { document.querySelectorAll('video,audio').forEach(function (m) { if (m !== la && !m.paused) m.pause(); }); });
        text.appendChild(el('div', { class: 'small muted', style: 'margin-top:1rem' }, [el('div', { text: s.audio.caption }), la]));
      }
      var side = el('div', { class: 'side' });
      (s.photos || []).forEach(function (id) { var p = DATA.photoById[id]; if (p && showReview(p)) side.appendChild(photoFigure(p, plist)); });
      bio.appendChild(el('section', null, fp ? [el('div', { class: 'full' }, head), photoFigure(fp, plist, 'ph lead', true), text, side] : [text, side]));
    });
    DATA.life.timeline.forEach(function (t) { $('timeline').appendChild(el('li', null, [el('span', { class: 'y', text: t.year }), el('span', { text: t.text + (t.provisional ? ' (dates approximate)' : '') })])); });
    $('creditsTitle').textContent = DATA.life.credits.title;
    DATA.life.credits.groups.forEach(function (g) { var ul = el('ul'); g.items.forEach(function (i) { ul.appendChild(el('li', { text: i })); }); $('credits').appendChild(el('div', null, [el('h3', { text: g.label }), ul])); });
  }
  // Her Music: one catalogue entry per piece, each with its recordings and its sheet music.
  function renderMusic() {
    var W = DATA.works, host = $('works'), TR = {};
    if (!W || !host) return;
    DATA.recordings.collections.forEach(function (c) { c.tracks.forEach(function (t, i) { TR[t.id] = { t: t, c: c, i: i }; }); });
    var catTitle = {}; W.categories.forEach(function (c) { catTitle[c.id] = c.title; });
    var L = W.statusLabels || {};
    function key(t) { return String(t).replace(/^[^A-Za-z0-9]+/, '').replace(/^(The|A|An) /, '').toLowerCase(); }
    function pauseOthers(m) { m.addEventListener('play', function () { document.querySelectorAll('video,audio').forEach(function (x) { if (x !== m && !x.paused) x.pause(); }); }); }
    function card(wk, solo) {   // solo: the piece's own page
      var recs = (wk.recordings || []).map(function (id) { return TR[id]; }).filter(Boolean), eds = wk.editions || [];
      var tags = [];
      if (L[wk.status]) tags.push(el('span', { class: 'wtag st-' + wk.status, text: L[wk.status] }));
      if (recs.length) tags.push(el('span', { class: 'wtag', text: recs.length === 1 ? '1 recording' : recs.length + ' recordings' }));
      if (wk.tracks) tags.push(el('span', { class: 'wtag', text: wk.tracks.length + ' tracks' }));
      if (eds.length) tags.push(el('span', { class: 'wtag sheet', text: 'Sheet music' }));
      if (wk.video) tags.push(el('span', { class: 'wtag', text: 'Video' }));
      var left = el('div', null, [solo ? el('h1', { class: 'piece-title', text: wk.title }) : el('h3', { id: 'work-' + wk.id }, [el('a', { class: 'wlink', href: '#music/' + wk.id, text: wk.title })]),
        el('p', { class: 'small muted', style: 'margin:.25rem 0 .5rem', text: [wk.kind, wk.credit, wk.year].filter(Boolean).join(' · ') }),
        el('div', { class: 'wtags' }, tags), wk.description ? el('p', { style: 'margin:.7rem 0 0', text: wk.description }) : null]);
      if (wk.forces) left.appendChild(el('p', { class: 'small', style: 'margin:.4rem 0 0', text: 'For: ' + wk.forces }));
      if (recs.length) {
        left.appendChild(el('h4', { class: 'wsub', text: recs.length === 1 ? 'Recording' : 'Recordings' }));
        var ul = el('ul', { class: 'wrecs' });
        recs.forEach(function (r) {
          var t = r.t, own = r.c.page === 'her-music';
          var ov = (wk.recordingOverrides || {})[t.id] || {};   // a version of the recording made for this piece's card only
          var au = el('audio', { controls: true, preload: 'none', src: ov.src || t.src || ('media/audio/' + t.id + '.mp3'), 'aria-label': wk.title + ', ' + (t.role || 'recording') });
          pauseOthers(au);
          var lab = [t.role || (own ? '' : 'Sung by Maryann'), own ? 'Her voice memos' : r.c.title, ov.duration || t.duration].filter(Boolean).join(' · ');
          ul.appendChild(el('li', { id: own && !solo ? 'track-' + t.id : null }, [el('div', { class: 'small' }, [el('span', { text: lab }),
            own ? null : el('span', { class: 'muted' }, [document.createTextNode(' · '), el('a', { href: '#track-' + t.id, text: 'in the collection' })])]),
            t.note && t.note.indexOf('see Her Music') < 0 ? el('div', { class: 'small muted', text: t.note }) : null, au,
            t.related_video ? el('div', { class: 'small' }, [el('a', { href: '#video-' + t.related_video, text: t.related_label || 'Watch the video' })]) : null, lyricsFor(t.id)]));
        });
        left.appendChild(ul);
      }
      if (wk.recordingNote && recs.length) left.appendChild(el('p', { class: 'small muted', style: 'margin:.3rem 0 0', text: wk.recordingNote }));
      if (wk.words && !recs.some(function (r) { return DATA.lyrics && DATA.lyrics.tracks && DATA.lyrics.tracks[r.t.id]; })) { var lw = lyricsFor(null, [wk.words]); if (lw) left.appendChild(lw); }
      if (wk.playback) {
        left.appendChild(el('h4', { class: 'wsub', text: wk.playbackTitle || 'Sing-along accompaniment' }));
        var up = el('ul', { class: 'wrecs' });
        wk.playback.forEach(function (p) {
          var pa = el('audio', { controls: true, preload: 'none', src: p.src, 'aria-label': wk.title + ', ' + p.label }); pauseOthers(pa);
          up.appendChild(el('li', null, [el('div', { class: 'small' }, [el('span', { text: [p.label, p.duration].filter(Boolean).join(' · ') })]), el('div', { class: 'small muted', text: p.note || '' }), pa]));
        });
        left.appendChild(up);
      }
      if (wk.tracks) { var ol = el('ol', { class: 'tracks' }); wk.tracks.forEach(function (t) { ol.appendChild(el('li', null, [el('span', { text: t[0] }), el('span', { class: 'd', text: t[1] })])); }); left.appendChild(ol); }
      if (wk.links) { var pl = el('p', { style: 'display:flex;flex-wrap:wrap;gap:10px;margin-top:14px' }); wk.links.forEach(function (l, i) { pl.appendChild(el('a', { class: 'btn ' + (i ? 'quiet' : '') + ' sm', href: l.url, target: '_blank', rel: 'noopener', text: l.label })); }); left.appendChild(pl); }
      if (eds.length) {
        left.appendChild(el('h4', { class: 'wsub', text: 'Sheet music' }));
        left.appendChild(el('div', { class: 'weds' }, eds.map(function (d) {
          var lab = d.label + (d.detail ? ' (' + d.detail + ')' : '');
          if (d.access === 'free' && d.file) return dlLink('Download: ' + lab, d.file, null, d.name);
          if (d.access === 'paid' && d.url) return el('a', { class: 'btn sm', href: d.url, target: '_blank', rel: 'noopener', text: lab + (d.price ? ' · ' + d.price : '') });
          return el('span', { class: 'wtag', text: lab + ': in preparation' });
        })));
        if (eds.some(function (d) { return d.access === 'free'; })) left.appendChild(el('p', { class: 'small muted', style: 'margin:.4rem 0 0', text: W.editionsNote || '' }));
      }
      if (wk.video) left.appendChild(el('p', { style: 'margin-top:14px' }, [el('a', { class: 'btn sm', href: '#video-' + wk.video, text: wk.videoLabel || 'Watch the video' })]));
      if (wk.yearNote) left.appendChild(el('p', { class: 'small muted', style: 'margin:.6rem 0 0', text: wk.yearNote }));
      if (wk.rights) left.appendChild(el('p', { class: 'small muted', style: 'margin:.2rem 0 0', text: wk.rights }));
      var right = el('div', { class: 'scores' });
      var sl = (wk.scores || []).map(function (s) { return { src: s.img, caption: wk.title + ': ' + s.label, alt: 'Score page: ' + wk.title + ', ' + s.label, dateLabel: wk.credit }; });
      sl.forEach(function (s, i) { right.appendChild(el('figure', { class: 'ph' }, [el('button', { type: 'button', 'aria-label': 'Enlarge ' + s.caption, onclick: function () { openLB(sl, i); } }, [el('img', { src: s.src, alt: s.alt, loading: 'lazy' })]), el('figcaption', { text: (wk.scores[i] || {}).label })])); });
      if (!solo) left.appendChild(el('p', { class: 'small', style: 'margin:.7rem 0 0' }, [el('a', { href: '#music/' + wk.id, text: 'Open this piece on its own page, to share' })]));
      var box = el('article', { class: 'card work' + (sl.length ? '' : ' noscore') + (solo ? ' solo' : '') }, [left, sl.length ? right : null]);
      box._text = [wk.title, wk.kind, wk.credit, wk.description, wk.forces].concat(recs.map(function (r) { return r.t.title; })).join(' ').toLowerCase();
      return box;
    }
    var cards = W.works.map(function (wk) { return { wk: wk, el: card(wk) }; });
    var st = { q: '', cat: 'all', sheet: false, sort: 'title' };
    var q = el('input', { type: 'search', class: 'wsearch', placeholder: 'Search her music', 'aria-label': 'Search her music' });
    var sortSel = el('select', { 'aria-label': 'Sort pieces' }, [['title', 'Title A to Z'], ['year', 'By year'], ['cat', 'Group by kind']].map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
    var chips = el('ul', { class: 'chips', style: 'margin:0', 'aria-label': 'Show one kind of piece' });
    [['all', 'All']].concat(W.categories.map(function (c) { return [c.id, c.title]; })).forEach(function (x, i) {
      chips.appendChild(el('li', null, [el('button', { class: 'chip', type: 'button', 'aria-pressed': i ? 'false' : 'true', text: x[1], onclick: function (e) {
        chips.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); }); e.currentTarget.setAttribute('aria-pressed', 'true'); st.cat = x[0]; draw(); } })]));
    });
    var sheetBox = el('input', { type: 'checkbox' });
    var count = el('p', { class: 'small muted', role: 'status', style: 'margin:.2rem 0 0' });
    var list = el('div', { class: 'wlist' });
    host.appendChild(el('p', { class: 'muted measure', text: W.intro }));
    host.appendChild(el('div', { class: 'wtool' }, [el('div', { class: 'row' }, [q, sortSel, el('label', { class: 'small' }, [sheetBox, document.createTextNode(' Only pieces with sheet music')])]), chips, count]));
    host.appendChild(list);
    q.addEventListener('input', function () { st.q = q.value.trim().toLowerCase(); draw(); });
    sortSel.addEventListener('change', function () { st.sort = sortSel.value; draw(); });
    sheetBox.addEventListener('change', function () { st.sheet = sheetBox.checked; draw(); });
    function draw() {
      var shown = cards.filter(function (o) {
        return (st.cat === 'all' || o.wk.cat === st.cat) && (!st.sheet || (o.wk.editions || []).length) && (!st.q || o.el._text.indexOf(st.q) >= 0);
      });
      if (st.sort === 'title') shown.sort(function (a, b) { return key(a.wk.title).localeCompare(key(b.wk.title)); });
      if (st.sort === 'year') shown.sort(function (a, b) { return (a.wk.yearSort || 9999) - (b.wk.yearSort || 9999) || key(a.wk.title).localeCompare(key(b.wk.title)); });
      list.replaceChildren();
      if (st.sort === 'cat') {
        W.categories.forEach(function (c) {
          var g = shown.filter(function (o) { return o.wk.cat === c.id; }); if (!g.length) return;
          list.appendChild(el('h2', { text: c.title, id: 'music-' + c.id, style: 'margin-top:30px' })); list.appendChild(el('hr', { class: 'rule' }));
          g.forEach(function (o) { list.appendChild(o.el); });
        });
      } else if (st.sort === 'year') {
        var lastY = null;
        shown.forEach(function (o) {
          var y = o.wk.yearSort ? String(o.wk.yearSort) : T('Year not known');
          if (y !== lastY) { list.appendChild(el('h2', { text: y, style: 'margin-top:30px' })); list.appendChild(el('hr', { class: 'rule' })); lastY = y; }
          list.appendChild(o.el);
        });
      } else shown.forEach(function (o) { list.appendChild(o.el); });
      count.textContent = shown.length === cards.length ? cards.length + ' pieces' : 'Showing ' + shown.length + ' of ' + cards.length + ' pieces';
      if (!shown.length) list.appendChild(el('p', { class: 'muted', text: 'Nothing matches. Try another word or clear the filters.' }));
    }
    window.__piece = function (id) {   // the shareable page for one piece
      var wk = W.works.filter(function (w) { return w.id === id; })[0], host = $('pieceHost');
      if (!wk || !host) return false;
      document.title = wk.title + ' · Maryann Buonaspina';
      if (host._id === id) return true;
      host._id = id;
      var url = SITE_URL + '/music/' + wk.id + '/';
      var copied = el('span', { class: 'small muted', role: 'status' });
      var share = el('div', { class: 'card piece-share' }, [el('h2', { text: 'Share this piece' }),
        el('p', { class: 'small muted', style: 'margin:.3rem 0 .6rem', text: 'This page has its own address, so you can send it to a colleague or a friend.' }),
        el('p', { class: 'piece-url' }, [el('a', { href: url, text: url })]),
        el('p', { style: 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:.6rem 0 0' }, [
          el('button', { class: 'btn sm', type: 'button', text: 'Copy link', onclick: function () {
            var ok = function () { copied.textContent = T('Link copied.'); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function () { window.prompt(T('Copy this link:'), url); });
            else window.prompt(T('Copy this link:'), url);
          } }),
          navigator.share ? el('button', { class: 'btn quiet sm', type: 'button', text: 'Share…', onclick: function () { navigator.share({ title: wk.title + ' · Maryann Buonaspina', url: url }).catch(function () {}); } }) : null,
          copied])]);
      var more = W.works.filter(function (w) { return w.cat === wk.cat && w.id !== wk.id; }).sort(function (a, b) { return key(a.title).localeCompare(key(b.title)); });
      var moreBox = more.length ? el('div', { style: 'margin-top:26px' }, [el('h2', { text: (catTitle[wk.cat] || 'More of her music') }), el('hr', { class: 'rule' }),
        el('ul', { class: 'piece-more' }, more.map(function (w) { return el('li', null, [el('a', { href: '#music/' + w.id, text: w.title })]); }))]) : null;
      host.replaceChildren(card(wk, true), share, moreBox, el('p', { style: 'margin-top:22px' }, [el('a', { class: 'btn quiet sm', href: '#her-music', text: 'See all of her music' })]));
      return true;
    };
    window.__musicReset = function () { q.value = ''; st.q = ''; st.cat = 'all'; st.sheet = false; sheetBox.checked = false; chips.querySelector('.chip').click(); };
    draw();
    (W.seeking || []).forEach(function (s) { $('seeking').appendChild(el('li', { text: s })); });
  }
  function videoCard(v, copy) {   // copy: a second card for a video shown elsewhere too; it carries no id of its own
    var n = v.parts || 1, cur = 1, vid = null;
    function src(k) { return v.src || ('media/video/' + v.id + (n > 1 ? '-' + k : '') + '.mp4'); }
    var stage = el('div', { class: 'stage' });
    var poster = el('img', { src: 'media/posters/' + v.id + '.jpg', alt: 'Still from the video: ' + v.title, loading: 'lazy' });
    var play = el('button', { class: 'play', type: 'button', 'aria-label': 'Play video: ' + v.title + ' (' + v.duration + ')' }, [el('span', { text: '▶ Play · ' + v.duration })]);
    var partBtns = [];
    function mark() { partBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', i + 1 === cur ? 'true' : 'false'); }); }
    function start(k) {
      cur = k;
      document.querySelectorAll('video,audio').forEach(function (m) { if (m !== vid && !m.paused) m.pause(); });
      if (!vid) {
        vid = el('video', { controls: true, playsinline: true, preload: 'metadata', poster: 'media/posters/' + v.id + '.jpg', 'aria-label': v.title });
        vid.addEventListener('ended', function () { if (cur < n) start(cur + 1); });
        stage.replaceChildren(vid);
      }
      vid.src = src(k); mark();
      var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {});
    }
    play.addEventListener('click', function () { start(1); });
    stage.appendChild(poster); stage.appendChild(play);
    var parts = null;
    if (n > 1) {
      parts = el('div', { class: 'parts', role: 'group', 'aria-label': 'Parts of this film' });
      for (var k = 1; k <= n; k++) (function (k) { var b = el('button', { class: 'chip', type: 'button', 'aria-pressed': 'false', text: 'Part ' + k, onclick: function () { start(k); } }); partBtns.push(b); parts.appendChild(b); })(k);
    }
    var meta = el('div', { class: 'meta' }, [el('h3', { text: v.title, id: copy ? null : 'video-' + v.id }), el('div', { class: 'small muted', text: v.dateText + ' · ' + v.source }), v.story ? el('p', { style: 'margin:.3rem 0 0', text: v.story }) : null, parts,
      el('div', { class: 'small muted', text: (v.captions && v.captions !== 'none') ? v.captions : 'No captions yet.' }), reviewTag(v)]);
    return el('article', { class: 'vcard' + (v.feature ? ' feature' : '') }, [stage, meta]);
  }
  function renderVideos() {
    var host = $('vgrid'), vids = DATA.videos.filter(showReview), groups = [], by = {};
    function when(v) { var d = String(v.date || ''); return d ? (d.length === 4 ? d + '-00' : d) : '0000'; }   // newest first; a year alone after that year's dated videos; undated last
    vids.forEach(function (v) { var k = v.feature ? '' : (v.group || 'More videos'); if (!by[k]) { by[k] = []; groups.push(k); } by[k].push(v); });
    host.className = '';
    groups.forEach(function (k, gi) {
      if (k) { host.appendChild(el('h2', { text: k, id: 'videos-' + k.toLowerCase().replace(/[^a-z0-9]+/g, '-'), style: 'margin-top:' + (gi ? '34px' : '0') })); host.appendChild(el('hr', { class: 'rule' })); }
      by[k].sort(function (a, b) { return when(a) > when(b) ? -1 : when(a) < when(b) ? 1 : 0; });
      var g = el('div', { class: 'vgrid' }); by[k].forEach(function (v) { g.appendChild(videoCard(v)); }); host.appendChild(g);
    });
  }
  function renderRecordings() {
    $('recNote').textContent = DATA.recordings.note;
    var mainHost = $('recs'), all = [], blocks = [], catsSeen = {};
    var CATS = [['all', 'All'], ['home', 'At home'], ['church', 'Church hymns'], ['classroom', 'Classroom songs'], ['halloween', 'Halloween'], ['winter', 'Winter holidays'], ['irish', 'St. Patrick’s Day'], ['patriotic', 'Patriotic'], ['songs', 'Songs and show tunes'], ['school', 'With her students']];
    function trackLi(c, t, i, other) {
      var cat = t.cat || c.cat || '';
      var au = el('audio', { controls: true, preload: 'none', src: t.src || ('media/audio/' + t.id + '.mp3'), 'aria-label': t.title });
      au.addEventListener('play', function () { document.querySelectorAll('video,audio').forEach(function (m) { if (m !== au && !m.paused) m.pause(); }); });
      au.addEventListener('ended', function () { if (!$('contPlay').checked) return; var vis = Array.prototype.map.call(document.querySelectorAll('#recs li[id^="track-"], #recFlat li[id^="track-"]'), function (li) { return all.filter(function (x) { return x.li === li; })[0]; }).filter(function (x) { var d = x.li.closest('details'), b = x.li.closest('.reccol'), f = x.li.closest('#recFlat, #recs'); return x && !x.li.hidden && !f.hidden && (!d || d.open) && !(b && b.hidden); }), k = vis.map(function (x) { return x.au; }).indexOf(au); if (k >= 0 && vis[k + 1]) vis[k + 1].au.play(); });
      var li = el('li', { id: 'track-' + t.id, 'data-cat': cat }, [el('div', null, [el('div', { class: 't', text: t.title }),
        t.credit ? el('div', { class: 'small', text: t.credit }) : null,
        el('div', { class: 'small muted' }, [el('span', { class: 'coll', text: c.title + ' · ' }), document.createTextNode([t.role, t.dateText, t.duration, c.id + ' no. ' + (t.no || (i + 1))].filter(Boolean).join(' · '))]),
        t.note ? el('div', { class: 'small muted', text: t.note }) : null,
        t.related_video ? el('div', { class: 'small' }, [el('a', { href: '#video-' + t.related_video, text: t.related_label || 'Watch the video this comes from' })]) : null]), au, lyricsFor(t.id)]);
      if (!other) { all.push({ li: li, au: au, t: t, c: c, n: all.length, home: null, text: [t.title, t.credit, t.note, t.role, c.title].filter(Boolean).join(' ').toLowerCase() }); cat.split(' ').forEach(function (k) { if (k) catsSeen[k] = 1; }); }
      return li;
    }
    DATA.recordings.collections.forEach(function (c) {
      if (c.page === 'her-music') return;   // her own songs live on Her Music, inside each piece
      var other = false;
      var box = el('div', { class: 'reccol' }, [el('h2', { text: c.title, id: 'rec-' + c.id, style: 'margin-top:34px' }), el('hr', { class: 'rule' }),
        el('p', { class: 'muted measure', text: c.kind + '. ' + c.description }), c.note ? el('p', { class: 'small muted measure', text: c.note }) : null]);
      var ul = el('ul', { class: 'tracklist' }), extra = el('ul', { class: 'tracklist' }), nx = 0;
      c.tracks.forEach(function (t, i) { var li = trackLi(c, t, i, other); if (t.extra) { extra.appendChild(li); nx++; } else ul.appendChild(li); });
      box.appendChild(ul);
      if (nx) box.appendChild(el('details', { class: 'more' }, [el('summary', { text: (c.extraLabel || 'More recordings') + ' (' + nx + ')' }), extra]));
      (other || mainHost).appendChild(box);
      if (!other) blocks.push(box);
    });
    var chips = $('recYears');
    CATS.filter(function (x) { return x[0] === 'all' || catsSeen[x[0]]; }).forEach(function (x, i) {
      chips.appendChild(el('li', null, [el('button', { class: 'chip', type: 'button', 'aria-pressed': i === 0 ? 'true' : 'false', text: x[1], onclick: function (e) {
        chips.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); }); e.currentTarget.setAttribute('aria-pressed', 'true');
        rs.cat = x[0]; applyRec();
      } })]));
    });
    all.forEach(function (o) { o.home = o.li.parentNode; });
    var rs = { cat: 'all', q: '', sort: 'coll' }, flat = $('recFlat');
    function rkey(t) { return String(t).replace(/^[^A-Za-z0-9]+/, '').replace(/^(The|A|An) /, '').toLowerCase(); }
    function applyRec() {
      var m = all.filter(function (o) { return (rs.cat === 'all' || (' ' + o.li.getAttribute('data-cat') + ' ').indexOf(' ' + rs.cat + ' ') >= 0) && (!rs.q || o.text.indexOf(rs.q) >= 0); });
      var on = {}; m.forEach(function (o) { on[o.n] = 1; });
      all.forEach(function (o) { o.li.hidden = !on[o.n]; });
      if (rs.sort === 'coll') {
        if (flat.dataset.used) { all.forEach(function (o) { o.home.appendChild(o.li); }); flat.dataset.used = ''; }
        flat.hidden = true; mainHost.hidden = false;
        blocks.forEach(function (b) { b.hidden = !b.querySelector('li[id]:not([hidden])'); });
        blocks.forEach(function (b) { var d = b.querySelector('details.more'); if (d && rs.q && d.querySelector('li:not([hidden])')) d.open = true; });
      } else {
        var srt = m.slice();
        if (rs.sort === 'title') srt.sort(function (a, b) { return rkey(a.t.title).localeCompare(rkey(b.t.title)); });
        if (rs.sort === 'date') srt.sort(function (a, b) { return String(a.t.date || '9999').localeCompare(String(b.t.date || '9999')) || rkey(a.t.title).localeCompare(rkey(b.t.title)); });
        if (rs.sort === 'long') srt.sort(function (a, b) { function sec(d) { var p = String(d || '0:00').split(':'); return (+p[0]) * 60 + (+p[1] || 0); } return sec(b.t.duration) - sec(a.t.duration); });
        var ul = flat.querySelector('ul'); srt.forEach(function (o) { ul.appendChild(o.li); }); flat.dataset.used = '1';
        flat.hidden = false; mainHost.hidden = true;
      }
      $('recCount').textContent = T(m.length === all.length ? all.length + ' recordings' : 'Showing ' + m.length + ' of ' + all.length + ' recordings');
    }
    $('recQ').addEventListener('input', function () { rs.q = $('recQ').value.trim().toLowerCase(); applyRec(); });
    $('recSort').addEventListener('change', function () { rs.sort = $('recSort').value; applyRec(); });
    window.__recReset = function () { $('recQ').value = ''; rs.q = ''; $('recSort').value = 'coll'; rs.sort = 'coll'; var f = chips.querySelector('.chip'); if (f) f.click(); else applyRec(); };
    applyRec();
    renderSongbook();
  }

  // One list of the songs she taught, built from the recordings and grouped by how a teacher would use them.
  // Tracks join a group through "use"; songbook.extra holds songs we name but have no recording of hers to play.
  function renderSongbook() {
    var sb = DATA.recordings.songbook, host = $('songbook');
    if (!sb || !host) return;
    var by = {}, n = 0;
    function add(u, o) { (by[u] = by[u] || []).push(o); }
    DATA.recordings.collections.forEach(function (c) { c.tracks.forEach(function (t) { (t.use ? String(t.use).split(' ') : []).forEach(function (u) { add(u, t); }); }); });
    (sb.extra || []).forEach(function (x) { String(x.use || '').split(' ').forEach(function (u) { if (u) add(u, x); }); });
    function key(t) { return String(t.title).replace(/^[^A-Za-z0-9]+/, '').replace(/^(The|A|An) /, '').toLowerCase(); }
    function openTrack(id) {
      var first = $('recYears').querySelector('.chip'), li = $('track-' + id), dd = li && li.closest('details');
      if (first && first.getAttribute('aria-pressed') !== 'true') first.click();
      if (dd) dd.open = true;
    }
    var kids = [el('h2', { text: sb.title, style: 'margin-top:44px' }), el('hr', { class: 'rule' }), el('p', { class: 'muted measure', text: sb.intro })];
    sb.groups.forEach(function (g) {
      var items = (by[g.id] || []).slice().sort(function (x, y) { return key(x).localeCompare(key(y)); });
      if (!items.length && !g.links) return;
      n += items.length + (g.links ? g.links.length : 0);
      kids.push(el('h3', { text: g.title, style: 'margin:26px 0 4px' }));
      if (g.note) kids.push(el('p', { class: 'small muted measure', style: 'margin:0 0 6px', text: g.note }));
      var lis = items.map(function (t) {
        var head = t.id ? el('a', { href: '#track-' + t.id, text: t.title, onclick: function () { openTrack(t.id); } })
          : (t.href ? el('a', { href: t.href, text: t.title }) : el('span', { text: t.title }));
        var tag = t.hers === true ? 'Her own song' : (t.hers === 'likely' ? 'Likely her own' : '');
        return el('li', null, [head, tag ? el('span', { class: 'sbtag' + (t.hers === true ? '' : ' maybe'), text: tag }) : null,
          !tag && t.credit ? el('div', { class: 'small muted', text: t.credit }) : null]);
      });
      (g.links || []).forEach(function (l) { lis.push(el('li', null, [el('a', { href: l.href, text: l.text })])); });
      kids.push(el('ul', { class: 'songbook' }, lis));
    });
    if (!n) return;
    kids.forEach(function (k) { host.appendChild(k); });
    host.hidden = false;
    if ($('songbookLink')) $('songbookLink').hidden = false;
  }
  function renderTeaching() {
    var T = DATA.teaching; if (!T) return;
    $('teachLede').textContent = T.lede;
    T.places.forEach(function (x) { $('teachPlaces').appendChild(el('li', null, [el('span', { class: 'y', text: x.years }), el('span', { text: x.text })])); });
    T.paragraphs.forEach(function (p) { $('teachText').appendChild(el('p', { html: p })); });
    var pl = T.photos.map(function (id) { return DATA.photoById[id]; }).filter(function (p) { return p && showReview(p); });
    pl.forEach(function (p) { $('teachPhotos').appendChild(photoFigure(p, pl)); });
    T.videos.forEach(function (id) { var v = DATA.videos.filter(function (x) { return x.id === id && showReview(x); })[0]; if (v) $('teachVideos').appendChild(videoCard(v, true)); });
    function pubLi(x) { return el('li', null, [el('span', { class: 't', text: x.title }), el('div', { class: 'small', text: x.credit }),
        el('div', { class: 'small muted' }, [document.createTextNode(x.where + (x.href ? ' ' : '')), x.href ? el('a', { href: x.href, text: x.link }) : null])]); }
    if (T.resources) { $('teachResIntro').textContent = T.resources.intro; T.resources.items.forEach(function (x) { $('teachRes').appendChild(pubLi(x)); }); }
    $('teachPubIntro').textContent = T.published.intro;
    T.published.items.forEach(function (x) {
      $('teachPub').appendChild(el('li', null, [el('span', { class: 't', text: x.title }), el('div', { class: 'small', text: x.credit }),
        el('div', { class: 'small muted' }, [document.createTextNode(x.where + (x.href ? ' ' : '')), x.href ? el('a', { href: x.href, text: x.link }) : null])]));
    });
    $('teachAsk').textContent = T.ask;
    renderTeachLibrary(T); renderRepertoire(T);
    if (T.ownHand) { $('handIntro').textContent = T.ownHand.intro; $('handCap').textContent = T.ownHand.caption; T.ownHand.files.forEach(function (f) { $('handFiles').appendChild(dlLink('Download: ' + f.label + ' (' + f.detail + ')', f.file, 'btn quiet sm', f.name)); }); }
  }
  var SP_REC = {"738": "https://open.spotify.com/album/2RYJolQlmLBLxLFLkMgoQd", "739": "https://open.spotify.com/album/2Ei3EBufnNU5dhO2qUCqhb", "740": "https://open.spotify.com/album/12n11cgnpjXKLeqrnIERoS", "745": "https://open.spotify.com/track/19rwwAM86SKYZOjVuzB7P3", "747": "https://open.spotify.com/album/1Xp1azh2HHaCJu6CYReBPg", "748": "https://open.spotify.com/album/0dDqZwWFbOVYsKTgYKofLB", "750": "https://open.spotify.com/album/6JjahSxJ7dkWPFmvaRaX87"};
  var AM_REC = {"738": "https://music.apple.com/us/album/bobby-sherman/95109423", "739": "https://music.apple.com/us/album/with-love-bobby-the-scrapbook-album/1602578007", "740": "https://music.apple.com/us/album/tapestry/747087657", "745": "https://music.apple.com/us/album/just-like-a-woman/355036180?i=355036309", "746": "https://music.apple.com/us/album/mecca-for-moderns/1576786095", "747": "https://music.apple.com/us/album/the-art-of-tea/484683051", "748": "https://music.apple.com/us/album/my-fair-lady-original-london-cast-recording/158475736", "750": "https://music.apple.com/us/album/partridge-family-album/254817602", "751": "https://music.apple.com/us/album/pippin-original-broadway-cast-recording-bonus-tracks/1440856770", "752": "https://music.apple.com/us/album/summer-magic-player-piano-sing-along/1443590451", "753": "https://music.apple.com/us/album/summer-magic-player-piano-sing-along/1443590451"};
  function renderRepertoire(TT) {
    var urls = [TT.repertoireUrl, 'data/teaching-repertoire.json'].filter(Boolean);
    (function get(i) { return fetch(urls[i]).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function (e) { if (i + 1 < urls.length) return get(i + 1); throw e; }); })(0).then(function (D) {
      var R = D.items; $('teachPubIntro').textContent = T(TT.published.intro);
      ['teachPubHl', 'repHead', 'repMTL', 'repCsv', 'repMore'].forEach(function (id) { $(id).textContent = T($(id).textContent); }); $('repQ').placeholder = T($('repQ').placeholder);
      function schoolOf(v) { return v.replace(/\s+\d{4}(–\d{2,4})?$/, ''); }
      var schools = {};
      R.forEach(function (x) { (x.cc || []).concat(x.ms || []).forEach(function (v) { schools[schoolOf(v)] = 1; }); x._s = (x.cc || []).concat(x.ms || []).map(schoolOf);
        x._k = [x.t, x.c, x.v, (x.cc || []).join(' '), (x.ms || []).join(' '), (x.f || []).join(' '), (x.mo || []).join(' '), x.y].join(' ').toLowerCase(); });
      var W = $('repWhere'); [['', 'Anywhere in her files'], ['c', 'In her concerts and shows'], ['m', 'At Mass'], ['l', 'Her copy is in the teaching library'], ['p', 'In her lesson plan folders']].forEach(function (o) { W.appendChild(el('option', { value: o[0], text: T(o[1]) })); });
      var S = $('repSch'); S.appendChild(el('option', { value: '', text: T('Every school and parish') }));
      Object.keys(schools).filter(function (v) { return v !== 'place not named'; }).sort().forEach(function (v) { S.appendChild(el('option', { value: v, text: T(v) })); });
      function fillR(id, all, key, order) { var o = {}; R.forEach(function (x) { (x[key] || []).forEach(function (v) { o[v] = (o[v] || 0) + 1; }); });
        var ks = Object.keys(o); ks.sort(order ? function (a, b) { return order.indexOf(a) - order.indexOf(b); } : function (a, b) { return a.localeCompare(b); });
        var s = $(id); s.appendChild(el('option', { value: '', text: T(all) })); ks.forEach(function (v) { s.appendChild(el('option', { value: v, text: T(v) + ' (' + o[v] + ')' })); }); }
      fillR('repVoi', 'Any voicing', 'g'); fillR('repMo', 'Any month', 'mm', ['September', 'October', 'November', 'December', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August']); fillR('repTh', 'Any theme or occasion', 'th');
      [['n', 'Most programmed first'], ['t', 'Sort by title'], ['c', 'Sort by composer']].forEach(function (o) { $('repSort').appendChild(el('option', { value: o[0], text: T(o[1]) })); });
      var TAG = { c: 'Concert', m: 'Mass', l: 'Her copy', p: 'Lesson plans', t: 'Musical theatre' };
      function row(label, val) { return val ? el('p', null, [el('strong', { text: T(label) + ': ' }), document.createTextNode(val)]) : null; }
      function sch(list) { return (list || []).map(function (v) { var s = schoolOf(v); return T(s) + v.slice(s.length); }).join('; '); }
      function item(x) {
        var meta = [x.c, x.v, x.n ? T(x.n === 1 ? '1 program' : '{0} programs').replace('{0}', x.n) + (x.y ? ', ' + x.y : '') : ''].filter(Boolean).join(' · ');
        var sum = el('summary', null, [el('span', { class: 'lt', text: x.t })].concat(x.k.map(function (k) { return el('span', { class: 'ltag', text: T(TAG[k]) }); }), [el('span', { class: 'lm', text: meta })]));
        var d = el('details', null, [sum]);
        d.addEventListener('toggle', function () {
          if (!d.open || d._done) return; d._done = 1;
          d.appendChild(el('div', { class: 'ld' }, [row('In her concerts and shows', sch(x.cc)), row('At Mass', sch(x.ms)),
            x.l ? row('In her teaching library', T('Her copy is catalogued there; search the Teaching library tab for the title.')) : null,
            row('In her lesson plan folders', (x.f || []).join('; ')), row('Months she filed it under', (x.mo || []).map(T).join(', ')), row('Voicing', (x.g || []).map(T).join(', ')), row('Themes and occasions', (x.th || []).map(T).join(', '))]));
        });
        return el('li', null, [d]);
      }
      var shown = 60, cur = [];
      function key(v) { return String(v || '').replace(/^["“'(\[¡¿]+/, '').replace(/^(the|a|an) /i, ''); }
      function draw() {
        var q = $('repQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean), w = $('repWhere').value, s = $('repSch').value, mt = $('repMT').checked, k = $('repSort').value, gv = $('repVoi').value, mo = $('repMo').value, th = $('repTh').value;
        var has = function (x, f, v) { return !v || (x[f] || []).indexOf(v) >= 0; };
        cur = R.filter(function (x) { return (!w || x.k.indexOf(w) >= 0) && (!s || x._s.indexOf(s) >= 0) && (!mt || x.k.indexOf('t') >= 0) && has(x, 'g', gv) && has(x, 'mm', mo) && has(x, 'th', th) && q.every(function (t) { return x._k.indexOf(t) >= 0; }); });
        cur.sort(k === 'n' ? function (a, b) { return b.n - a.n || key(a.t).localeCompare(key(b.t)); } : function (a, b) { var A = key(a[k]), B = key(b[k]); if (!A !== !B) return A ? -1 : 1; return A.localeCompare(B) || key(a.t).localeCompare(key(b.t)); });
        var ol = $('repList'); ol.textContent = ''; cur.slice(0, shown).forEach(function (x) { ol.appendChild(item(x)); });
        $('repCount').textContent = T('Showing {0} of {1} pieces').replace('{0}', Math.min(shown, cur.length)).replace('{1}', cur.length);
        $('repMore').hidden = cur.length <= shown;
      }
      ['repQ', 'repWhere', 'repSch', 'repSort', 'repMT', 'repVoi', 'repMo', 'repTh'].forEach(function (id) { $(id).addEventListener(id === 'repQ' ? 'input' : 'change', function () { shown = 60; draw(); }); });
      $('repMore').addEventListener('click', function () { shown += 120; draw(); });
      $('repCsv').addEventListener('click', function (ev) {
        ev.preventDefault();
        var cols = [['t', 'Title'], ['c', 'Composer, arranger or source'], ['v', 'Voicing'], ['n', 'Programs'], ['y', 'Years'], ['cc', 'Concerts and shows'], ['ms', 'Masses'], ['l', 'In her teaching library'], ['f', 'Lesson plan folders'], ['mo', 'Months'], ['g', 'Voicing group'], ['th', 'Themes and occasions']];
        var esc = function (v) { v = Array.isArray(v) ? v.join('; ') : String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
        var csv = '﻿' + cols.map(function (c) { return esc(c[1]); }).join(',') + '\r\n' + cur.map(function (x) { return cols.map(function (c) { return esc(c[0] === 'l' ? (x.l ? 'yes' : '') : x[c[0]]); }).join(','); }).join('\r\n');
        var a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'maryann-buonaspina-music-she-taught.csv' }); document.body.appendChild(a); a.click(); a.remove();
      });
      draw();
    }).catch(function () { $('repCount').textContent = T('The list could not be loaded just now. Please try again.'); });
  }
  function renderTeachLibrary(TT) {
    var urls = [TT.libraryUrl, 'data/teaching-library.json'].filter(Boolean);
    (function get(i) { return fetch(urls[i]).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function (e) { if (i + 1 < urls.length) return get(i + 1); throw e; }); })(0).then(function (L) {
      var REC = 'Recordings (LPs and 45s)';
      var recs = L.filter(function (x) { return x.s === REC; }), items = L.filter(function (x) { return x.s !== REC; });
      items.forEach(function (x) { x._k = [x.t, x.c, x.a, x.p, x.m, x.v, x.n, x.u].join(' ').toLowerCase(); });
      $('libIntro').textContent = T(TT.libraryIntro); $('recIntro').textContent = T(TT.recordsIntro);
      recs.sort(function (a, b) { return String(a.y || '9').localeCompare(String(b.y || '9')) || a.t.localeCompare(b.t); }).forEach(function (x) {
        $('libRecords').appendChild(el('li', null, [el('span', { class: 't', text: x.t }), el('div', { class: 'small', text: [x.c, x.v].filter(Boolean).join(' · ') }), el('div', { class: 'small muted', text: [x.p, x.y, x.n].filter(Boolean).join(', ') }), (function () { var a = AM_REC[x.i], sp = SP_REC[x.i], k = []; if (a) k.push(el('a', { href: a, target: '_blank', rel: 'noopener', text: T('Listen on Apple Music') })); if (sp) { if (k.length) k.push(document.createTextNode(' · ')); k.push(el('a', { href: sp, target: '_blank', rel: 'noopener', text: T('Listen on Spotify') })); } return k.length ? el('div', { class: 'small' }, k) : null; })()]));
      });
      function fill(id, all, key, multi) {
        var seen = {}, vals = []; items.forEach(function (x) { (multi ? x[key] || [] : [x[key]]).forEach(function (v) { if (v && !seen[v]) { seen[v] = 1; vals.push(v); } }); });
        if (!multi || key !== 's') vals.sort(function (a, b) { return T(a).localeCompare(T(b)); });
        var s = $(id); s.appendChild(el('option', { value: '', text: T(all) })); vals.forEach(function (v) { s.appendChild(el('option', { value: v, text: T(v) })); });
      }
      fill('libSec', 'All sections', 's'); fill('libVoi', 'Any voicing', 'g'); fill('libWhen', 'Any season', 'w', true); fill('libSet', 'Any setting', 'e');
      [['t', 'Sort by title'], ['c', 'Sort by composer'], ['p', 'Sort by publisher'], ['y', 'Sort by year']].forEach(function (o) { $('libSort').appendChild(el('option', { value: o[0], text: T(o[1]) })); });
      ['libUsedL', 'libMarkL'].forEach(function (id) { $(id).textContent = T($(id).textContent); }); $('libQ').placeholder = T($('libQ').placeholder); $('libCsv').textContent = T($('libCsv').textContent); $('libMore').textContent = T('Show more');
      var shown = 60, cur = [];
      function row(label, val) { return val ? el('p', null, [el('strong', { text: T(label) + ': ' }), document.createTextNode(val)]) : null; }
      function item(x) {
        var meta = [x.c, x.a, x.v || T(x.g || ''), [x.p, x.y].filter(Boolean).join(', '), x.n].filter(Boolean).join(' · ');
        var sum = el('summary', null, [el('span', { class: 'lt', text: x.t }), x.u ? el('span', { class: 'ltag', text: T('In her programs') }) : null, x.m ? el('span', { class: 'ltag', text: T('Her markings') }) : null, el('span', { class: 'lm', text: meta })]);
        var d = el('details', null, [sum]);
        d.addEventListener('toggle', function () {
          if (!d.open || d._done) return; d._done = 1;
          d.appendChild(el('div', { class: 'ld' }, [row('Citation', (x.z || '').replace(/\*/g, '')), row('Section', T(x.s)), row('Used for', T(x.e || '')), row('Season or occasion', (x.w || []).map(T).join(', ')), row('Level', x.l), row('Her markings', x.m), row('Where and when she used it', x.u), row('In her lesson plan folders', (x.f || []).join('; ')), row('Months she filed it under', (x.mo || []).map(T).join(', ')), row('Not confirmed', (x.q || []).join('; '))]));
        });
        return el('li', null, [d]);
      }
      function draw() {
        var q = $('libQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean), s = $('libSec').value, g = $('libVoi').value, w = $('libWhen').value, e = $('libSet').value, k = $('libSort').value, u = $('libUsed').checked, m = $('libMark').checked;
        cur = items.filter(function (x) { return (!s || x.s === s) && (!g || x.g === g) && (!w || (x.w || []).indexOf(w) >= 0) && (!e || x.e === e) && (!u || x.u) && (!m || x.m) && q.every(function (t) { return x._k.indexOf(t) >= 0; }); });
        cur.sort(function (a, b) { var A = a[k] || '', B = b[k] || ''; if (!A !== !B) return A ? -1 : 1; return String(A).replace(/^["“'(\[]+/, '').localeCompare(String(B).replace(/^["“'(\[]+/, ''), undefined, { numeric: true }) || a.t.localeCompare(b.t); });
        var ol = $('libList'); ol.textContent = ''; cur.slice(0, shown).forEach(function (x) { ol.appendChild(item(x)); });
        $('libCount').textContent = T('Showing {0} of {1} items').replace('{0}', Math.min(shown, cur.length)).replace('{1}', cur.length) + (cur.length < items.length ? ' (' + T('{0} in the whole library').replace('{0}', items.length) + ')' : '');
        $('libMore').hidden = cur.length <= shown;
      }
      ['libQ', 'libSec', 'libVoi', 'libWhen', 'libSet', 'libSort', 'libUsed', 'libMark'].forEach(function (id) { $(id).addEventListener(id === 'libQ' ? 'input' : 'change', function () { shown = 60; draw(); }); });
      $('libMore').addEventListener('click', function () { shown += 120; draw(); });
      $('libCsv').addEventListener('click', function (ev) {
        ev.preventDefault();
        var cols = [['t', 'Title'], ['c', 'Composer or author'], ['a', 'Arranger or editor'], ['v', 'Voicing'], ['p', 'Publisher'], ['y', 'Year'], ['n', 'Catalog no.'], ['s', 'Section'], ['e', 'Used for'], ['w', 'Season or occasion'], ['l', 'Level'], ['m', 'Her markings'], ['u', 'Where and when she used it'], ['z', 'Citation']];
        var esc = function (v) { v = Array.isArray(v) ? v.join('; ') : String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
        var csv = '﻿' + cols.map(function (c) { return esc(c[1]); }).join(',') + '\r\n' + cur.map(function (x) { return cols.map(function (c) { return esc(c[0] === 'z' ? (x.z || '').replace(/\*/g, '') : x[c[0]]); }).join(','); }).join('\r\n');
        var a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'maryann-buonaspina-teaching-library.csv' }); document.body.appendChild(a); a.click(); a.remove();
      });
      draw(); renderTeachPrograms(TT);
    }).catch(function () { $('libIntro').textContent = T('The library could not be loaded just now. Please try again.'); });
  }
  function renderTeachPrograms(TT) {
    var urls = [TT.programsUrl, 'data/teaching-programs.json'].filter(Boolean);
    (function get(i) { return fetch(urls[i]).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function (e) { if (i + 1 < urls.length) return get(i + 1); throw e; }); })(0).then(function (D) {
      ['progIntro', 'topIntro', 'planIntro'].forEach(function (k) { $(k).textContent = T(TT[k] || ''); });
      ['progQ', 'planQ'].forEach(function (id) { $(id).placeholder = T($(id).placeholder); }); $('planHL').textContent = T('Her own songs'); ['progMore', 'planMore'].forEach(function (id) { $(id).textContent = T('Show more'); });
      function opts(id, all, vals) { var s = $(id); s.appendChild(el('option', { value: '', text: T(all) })); vals.forEach(function (v) { s.appendChild(el('option', { value: v[0], text: v[1] })); }); }
      function uniq(a) { var o = {}, r = []; a.forEach(function (v) { if (v && !o[v]) { o[v] = 1; r.push(v); } }); return r; }
      function dateText(d) { if (!d) return T('Date not stated'); var p = d.split('-'); if (p.length === 1) return p[0]; try { return new Date(Date.UTC(+p[0], +p[1] - 1, +(p[2] || 1))).toLocaleDateString(LANG, p[2] ? { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' } : { year: 'numeric', month: 'long', timeZone: 'UTC' }); } catch (e) { return d; } }
      var E = D.events; E.forEach(function (e) { e._k = (e.n + ' ' + (e.s || '') + ' ' + e.g.map(function (g) { return g.e + ' ' + g.p.join(' '); }).join(' ')).toLowerCase(); });
      opts('progSch', 'Every school and parish', uniq(E.map(function (e) { return e.s; })).sort().map(function (v) { return [v, v]; }));
      opts('progKind', 'Concerts and Masses', [['c', T('Concerts and shows')], ['m', T('Masses')]]);
      opts('progYr', 'Any year', uniq(E.map(function (e) { return (e.d || '').slice(0, 4); })).sort().map(function (v) { return [v, v]; }));
      var MONS = ['September', 'October', 'November', 'December', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August'];
      function evTh(e) { var n = e.n || '', m = (e.d || '').slice(5, 7), r = [];
        if (/christmas|advent|holiday|winter|december/i.test(n) || (e.k === 'c' && m === '12')) r.push('Christmas / Winter');
        if (/\blent\b|palm sunday|holy thursday|good friday|easter/i.test(n)) r.push('Lent and Easter');
        if (/spring/i.test(n)) r.push('Spring');
        if (/veteran|memorial day|patriot|flag day|september 11|america/i.test(n)) r.push('Patriotic');
        if (/graduat|moving up|last sunday of the choir year|end of (the )?year/i.test(n)) r.push('Graduation / end of year');
        if (/talent show/i.test(n)) r.push('Talent shows');
        if (/musical theatre|broadway|musical review|stars of tomorrow/i.test(n) || e.s === 'Musical Theatre Entertainment of L.I.') r.push('Musical theatre');
        if (/recital/i.test(n)) r.push('Recitals');
        if (e.k === 'm' && !r.length) r.push('Sunday Masses');
        return r; }
      E.forEach(function (e) { e._th = evTh(e); e._mo = /^\d{4}-\d{2}/.test(e.d || '') ? MONS[(+e.d.slice(5, 7) + 3) % 12] : ''; });
      opts('progMo', 'Any month', MONS.filter(function (m) { return E.some(function (e) { return e._mo === m; }); }).map(function (m) { return [m, T(m)]; }));
      var THS = {}; E.forEach(function (e) { e._th.forEach(function (t) { THS[t] = 1; }); });
      opts('progTh', 'Any season or occasion', Object.keys(THS).sort().map(function (t) { return [t, T(t)]; }));
      var shownE = 40;
      function drawE() {
        var q = $('progQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean), s = $('progSch').value, k = $('progKind').value, y = $('progYr').value, mo = $('progMo').value, th = $('progTh').value;
        var cur = E.filter(function (e) { return (!s || e.s === s) && (!k || e.k === k) && (!y || (e.d || '').slice(0, 4) === y) && (!mo || e._mo === mo) && (!th || e._th.indexOf(th) >= 0) && q.every(function (t) { return e._k.indexOf(t) >= 0; }); });
        var ol = $('progList'); ol.textContent = '';
        cur.slice(0, shownE).forEach(function (e) {
          var np = e.g.reduce(function (n, g) { return n + g.p.length; }, 0);
          var d = el('details', null, [el('summary', null, [el('span', { class: 'lt', text: e.n }), el('span', { class: 'ltag', text: e.k === 'm' ? T('Mass') : T('Concert') }), el('span', { class: 'lm', text: [dateText(e.d), e.s || T('Place not stated'), T('{0} pieces').replace('{0}', np)].join(' · ') })])]);
          d.addEventListener('toggle', function () { if (!d.open || d._done) return; d._done = 1; d.appendChild(el('div', { class: 'ld' }, e.g.map(function (g) { return el('div', { class: 'pg' }, [g.e ? el('b', { text: g.e }) : null, document.createTextNode(g.p.join(' · '))]); }))); });
          ol.appendChild(el('li', null, [d]));
        });
        $('progCount').textContent = T('Showing {0} of {1} programs').replace('{0}', Math.min(shownE, cur.length)).replace('{1}', cur.length); $('progMore').hidden = cur.length <= shownE;
      }
      ['progQ', 'progSch', 'progKind', 'progYr', 'progMo', 'progTh'].forEach(function (id) { $(id).addEventListener(id === 'progQ' ? 'input' : 'change', function () { shownE = 40; drawE(); }); });
      $('progMore').addEventListener('click', function () { shownE += 80; drawE(); }); drawE();
      [['topC', D.top.c], ['topM', D.top.m]].forEach(function (p) { p[1].forEach(function (t) { $(p[0]).appendChild(el('li', null, [document.createTextNode(t.t + ' '), el('span', { class: 'n', text: '· ' + T('{0} programs').replace('{0}', t.n) + (t.y ? ', ' + t.y : '') })])); }); });
      var S = D.songs; S.forEach(function (x) { x._k = (x.t + ' ' + (x.f || []).join(' ')).toLowerCase(); });
      opts('planMo', 'Any month', ['September', 'October', 'November', 'December', 'January', 'February', 'March', 'April', 'May', 'June'].map(function (m) { return [m, T(m)]; }));
      opts('planF', 'Every folder', uniq([].concat.apply([], S.map(function (x) { return x.f || []; }))).sort().map(function (v) { return [v, v]; }));
      var shownS = 60;
      function drawS() {
        var q = $('planQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean), m = $('planMo').value, f = $('planF').value, hh = $('planH').checked;
        var cur = S.filter(function (x) { return (!m || (x.mo || []).indexOf(m) >= 0) && (!f || (x.f || []).indexOf(f) >= 0) && (!hh || x.h) && q.every(function (t) { return x._k.indexOf(t) >= 0; }); });
        var ol = $('planList'); ol.textContent = '';
        cur.slice(0, shownS).forEach(function (x) {
          ol.appendChild(el('li', null, [el('span', { class: 'lt', text: x.t }), x.h ? el('span', { class: 'ltag', text: T('Her own song') }) : null,
            el('span', { class: 'lm', text: [(x.f || []).join('; '), (x.mo || []).map(T).join(', '), x.d ? T('In her school documents, {0}').replace('{0}', x.d) : ''].filter(Boolean).join(' · ') })]));
        });
        $('planCount').textContent = T('Showing {0} of {1} songs').replace('{0}', Math.min(shownS, cur.length)).replace('{1}', cur.length); $('planMore').hidden = cur.length <= shownS;
      }
      ['planQ', 'planMo', 'planF', 'planH'].forEach(function (id) { $(id).addEventListener(id === 'planQ' ? 'input' : 'change', function () { shownS = 60; drawS(); }); });
      $('planMore').addEventListener('click', function () { shownS += 120; drawS(); }); drawS();
    }).catch(function () {});
  }
  function renderGallery() {
    var photos = DATA.photos.filter(showReview).filter(function (p) { return p.gallery !== false; }).slice().sort(function (a, b) { return String(a.date || '9999').localeCompare(String(b.date || '9999')); });
    photos.forEach(function (p) { p.dateLabel = photoLabel(p); });
    var decs = []; photos.forEach(function (p) { if (decs.indexOf(p.decade) < 0) decs.push(p.decade); });
    var chips = $('decades'), gal = $('gal');
    function draw(dec) {
      gal.replaceChildren(); var list = photos.filter(function (p) { return dec === 'All' || p.decade === dec; });
      decs.forEach(function (d) {
        var part = list.filter(function (p) { return p.decade === d; }); if (!part.length) return;
        if (dec === 'All') gal.appendChild(el('h2', { text: d === 'Undated' ? 'Date not yet known' : d }));
        /* Photographs marked "feature" lead their decade at a larger size. */
        function tile(p, big) { var f = photoFigure(p, list, 'g', big); f.style.setProperty('--ar', (p.w / p.h).toFixed(3)); f.appendChild(el('figcaption', { class: 'muted', text: p.dateLabel })); return f; }
        var feats = part.filter(function (p) { return p.feature; });
        if (feats.length) { var fr = el('div', { class: 'row feat' }); feats.forEach(function (p) { fr.appendChild(tile(p, true)); }); gal.appendChild(fr); }
        var row = el('div', { class: 'row' });
        part.forEach(function (p) { if (!p.feature) row.appendChild(tile(p)); });
        if (row.children.length) gal.appendChild(row);
      });
    }
    ['All'].concat(decs).forEach(function (d, i) {
      chips.appendChild(el('li', null, [el('button', { class: 'chip', type: 'button', 'aria-pressed': i === 0 ? 'true' : 'false', text: d === 'All' ? 'All ' + photos.length : d, onclick: function (e) {
        chips.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); }); e.currentTarget.setAttribute('aria-pressed', 'true'); draw(d); } })]));
    });
    draw('All');
  }
  function renderTribute() {
    var t = DATA.tribute, ph = DATA.photoById[t.photo];
    var teaser = $('tributeTeaser'); teaser.appendChild(el('h2', { text: t.title, style: 'font-size:1.9rem' })); teaser.appendChild(el('p', { class: 'muted', text: t.author, style: 'margin:.2rem 0 1rem' }));
    var tt = el('div', { class: 'text' }, [el('p', { text: t.paragraphs[0] }), el('p', { text: t.paragraphs[2] })]); teaser.appendChild(tt);
    teaser.appendChild(el('p', { style: 'margin:0' }, [el('a', { class: 'btn quiet sm', href: '#husbands-tribute', text: 'Read Anthony’s full tribute' })]));
    var full = $('tributeFull'); full.appendChild(el('h1', { text: t.title, id: 'h-trib' })); full.appendChild(el('p', { class: 'muted', text: t.author, style: 'margin:.3rem 0 0' })); full.appendChild(el('hr', { class: 'rule' }));
    var grid = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:30px;align-items:start' });
    var txt = el('div', { class: 'text measure' }); t.paragraphs.forEach(function (p) { txt.appendChild(el('p', { text: p })); }); grid.appendChild(txt);
    if (ph) grid.appendChild(photoFigure(ph, [ph])); full.appendChild(grid);
  }
  function renderFuneral() {
    var f = DATA.funeral; $('funSummary').textContent = f.summary;
    ['visitation', 'mass', 'burial'].forEach(function (k) {
      var x = f[k];
      $('funFacts').appendChild(el('div', { class: 'card' }, [el('h3', { text: x.title }), el('div', { text: x.dateText }), el('div', { text: x.place }),
        el('div', { class: 'muted', text: (x.address ? x.address + ', ' : '') + x.town }),
        x.lot ? el('div', { style: 'margin-top:.45rem' }, [el('strong', { text: x.lot })]) : null,
        x.map ? el('div', { class: 'small', style: 'margin-top:.45rem' }, [el('a', { href: x.map, target: '_blank', rel: 'noopener', text: x.mapLabel || 'Directions' }), x.coords ? el('span', { class: 'muted', text: ' · ' + x.coords }) : null]) : null]));
    });
    f.program.forEach(function (r) { $('program').appendChild(el('tr', null, [el('td', { text: r[0] }), el('td', null, [el('strong', { text: r[1] }), r[2] ? el('div', { class: 'small muted', text: r[2] }) : null])])); });
    $('programNote').textContent = f.programNote + (f.musicNote ? ' ' + f.musicNote : '');
    f.recollections.forEach(function (r) { $('funRecs').appendChild(el('p', { text: r })); });
    if (f.homilyLink) $('funRecs').appendChild(el('p', { class: 'small' }, [el('a', { href: f.homilyLink.url, target: '_blank', rel: 'noopener', text: f.homilyLink.label })]));
    if (f.eulogy) {
      var eu = f.eulogy, box = $('funEulogy'); $('funEulogyWrap').hidden = false; $('funEulogyNote').textContent = T(eu.note);
      if (eu.subtitle) box.appendChild(el('h3', { text: eu.subtitle }));
      eu.paragraphs.slice(0, 4).forEach(function (p) { box.appendChild(el('p', { text: p })); });
      if (eu.paragraphs.length > 4) box.appendChild(el('details', null, [el('summary', { text: eu.more })].concat(eu.paragraphs.slice(4).map(function (p) { return el('p', { text: p }); }))));
    }
    $('obitLink').appendChild(el('a', { href: f.obituary.url, target: '_blank', rel: 'noopener', text: f.obituary.label }));
    if (f.livestream) {
      var ls = $('funStream'); ls.hidden = false;
      ls.appendChild(el('h3', { text: f.livestream.title })); ls.appendChild(el('p', { class: 'measure', style: 'margin:.3rem 0 .7rem', text: f.livestream.note }));
      var row = el('p', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin:0' }, [el('a', { class: 'btn', href: f.livestream.url, target: '_blank', rel: 'noopener', text: f.livestream.label })]);
      var film = DATA.videos.filter(showReview).filter(function (x) { return x.feature; })[0];
      if (film) row.appendChild(el('a', { class: 'btn quiet', href: '#video-' + film.id, text: 'Watch the memorial film' }));
      ls.appendChild(row);
    }
    if (f.music) {
      f.music.people.forEach(function (t) { $('funMusic').appendChild(el('p', { text: t })); });
      if (f.music.musicians) {
        $('funMusic').appendChild(el('h3', { text: f.music.musiciansTitle || 'The musicians', style: 'margin-top:1.2rem' }));
        var pl = el('ul', { class: 'players' }), sec = null;
        f.music.musicians.forEach(function (r) {
          if (r[2] && r[2] !== sec) { sec = r[2]; pl.appendChild(el('li', { class: 'sec', text: sec })); }
          pl.appendChild(el('li', null, [el('strong', { text: r[0] }), el('span', { class: 'muted', text: ' · ' + r[1] })]));
        });
        $('funMusic').appendChild(pl);
      }
      $('funPrep').appendChild(el('p', { text: f.music.prepIntro }));
      $('funPrep').appendChild(el('ul', { class: 'preplist' }, f.music.prep.map(function (t) { return el('li', { text: t }); })));
      if (f.music.prepNote) $('funPrep').appendChild(el('p', { class: 'small muted', text: f.music.prepNote }));
    }
    var wk = f.wakeClip && DATA.videos.filter(function (x) { return x.id === f.wakeClip && showReview(x); })[0];
    if (wk) { $('funClipWrap').hidden = false; $('funClip').appendChild(videoCard(wk, true)); }
    if (f.clip && showReview(f.clip)) { $('funClipWrap').hidden = false; $('funClip').appendChild(videoCard(f.clip)); }
    var fp = f.photos;
    if (fp && fp.items && fp.items.length) {
      $('funPhotosWrap').hidden = false; $('funPhotosTitle').textContent = fp.title;
      var fitems = fp.items.map(function (p) { return { src: 'media/funeral/' + p.id + '.jpg', thumb: 'media/funeral/' + p.id + '-t.jpg', caption: p.caption, alt: p.alt, w: p.w, h: p.h, video: p.video, videoLabel: p.videoLabel, track: p.track, trackLabel: p.trackLabel }; });
      fitems.forEach(function (p, i) {
        $('funPhotos').appendChild(el('figure', null, [el('button', { type: 'button', 'aria-label': 'Enlarge photo: ' + p.caption, onclick: function () { openLB(fitems, i); } }, [el('img', { src: p.thumb, alt: p.alt, loading: 'lazy', width: p.w, height: p.h })]), el('figcaption', { class: 'small muted' }, [document.createTextNode(p.caption), p.video ? document.createTextNode(' ') : null, p.video ? el('a', { href: '#video-' + p.video, text: p.videoLabel || 'Watch the video' }) : null, p.track ? document.createTextNode(' · ') : null, p.track ? el('a', { href: '#track-' + p.track, text: p.trackLabel || 'Hear her play it' }) : null])]));
      });
      var g = fp.gentle;
      if (g) {
        /* shown only when the visitor chooses to open it; the image is not requested before that */
        var gi = { src: 'media/funeral/' + g.id + '.jpg', caption: g.caption, alt: g.alt };
        var gimg = el('img', { alt: g.alt, width: g.w, height: g.h });
        var det = el('details', { class: 'gentle' }, [el('summary', { text: g.summary }), el('figure', null, [el('button', { type: 'button', 'aria-label': 'Enlarge photo: ' + g.caption, onclick: function () { openLB([gi], 0); } }, [gimg]), el('figcaption', { class: 'small muted', text: g.caption })])]);
        det.addEventListener('toggle', function () { if (det.open && !gimg.getAttribute('src')) gimg.src = 'media/funeral/' + g.id + '-t.jpg'; });
        $('funPhotosWrap').appendChild(det);
      }
    }
    var bk = f.booklet;
    if (bk && showReview(bk)) {
      $('bookletWrap').hidden = false; $('bookletCap').textContent = bk.caption;
      var pages = []; for (var n = 1; n <= bk.pages; n++) { var nn = ('0' + n).slice(-2); pages.push({ src: 'media/booklet/page-' + nn + '.jpg', thumb: 'media/booklet/thumb-' + nn + '.jpg', caption: bk.pages > 1 ? bk.title + ', page ' + n + ' of ' + bk.pages : bk.title + ': cover', alt: bk.pages > 1 ? 'Page ' + n + ' of the worship aid for the Mass of Christian Burial' : 'Cover of the worship aid for the Mass of Christian Burial' }); }
      pages.forEach(function (pg, i) { $('booklet').appendChild(el('button', { type: 'button', 'aria-label': 'Enlarge: ' + pg.caption, onclick: function () { openLB(pages, i); } }, [el('img', { src: pg.thumb, alt: pg.alt, loading: 'lazy', width: 300, height: 464 })])); });
      if (bk.pdf) $('bookletPdf').appendChild(dlLink('Download the booklet (PDF)', bk.pdf));
    }
  }

  /* ---------------- her recipe ---------------- */
  function renderRecipe() {
    var r = DATA.recipe; if (!r) return;
    $('recIntro').textContent = r.intro;
    var ph = { src: r.photo.src, alt: r.photo.alt, caption: r.photo.caption };
    $('recPhoto').appendChild(el('button', { type: 'button', style: 'all:unset;cursor:zoom-in;display:block;width:100%', 'aria-label': 'Enlarge photo: ' + r.photo.caption, onclick: function () { openLB([ph], 0); } }, [el('img', { src: r.photo.src, alt: r.photo.alt, width: r.photo.w, height: r.photo.h, loading: 'lazy' })]));
    $('recPhoto').appendChild(el('figcaption', { class: 'small muted', text: r.photo.caption }));
    var h = r.hers, card = $('recCard');
    card.appendChild(el('h2', { text: h.heading })); card.appendChild(el('div', { class: 'by', text: h.by }));
    card.appendChild(el('p', { class: 'need', text: h.need }));
    card.appendChild(el('ol', null, h.steps.map(function (t) { return el('li', { text: t }); })));
    card.appendChild(el('blockquote', { text: h.closing }));
    card.appendChild(el('p', { class: 'small muted', style: 'margin:0', text: h.source }));
    var sh = r.shopping; $('shopNote').textContent = sh.note;
    sh.items.forEach(function (it) { $('shopList').appendChild(el('li', null, [el('span', { text: it[0] }), el('span', { class: 'amt', text: it[1] }), it[2] ? el('span', { class: 'small muted why', text: it[2] }) : null])); });
    $('shopKitchenT').textContent = sh.kitchenTitle; $('shopKitchen').textContent = sh.kitchen;
    $('recNotesT').textContent = r.notesTitle; r.notes.forEach(function (t) { $('recNotes').appendChild(el('li', { text: t })); }); $('recNotesBy').textContent = r.notesBy;
    $('recDlNote').textContent = r.download.note; $('recDl').appendChild(dlLink(r.download.label, r.download.file, 'btn'));
    var box = $('recMore'); if (!box || !r.more) return;
    box.appendChild(el('h2', { id: 'other-recipes', text: r.moreTitle })); box.appendChild(el('hr', { class: 'rule' }));
    box.appendChild(el('p', { class: 'lede measure', text: r.moreIntro }));
    r.more.forEach(function (m) {
      var sec = el('section', { class: 'recmore', id: m.id });
      sec.appendChild(el('h3', { class: 'rechead', text: m.heading }));
      var grid = el('div', { class: m.photo ? 'recipe' : 'recipe nophoto' });
      if (m.photo) {
        var ph2 = { src: m.photo.full || m.photo.src, alt: m.photo.alt, caption: m.photo.caption };
        var fig = el('figure', { class: 'recphoto' });
        fig.appendChild(el('button', { type: 'button', style: 'all:unset;cursor:zoom-in;display:block;width:100%', 'aria-label': 'Enlarge photo: ' + m.photo.caption, onclick: function () { openLB([ph2], 0); } }, [el('img', { src: m.photo.src, alt: m.photo.alt, width: m.photo.w, height: m.photo.h, loading: 'lazy' })]));
        fig.appendChild(el('figcaption', { class: 'small muted', text: m.photo.caption }));
        grid.appendChild(fig);
      }
      var c = el('div', { class: 'card reccard' });
      c.appendChild(el('div', { class: 'by', text: m.by }));
      c.appendChild(el('p', { text: m.intro }));
      c.appendChild(el('h3', { text: 'Ingredients' }));
      c.appendChild(el('ul', { class: 'recing' }, m.ingredients.map(function (t) { return el('li', { text: t }); })));
      if (m.need) c.appendChild(el('p', { class: 'need', text: m.need }));
      c.appendChild(el('h3', { text: 'Directions' }));
      c.appendChild(el('ol', null, m.steps.map(function (t) { return el('li', { text: t }); })));
      if (m.story) { c.appendChild(el('blockquote', { text: m.story })); c.appendChild(el('p', { class: 'small muted', style: 'margin:0', text: '— ' + m.storyBy })); }
      if (m.notes) { c.appendChild(el('h3', { text: 'For a first try' })); c.appendChild(el('ul', { class: 'preplist' }, m.notes.map(function (t) { return el('li', { text: t }); }))); c.appendChild(el('p', { class: 'small muted', text: m.notesBy })); }
      if (m.download) { var p = el('p', { style: 'margin:1rem 0 0' }); p.appendChild(dlLink(m.download.label, m.download.file, 'btn', m.download.name)); c.appendChild(p); }
      grid.appendChild(c); sec.appendChild(grid); box.appendChild(sec);
    });
  }

  /* ---------------- masses + calendar ---------------- */
  var MASS = { base: [], extra: [], all: [], month: null };
  function nowIn(tz) {
    try { var p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      return p.year + '-' + p.month + '-' + p.day + 'T' + (p.hour === '24' ? '00' : p.hour) + ':' + p.minute; } catch (e) { return new Date().toISOString().slice(0, 16); }
  }
  var TZNAME = { 'America/New_York': 'Eastern Time', 'America/Chicago': 'Central Time', 'America/Denver': 'Mountain Time', 'America/Los_Angeles': 'Pacific Time', 'Europe/Rome': 'Rome time' };
  function timeText(ev) { if (!ev.time) return 'Time not given'; var h = +ev.time.slice(0, 2), m = ev.time.slice(3, 5); return ((h % 12) || 12) + ':' + m + (h < 12 ? ' a.m.' : ' p.m.') + ' ' + (TZNAME[ev.tz] || ev.tz || ''); }
  function isPast(ev) { if (ev.status === 'celebrated') return true; return (ev.date + 'T' + (ev.time || '23:59')) < nowIn(ev.tz || 'America/New_York'); }
  function mergeMasses() {
    var byId = {}; MASS.base.forEach(function (e) { byId[e.id] = e; }); MASS.extra.forEach(function (e) { if (e.id) byId[e.id] = Object.assign({}, byId[e.id] || {}, e); });
    MASS.all = Object.keys(byId).map(function (k) { return byId[k]; }).filter(function (e) { return e.date && e.status !== 'removed'; }).sort(function (a, b) { return (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')); });
    drawMasses();
  }
  var buildICS = window.MemorialICS;
  function icsFeedback(status, msgEl) {
    var t = { saved: 'Calendar file saved.', declined: 'Nothing was saved.', rejected_extension: 'This preview cannot hand over calendar files. Use “Copy calendar file text”, paste it into a file ending in .ics, and open that file. On the published site this button downloads the file directly.' }[status] || 'This copy of the site could not save the file. Use “Copy calendar file text” instead.';
    msgEl.textContent = t;
  }
  function agendaItem(ev) {
    var d = ev.date.split('-'), past = isPast(ev);
    var tag = ev.status === 'celebrated' || past ? el('span', { class: 'tag past', text: 'Celebrated' }) : (ev.status === 'provisional' ? el('span', { class: 'tag warn', text: 'Time to be confirmed' }) : el('span', { class: 'tag ok', text: 'Confirmed' }));
    var acts = el('div', { class: 'acts' });
    if (!past) {
      var msg = el('span', { class: 'small muted', role: 'status' });
      acts.appendChild(el('button', { class: 'btn quiet sm', type: 'button', text: 'Add to calendar', onclick: function () { Store.saveFile('memorial-mass-' + ev.date + '.ics', buildICS([ev]), 'text/calendar').then(function (s) { icsFeedback(s, $('icsMsg')); }); } }));
      if (ev.map) acts.appendChild(el('a', { class: 'btn quiet sm', href: ev.map, target: '_blank', rel: 'noopener', text: 'Map' }));
      acts.appendChild(msg);
    }
    return el('li', { id: ev.id }, [
      el('div', { class: 'datebox' }, [el('div', { class: 'm', text: MONTHS[+d[1] - 1].slice(0, 3) }), el('div', { class: 'dd', text: String(+d[2]) }), el('div', { class: 'y', text: d[0] })]),
      el('div', null, [el('div', null, [el('strong', { text: weekday(ev.date) + ', ' + timeText(ev) }), ' ', tag]), el('div', { text: ev.church }), el('div', { class: 'muted small', text: ev.address || '' }),
        ev.intention ? el('div', { class: 'small', text: ev.intention }) : null, ev.attribution ? el('div', { class: 'small muted', text: 'Arranged by ' + ev.attribution }) : null, ev.note ? el('div', { class: 'small', style: 'color:var(--warn)', text: ev.note }) : null]),
      acts]);
  }
  function weekday(iso) { var p = iso.split('-'); return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()]; }
  function drawMasses() {
    var up = MASS.all.filter(function (e) { return !isPast(e); }), past = MASS.all.filter(isPast);
    var a = $('agendaUp'); a.replaceChildren(); if (!up.length) a.appendChild(el('li', { style: 'display:block' }, [el('p', { class: 'muted', text: 'No upcoming Masses are listed right now. If you have arranged one, please tell the family below.' })])); up.forEach(function (e) { a.appendChild(agendaItem(e)); });
    var b = $('agendaPast'); b.replaceChildren(); if (!past.length) b.appendChild(el('li', { style: 'display:block' }, [el('p', { class: 'muted', text: 'None yet.' })])); past.slice().reverse().forEach(function (e) { b.appendChild(agendaItem(e)); });
    var nm = $('nextMass'); nm.replaceChildren();
    var next = up.filter(function (e) { return e.status === 'confirmed'; })[0];
    if (next) { nm.appendChild(el('div', null, [el('div', { class: 'small muted', style: 'text-transform:uppercase;letter-spacing:.08em;font-weight:600', text: 'Next memorial Mass' }), el('div', { style: 'font-family:var(--display);font-size:1.6rem;color:var(--blue-deep)', text: weekday(next.date) + ', ' + niceDate(next.date) + ' at ' + timeText(next) }), el('div', { text: next.church + ', ' + (next.address || '') })])); nm.appendChild(el('a', { class: 'btn', href: '#masses', text: 'All memorial Masses' })); }
    else { nm.appendChild(el('div', null, [el('div', { style: 'font-family:var(--display);font-size:1.5rem;color:var(--blue-deep)', text: 'Memorial Masses' }), el('div', { class: 'muted', text: 'Dates will be listed here as they are confirmed.' })])); nm.appendChild(el('a', { class: 'btn', href: '#masses', text: 'See the calendar' })); }
    if (!MASS.month) { var first = (up[0] || MASS.all[MASS.all.length - 1] || { date: nowIn('America/New_York').slice(0, 10) }).date; MASS.month = first.slice(0, 7); }
    drawCal();
  }
  function drawCal() {
    var host = $('cal'); host.replaceChildren();
    var y = +MASS.month.slice(0, 4), m = +MASS.month.slice(5, 7);
    function shift(d) { var nm = m + d, ny = y; if (nm < 1) { nm = 12; ny--; } if (nm > 12) { nm = 1; ny++; } MASS.month = ny + '-' + String(nm).padStart(2, '0'); drawCal(); }
    host.appendChild(el('header', null, [el('button', { class: 'btn quiet sm', type: 'button', 'aria-label': 'Previous month', text: '‹', onclick: function () { shift(-1); } }), el('strong', { text: MONTHS[m - 1] + ' ' + y, 'aria-live': 'polite' }), el('button', { class: 'btn quiet sm', type: 'button', 'aria-label': 'Next month', text: '›', onclick: function () { shift(1); } })]));
    var tb = el('table'), hr = el('tr'); ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(function (d) { hr.appendChild(el('th', { scope: 'col', text: d })); }); tb.appendChild(hr);
    var first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), days = new Date(Date.UTC(y, m, 0)).getUTCDate(), tr = el('tr');
    for (var i = 0; i < first; i++) tr.appendChild(el('td'));
    for (var d = 1; d <= days; d++) {
      var iso = MASS.month + '-' + String(d).padStart(2, '0'), evs = MASS.all.filter(function (e) { return e.date === iso; });
      var inSeries = (DATA.masses.series || []).some(function (s) { return iso >= s.from && iso <= s.to; });
      var td = el('td', { class: evs.length ? ('ev' + (evs[0].status === 'provisional' ? ' prov' : '')) : (inSeries ? 'rem' : '') });
      if (evs.length) td.appendChild(el('a', { href: '#' + evs[0].id, 'aria-label': niceDate(iso) + ': ' + evs[0].church + ', ' + timeText(evs[0]), text: String(d) })); else td.textContent = String(d);
      tr.appendChild(td); if ((first + d) % 7 === 0) { tb.appendChild(tr); tr = el('tr'); }
    }
    if (tr.children.length) tb.appendChild(tr); host.appendChild(tb);
  }
  function renderMassStatic() {
    (DATA.masses.remembrances || []).forEach(function (r) { $('remembrances').appendChild(el('div', { style: 'margin-bottom:1rem' }, [el('h3', { text: r.title, style: 'font-size:1.25rem' }), r.dates ? el('div', { class: 'small', style: 'color:var(--gold-ink);font-weight:600', text: r.dates }) : null, el('p', { class: 'small', style: 'margin:.3rem 0 0', text: r.text })])); });
    function upcomingAttendable() { return MASS.all.filter(function (e) { return !isPast(e); }); }
    $('icsAll').addEventListener('click', function () { var evs = upcomingAttendable(); if (!evs.length) { $('icsMsg').textContent = T('There are no upcoming Masses to add.'); return; } Store.saveFile('memorial-masses-maryann-buonaspina.ics', buildICS(evs), 'text/calendar').then(function (s) { icsFeedback(s, $('icsMsg')); }); });
    $('icsCopy').addEventListener('click', function () { var txt = buildICS(upcomingAttendable()); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { $('icsMsg').textContent = T('Copied. Paste it into a new file named memorial-masses.ics and open that file with your calendar.'); }, function () { $('icsMsg').textContent = T('Copying is not available here.'); }); });
  }

  /* ---------------- memories ---------------- */
  var MEM = { list: [], imported: [] };
  function drawMemories() {
    var host = $('memList'); host.replaceChildren();
    var all = MEM.list.concat(MEM.imported).sort(function (x, y) { return ((y.pinned ? 1 : 0) - (x.pinned ? 1 : 0)) || String(y.createdAt || '').localeCompare(String(x.createdAt || '')); });
    if (!all.length) { host.appendChild(el('p', { class: 'muted', text: 'Memories will appear here as people share them. Yours can be the first.' })); return; }
    all.forEach(function (m) {
      host.appendChild(el('article', { class: 'mem' }, [el('blockquote', { text: m.text }), el('div', null, [el('span', { class: 'by', text: m.name || 'A friend' }), m.relationship ? el('span', { class: 'muted', text: ' · ' + m.relationship }) : null, m.year ? el('span', { class: 'muted', text: ' · ' + m.year }) : null, m.source === 'memory card' ? el('span', { class: 'muted small', text: ' · from a card left at the wake' }) : null,
        m.sourceNote ? el('div', { class: 'muted small src', text: m.sourceNote }) : null,
        m.sourceUrl ? el('div', { class: 'muted small src' }, [el('a', { href: m.sourceUrl, target: '_blank', rel: 'noopener', text: m.sourceLabel + (m.dateLabel ? ', ' + m.dateLabel : '') })]) : null])]));
    });
  }
  function setMsg(node, kind, text) { node.replaceChildren(el('div', { class: 'msg ' + kind, text: text })); }
  function wireForms() {
    var mf = $('memForm'), busy = false, lastSig = '';
    mf.addEventListener('submit', function (e) {
      e.preventDefault(); if (busy) return;
      var m = { name: $('m-name').value.trim(), relationship: $('m-rel').value.trim(), text: $('m-text').value.trim(), year: $('m-year').value.trim(), email: $('m-email').value.trim(), visibility: $('m-priv').checked ? 'family' : 'public', consent: $('m-consent').checked };
      var file = $('m-file').files[0] || null, msg = $('memMsg');
      if (!m.name) { setMsg(msg, 'bad', 'Please add your name as you would like it to appear.'); $('m-name').focus(); return; }
      if (m.text.length < 3) { setMsg(msg, 'bad', 'Please write your memory before sending.'); $('m-text').focus(); return; }
      if (m.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.email)) { setMsg(msg, 'bad', 'That email address does not look complete. Fix it or leave it blank.'); $('m-email').focus(); return; }
      if (!m.consent) { setMsg(msg, 'bad', 'Please tick the box to confirm you are happy for this to be kept.'); $('m-consent').focus(); return; }
      var sig = m.name + '|' + m.text; if (sig === lastSig) { setMsg(msg, 'info', 'This memory has already been sent. Thank you.'); return; }
      busy = true; $('m-send').disabled = true; setMsg(msg, 'info', 'Saving…');
      Store.submitMemory(m, file).then(function (r) {
        lastSig = sig;
        var t = r.state === 'published' ? 'Thank you. Your memory has been saved and now appears on this page.' : (r.state === 'family' ? 'Thank you. Your memory has been saved for the family only.' : 'Thank you. Your memory has been received and the family will review it before it appears.');
        setMsg(msg, 'ok', t + (r.fileNote ? ' ' + r.fileNote : (file ? ' Your file was received and will be reviewed by the family.' : '')));
        mf.reset();
      }, function (err) { setMsg(msg, 'bad', (err && err.userMessage) || 'The memory could not be saved. Please try again in a moment.'); })
        .then(function () { busy = false; $('m-send').disabled = false; });
    });
    var xf = $('massForm'), xbusy = false, xlast = '';
    xf.addEventListener('submit', function (e) {
      e.preventDefault(); if (xbusy) return;
      var x = { church: $('x-church').value.trim(), date: $('x-date').value, time: $('x-time').value, tz: $('x-tz').value, intention: $('x-int').value.trim(), name: $('x-name').value.trim(), contact: $('x-contact').value.trim(), note: $('x-note').value.trim(), showName: $('x-attr').checked };
      var msg = $('massMsg'), file = $('x-file').files[0] || null;
      if (!x.church) { setMsg(msg, 'bad', 'Please give the church and town.'); $('x-church').focus(); return; }
      if (!x.date) { setMsg(msg, 'bad', 'Please give the date of the Mass.'); $('x-date').focus(); return; }
      if (!x.name) { setMsg(msg, 'bad', 'Please add your name so the family knows who arranged it.'); $('x-name').focus(); return; }
      var sig = x.church + '|' + x.date + '|' + x.time; if (sig === xlast) { setMsg(msg, 'info', 'These details have already been sent. Thank you.'); return; }
      xbusy = true; $('x-send').disabled = true; setMsg(msg, 'info', 'Saving…');
      Store.submitMass(x, file).then(function (r) { xlast = sig; setMsg(msg, 'ok', 'Thank you. The family has received these details and will add the Mass once they have checked it.' + (r.fileNote ? ' ' + r.fileNote : '')); xf.reset(); },
        function (err) { setMsg(msg, 'bad', (err && err.userMessage) || 'The details could not be saved. Please try again in a moment.'); })
        .then(function () { xbusy = false; $('x-send').disabled = false; });
    });
    Store.ready.then(function (S) {
      var note = '';
      if (S.mode === 'none') note = T('This copy of the site is not connected to storage, so the forms below cannot save yet. Nothing you type will be sent.');
      else if (S.mode === 'claude' && !S.uid) note = 'To leave a memory in this preview you need to be signed in and invited by the family. The public form opens when the site launches.';
      if (Store.mountCheck) { Store.mountCheck('m-send', 'memory'); Store.mountCheck('x-send', 'mass'); }
      if (note) { ['memGate', 'massGate'].forEach(function (g) { $(g).hidden = false; $(g).textContent = note; }); ['m-send', 'x-send'].forEach(function (b) { $(b).disabled = true; }); }
      if (S.isAdmin) { $('deskNav').hidden = false; renderDesk(); } else $('deskBody').replaceChildren(el('p', { class: 'msg info', text: 'This page is for the family’s editors. If that is you, open the site while signed in with the account the family invited.' }));
    });
  }

  function renderWorksheets(T) {
    var W = T.worksheets; if (!W || !$('wsGroups')) return;
    $('wsIntro').textContent = W.intro;
    $('wsAll').appendChild(dlLink(W.all.label, W.all.file, 'btn', W.all.name));
    W.groups.forEach(function (g) {
      $('wsGroups').appendChild(el('details', { class: 'wsgroup' }, [el('summary', null, [g.title, el('span', { class: 'count', text: String(g.items.length) })]),
        el('ul', { class: 'wslist' }, g.items.map(function (it) { return el('li', null, [dlLink(it.title, it.file, 'wslink', it.name)]); }))]));
    });
  }
  /* Her own songs (from Her Music) and her worksheets, as the first collection in the teaching archive. */
  function renderOwnArchive() {
    var ul = $('teachOwn'), W = DATA.works, WS = (DATA.teaching || {}).worksheets; if (!ul) return;
    function key(t) { return String(t).replace(/^[^A-Za-z0-9]+/, '').replace(/^(The|A|An) /, '').toLowerCase(); }
    var rows = [];
    ((W && W.works) || []).forEach(function (wk) {
      var links = [el('a', { href: '#music/' + wk.id, text: T('On Her Music') })];
      (wk.editions || []).forEach(function (d) { if (d.access === 'free' && d.file) links.push(dlLink(T('Sheet music') + ': ' + d.label, d.file, 'wslink', d.name)); });
      rows.push({ k: key(wk.title), li: el('li', null, [el('span', { class: 't', text: wk.title }), el('div', { class: 'small muted', text: [wk.kind, wk.year].filter(Boolean).join(' · ') }), el('div', { class: 'small', style: 'display:flex;flex-wrap:wrap;gap:4px 12px' }, links)]) });
    });
    ((WS && WS.groups) || []).forEach(function (g) {
      g.items.forEach(function (it) {
        rows.push({ k: key(it.title), li: el('li', null, [el('span', { class: 't', text: it.title }), el('div', { class: 'small muted', text: T('Sight-reading worksheet') + ' · ' + g.title }), el('div', { class: 'small' }, [dlLink(T('Download the worksheet (PDF)'), it.file, 'wslink', it.name)])]) });
      });
    });
    rows.sort(function (a, b) { return a.k.localeCompare(b.k); }).forEach(function (r) { ul.appendChild(r.li); });
  }
  /* ---------------- teaching archive box: tabs, one search for everything, compact/tall views ---------------- */
  function setupArchive() {
    var box = $('teach-archive'); if (!box) return;
    var tabs = Array.prototype.slice.call(box.querySelectorAll('.archtab'));
    function show(id, focus) {
      tabs.forEach(function (b) { var on = b.getAttribute('data-tab') === id; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; $(b.getAttribute('data-tab')).hidden = !on; });
      try { localStorage.setItem('archTab', id); } catch (e) { }
      if (focus) $('archBody').scrollTop = 0;
    }
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { show(b.getAttribute('data-tab'), true); });
      b.addEventListener('keydown', function (e) { var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return; var n = tabs[(i + k + tabs.length) % tabs.length]; n.focus(); n.click(); });
    });
    var start = 'teach-own'; try { start = localStorage.getItem('archTab') || start; } catch (e) { }
    show($(start) ? start : 'teach-own');
    function fromHash() { var h = location.hash.slice(1); var t = h && document.getElementById(h); var p = t && t.closest && t.closest('.archpanel'); if (p) { show(p.id); window.setTimeout(function () { box.scrollIntoView({ block: 'start' }); if (t !== p) t.scrollIntoView({ block: 'nearest' }); }, 60); } }
    window.addEventListener('hashchange', fromHash); fromHash();
    // counts on the tabs: the number of matches in each collection
    function total(id) {
      var e = $(id); if (!e) return '';
      if (e.tagName === 'UL') return String(Array.prototype.filter.call(e.children, function (li) { return !li.hidden; }).length);
      var m = (e.textContent || '').match(/\d[\d,.]*/g); return m ? m[m.length > 1 ? 1 : 0] : '';
    }
    function counts() { box.querySelectorAll('.archtab .n').forEach(function (n) { var v = total(n.getAttribute('data-n')); n.textContent = v; }); }
    var mo = new MutationObserver(counts);
    ['teachOwn', 'libCount', 'progCount', 'planCount', 'teachRes', 'repCount'].forEach(function (id) { var e = $(id); if (e) mo.observe(e, { childList: true, subtree: true, characterData: true, attributes: id.indexOf('teach') === 0 }); });
    counts();
    // one search for all five collections
    var qt = null;
    $('archQ').addEventListener('input', function () {
      window.clearTimeout(qt); qt = window.setTimeout(function () {
        var v = $('archQ').value;
        ['libQ', 'progQ', 'planQ', 'repQ'].forEach(function (id) { var e = $(id); if (e && e.value !== v) { e.value = v; e.dispatchEvent(new Event('input')); } });
        var words = v.trim().toLowerCase().split(/\s+/).filter(Boolean);
        ['teachOwn', 'teachRes', 'teachPub'].forEach(function (id) { Array.prototype.forEach.call(($(id) || { children: [] }).children, function (li) { var t = li.textContent.toLowerCase(); li.hidden = !words.every(function (w) { return t.indexOf(w) >= 0; }); }); });
        counts();
        var cur = tabs.filter(function (b) { return b.getAttribute('aria-selected') === 'true'; })[0];
        if (words.length && cur && cur.querySelector('.n').textContent === '0') { var best = tabs.filter(function (b) { return +b.querySelector('.n').textContent > 0; })[0]; if (best) show(best.getAttribute('data-tab')); }
      }, 160);
    });
    function opt(id, cls, key) { var c = $(id); try { c.checked = localStorage.getItem(key) === '1'; } catch (e) { } box.classList.toggle(cls, c.checked); c.addEventListener('change', function () { box.classList.toggle(cls, c.checked); try { localStorage.setItem(key, c.checked ? '1' : '0'); } catch (e) { } }); }
    opt('archCompact', 'compact', 'archCompact'); opt('archTall', 'tall', 'archTall');
  }

  /* ---------------- family desk ---------------- */
  var DESK = { inbox: [], cards: [], mems: [] };
  function renderDesk() {
    Store.watchInbox(function (l) { DESK.inbox = l; drawDesk(); });
    Store.watchCards(function (l) { DESK.cards = l.sort(function (a, b) { return String(a.writtenBy).localeCompare(String(b.writtenBy)); }); drawDesk(); });
  }
  function act(label, fn, cls) { return el('button', { class: 'btn sm ' + (cls || 'quiet'), type: 'button', text: label, onclick: function (e) { var b = e.currentTarget; b.disabled = true; Promise.resolve().then(fn).catch(function () { window.setTimeout(function () { b.textContent = T('Could not save. Try again'); }, 0); }).then(function () { b.disabled = false; }); } }); }
  function assetLink(a) { return a && a.id ? el('div', { class: 'small' }, [el('a', { href: a.url || ('/_blob/' + encodeURIComponent(a.id)), target: '_blank', rel: 'noopener', text: 'Open attached file: ' + (a.name || 'file') })]) : null; }
  function drawDesk() {
    var host = $('deskBody'); if (!host) return; var openIds = Array.prototype.map.call(host.querySelectorAll('details[open]'), function (d) { return d.id; });
    host.replaceChildren();
    function section(id, title, n, kids, open) { var d = el('details', { id: id }, [el('summary', null, [title, el('span', { class: 'count', text: String(n) })])].concat(kids)); if (open || openIds.indexOf(id) >= 0) d.open = true; host.appendChild(d); }
    var waiting = DESK.inbox.filter(function (i) { return i.state === 'new'; });
    section('d-wait', 'Waiting for you', waiting.length, waiting.length ? waiting.map(function (it) {
      if (it.type === 'mass') {
        var evId = 'mass-' + it.date + '-' + it.id;
        var mk = function (status) { return { id: evId, date: it.date, time: it.time || '', tz: it.tz === 'other' ? 'America/New_York' : it.tz, church: it.church, address: '', intention: it.intention || 'For the repose of the soul of Maryann Buonaspina', status: status, note: status === 'provisional' ? 'Please confirm the time with the parish before attending.' : '', attribution: it.showName ? it.name : '' }; };
        return el('div', { class: 'item' }, [el('div', null, [el('span', { class: 'tag', text: 'Mass' }), ' ', el('strong', { text: it.church + ' · ' + it.date + (it.time ? ' ' + it.time : '') + ' · ' + it.tz })]),
          el('div', { class: 'small', text: 'From ' + it.name + (it.contact ? ' (' + it.contact + ')' : '') + (it.showName ? ' · name may be shown' : ' · name private') }), it.intention ? el('div', { class: 'small', text: 'Intention: ' + it.intention }) : null, it.note ? el('div', { class: 'small', text: 'Note: ' + it.note }) : null, assetLink(it.asset),
          el('div', { class: 'acts' }, [act('List as confirmed', function () { return Store.admin.approveMass(it, mk('confirmed')); }, ''), act('List as time to be confirmed', function () { return Store.admin.approveMass(it, mk('provisional')); }), act('Do not list', function () { return Store.admin.setInboxState(it, 'declined'); })])]);
      }
      var nameIn = el('input', { type: 'text', value: it.name, 'aria-label': 'Name to show', style: 'width:100%;margin:.4rem 0;padding:.4rem;font:inherit' });
      var textIn = el('textarea', { 'aria-label': 'Memory text', style: 'width:100%;min-height:6rem;padding:.4rem;font:inherit' }); textIn.value = it.text;
      return el('div', { class: 'item' }, [el('div', null, [el('span', { class: 'tag warn', text: 'Memory held' }), ' ', el('span', { class: 'small muted', text: (it.heldFor || []).length ? 'Held because: ' + it.heldFor.join(', ') : '' })]), nameIn, textIn,
        el('div', { class: 'small muted', text: [it.relationship, it.year, it.email ? 'email ' + it.email : ''].filter(Boolean).join(' · ') }), assetLink(it.asset),
        el('div', { class: 'acts' }, [act('Publish', function () { return Store.admin.approveInboxMemory(it, nameIn.value.trim(), textIn.value.trim()); }, ''), act('Keep for family only', function () { return Store.admin.setInboxState(it, 'family-only'); }), act('Decline', function () { return Store.admin.setInboxState(it, 'declined'); })])]);
    }) : [el('p', { class: 'muted', text: 'Nothing is waiting.' })], true);

    var fam = DESK.inbox.filter(function (i) { return i.type === 'memory' && (i.state === 'family-only' || i.state === 'auto-published'); });
    section('d-fam', 'Memories received (private copies with contact details)', fam.length, fam.map(function (it) { return el('div', { class: 'item' }, [el('div', null, [el('span', { class: 'tag ' + (it.state === 'family-only' ? '' : 'ok'), text: it.state === 'family-only' ? 'Family only' : 'On the site' }), ' ', el('strong', { text: it.name })]), el('p', { style: 'white-space:pre-wrap;margin:.4rem 0', text: it.text }), el('div', { class: 'small muted', text: [it.relationship, it.year, it.email ? 'email ' + it.email : '', (it.createdAt || '').slice(0, 10)].filter(Boolean).join(' · ') }), assetLink(it.asset)]); }));

    var pub = MEM.list;
    section('d-pub', 'On the site now', pub.length, pub.map(function (m) {
      var nameIn = el('input', { type: 'text', value: m.name || '', 'aria-label': 'Name shown', style: 'width:100%;margin:.4rem 0;padding:.4rem;font:inherit' });
      var textIn = el('textarea', { 'aria-label': 'Memory text', style: 'width:100%;min-height:5rem;padding:.4rem;font:inherit' }); textIn.value = m.text;
      return el('div', { class: 'item' }, [nameIn, textIn, m.original && m.original !== m.text ? el('div', { class: 'small muted', text: 'Original wording is kept privately.' }) : null,
        el('div', { class: 'acts' }, [act('Save changes', function () { return Store.admin.editMemory(m, nameIn.value.trim(), textIn.value.trim()); }), act('Hide from the site', function () { return Store.admin.setMemoryStatus(m, 'hidden'); })])]);
    }));

    var cardsNew = DESK.cards.filter(function (c) { return !c.pubStatus || c.pubStatus === 'not reviewed'; });
    section('d-cards', 'Memory cards from the wake, not yet decided', cardsNew.length, [el('p', { class: 'small muted', text: 'Signing a card was not permission to post it. Publish only the ones the writer or the family is comfortable sharing, under the name you choose.' })].concat(cardsNew.map(function (c) {
      var nameIn = el('input', { type: 'text', value: String(c.writtenBy || '').replace(/\s*\(\?\)|\[[^\]]*\]/g, '').trim(), 'aria-label': 'Name to show', style: 'width:100%;margin:.4rem 0;padding:.4rem;font:inherit' });
      return el('div', { class: 'item' }, [el('div', null, [el('strong', { text: c.writtenBy }), el('span', { class: 'small muted', text: ' · ' + (c.sourcePhoto || '') })]), el('p', { style: 'white-space:pre-wrap;margin:.4rem 0', text: c.message }), c.notes && c.notes !== '—' ? el('div', { class: 'small', style: 'color:var(--warn)', text: 'Transcription note: ' + c.notes }) : null, nameIn,
        el('div', { class: 'acts' }, [act('Publish under this name', function () { return Store.admin.approveCard(c, nameIn.value.trim() || 'A friend'); }, ''), act('Keep private', function () { return Store.admin.setCardStatus(c, 'private'); })])]);
    })));
    var cardsDone = DESK.cards.filter(function (c) { return c.pubStatus && c.pubStatus !== 'not reviewed'; });
    section('d-cardsdone', 'Memory cards already decided', cardsDone.length, cardsDone.map(function (c) { return el('div', { class: 'item' }, [el('span', { class: 'tag ' + (c.pubStatus === 'approved' ? 'ok' : ''), text: c.pubStatus === 'approved' ? 'Published' : 'Private' }), ' ', el('strong', { text: c.writtenBy }), el('div', { class: 'small', text: c.message }), el('div', { class: 'acts' }, [act('Move back to undecided', function () { return Store.admin.setCardStatus(c, 'not reviewed'); })])]); }));

    var declined = DESK.inbox.filter(function (i) { return i.state === 'declined' || i.state === 'approved'; });
    section('d-done', 'Handled', declined.length, declined.map(function (it) { return el('div', { class: 'item small' }, [el('span', { class: 'tag ' + (it.state === 'approved' ? 'ok' : ''), text: it.state }), ' ', (it.type === 'mass' ? it.church + ' ' + it.date : it.name + ': ' + String(it.text || '').slice(0, 90))]); }));

    var exMsg = el('span', { class: 'small muted', role: 'status' });
    host.appendChild(el('div', { class: 'card' }, [el('h3', { text: 'Back up everything' }), el('p', { class: 'muted small', text: 'Saves every submission, card decision, published memory and listed Mass in one file, private fields included. Keep it somewhere safe.' }),
      el('p', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center' }, [el('button', { class: 'btn sm', type: 'button', text: 'Save a backup (.json)', onclick: function () { var txt = JSON.stringify({ exportedAt: new Date().toISOString(), inbox: DESK.inbox, cards: DESK.cards, published: MEM.list, masses: MASS.all }, null, 1); Store.saveFile('maryann-memorial-backup-' + new Date().toISOString().slice(0, 10) + '.json', txt, 'application/json').then(function (s) { exMsg.textContent = s === 'saved' ? 'Backup saved.' : 'The backup was not saved (' + s + ').'; }); } }), exMsg])]));
  }


  /* Sing along: the words of her own songs, under the recordings where she sings them. */
  function lyricsFor(trackId, keys) {
    var L = DATA.lyrics; if (!L || (!keys && (!L.tracks || !L.tracks[trackId]))) return null;
    var songs = (keys || L.tracks[trackId]).map(function (k) { return L.songs[k]; }).filter(function (s) { return s && showReview(s); });
    if (!songs.length) return null;
    var body = el('div', { class: 'lyr' });
    if (L.trackNotes && L.trackNotes[trackId]) body.appendChild(el('p', { class: 'small muted', text: L.trackNotes[trackId] }));
    songs.forEach(function (s) {
      var box = el('div', { class: 'lyrsong' });
      if (songs.length > 1) box.appendChild(el('h4', { text: s.title }));
      if (s.status === 'review') box.appendChild(el('p', { class: 'small tag', text: 'Family preview: words still being checked' }));
      s.sections.forEach(function (sec) {
        var p = el('p', { class: 'lyrsec' });
        if (sec[0]) p.appendChild(el('span', { class: 'lyrlab', text: sec[0] }));
        sec[1].forEach(function (ln) {
          if (ln === '') { p.appendChild(el('span', { class: 'lyrgap' })); return; }
          var line = el('span', { class: 'lyrln' });
          ln.split(/(~\([^)]*\)|^~.*$)/).forEach(function (bit) { if (!bit) return; if (bit.charAt(0) === '~') line.appendChild(el('em', { text: bit.slice(1) })); else line.appendChild(document.createTextNode(bit)); });
          p.appendChild(line);
        });
        box.appendChild(p);
      });
      body.appendChild(box);
    });
    body.appendChild(el('p', { class: 'small muted', text: L.note }));
    return el('details', { class: 'singalong' }, [el('summary', { text: keys ? 'Words' : 'Sing along' }), body]);
  }
  /* ---------------- start ---------------- */
  var whoAmI = Promise.race([Store.ready, new Promise(function (res) { setTimeout(res, 2500); })]);   // know whether this is a family editor before drawing review items
  function translateData(o) {
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) { if (typeof o[i] === 'string') o[i] = T(o[i]); else if (o[i] && typeof o[i] === 'object') translateData(o[i]); } }
    else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (/^(id|src|thumb|poster|url|href|file|date|status|audio|related_video|use|cat|page|key|slug|access)$/.test(k)) return; var v = o[k]; if (typeof v === 'string') o[k] = T(v); else if (v && typeof v === 'object') translateData(v); });
  }
  function translateStatic(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) { var pn = n.parentNode && n.parentNode.nodeName; if (pn !== 'SCRIPT' && pn !== 'STYLE') list.push(n); }
    list.forEach(function (t) { var v = T(t.nodeValue); if (v !== t.nodeValue) t.nodeValue = v; });
    root.querySelectorAll('[aria-label],[placeholder],[title],[alt]').forEach(function (e) { ['aria-label', 'placeholder', 'title', 'alt'].forEach(function (a) { var v = e.getAttribute(a); if (v) { var t = T(v); if (t !== v) e.setAttribute(a, t); } }); });
  }
  function buildLangs() {
    var host = $('langs'); if (!host) return;
    LANGS.forEach(function (l, i) {
      if (i) host.appendChild(document.createTextNode(' · '));
      host.appendChild(el('a', { href: '?lang=' + l[0] + location.hash, lang: l[0], hreflang: l[0], 'aria-current': l[0] === LANG ? 'true' : null, text: l[1], onclick: function (e) { e.preventDefault(); try { localStorage.setItem('mb-lang', l[0]); } catch (x) {} location.href = location.pathname + '?lang=' + l[0] + location.hash; } }));
    });
    if (LANG !== 'en') { document.documentElement.lang = LANG; var note = $('langNote'); if (note) { note.hidden = false; note.textContent = { es: 'Traducido del original en inglés.', it: 'Tradotto dall’originale inglese.', pt: 'Traduzido do original em inglês.' }[LANG]; } }
  }
  var i18nReady = LANG === 'en' ? Promise.resolve() : getJSON('data/i18n/' + LANG + '.json').then(function (m) { I18N = m || {}; TPL = null; }, function () { I18N = {}; });
  i18nReady.then(function () { buildLangs(); if (LANG !== 'en') translateStatic(document.body); });
  Promise.all(['life', 'photos', 'videos', 'recordings', 'works', 'funeral', 'masses', 'tribute', 'tributes', 'recipe', 'teaching', 'lyrics'].map(function (n) { return getJSON('data/' + n + '.json'); }).concat([whoAmI, i18nReady])).then(function (r) {
    if (LANG !== 'en') [0, 1, 2, 3, 4, 5, 6, 7, 9, 10].forEach(function (i) { translateData(r[i]); });
    DATA.life = r[0]; DATA.photos = r[1]; DATA.videos = r[2]; DATA.recordings = r[3]; DATA.works = r[4]; DATA.funeral = r[5]; DATA.masses = r[6]; DATA.tribute = r[7]; DATA.recipe = r[9]; DATA.teaching = r[10]; DATA.lyrics = r[11] || { songs: {}, tracks: {} };
    DATA.photoById = {}; DATA.photos.forEach(function (p) { p.dateLabel = photoLabel(p); DATA.photoById[p.id] = p; });
    renderHome(); renderBanners(); renderLife(); renderMusic(); renderVideos(); renderRecordings(); renderGallery(); renderTribute(); renderFuneral(); renderRecipe(); renderTeaching(); renderWorksheets(DATA.teaching || {}); renderOwnArchive(); setupArchive(); renderMassStatic();
    MASS.base = DATA.masses.events; mergeMasses();
    Store.watchMasses(function (extra) { MASS.extra = extra; mergeMasses(); });
    var tr = r[8] || { items: [] };
    MEM.imported = (tr.items || []).filter(function (t) { return t.text && showReview(t) && (t.status === 'published' || t.status === 'review'); }).map(function (t) {
      if (t.sourceLabel) return { name: t.name, relationship: t.relationship, text: t.text, createdAt: t.date ? t.date + 'T12:00:00' : '', pinned: !!t.pinned, status: 'published', sourceNote: t.sourceLabel + (t.date ? ', ' + niceDate(t.date, 'day') : '') };
      return { name: t.name, relationship: t.relationship, text: t.text, createdAt: t.date + 'T12:00:00', status: 'published', source: tr.source.name, sourceUrl: tr.source.url, sourceLabel: tr.source.label, dateLabel: niceDate(t.date, 'day') };
    });
    drawMemories(); Store.watchMemories(function (list) { MEM.list = list; drawMemories(); if (Store.isAdmin) drawDesk(); });
    wireForms(); route();
  }).catch(function (e) {
    document.querySelector('main').prepend(el('div', { class: 'wrap' }, [el('p', { class: 'msg bad', style: 'margin-top:20px', text: 'Part of this page could not load. Please refresh; if it keeps happening, tell the family.' })])); route();
  });
  route();
})();
