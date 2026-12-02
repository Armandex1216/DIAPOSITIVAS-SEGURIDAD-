/* ==========================================================
   Importar al formato de la presentación (se carga solo cuando se usa):
   1) PPT (.pptx): se lee en el navegador con pptxtojson (nada se sube a ningún servidor para leerlo).
      Cada lámina pasa a una lámina con el encabezado de la plantilla (sección + título), los textos con
      la letra y colores de la plantilla, las tablas con su estilo, los gráficos como gráficos editables
      (25 tipos) y las fotos comprimidas. Las animaciones de entrada las pone la plantilla.
   2) Contenido de Claude (Markdown): # título, ## sección, viñetas, tablas |a|b|, ```grafico barras … ```
      y > conclusión. Ver «Formato para Claude» en el diálogo.
   3) Opcional «✨ Ordenar con IA»: manda SOLO el texto (no el archivo ni las fotos) a /api/ordenar
      (Claude Haiku), que propone títulos, secciones y textos más claros. Si no está configurado, se omite.
   ========================================================== */
(function () {
  'use strict';
  const D = window.DECK; if (!D || !D.editor || D.importar) return;
  const $ = D.$, $$ = D.$$, store = D.store, E = D.editor;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const BODY = { x: 110, y: 255, w: 1700, h: 760 }; // zona de contenido debajo del encabezado de la plantilla

  /* ---------- utilidades ---------- */
  const loadScript = src => new Promise((ok, ko) => { if ([...document.scripts].some(s => s.src.includes(src.split('?')[0]))) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('No se pudo cargar ' + src)); document.head.appendChild(s); });
  const plain = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim(); };
  // imagen → WebP (o JPEG si el navegador no tiene WebP), máx. 1600 px: pesa poco en la nube
  const shrink = (src, max = 1600) => new Promise(ok => { if (!src) return ok(''); const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
    let u = c.toDataURL('image/webp', .8); if (!/^data:image\/webp/.test(u)) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', .8); } ok(u.length < 2900000 ? u : ''); }; im.onerror = () => ok(''); im.src = src; });
  // texto del PPT → HTML sencillo (se quitan letras, tamaños y colores; quedan negritas, cursivas, viñetas y saltos)
  function cleanHtml(html) {
    const src = document.createElement('div'); src.innerHTML = html || ''; const out = [];
    const inl = n => { if (n.nodeType === 3) return esc(n.textContent.replace(/ /g, ' ')); if (n.nodeType !== 1) return ''; const st = n.getAttribute('style') || ''; let s = [...n.childNodes].map(inl).join('');
      if (!s.trim()) return n.tagName === 'BR' ? '<br>' : s; if (n.tagName === 'BR') return '<br>';
      if (/^(B|STRONG)$/.test(n.tagName) || /font-weight:\s*(bold|[6-9]00)/.test(st)) s = '<b>' + s + '</b>'; if (/^(I|EM)$/.test(n.tagName) || /font-style:\s*italic/.test(st)) s = '<i>' + s + '</i>'; if (n.tagName === 'U' || /underline/.test(st)) s = '<u>' + s + '</u>'; return s; };
    const blocks = [...src.children].length ? [...src.children] : [src];
    let list = null; const flush = () => { if (list) { out.push('<ul>' + list.join('') + '</ul>'); list = null; } };
    blocks.forEach(b => { if (/^(UL|OL)$/.test(b.tagName)) { flush(); out.push('<ul>' + [...b.querySelectorAll('li')].map(li => '<li>' + inl(li).trim() + '</li>').join('') + '</ul>'); return; }
      const t = inl(b).replace(/(<br>\s*)+$/, '').trim(); if (!t) return; const bullet = /^[•▪●○◦\-–]\s*/.test(plain(t)) || /list-style|bullet/.test(b.getAttribute('style') || '');
      if (bullet) { (list = list || []).push('<li>' + t.replace(/^[•▪●○◦\-–]\s*/, '') + '</li>'); } else { flush(); out.push('<div>' + t + '</div>'); } });
    flush(); return out.join('');
  }
  const maxPt = html => { let m = 0; (html || '').replace(/font-size:\s*([\d.]+)pt/g, (_, v) => { m = Math.max(m, +v); }); return m; };

  /* ---------- gráficos del PPT → tipos de la plantilla ---------- */
  function chartOf(el) {
    const t = el.chartType, g = el.grouping || '', bar = el.barDir === 'bar';
    if (t === 'scatterChart' || t === 'bubbleChart') { const s = el.data || [], s0 = s[0] || { values: [] }; return { kind: t === 'bubbleChart' ? 'bubble' : 'scatter', def: { labels: s0.values.map((_, i) => 'P' + (i + 1)), series: [{ name: 'X', values: s0.values.map(p => p.x) }, { name: s0.key || 'Y', values: s0.values.map(p => p.y) }].concat(t === 'bubbleChart' ? [{ name: 'Tamaño', values: s0.values.map(p => p.size) }] : []), colors: el.colors } }; }
    let data = el.data, kind;
    if (t === 'comboChart') { data = (el.groups || []).flatMap(gr => gr.data || []); kind = 'combo'; }
    else kind = /bar/.test(t) ? (/percentStacked/.test(g) ? 'stack100' : /stacked/.test(g) ? (bar ? 'hstack' : 'stack') : (bar ? 'hbar' : 'bar')) : /line/.test(t) ? 'line' : /area/.test(t) ? (/stacked/i.test(g) ? 'stackarea' : 'area') : t === 'pieChart' || t === 'pie3DChart' ? 'pie' : t === 'doughnutChart' ? 'donut' : t === 'radarChart' ? 'radar' : 'bar';
    data = data || []; const s0 = data[0] || { values: [] }, labels = s0.values.map((v, i) => (s0.xlabels && s0.xlabels[i]) || v.x || 'Dato ' + (i + 1));
    return { kind, def: { labels, series: data.map((s, j) => ({ name: s.key || 'Serie ' + (j + 1), values: (s.values || []).map(v => v.y == null ? null : +v.y) })), colors: (el.colors || []).filter(Boolean).length >= data.length ? el.colors : undefined } };
  }
  const tableHtml = rows => { const W = Math.max(1, ...rows.map(r => r.length)); const c = (tag, x) => `<${tag}${x.colSpan > 1 ? ` colspan="${x.colSpan}"` : ''}${x.rowSpan > 1 ? ` rowspan="${x.rowSpan}"` : ''}>${x.text ? cleanHtml(x.text).replace(/^<div>|<\/div>$/g, '').replace(/<\/div><div>/g, '<br>') : '&nbsp;'}</${tag}>`;
    const real = r => r.filter(x => !x.hMerge && !x.vMerge); const head = rows[0] ? real(rows[0]) : [], rest = rows.slice(1).map(real);
    return `<thead><tr>${head.map(x => c('th', x)).join('') || '<th>&nbsp;</th>'.repeat(W)}</tr></thead><tbody>${(rest.length ? rest : [[]]).map(r => `<tr>${r.map(x => c('td', x)).join('') || '<td>&nbsp;</td>'.repeat(W)}</tr>`).join('')}</tbody>`; };

  /* ---------- una lámina del PPT → elementos de la plantilla ---------- */
  function flatten(els, dx = 0, dy = 0, out = []) { (els || []).forEach(e => { if (e.type === 'group') flatten(e.elements, dx + e.left, dy + e.top, out); else out.push(Object.assign({}, e, { left: e.left + dx, top: e.top + dy })); }); return out; }
  function readSlide(s, size) {
    const W = size.width, H = size.height, k = 1920 / W, els = flatten(s.elements).sort((a, b) => (a.order || 0) - (b.order || 0));
    const txt = els.filter(e => (e.type === 'text' || e.type === 'shape') && plain(e.content));
    // título: el marcador de título o el texto más grande en la parte de arriba
    let title = txt.find(e => /title|t[ií]tulo/i.test(e.name || '') && !/sub/i.test(e.name || ''));
    if (!title) title = txt.filter(e => e.top < H * .3).sort((a, b) => maxPt(b.content) - maxPt(a.content) || a.top - b.top)[0];
    if (title && plain(title.content).length > 120) title = null;
    const sub = txt.find(e => e !== title && /subtitle|subt[ií]tulo/i.test(e.name || ''));
    const items = [];
    els.forEach(e => {
      if (e === title) return; const box = { x: e.left * k, y: e.top * k, w: e.width * k, h: e.height * k };
      if (box.w < 8 || box.h < 6) return;
      if ((e.type === 'text' || e.type === 'shape') && plain(e.content)) { const fill = e.fill && e.fill.type === 'color' ? e.fill.value : null; items.push({ t: 'text', box, html: cleanHtml(e.content), fs: maxPt(e.content) ? Math.round(Math.max(22, Math.min(48, maxPt(e.content) * k))) : 32, fill, sub: e === sub, len: plain(e.content).length }); return; }
      if (e.type === 'image' && (e.base64 || e.blob)) { if (box.w * box.h > 1920 * 1080 * .8) return; /* fondo o decoración de la plantilla original */ items.push({ t: 'img', box, src: e.base64 || e.blob }); return; }
      if (e.type === 'table' && e.data && e.data.length) { items.push({ t: 'table', box, html: tableHtml(e.data) }); return; }
      if (e.type === 'chart') { try { const c = chartOf(e); if (c.def.labels.length) items.push(Object.assign({ t: 'chart', box }, c)); } catch (err) { } return; }
      if (e.type === 'diagram' && e.textList && e.textList.length) { items.push({ t: 'text', box, html: '<ul>' + e.textList.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>', fs: 28 }); return; }
      if (e.type === 'math' && (e.picBase64 || e.text)) { if (e.picBase64) items.push({ t: 'img', box, src: e.picBase64 }); else items.push({ t: 'text', box, html: esc(e.text), fs: 30 }); }
    });
    return { title: title ? plain(title.content) : '', items, note: s.note || '' };
  }
  // acomoda los elementos en la zona de contenido de la plantilla, respetando cómo estaban ubicados
  function fit(items) {
    if (!items.length) return; const R = { x: Math.min(...items.map(i => i.box.x)), y: Math.min(...items.map(i => i.box.y)) }; R.r = Math.max(...items.map(i => i.box.x + i.box.w)); R.b = Math.max(...items.map(i => i.box.y + i.box.h));
    const s = Math.min(BODY.w / Math.max(1, R.r - R.x), BODY.h / Math.max(1, R.b - R.y), 1.25), ox = BODY.x + (BODY.w - (R.r - R.x) * s) / 2;
    items.forEach(i => { i.L = { x: Math.round(ox + (i.box.x - R.x) * s), y: Math.round(BODY.y + (i.box.y - R.y) * s), w: Math.round(Math.max(120, i.box.w * s)), h: i.t === 'text' || i.t === 'table' ? undefined : Math.round(Math.max(80, i.box.h * s)) }; if (i.t === 'text') i.fs = Math.round(Math.max(20, Math.min(46, i.fs * Math.min(1, s * 1.05)))); });
  }

  /* ---------- crear las láminas ---------- */
  async function build(slides, opt) {
    opt = opt || {}; const n0 = Date.now(); let after = opt.after || D.slides[D.i].id, first = null, made = 0, imgs = 0;
    for (let i = 0; i < slides.length; i++) {
      const S = slides[i];
      // portada: si la presentación es nueva y la primera lámina es solo título, va a la portada de la plantilla
      if (i === 0 && opt.portada && S.cover) { const h1 = document.querySelector('.slide[id$="portada"] h1'); if (h1 && S.title) { try { store.text[D.textKey(h1)] = esc(S.title); } catch (e) { } } if (!S.items.length) continue; }
      const id = 'x' + uid(); store.slides[id] = { n: n0 + i, after, title: S.title || 'Lámina ' + (i + 1), kick: S.kick || opt.kick || 'Sección', dark: !!S.dark }; after = id; first = first || id; made++;
      let z = 2;
      for (const it of S.items) {
        const fid = uid(); const L = Object.assign({ z: z++ }, it.L || {});
        if (it.t === 'text') { const big = it.len < 70 && it.fs >= 34; store.free[fid] = it.quote ? { s: id, t: 'box', html: it.html } : { s: id, t: 'text', html: it.html, st: Object.assign({ fs: it.fs || 30 }, big || it.sub ? { bold: true, color: '#9a7422' } : {}, it.fill && !/^#?(fff|ffffff|transparent)$/i.test(it.fill) ? { bg: '#f6efe0' } : {}) }; }
        else if (it.t === 'img') { const u = await shrink(it.src); if (!u) continue; store.free[fid] = { s: id, t: 'img' }; store.images['free-' + fid] = u; imgs++; }
        else if (it.t === 'table') store.free[fid] = { s: id, t: 'table', html: it.html };
        else if (it.t === 'chart') store.free[fid] = { s: id, t: 'chart', kind: it.kind, def: it.def };
        else continue;
        store.layout['free:' + fid] = L;
      }
    }
    if (opt.hide) opt.hide.forEach(h => { store.hidden[h] = true; });
    return { first, made, imgs };
  }
  // guarda y abre la primera lámina importada (espera a que las fotos suban a la nube, para no llenar el navegador)
  function finish(r) {
    if (!r.made) { D.toast('No se encontró contenido para importar'); return; }
    D.persist(); const hasCloud = !!document.querySelector('.ui [data-k=nube]'), DIRTY = D.LSK + ':pendiente', t0 = Date.now();
    D.toast(`✔ ${r.made} láminas en el formato de la plantilla${r.imgs ? ` · subiendo ${r.imgs} fotos…` : ''}`, 4000);
    const go = () => { try { sessionStorage.setItem('deck-ir', r.first); } catch (e) { } location.hash = '#' + (D.i + 2); location.reload(); };
    if (!hasCloud) return setTimeout(go, 600);
    const wait = () => { if (!localStorage.getItem(DIRTY) || Date.now() - t0 > 90000 || !navigator.onLine) go(); else setTimeout(wait, 700); }; setTimeout(wait, 1600);
  }

  /* ---------- PPT ---------- */
  async function fromPptx(file, opt) {
    if (!/\.pptx$/i.test(file.name)) { D.toast(/\.ppt$/i.test(file.name) ? 'Es un .ppt antiguo: ábralo en PowerPoint y «Guardar como» .pptx' : 'Elija un archivo .pptx', 4200); return; }
    setStatus('Leyendo el PPT en este equipo…'); await loadScript('assets/lib/pptxtojson.min.js?v=3.0.2');
    const res = await window.pptxtojson.parse(await file.arrayBuffer(), { imageMode: 'base64' });
    const slides = res.slides.map(s => readSlide(s, res.size));
    slides.forEach((S, i) => { fit(S.items); const texts = S.items.filter(x => x.t === 'text'); S.cover = i === 0 && S.items.every(x => x.t === 'text') && texts.length <= 2 && !!S.title; const st = texts.find(x => x.sub); if (S.cover && st) { S.kick = plain(st.html).slice(0, 60); S.items = S.items.filter(x => x !== st); }
      S.dark = (i === 0 && S.cover) || (i === slides.length - 1 && /gracias|preguntas|fin\b/i.test(S.title + ' ' + texts.map(x => plain(x.html)).join(' ')) && S.items.length <= 2); });
    if (opt.ia) await withIA(slides);
    setStatus('Creando las láminas…'); return build(slides, opt);
  }

  /* ---------- Markdown (lo que entrega Claude) ---------- */
  const KIND = { barras: 'bar', columnas: 'bar', horizontales: 'hbar', apiladas: 'stack', 'apiladas-horizontales': 'hstack', '100': 'stack100', lineas: 'line', 'líneas': 'line', area: 'area', 'área': 'area', 'area-apilada': 'stackarea', combo: 'combo', dona: 'donut', pastel: 'pie', torta: 'pie', medidor: 'gauge', polar: 'polar', radar: 'radar', proporcion: 'split', 'proporción': 'split', cuadricula: 'waffle', 'cuadrícula': 'waffle', pareto: 'pareto', cascada: 'waterfall', dispersion: 'scatter', 'dispersión': 'scatter', burbujas: 'bubble', embudo: 'funnel', calor: 'heatmap', 'mapa-de-calor': 'heatmap', arbol: 'treemap', 'árbol': 'treemap', meta: 'bullet', vinieta: 'bullet', 'viñeta': 'bullet', histograma: 'histogram' };
  const inlineMd = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>').replace(/__(.+?)__/g, '<b>$1</b>');
  function parseMd(md) {
    const lines = String(md || '').replace(/\r/g, '').split('\n'), slides = []; let S = null, para = [], list = null;
    const cur = () => S || (S = { title: '', items: [] }, slides.push(S), S);
    const flushP = () => { if (para.length) { cur().items.push({ t: 'text', html: '<div>' + para.map(inlineMd).join('<br>') + '</div>', len: para.join(' ').length }); para = []; } if (list) { cur().items.push({ t: 'text', html: '<ul>' + list.map(x => '<li>' + inlineMd(x) + '</li>').join('') + '</ul>', len: 200 }); list = null; } };
    for (let i = 0; i < lines.length; i++) { const l = lines[i], tl = l.trim();
      if (/^```/.test(tl)) { flushP(); const tipo = tl.replace(/^```\s*(gr[aá]fico)?\s*/i, '').trim().toLowerCase().replace(/\s+/g, '-'), body = []; while (++i < lines.length && !/^```/.test(lines[i].trim())) body.push(lines[i]);
        const g = window.HC && HC.parseGrid(body.join('\n')); if (g) cur().items.push({ t: 'chart', kind: KIND[tipo] || (HC.KINDS[tipo] ? tipo : 'bar'), def: Object.assign(g, /%/.test(body.join('')) ? { pct: true } : {}) }); else if (body.length) cur().items.push({ t: 'text', html: '<div>' + body.map(esc).join('<br>') + '</div>', len: 99 }); continue; }
      if (/^#\s+/.test(tl)) { flushP(); S = { title: tl.replace(/^#\s+/, '').replace(/\*\*/g, ''), items: [] }; slides.push(S); continue; }
      if (/^##\s+/.test(tl)) { flushP(); const t = tl.replace(/^##+\s+/, '').replace(/\*\*/g, ''); const s = cur(); if (!s.items.length && !s.kick) s.kick = t; else s.items.push({ t: 'text', html: '<div><b>' + esc(t) + '</b></div>', len: t.length, sub: true }); continue; }
      if (/^###+\s+/.test(tl)) { flushP(); const t = tl.replace(/^###+\s+/, ''); cur().items.push({ t: 'text', html: '<div><b>' + inlineMd(t) + '</b></div>', len: t.length, sub: true }); continue; }
      if (/^(---+|\*\*\*+)$/.test(tl)) { flushP(); S = null; continue; }
      if (/^\|.*\|$/.test(tl)) { flushP(); const rows = []; let j = i; while (j < lines.length && /^\|.*\|$/.test(lines[j].trim())) { const cells = lines[j].trim().slice(1, -1).split('|').map(c => c.trim()); if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells); j++; } i = j - 1;
        cur().items.push({ t: 'table', html: tableHtml(rows.map(r => r.map(text => ({ text: inlineMd(text) })))) }); continue; }
      if (/^>\s?/.test(tl)) { flushP(); cur().items.push({ t: 'text', quote: true, html: inlineMd(tl.replace(/^>\s?/, '')), len: 99 }); continue; }
      if (/^([-*•]|\d+[.)])\s+/.test(tl)) { if (para.length) { const p = para; para = []; cur().items.push({ t: 'text', html: '<div>' + p.map(inlineMd).join('<br>') + '</div>', len: 99 }); } (list = list || []).push(tl.replace(/^([-*•]|\d+[.)])\s+/, '')); continue; }
      if (!tl) { flushP(); continue; }
      if (list) { flushP(); } para.push(tl);
    }
    flushP(); return slides.filter(s => s.title || s.items.length);
  }
  // diseño automático: textos a la izquierda y gráfico/tabla a la derecha; si no, uno debajo del otro
  function autoLayout(S) {
    const vis = S.items.filter(i => i.t === 'chart' || i.t === 'table' || i.t === 'img'), tx = S.items.filter(i => i.t === 'text');
    const stack = (arr, x, w, y0, h) => { const gap = 24, each = arr.map(i => i.t === 'text' ? Math.min(360, 60 + (i.len || 60) * .9) : i.t === 'table' ? 120 + 56 * ((i.html.match(/<tr/g) || []).length) : 520), tot = each.reduce((a, b) => a + b, 0) + gap * (arr.length - 1), k = Math.min(1, h / tot); let y = y0;
      arr.forEach((i, j) => { const hh = Math.round(each[j] * k); i.L = { x, y: Math.round(y), w, h: i.t === 'text' || i.t === 'table' ? undefined : Math.max(260, hh) }; i.fs = i.sub ? 38 : (i.fs || 30); y += hh + gap; }); };
    if (vis.length && tx.length) { stack(tx, BODY.x, 640, BODY.y + 10, BODY.h - 20); stack(vis, BODY.x + 700, BODY.w - 700, BODY.y, BODY.h); }
    else stack(S.items, BODY.x, BODY.w, BODY.y + 10, BODY.h - 20);
    S.items.filter(i => i.quote).forEach(i => { if (!vis.length) { i.L.h = 170; } });
  }
  async function fromMarkdown(md, opt) { const slides = parseMd(md); if (!slides.length) { D.toast('No se encontró contenido. Use # para cada lámina.'); return { made: 0 }; } if (opt.ia) await withIA(slides); slides.forEach(autoLayout); return build(slides, opt); }

  /* ---------- IA opcional (solo texto) ---------- */
  async function withIA(slides) {
    setStatus('✨ Ordenando títulos y textos con IA…');
    const brief = slides.map((S, i) => ({ i, titulo: S.title, textos: S.items.filter(x => x.t === 'text').map(x => plain(x.html)).slice(0, 12) }));
    try { const r = await fetch('api/ordenar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ laminas: brief }) });
      if (!r.ok) { D.toast(r.status === 501 ? 'La IA no está configurada en el servidor: se importó sin ella' : 'La IA no respondió: se importó sin ella', 4200); return; }
      const j = await r.json(); (j.laminas || []).forEach(o => { const S = slides[o.i]; if (!S) return; if (o.titulo) S.title = String(o.titulo).slice(0, 90); if (o.seccion) S.kick = String(o.seccion).slice(0, 40);
        const tx = S.items.filter(x => x.t === 'text'); (o.textos || []).forEach((t, k) => { if (tx[k] && t && typeof t === 'string') { const isList = /<ul/.test(tx[k].html); const parts = t.split(/\n+/).map(s => s.replace(/^[-•]\s*/, '').trim()).filter(Boolean); tx[k].html = isList || parts.length > 1 ? '<ul>' + parts.map(p => '<li>' + inlineMd(p) + '</li>').join('') + '</ul>' : '<div>' + inlineMd(t) + '</div>'; tx[k].len = t.length; } }); });
    } catch (e) { D.toast('Sin conexión con la IA: se importó sin ella', 3200); }
  }

  /* ---------- diálogo ---------- */
  let modal = null; const setStatus = t => { const s = modal && $('.imp-st', modal); if (s) s.textContent = t; };
  const FORMATO = `# Título de la lámina
## Sección (aparece arriba del título)
Texto normal. **Negrita** y *cursiva*.
- Viñeta 1
- Viñeta 2

| Área | Hallazgos | Cerrados |
|---|---|---|
| Mina | 12 | 9 |

\`\`\`grafico barras
Mes, Pallancata, Selene
Ene, 12, 8
Feb, 15, 6
\`\`\`
> Conclusión en recuadro oscuro

---
# Siguiente lámina…`;
  function open(opt) {
    opt = opt || {}; if (modal) modal.remove(); modal = document.createElement('div'); modal.className = 'modal on imp-modal'; modal.setAttribute('data-noedit', '');
    modal.innerHTML = `<div class="mbox" style="width:min(860px,94vw);max-height:92vh;overflow:auto"><h4 style="margin:0 0 6px">📥 Traer contenido al formato de la plantilla</h4>
      <p style="margin:0 0 12px;color:#6f6b63;font-size:14px">Cada lámina queda con el encabezado, letras, colores y animaciones de esta presentación. Después todo se edita normal (textos, tablas y gráficos).</p>
      <div class="imp-tabs" style="display:flex;gap:6px;margin-bottom:10px"><button data-tab="ppt" class="on">PPT (.pptx)</button><button data-tab="md">Contenido de Claude (texto)</button></div>
      <div data-pane="ppt"><label class="imp-drop" style="display:block;border:2px dashed #c39531;border-radius:16px;padding:34px;text-align:center;cursor:pointer;background:#faf6ee;font-weight:700">Arrastre aquí el .pptx o haga clic para elegirlo<br><small style="font-weight:600;color:#8d8a83">Se lee en este equipo; el archivo no se sube a ningún servidor.</small><input type="file" accept=".pptx" hidden></label></div>
      <div data-pane="md" hidden><textarea class="imp-md" spellcheck="false" style="width:100%;height:300px;font:14px/1.45 ui-monospace,monospace;padding:12px;border-radius:12px;border:1px solid #d8d0bf;box-sizing:border-box" placeholder="Pegue aquí lo que le dio Claude…"></textarea>
        <details style="margin:8px 0;font-size:13px"><summary style="cursor:pointer;font-weight:800">Formato para pedirle a Claude (cópielo en su chat)</summary><pre style="background:#f6f2ea;padding:10px;border-radius:10px;white-space:pre-wrap">${esc('Entrégame el contenido para diapositivas en este formato Markdown (una lámina por cada #). Tipos de gráfico: barras, horizontales, apiladas, lineas, area, dona, pastel, medidor, radar, pareto, cascada, embudo, dispersion, burbujas, calor, arbol, meta, histograma.\n\n' + FORMATO)}</pre><button data-copy type="button">Copiar indicaciones</button></details></div>
      <label style="display:flex;gap:8px;align-items:center;margin:10px 0;font-size:14px"><input type="checkbox" class="imp-ia"> ✨ Ordenar títulos y textos con IA (opcional · solo se envía el texto, no el archivo ni las fotos)</label>
      ${opt.nueva ? '<label style="display:flex;gap:8px;align-items:center;margin:0 0 10px;font-size:14px"><input type="checkbox" class="imp-port" checked> Usar la primera lámina como portada</label>' : ''}
      <p class="imp-st" style="font-weight:700;color:#9a7422;min-height:1.2em"></p>
      <div class="macts"><span style="flex:1"></span><button data-x>Cancelar</button><button data-impgo class="ok" hidden>Crear láminas</button></div></div>`;
    document.body.appendChild(modal);
    const tabs = $$('[data-tab]', modal), go = $('[data-impgo]', modal), inp = $('input[type=file]', modal), drop = $('.imp-drop', modal);
    tabs.forEach(b => b.onclick = () => { tabs.forEach(x => x.classList.toggle('on', x === b)); $$('[data-pane]', modal).forEach(p => p.hidden = p.dataset.pane !== b.dataset.tab); go.hidden = b.dataset.tab !== 'md'; });
    $('[data-x]', modal).onclick = () => { modal.remove(); modal = null; }; modal.onclick = e => { if (e.target === modal) { modal.remove(); modal = null; } };
    const cp = $('[data-copy]', modal); cp.onclick = () => { navigator.clipboard && navigator.clipboard.writeText($('pre', modal).textContent).then(() => D.toast('Indicaciones copiadas: péguelas en Claude'), () => { }); };
    const o2 = () => Object.assign({}, opt, { ia: $('.imp-ia', modal).checked, portada: opt.nueva && $('.imp-port', modal) && $('.imp-port', modal).checked });
    const run = async p => { try { $$('button', modal).forEach(b => b.disabled = true); const r = await p(); if (r && r.made) finish(r); else $$('button', modal).forEach(b => b.disabled = false); } catch (e) { console.error(e); setStatus('No se pudo leer: ' + (e.message || e)); $$('button', modal).forEach(b => b.disabled = false); } };
    inp.onchange = () => inp.files[0] && run(() => fromPptx(inp.files[0], o2()));
    drop.addEventListener('dragover', e => { e.preventDefault(); e.stopPropagation(); }); drop.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer.files[0]; if (f) run(() => fromPptx(f, o2())); });
    go.onclick = () => { const md = $('.imp-md', modal).value; if (!md.trim()) { setStatus('Pegue el contenido primero'); return; } run(() => fromMarkdown(md, o2())); };
  }
  D.importar = { open, parseMd, fromMarkdown, fromPptx, readSlide, cleanHtml };
})();
