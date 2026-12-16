/* ==========================================================
   Importar al formato de la presentación (se carga solo cuando se usa)
   Paso 1 · Elegir: un PPT (.pptx, se lee en este equipo) o el texto que dio Claude (Markdown).
   Paso 2 · Revisar: vista previa de cada lámina (elegir cuáles, corregir títulos, IA opcional).
   Paso 3 · Crear: láminas con el encabezado, letras, colores y animaciones de la plantilla.
   Diseño: las cifras grandes pasan a tarjetas de cifra (cuentan al presentar), los recuadros con número
   a tarjetas numeradas, los avisos «!» a un aviso destacado, las tablas al estilo de la plantilla y los
   gráficos a gráficos editables (25 tipos). La portada de la plantilla no se toca (nombre y fecha de siempre).
   ========================================================== */
(function () {
  'use strict';
  const D = window.DECK; if (!D || !D.editor || D.importar) return;
  const $ = D.$, $$ = D.$$, store = D.store;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const BODY = { x: 110, y: 262, w: 1700, h: 750 }; // zona de contenido debajo del encabezado de la plantilla

  /* ================= utilidades ================= */
  const loadScript = src => new Promise((ok, ko) => { if ([...document.scripts].some(s => s.src.includes(src.split('?')[0]))) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('No se pudo cargar el lector de PPT')); document.head.appendChild(s); });
  const plain = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim(); };
  const shrink = (src, max = 1600) => new Promise(ok => { if (!src) return ok(''); const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
    let u = c.toDataURL('image/webp', .8); if (!/^data:image\/webp/.test(u)) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', .8); } ok(u.length < 2900000 ? u : ''); }; im.onerror = () => ok(''); im.src = src; });
  const maxPt = html => { let m = 0; (html || '').replace(/font-size:\s*([\d.]+)pt/g, (_, v) => { m = Math.max(m, +v); }); return m; };
  const rgb = c => { c = String(c || '').trim(); let m = c.match(/^#?([0-9a-f]{6})$/i); if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; } m = c.match(/rgba?\((\d+)\D+(\d+)\D+(\d+)/i); return m ? [+m[1], +m[2], +m[3]] : null; };
  const lum = c => { const v = rgb(c); return v ? (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255 : 1; };
  const toneOf = c => { const v = rgb(c); if (!v) return 'ink'; const [r, g, b] = v; if (r > 150 && g < 140 && b < 120 && r - g > 60) return g > 95 && r > 200 ? 'orange' : 'red'; if (g > r + 25 && g > b) return 'green'; if (b > r + 40 && b > g) return 'blue'; if (r > 160 && g > 110 && b < 90 && r - b > 90) return 'gold'; return 'ink'; };
  const colorIn = html => { const m = String(html || '').match(/(?:^|[;"'\s])color:\s*(#[0-9a-f]{6}|rgba?\([^)]*\))/i); return m ? m[1] : null; };
  const NUM = /^[-+]?(\d{1,3}([.,]\d{3})+|\d+)([.,]\d+)?\s*(%|‰|pts?|h|d)?$|^\d+\s*\/\s*\d+$|^[-+]?\d+([.,]\d+)?\s*[kKmM]$/;
  // texto del PPT → HTML sencillo (sin letras, tamaños ni colores; quedan negritas, cursivas, viñetas y saltos)
  function cleanHtml(html) {
    const src = document.createElement('div'); src.innerHTML = html || ''; const out = [];
    const inl = n => { if (n.nodeType === 3) return esc(n.textContent.replace(/ /g, ' ')); if (n.nodeType !== 1) return ''; if (n.tagName === 'BR') return '<br>'; const st = n.getAttribute('style') || ''; let s = [...n.childNodes].map(inl).join(''); if (!s.trim()) return s;
      { const cm = st.match(/(?:^|;)\s*color:\s*(#[0-9a-f]{6}|rgba?\([^)]*\))/i), v = cm && rgb(cm[1]); // colores de énfasis del PPT (rojo, verde, azul…) se mantienen; grises y negros no
        if (v && Math.max(...v) - Math.min(...v) > 60 && lum(cm[1]) < .85) s = `<span style="color:${cm[1]}">${s}</span>`; }
      if (/^(B|STRONG)$/.test(n.tagName) || /font-weight:\s*(bold|[6-9]00)/.test(st)) s = '<b>' + s + '</b>'; if (/^(I|EM)$/.test(n.tagName) || /font-style:\s*italic/.test(st)) s = '<i>' + s + '</i>'; return s; };
    const blocks = [...src.children].length ? [...src.children] : [src]; let list = null; const flush = () => { if (list) { out.push('<ul>' + list.join('') + '</ul>'); list = null; } };
    blocks.forEach(b => { if (/^(UL|OL)$/.test(b.tagName)) { flush(); out.push('<ul>' + [...b.querySelectorAll('li')].map(li => '<li>' + inl(li).trim() + '</li>').join('') + '</ul>'); return; }
      const t = inl(b).replace(/(<br>\s*)+$/, '').trim(); if (!t) return; const bullet = /^[•▪●○◦\-–]\s*/.test(plain(t)) || /list-style|bullet/.test(b.getAttribute('style') || '');
      if (bullet) (list = list || []).push('<li>' + t.replace(/^[•▪●○◦\-–]\s*/, '') + '</li>'); else { flush(); out.push('<div>' + t + '</div>'); } });
    flush(); return out.join('');
  }
  // párrafos de un texto del PPT con su color y tamaño (para reconocer cifras y títulos)
  const paras = html => { const d = document.createElement('div'); d.innerHTML = html || ''; const ps = [...d.querySelectorAll('p')]; return (ps.length ? ps : [d]).map(p => ({ t: p.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim(), html: cleanHtml(p.outerHTML).replace(/^<div>|<\/div>$/g, ''), color: colorIn(p.innerHTML), pt: maxPt(p.outerHTML), bold: /font-weight:\s*(bold|[6-9]00)|<b>|<strong>/i.test(p.innerHTML) })).filter(x => x.t); };

  /* ================= gráficos y tablas del PPT ================= */
  function chartOf(el) {
    const t = el.chartType, g = el.grouping || '', bar = el.barDir === 'bar';
    if (t === 'scatterChart' || t === 'bubbleChart') { const s0 = (el.data || [])[0] || { values: [] }; return { kind: t === 'bubbleChart' ? 'bubble' : 'scatter', def: { labels: s0.values.map((_, i) => 'P' + (i + 1)), series: [{ name: 'X', values: s0.values.map(p => p.x) }, { name: s0.key || 'Y', values: s0.values.map(p => p.y) }].concat(t === 'bubbleChart' ? [{ name: 'Tamaño', values: s0.values.map(p => p.size) }] : []) } }; }
    let data = el.data, kind;
    if (t === 'comboChart') { data = (el.groups || []).flatMap(gr => gr.data || []); kind = 'combo'; }
    else kind = /bar/.test(t) ? (/percentStacked/.test(g) ? 'stack100' : /stacked/.test(g) ? (bar ? 'hstack' : 'stack') : (bar ? 'hbar' : 'bar')) : /line/.test(t) ? 'line' : /area/.test(t) ? (/stacked/i.test(g) ? 'stackarea' : 'area') : /pie/.test(t) ? 'pie' : t === 'doughnutChart' ? 'donut' : t === 'radarChart' ? 'radar' : 'bar';
    data = data || []; const s0 = data[0] || { values: [] }, labels = s0.values.map((v, i) => (s0.xlabels && s0.xlabels[i]) || v.x || 'Dato ' + (i + 1));
    return { kind, def: { labels, series: data.map((s, j) => ({ name: s.key || 'Serie ' + (j + 1), values: (s.values || []).map(v => v.y == null ? null : +v.y) })) } };
  }
  const tableHtml = rows => { const W = Math.max(1, ...rows.map(r => r.length)); const c = (tag, x) => `<${tag}${x.colSpan > 1 ? ` colspan="${x.colSpan}"` : ''}${x.rowSpan > 1 ? ` rowspan="${x.rowSpan}"` : ''}>${x.text ? (x.raw ? x.text : cleanHtml(x.text).replace(/^<div>|<\/div>$/g, '').replace(/<\/div><div>/g, '<br>')) : '&nbsp;'}</${tag}>`;
    const real = r => r.filter(x => !x.hMerge && !x.vMerge); const head = rows[0] ? real(rows[0]) : [], rest = rows.slice(1).map(real);
    return `<thead><tr>${head.map(x => c('th', x)).join('') || '<th>&nbsp;</th>'.repeat(W)}</tr></thead><tbody>${(rest.length ? rest : [[]]).map(r => `<tr>${r.map(x => c('td', x)).join('') || '<td>&nbsp;</td>'.repeat(W)}</tr>`).join('')}</tbody>`; };

  /* ================= tarjetas: cifras, tarjetas numeradas y avisos ================= */
  function cardFrom(ps, badge) {
    if (!ps.length && !badge) return null; const p0 = ps[0];
    if (!badge && p0 && NUM.test(p0.t) && p0.t.length <= 9) return { v: 'stat', num: esc(p0.t), html: ps.slice(1).map(p => p.html).join('<br>') || '&nbsp;', tone: toneOf(p0.color) };
    if (badge || (p0 && /^\d{1,2}$/.test(p0.t) && ps.length >= 2)) { const rest = badge ? ps : ps.slice(1), num = badge ? badge.t : p0.t, title = rest[0], meta = rest.slice(1).find(p => /·|\|/.test(p.t) && p.t.length < 90 && (!title || !title.pt || p.pt <= title.pt)), tn = toneOf(badge ? badge.fill : p0.color);
      return { v: 'num', num: esc(num), title: title ? title.html : '', meta: meta ? meta.html : '', html: rest.slice(1).filter(p => p !== meta).map(p => p.html).join('<br>') || '&nbsp;', tone: tn === 'ink' ? 'gold' : tn }; }
    const title = ps.length > 1 && ps[0].t.length <= 70 && (ps[0].bold || ps[0].pt > (ps[1].pt || 0)) ? ps[0] : null;
    return { v: 'plain', title: title ? title.html : undefined, html: ps.filter(p => p !== title).map(p => p.html).join('<br>'), tone: 'gold' };
  }
  // forma de PowerPoint → forma del editor (se puede cambiar de color, tamaño y forma después)
  const SHAPE_OF = { rect: 'rect', roundRect: 'redondo', snipRoundRect: 'redondo', round2SameRect: 'redondo', ellipse: 'circulo', triangle: 'triangulo', rtTriangle: 'triangulo', diamond: 'rombo', hexagon: 'hexagono', octagon: 'hexagono', star5: 'estrella5', star4: 'estrella5', star6: 'estrella5', star7: 'estrella5', star8: 'estrella5', irregularSeal1: 'estrella', irregularSeal2: 'estrella', rightArrow: 'flecha', notchedRightArrow: 'flecha', stripedRightArrow: 'flecha', leftArrow: 'flechai', upArrow: 'flechaa', downArrow: 'flechaa', chevron: 'cheuron', homePlate: 'cheuron', plus: 'cruz', mathPlus: 'cruz', line: 'linea', straightConnector1: 'linea', bentConnector3: 'linea', curvedConnector3: 'linea', wedgeRectCallout: 'globo', wedgeRoundRectCallout: 'globo', wedgeEllipseCallout: 'ovalo', cloudCallout: 'nube', cloud: 'nube', plaque: 'escudo', flowChartProcess: 'rect', flowChartAlternateProcess: 'redondo', flowChartDecision: 'rombo', flowChartConnector: 'circulo', pentagon: 'cheuron' };
  const shapeOf = e => SHAPE_OF[e.shapType] || (/arrow/i.test(e.shapType || '') ? 'flecha' : /star/i.test(e.shapType || '') ? 'estrella5' : /connector|line/i.test(e.shapType || '') ? 'linea' : null);
  function flatten(els, dx = 0, dy = 0, out = []) { (els || []).forEach(e => { if (e.type === 'group') flatten(e.elements, dx + e.left, dy + e.top, out); else out.push(Object.assign({}, e, { left: e.left + dx, top: e.top + dy })); }); return out; }
  const inside = (e, p, tol = 4) => { const cx = e.left + e.width / 2, cy = e.top + e.height / 2; return cx > p.left - tol && cx < p.left + p.width + tol && cy > p.top - tol && cy < p.top + p.height + tol; };

  /* ================= una lámina del PPT → elementos de la plantilla ================= */
  function readSlide(s, size) {
    const W = size.width, H = size.height, k = 1920 / W, A = W * H, els = flatten(s.elements).sort((a, b) => (a.order || 0) - (b.order || 0));
    const fillOf = e => e.fill && e.fill.type === 'color' && e.fill.value && !/transparent/i.test(e.fill.value) ? e.fill.value : null;
    const hasTxt = e => (e.type === 'text' || e.type === 'shape') && plain(e.content);
    const isBadge = e => e.type === 'shape' && /ellipse|oval|circle/i.test(e.shapType || '') && e.width < W * .13 && e.height < H * .2 && plain(e.content).length <= 3;
    const isPanel = e => e.type === 'shape' && !isBadge(e) && fillOf(e) && e.width * e.height > A * .008 && e.width * e.height < A * .5 && e.height > H * .07 && e.width > W * .08;
    const txt = els.filter(hasTxt), panels = els.filter(isPanel), enPanel = e => panels.some(p => p !== e && inside(e, p));
    let title = txt.find(e => /title|t[ií]tulo/i.test(e.name || '') && !/sub/i.test(e.name || ''));
    // título: el texto más grande de arriba que no esté dentro de un recuadro (las cifras grandes van en tarjetas)
    if (!title) title = txt.filter(e => e.top < H * .3 && !isPanel(e) && !isBadge(e) && !enPanel(e) && !NUM.test(plain(e.content))).sort((a, b) => maxPt(b.content) - maxPt(a.content) || a.top - b.top)[0];
    if (title && plain(title.content).length > 120) title = null;
    const sub = txt.find(e => e !== title && /subtitle|subt[ií]tulo/i.test(e.name || ''));
    const used = new Set(title ? [title] : []), items = [], box = e => ({ x: e.left * k, y: e.top * k, w: e.width * k, h: e.height * k });
    // 1) recuadros de color con texto encima → tarjetas (o recuadro oscuro si el fondo es oscuro)
    panels.forEach(p => {
      const inner = els.filter(e => e !== p && !used.has(e) && (hasTxt(e) || isBadge(e)) && !isPanel(e) && inside(e, p)), badgeEl = inner.find(isBadge);
      const ps = (hasTxt(p) ? paras(p.content) : []).concat(...inner.filter(e => e !== badgeEl && hasTxt(e)).sort((a, b) => a.top - b.top || a.left - b.left).map(e => paras(e.content)));
      if (!ps.length) return; used.add(p); inner.forEach(e => used.add(e));
      if (lum(fillOf(p)) < .35) { items.push({ t: 'text', quote: true, bg: fillOf(p), box: box(p), html: ps.map(x => x.html).join('<br>'), len: 99 }); return; }
      const c = cardFrom(ps, badgeEl ? { t: plain(badgeEl.content), fill: fillOf(badgeEl) } : null); if (c) items.push(Object.assign({ t: 'card', box: box(p) }, c)); });
    // 2) círculos sueltos con «!» o un número y el texto a su derecha → aviso o tarjeta numerada
    els.filter(e => isBadge(e) && !used.has(e)).forEach(b => {
      const cy = b.top + b.height / 2, next = txt.filter(e => !used.has(e) && e !== b && e.left >= b.left + b.width * .6 && e.left < b.left + W * .2 && Math.abs((e.top + e.height / 2) - cy) < Math.max(b.height, e.height) * .7).sort((x, y) => x.left - y.left)[0];
      if (!next) return; used.add(b); used.add(next); const bt = plain(b.content), r = { left: b.left, top: Math.min(b.top, next.top), width: next.left + next.width - b.left, height: Math.max(b.top + b.height, next.top + next.height) - Math.min(b.top, next.top) };
      if (/^[!¡⚠iI?]$/.test(bt) || !bt) { const tn = toneOf(fillOf(b)); items.push({ t: 'card', v: 'alert', num: bt && !/^[iI]$/.test(bt) ? bt : '!', html: paras(next.content).map(x => x.html).join('<br>'), tone: tn === 'ink' ? 'orange' : tn, box: box(r) }); }
      else { const c = cardFrom(paras(next.content), { t: bt, fill: fillOf(b) }); if (c) items.push(Object.assign({ t: 'card', box: box(r) }, c)); } });
    // 3) lo demás: textos, fotos, tablas, gráficos, formas (flechas, estrellas, líneas…), SmartArt y ecuaciones
    els.forEach(e => {
      if (used.has(e)) return; const bx = box(e);
      if (e.type === 'shape' && shapeOf(e)) { const sh = shapeOf(e), area = e.width * e.height; if (!hasTxt(e) && area > A * .6) return; // fondo de la lámina: lo pone la plantilla
        // franja del título o barras de adorno arriba/abajo (la plantilla ya trae su encabezado y su barra dorada)
        if (!hasTxt(e) && ((title && inside(title, e)) || (e.width > W * .7 && e.height < H * .25 && (e.top < H * .15 || e.top + e.height > H * .88)))) return;
        if (sh === 'linea' || !hasTxt(e) || !/^(rect|redondo)$/.test(sh)) { const f = fillOf(e), bc = e.borderColor && !/^#?(4f81bd|427abc)$/i.test(e.borderColor) ? e.borderColor : null;
          if (sh === 'linea') { const hz = e.width >= e.height; items.push({ t: 'shape', shape: 'linea', bg: bc || e.borderColor || '#1a1917', bw: 0, html: '', box: hz ? { x: bx.x, y: bx.y + bx.h / 2 - 4, w: Math.max(bx.w, 20), h: 8 } : { x: bx.x + bx.w / 2 - 4, y: bx.y, w: 8, h: Math.max(bx.h, 20) } }); return; }
          if (!f && !bc && !hasTxt(e)) return; items.push({ t: 'shape', shape: sh, bg: f || '#ffffff', bc: bc || '#c39531', bw: bc ? 4 : 0, html: hasTxt(e) ? cleanHtml(e.content) : '', fs: maxPt(e.content) ? Math.round(Math.max(18, Math.min(44, maxPt(e.content) * k))) : 26, dark: lum(f) < .5, box: bx }); return; } }
      if (bx.w < 8 || bx.h < 6) return;
      if (hasTxt(e)) { const ps = paras(e.content); // un número grande suelto con su explicación debajo también es una cifra
        if (ps.length >= 2 && NUM.test(ps[0].t) && ps[0].pt >= 28) { items.push(Object.assign({ t: 'card', box: bx }, cardFrom(ps))); return; }
        const lista = /content|contenido|body|cuerpo|text placeholder|marcador/i.test(e.name || '') && ps.length >= 2 && ps.every(p => p.t.length > 3 && !NUM.test(p.t));
        items.push({ t: 'text', box: bx, html: lista ? '<ul>' + ps.map(p => '<li>' + p.html + '</li>').join('') + '</ul>' : cleanHtml(e.content), fs: maxPt(e.content) ? Math.round(Math.max(22, Math.min(48, maxPt(e.content) * k))) : 32, fill: fillOf(e), sub: e === sub, len: plain(e.content).length }); return; }
      if (e.type === 'image' && (e.base64 || e.blob)) { if (bx.w * bx.h > 1920 * 1080 * .8) return; items.push({ t: 'img', box: bx, src: e.base64 || e.blob }); return; }
      if (e.type === 'table' && e.data && e.data.length) { items.push({ t: 'table', box: bx, html: tableHtml(e.data), rows: e.data.length }); return; }
      if (e.type === 'chart') { try { const c = chartOf(e); if (c.def.labels.length) items.push(Object.assign({ t: 'chart', box: bx }, c)); } catch (err) { } return; }
      if (e.type === 'diagram' && e.textList && e.textList.length) { items.push({ t: 'text', box: bx, html: '<ul>' + e.textList.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>', fs: 28, len: 200 }); return; }
      if (e.type === 'math' && (e.picBase64 || e.text)) { if (e.picBase64) items.push({ t: 'img', box: bx, src: e.picBase64 }); else items.push({ t: 'text', box: bx, html: esc(e.text), fs: 30 }); }
    });
    const fondo = i => i.t === 'shape' && !i.html ? 0 : 1; items.sort((a, b) => fondo(a) - fondo(b)); // formas sin texto detrás de lo demás
    return { title: title ? plain(title.content) : '', subtitle: sub ? plain(sub.content) : '', items };
  }
  // acomoda los elementos en la zona de contenido de la plantilla, respetando cómo estaban ubicados
  function fit(items) {
    if (!items.length) return; const R = { x: Math.min(...items.map(i => i.box.x)), y: Math.min(...items.map(i => i.box.y)) }; R.r = Math.max(...items.map(i => i.box.x + i.box.w)); R.b = Math.max(...items.map(i => i.box.y + i.box.h));
    const s = Math.min(BODY.w / Math.max(1, R.r - R.x), BODY.h / Math.max(1, R.b - R.y), 1.25), ox = BODY.x + (BODY.w - (R.r - R.x) * s) / 2;
    items.forEach(i => { const gap = i.t === 'card' ? 12 : 0; i.L = { x: Math.round(ox + (i.box.x - R.x) * s + gap / 2), y: Math.round(BODY.y + (i.box.y - R.y) * s), w: Math.round(Math.max(i.t === 'shape' ? 6 : 120, i.box.w * s - gap)), h: i.t === 'text' || i.t === 'table' ? undefined : Math.round(Math.max(i.t === 'card' ? 120 : i.t === 'shape' ? 6 : 80, i.box.h * s)) };
      if (i.shape === 'linea') { if (i.box.w >= i.box.h) i.L.h = 8; else i.L.w = 8; }
      if (i.t === 'text') i.fs = Math.round(Math.max(20, Math.min(46, i.fs * Math.min(1, s * 1.05)))); });
    // tarjetas: alto suficiente para su texto (en el PPT el recuadro podía ser más bajo que el texto)
    items.filter(i => i.t === 'card').forEach(i => { const txt = plain([i.title, i.meta, i.html].filter(Boolean).join(' ')), cpl = Math.max(8, (i.L.w - (i.v === 'num' || i.v === 'alert' ? 110 : 60)) / 13);
      const need = (i.v === 'stat' ? 150 : i.v === 'alert' ? 70 : 90) + Math.ceil(txt.length / cpl) * 34; i.L.h = Math.max(i.L.h || 0, Math.min(700, need)); });
    gridCards(items.filter(i => i.t === 'card' && i.v !== 'alert'));
  }
  // tarjetas de una misma fila: mismo alto
  function gridCards(cards) { const rows = []; cards.slice().sort((a, b) => a.L.y - b.L.y).forEach(c => { const r = rows.find(r => Math.abs(r[0].L.y - c.L.y) < 60); if (r) r.push(c); else rows.push([c]); });
    rows.forEach(r => { if (r.length < 2) return; const y = Math.min(...r.map(c => c.L.y)), h = Math.max(...r.map(c => c.L.h)); r.forEach(c => { c.L.y = y; c.L.h = h; }); }); }

  // rótulo de sección según lo que trae la lámina (se puede cambiar con un clic)
  const kickOf = S => { const has = (t, v) => S.items.some(i => i.t === t && (!v || i.v === v)); return has('card', 'stat') ? 'Indicadores' : has('card', 'num') ? 'Hallazgos' : has('chart') ? 'Estadísticas' : has('table') ? 'Seguimiento' : has('img') ? 'Registro' : 'Información'; };
  /* ================= crear las láminas ================= */
  async function build(slides, opt, prog) {
    opt = opt || {}; const n0 = Date.now(); let after = opt.after || D.slides[D.i].id, first = null, made = 0, imgs = 0;
    const tot = slides.reduce((t, S) => t + S.items.filter(i => i.t === 'img').length, 0) || 1;
    for (let i = 0; i < slides.length; i++) {
      const S = slides[i]; prog && prog(`Creando la lámina ${i + 1} de ${slides.length}…`, .1 + .5 * i / slides.length);
      const id = 'x' + uid(); store.slides[id] = { n: n0 + i, after, title: S.title || 'Lámina ' + (i + 1), kick: S.kick || opt.kick || kickOf(S), dark: !!S.dark }; after = id; first = first || id; made++;
      let z = 2;
      for (const it of S.items) {
        const fid = uid(), L = Object.assign({ z: z++ }, it.L || {});
        if (it.t === 'text') { const big = it.len < 70 && it.fs >= 34; store.free[fid] = it.quote ? { s: id, t: 'box', html: it.html, st: { bg: it.bg && lum(it.bg) < .35 ? it.bg : '#1a1917' } } : { s: id, t: 'text', html: it.html, st: Object.assign({ fs: it.fs || 30 }, big || it.sub ? { bold: true, color: '#9a7422' } : {}, it.fill && lum(it.fill) < .97 ? { bg: '#f6efe0' } : {}) }; }
        else if (it.t === 'card') store.free[fid] = { s: id, t: 'card', v: it.v, num: it.num, title: it.title, meta: it.meta, html: it.html, tone: it.tone };
        else if (it.t === 'img') { prog && prog(`Comprimiendo fotos (${imgs + 1} de ${tot})…`, .6 + .3 * imgs / tot); const u = await shrink(it.src); if (!u) continue; store.free[fid] = { s: id, t: 'img' }; store.images['free-' + fid] = u; imgs++; }
        else if (it.t === 'table') store.free[fid] = { s: id, t: 'table', html: it.html };
        else if (it.t === 'chart') store.free[fid] = { s: id, t: 'chart', kind: it.kind, def: it.def };
        else if (it.t === 'shape') store.free[fid] = { s: id, t: 'bubble', html: it.html || '<br>', st: { shape: it.shape, bg: it.bg, bc: it.bc, bw: it.bw, tail: 'ninguna', al: 'center', va: 'middle', fs: it.fs || 26, color: it.dark ? '#ffffff' : '#1a1917', bold: true } };
        else continue;
        store.layout['free:' + fid] = L;
      }
    }
    if (opt.portadaTitulo) { const h1 = document.querySelector('.slide[id$="portada"] h1'); if (h1) try { store.text[D.textKey(h1)] = esc(opt.portadaTitulo); } catch (e) { } }
    (opt.hide || []).forEach(h => { store.hidden[h] = true; });
    return { first, made, imgs };
  }
  // guarda y abre la primera lámina nueva (espera a que las fotos suban a la nube, para no llenar el navegador)
  function finish(r, prog) {
    D.persist(); const hasCloud = !!document.querySelector('.ui [data-k=nube]'), DIRTY = D.LSK + ':pendiente', t0 = Date.now();
    const go = () => { prog(`¡Listo! ${r.made} lámina${r.made === 1 ? '' : 's'} en el formato de la plantilla`, 1, true); try { sessionStorage.setItem('deck-ir', r.first); } catch (e) { } setTimeout(() => location.reload(), 900); };
    if (!hasCloud) return setTimeout(go, 400);
    prog(r.imgs ? `Guardando en la nube (${r.imgs} fotos)…` : 'Guardando en la nube…', .92);
    const wait = () => { if (!localStorage.getItem(DIRTY) || Date.now() - t0 > 90000 || !navigator.onLine) go(); else setTimeout(wait, 600); }; setTimeout(wait, 1500);
  }

  /* ================= leer un PPT ================= */
  async function readPptx(file, prog) {
    if (!/\.pptx$/i.test(file.name)) throw new Error(/\.ppt$/i.test(file.name) ? 'Es un .ppt antiguo: ábralo en PowerPoint y use «Guardar como» → .pptx' : 'Elija un archivo .pptx');
    prog('Abriendo el lector de PPT…', .08); await loadScript('assets/lib/pptxtojson.min.js?v=3.0.2');
    prog(`Leyendo «${file.name}» en este equipo…`, .2); const res = await window.pptxtojson.parse(await file.arrayBuffer(), { imageMode: 'base64' });
    prog('Reconociendo títulos, cifras, tarjetas, tablas y gráficos…', .7);
    const slides = res.slides.map(s => readSlide(s, res.size));
    slides.forEach((S, i) => { fit(S.items); const texts = S.items.filter(x => x.t === 'text');
      S.cover = i === 0 && !!S.title && S.items.every(x => x.t === 'text') && texts.length <= 2;
      if (S.cover) { const st = texts.find(x => x.sub) || texts[0]; if (st) { S.kick = plain(st.html).slice(0, 60); S.items = S.items.filter(x => x !== st); } }
      S.dark = (i === slides.length - 1 && /gracias|preguntas|fin\b/i.test(S.title + ' ' + texts.map(x => plain(x.html)).join(' ')) && S.items.length <= 2); });
    return slides;
  }

  /* ================= Markdown (lo que entrega Claude) ================= */
  const KIND = { barras: 'bar', columnas: 'bar', horizontales: 'hbar', apiladas: 'stack', 'apiladas-horizontales': 'hstack', '100': 'stack100', lineas: 'line', 'líneas': 'line', area: 'area', 'área': 'area', 'area-apilada': 'stackarea', combo: 'combo', dona: 'donut', pastel: 'pie', torta: 'pie', medidor: 'gauge', polar: 'polar', radar: 'radar', proporcion: 'split', 'proporción': 'split', cuadricula: 'waffle', 'cuadrícula': 'waffle', pareto: 'pareto', cascada: 'waterfall', dispersion: 'scatter', 'dispersión': 'scatter', burbujas: 'bubble', embudo: 'funnel', calor: 'heatmap', 'mapa-de-calor': 'heatmap', arbol: 'treemap', 'árbol': 'treemap', meta: 'bullet', 'viñeta': 'bullet', histograma: 'histogram' };
  const TONE = { rojo: 'red', verde: 'green', azul: 'blue', dorado: 'gold', naranja: 'orange', negro: 'ink' };
  const inlineMd = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>').replace(/__(.+?)__/g, '<b>$1</b>');
  function parseMd(md) {
    const lines = String(md || '').replace(/\r/g, '').split('\n'), slides = []; let S = null, para = [], list = null, ordered = false;
    const cur = () => S || (S = { title: '', items: [] }, slides.push(S), S);
    const flushL = () => { if (!list) return; const it = list; list = null;
      const st = it.map(x => x.match(/^\*\*([^*]+)\*\*\s*[:—–-]?\s*(.*?)(?:\s*\((rojo|verde|azul|dorado|naranja|negro)\))?$/i));
      // - **56** OTO registradas (rojo) → tarjetas de cifra
      if (it.length >= 2 && it.length <= 8 && st.every(m => m && NUM.test(m[1].trim()))) { st.forEach(m => cur().items.push({ t: 'card', v: 'stat', num: esc(m[1].trim()), html: inlineMd(m[2] || '') || '&nbsp;', tone: TONE[(m[3] || '').toLowerCase()] || 'ink' })); return; }
      // 1. **Título** — fecha · lugar — descripción → tarjetas numeradas
      if (ordered && it.length >= 2 && st.every(m => m)) { st.forEach((m, j) => { const parts = (m[2] || '').split(/\s+[—–|]\s+/); cur().items.push({ t: 'card', v: 'num', num: String(j + 1), title: inlineMd(m[1]), meta: parts.length > 1 ? inlineMd(parts[0]) : '', html: inlineMd(parts.length > 1 ? parts.slice(1).join(' — ') : parts[0]) || '&nbsp;', tone: TONE[(m[3] || '').toLowerCase()] || 'red' }); }); return; }
      cur().items.push({ t: 'text', html: '<ul>' + it.map(x => '<li>' + inlineMd(x) + '</li>').join('') + '</ul>', len: 60 * it.length }); };
    const flushP = () => { if (para.length) { cur().items.push({ t: 'text', html: '<div>' + para.map(inlineMd).join('<br>') + '</div>', len: para.join(' ').length }); para = []; } flushL(); };
    for (let i = 0; i < lines.length; i++) { const tl = lines[i].trim();
      if (/^```/.test(tl)) { flushP(); const tipo = tl.replace(/^```\s*(gr[aá]fico)?\s*/i, '').trim().toLowerCase().replace(/\s+/g, '-'), body = []; while (++i < lines.length && !/^```/.test(lines[i].trim())) body.push(lines[i]);
        const g = window.HC && HC.parseGrid(body.join('\n')); if (g) cur().items.push({ t: 'chart', kind: KIND[tipo] || (HC.KINDS[tipo] ? tipo : 'bar'), def: Object.assign(g, /%/.test(body.join('')) ? { pct: true } : {}) }); else if (body.length) cur().items.push({ t: 'text', html: '<div>' + body.map(esc).join('<br>') + '</div>', len: 99 }); continue; }
      if (/^#\s+/.test(tl)) { flushP(); S = { title: tl.replace(/^#\s+/, '').replace(/\*\*/g, ''), items: [] }; slides.push(S); continue; }
      if (/^##\s+/.test(tl)) { flushP(); const t = tl.replace(/^##+\s+/, '').replace(/\*\*/g, ''), s = cur(); if (!s.items.length && !s.kick) s.kick = t; else s.items.push({ t: 'text', html: '<div><b>' + esc(t) + '</b></div>', len: t.length, sub: true }); continue; }
      if (/^###+\s+/.test(tl)) { flushP(); const t = tl.replace(/^###+\s+/, ''); cur().items.push({ t: 'text', html: '<div><b>' + inlineMd(t) + '</b></div>', len: t.length, sub: true }); continue; }
      if (/^(---+|\*\*\*+)$/.test(tl)) { flushP(); S = null; continue; }
      if (/^\|.*\|$/.test(tl)) { flushP(); const rows = []; let j = i; while (j < lines.length && /^\|.*\|$/.test(lines[j].trim())) { const cells = lines[j].trim().slice(1, -1).split('|').map(c => c.trim()); if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells); j++; } i = j - 1;
        cur().items.push({ t: 'table', rows: rows.length, html: tableHtml(rows.map(r => r.map(text => ({ text: inlineMd(text), raw: 1 })))) }); continue; }
      if (/^>\s?/.test(tl)) { flushP(); const t = tl.replace(/^>\s?/, ''), al = t.match(/^(!|⚠️?|❗)\s*(.*)$/); cur().items.push(al ? { t: 'card', v: 'alert', num: '!', html: inlineMd(al[2]), tone: 'orange' } : { t: 'text', quote: true, html: inlineMd(t), len: 99 }); continue; }
      const li = tl.match(/^([-*•]|(\d+)[.)])\s+(.*)$/); if (li) { if (para.length) { const p = para; para = []; cur().items.push({ t: 'text', html: '<div>' + p.map(inlineMd).join('<br>') + '</div>', len: 99 }); } if (!list) { list = []; ordered = !!li[2]; } list.push(li[3]); continue; }
      if (!tl) { flushP(); continue; }
      if (list) flushL(); para.push(tl);
    }
    flushP(); return slides.filter(s => s.title || s.items.length);
  }
  // diseño automático: bloques de arriba hacia abajo, tarjetas en grilla; texto + gráfico/tabla/foto en dos columnas
  function autoLayout(S) {
    const blocks = []; S.items.forEach(i => { const last = blocks[blocks.length - 1]; if (i.t === 'card' && i.v !== 'alert' && last && last.cards && last.cards[0].v === i.v) last.cards.push(i); else blocks.push(i.t === 'card' && i.v !== 'alert' ? { cards: [i] } : { item: i }); });
    const vis = S.items.filter(i => ['chart', 'table', 'img'].includes(i.t)), hasCards = blocks.some(b => b.cards);
    const hOf = b => { if (b.cards) { const n = b.cards.length, cols = b.cards[0].v === 'stat' ? Math.min(n, 5) : Math.min(n, n === 4 ? 2 : 3), rows = Math.ceil(n / cols); b.cols = cols; return rows * (b.cards[0].v === 'stat' ? 300 : 280) + (rows - 1) * 28; } const i = b.item; return i.t === 'text' ? (i.sub ? 70 : Math.min(330, 70 + (i.len || 60) * .75)) : i.t === 'table' ? 70 + 58 * (i.rows || 3) : i.t === 'card' ? 150 : 520; };
    const stack = (bs, x, w, y0, h) => { const gap = 30, hs = bs.map(hOf), tot = hs.reduce((a, b) => a + b, 0) + gap * Math.max(0, bs.length - 1), k = Math.min(bs.every(b => b.cards || (b.item && b.item.t === 'card')) ? 1.3 : 1, h / tot); let y = y0;
      bs.forEach((b, j) => { const hh = Math.round(hs[j] * k);
        if (b.cards) { const cols = b.cols, cw = (w - (cols - 1) * 28) / cols, rows = Math.ceil(b.cards.length / cols), ch = (hh - (rows - 1) * 28) / rows; b.cards.forEach((c, n) => { c.L = { x: Math.round(x + (n % cols) * (cw + 28)), y: Math.round(y + Math.floor(n / cols) * (ch + 28)), w: Math.round(cw), h: Math.round(ch) }; }); }
        else { const i = b.item; i.L = { x, y: Math.round(y), w, h: ['text', 'table'].includes(i.t) ? undefined : Math.max(i.t === 'card' ? 120 : 260, hh) }; if (i.t === 'text') i.fs = i.sub ? 38 : 30; }
        y += hh + gap; }); };
    if (vis.length && !hasCards && S.items.some(i => i.t === 'text' || i.t === 'card')) { const left = blocks.filter(b => !vis.includes(b.item)), right = blocks.filter(b => vis.includes(b.item)); stack(left, BODY.x, 660, BODY.y + 6, BODY.h - 12); stack(right, BODY.x + 720, BODY.w - 720, BODY.y, BODY.h); }
    else stack(blocks, BODY.x, BODY.w, BODY.y + 6, BODY.h - 12);
  }
  function readMd(md) { const slides = parseMd(md); slides.forEach(autoLayout); return slides; }

  /* ================= IA opcional (solo texto) ================= */
  async function withIA(slides, prog) {
    prog('✨ La IA está ordenando títulos y textos…', .05);
    const brief = slides.map((S, i) => ({ i, titulo: S.title, textos: S.items.filter(x => x.t === 'text').map(x => plain(x.html)).slice(0, 12) }));
    try { const r = await fetch('api/ordenar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ laminas: brief }) });
      if (!r.ok) { D.toast(r.status === 501 ? 'La IA aún no está configurada en el servidor: se crea sin ella' : 'La IA no respondió: se crea sin ella', 4200); return; }
      const j = await r.json(); (j.laminas || []).forEach(o => { const S = slides[o.i]; if (!S) return; if (o.titulo) S.title = String(o.titulo).slice(0, 90); if (o.seccion) S.kick = String(o.seccion).slice(0, 40);
        const tx = S.items.filter(x => x.t === 'text'); (o.textos || []).forEach((t, k) => { if (tx[k] && t && typeof t === 'string') { const isList = /<ul/.test(tx[k].html), parts = t.split(/\n+/).map(s => s.replace(/^[-•]\s*/, '').trim()).filter(Boolean); tx[k].html = isList || parts.length > 1 ? '<ul>' + parts.map(p => '<li>' + inlineMd(p) + '</li>').join('') + '</ul>' : '<div>' + inlineMd(t) + '</div>'; } }); });
    } catch (e) { D.toast('Sin conexión con la IA: se crea sin ella', 3200); }
  }

  /* ================= ventana en 3 pasos ================= */
  const CSS = `.imp{position:fixed;inset:0;z-index:300;background:rgba(20,18,14,.72);backdrop-filter:blur(6px);display:grid;place-items:center;font-family:Montserrat,sans-serif;animation:impIn .25s ease}
  @keyframes impIn{from{opacity:0}to{opacity:1}}
  .imp .ib{width:min(1080px,95vw);max-height:93vh;display:flex;flex-direction:column;background:#fbf8f2;border-radius:26px;box-shadow:0 40px 120px -30px rgba(0,0,0,.8);overflow:hidden;animation:impUp .35s cubic-bezier(.2,.9,.3,1.2)}
  @keyframes impUp{from{transform:translateY(30px) scale(.97);opacity:0}to{transform:none;opacity:1}}
  .imp .ih{display:flex;align-items:center;gap:18px;padding:22px 28px;background:#1a1917;color:#fff}
  .imp .ih h3{margin:0;font-size:22px;font-weight:800}.imp .ih p{margin:2px 0 0;font-size:13.5px;color:#d8d1c2}
  .imp .ih .ix{margin-left:auto;background:rgba(255,255,255,.1);color:#fff;border:0;width:38px;height:38px;border-radius:50%;font-size:18px;cursor:pointer}
  .imp .steps{display:flex;gap:6px;padding:14px 28px;border-bottom:1px solid #eee5d3;background:#fff}
  .imp .steps span{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#a8a193;padding:6px 12px;border-radius:20px}
  .imp .steps span b{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#eee5d3;color:#8d8a83;font-size:12px}
  .imp .steps span.on{color:#1a1917;background:#f6efe0}.imp .steps span.on b{background:#c39531;color:#1a1917}.imp .steps span.ok b{background:#1f9d5c;color:#fff}
  .imp .bd{padding:24px 28px;overflow:auto;flex:1}
  .imp .tabs{display:inline-flex;background:#efe8da;border-radius:14px;padding:4px;margin-bottom:18px}
  .imp .tabs button{border:0;background:none;padding:10px 18px;border-radius:10px;font:700 14px Montserrat;cursor:pointer;color:#6f6b63}.imp .tabs button.on{background:#fff;color:#1a1917;box-shadow:0 4px 12px -6px rgba(0,0,0,.3)}
  .imp .drop{display:flex;flex-direction:column;align-items:center;gap:10px;border:2.5px dashed #d6c49a;border-radius:22px;padding:50px 20px;text-align:center;cursor:pointer;background:#fff;transition:.2s}
  .imp .drop:hover,.imp .drop.over{border-color:#c39531;background:#fdf8ec}
  .imp .drop .ic{width:84px;height:100px;border-radius:12px;background:linear-gradient(160deg,#e07b39,#c4502a);color:#fff;display:grid;place-items:center;font:900 22px Montserrat;box-shadow:0 18px 30px -16px #c4502a}
  .imp .drop.over .ic{animation:impBob .6s ease-in-out infinite alternate}@keyframes impBob{to{transform:translateY(-8px)}}
  .imp .drop b{font-size:19px}.imp .drop small{color:#8d8a83;font-weight:600;font-size:13px}
  .imp .drop .btn{margin-top:6px;background:#c39531;color:#1a1917;border-radius:12px;padding:11px 20px;font-weight:800;font-size:14px}
  .imp .tips{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:16px}.imp .tips div{background:#fff;border-radius:14px;padding:12px 14px;font-size:12.5px;color:#6f6b63;font-weight:600;border:1px solid #eee5d3}.imp .tips b{display:block;color:#1a1917;font-size:13.5px;margin-bottom:3px}
  .imp textarea{width:100%;height:300px;font:13.5px/1.5 ui-monospace,Consolas,monospace;padding:14px;border-radius:16px;border:1px solid #d8d0bf;box-sizing:border-box;background:#fff;resize:vertical}
  .imp details{margin-top:10px;font-size:13px}.imp summary{cursor:pointer;font-weight:800}.imp pre{background:#f3eee3;padding:12px;border-radius:12px;white-space:pre-wrap;font-size:12.5px;max-height:240px;overflow:auto}
  .imp .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:16px}
  .imp .sc{background:#fff;border-radius:16px;padding:10px;border:2px solid #eee5d3;transition:.2s;position:relative}.imp .sc.off{opacity:.45;filter:grayscale(.8)}.imp .sc:hover{border-color:#d6c49a}
  .imp .sc .mini{position:relative;aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:#fbf6ea;border-top:4px solid #c39531}.imp .sc .mini.dk{background:#232220}
  .imp .sc .mini i{position:absolute;border-radius:3px;display:block}.imp .sc .mini .mt{position:absolute;left:6%;top:9%;right:14%;font:800 10.5px/1.15 Montserrat;color:#1a1917;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.imp .sc .mini.dk .mt{color:#fff}
  .imp .sc .mini .mk{position:absolute;left:6%;top:4%;font:800 6px Montserrat;letter-spacing:.2em;color:#9a7422;text-transform:uppercase}
  .imp .sc .n{position:absolute;left:16px;top:18px;z-index:2;background:#1a1917;color:#fff;font:800 11px Montserrat;border-radius:8px;padding:2px 7px;display:none}
  .imp .sc label.inc{position:absolute;right:14px;top:16px;z-index:2;background:#fff;border-radius:8px;padding:3px 6px;box-shadow:0 2px 6px rgba(0,0,0,.2);display:flex;cursor:pointer}
  .imp .sc input.tt{width:100%;box-sizing:border-box;margin-top:8px;border:1px solid transparent;border-radius:8px;padding:6px 8px;font:800 13.5px Montserrat;background:#faf6ee}.imp .sc input.tt:focus{border-color:#c39531;outline:0;background:#fff}
  .imp .chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px}.imp .chips span{font-size:11px;font-weight:700;background:#f3eee3;color:#6f6b63;border-radius:20px;padding:3px 8px}
  .imp .sc .note{font-size:11px;color:#9a7422;font-weight:700;margin-top:6px}
  .imp .opts{display:flex;flex-wrap:wrap;gap:10px 22px;margin:0 0 16px;font-size:14px;font-weight:600}.imp .opts label{display:flex;gap:8px;align-items:center;cursor:pointer}
  .imp .ft{display:flex;align-items:center;gap:10px;padding:16px 28px;border-top:1px solid #eee5d3;background:#fff}
  .imp .ft button{border:0;border-radius:12px;padding:12px 20px;font:800 14px Montserrat;cursor:pointer;background:#f3eee3;color:#1a1917}.imp .ft .go{background:#c39531;box-shadow:0 10px 20px -10px #9a7422}.imp .ft .go:disabled{opacity:.4;cursor:default}
  .imp .ft .sum{font-size:13px;color:#6f6b63;font-weight:600}
  .imp .prog{text-align:center;padding:46px 10px}.imp .prog .bar{height:12px;border-radius:12px;background:#eee5d3;overflow:hidden;max-width:560px;margin:18px auto 10px}
  .imp .prog .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c39531,#e8c97f,#c39531);background-size:200% 100%;animation:impBar 1.4s linear infinite;border-radius:12px;transition:width .4s}
  @keyframes impBar{to{background-position:-200% 0}}.imp .prog p{font-weight:700;color:#4c4a46;margin:0}.imp .prog .big{font-size:52px;margin-bottom:6px}.imp .prog.done .big{animation:impPop .5s cubic-bezier(.2,1.6,.4,1)}@keyframes impPop{from{transform:scale(.3)}to{transform:none}}
  .imp .err{background:#fdecec;color:#9e1f1f;border-radius:12px;padding:12px 14px;font-weight:700;font-size:14px;margin-top:14px}`;
  const FORMATO = `# Noviembre en cifras
## Indicadores
- **56** OTO registradas en Pallancata, Presa y Selene
- **28%** de OTO con desviación (15 de 53) (rojo)
- **38** de 40 supervisores cumplieron la cuota
> ! La cuota se cumple en cantidad, pero el valor preventivo es limitado.

---
# Desviaciones de mayor potencial
1. **Herramienta sin protección** — 21/11 · Tolva de finos · ESFAMIM — Amoladora sin hombre muerto.
2. **Trabajo en caliente** — 10/11 · Zarandas · ESFAMIM — Mantas ignífugas deterioradas.

---
# Hallazgos por área
Texto normal con **negrita**.
| Área | Hallazgos | Cerrados |
|---|---|---|
| Mina | 12 | 9 |
\`\`\`grafico barras
Mes, Pallancata, Selene
Oct, 12, 8
Nov, 15, 6
\`\`\``;
  const AYUDA = 'Entrégame el contenido para diapositivas en este formato Markdown (una lámina por cada #; ## es la sección). Cifras: lista con el número en **negrita** (agrega (rojo) o (verde) al final para el color). Tarjetas numeradas: lista 1. 2. 3. con **Título** — fecha · lugar · empresa — descripción. Aviso: línea que empiece con > !. Tablas con | |. Gráficos en un bloque ```grafico TIPO con datos separados por comas (tipos: barras, horizontales, apiladas, lineas, area, dona, pastel, medidor, radar, pareto, cascada, embudo, dispersion, burbujas, calor, arbol, meta, histograma).\n\nEjemplo:\n\n' + FORMATO;

  let W = null, state = null;
  const CHIP = { card: ['🔢', 'tarjeta', 'tarjetas'], chart: ['📊', 'gráfico', 'gráficos'], table: ['▦', 'tabla', 'tablas'], img: ['🖼', 'foto', 'fotos'], text: ['¶', 'texto', 'textos'], shape: ['⬟', 'forma', 'formas'] };
  function mini(S) { const col = { text: '#d8cfbd', card: '#fff', chart: '#c39531', table: '#1f3a63', img: '#8aa4c0', shape: '#e2be6a' }, k = 100 / 1920;
    return `<div class="mini ${S.dark ? 'dk' : ''}"><span class="mk">${esc(S.kick || kickOf(S))}</span><span class="mt">${esc(S.title || 'Sin título')}</span>${S.items.map(i => { const L = i.L || { x: 110, y: 300, w: 600 }, h = L.h || (i.t === 'table' ? 60 + 52 * (i.rows || 3) : Math.min(300, 60 + (i.len || 60) * .6));
      return `<i style="left:${L.x * k}%;top:${L.y * k * 16 / 9}%;width:${L.w * k}%;height:${h * k * 16 / 9}%;background:${col[i.t] || '#ddd'};${i.t === 'card' ? `box-shadow:0 1px 3px rgba(0,0,0,.25);border-top:2px solid ${{ red: '#d23c3c', green: '#1f9d5c', orange: '#e07b39', blue: '#2f6db5' }[i.tone] || '#c39531'}` : ''}"></i>`; }).join('')}</div>`; }
  function chips(S) { const c = {}; S.items.forEach(i => { c[i.t] = (c[i.t] || 0) + 1; }); return Object.entries(c).map(([t, n]) => { const x = CHIP[t] || ['•', t, t]; return `<span>${x[0]} ${n} ${n > 1 ? x[2] : x[1]}</span>`; }).join(''); }
  function steps(n) { return `<div class="steps">${['Elegir', 'Revisar', 'Crear'].map((t, i) => `<span class="${i + 1 === n ? 'on' : i + 1 < n ? 'ok' : ''}"><b>${i + 1 < n ? '✓' : i + 1}</b>${t}</span>`).join('')}</div>`; }
  function shell(n, body, foot) { W.innerHTML = `<div class="ib"><div class="ih"><div style="font-size:30px">📥</div><div><h3>Traer contenido al formato de la plantilla</h3><p>Encabezado, letras, colores y animaciones de esta presentación · la portada de siempre no se toca</p></div><button class="ix" title="Cerrar">✕</button></div>${steps(n)}<div class="bd">${body}</div>${foot ? `<div class="ft">${foot}</div>` : ''}</div>`; $('.ix', W).onclick = close; }
  const close = () => { if (W && !W._busy) { W.remove(); W = null; } };
  function progress(t, p, done) { if (!W) return; let pr = $('.prog', W); if (!pr) { shell(3, '<div class="prog"><div class="big">⏳</div><p></p><div class="bar"><i></i></div><small style="color:#8d8a83;font-weight:600">No cierre esta ventana</small></div>'); pr = $('.prog', W); }
    $('p', pr).textContent = t; $('.bar i', pr).style.width = Math.round((p || 0) * 100) + '%'; if (done) { pr.classList.add('done'); $('.big', pr).textContent = '✅'; } }
  function stepPick(err) {
    const tab = state.tab || 'ppt';
    shell(1, `<div class="tabs"><button data-tab="ppt" class="${tab === 'ppt' ? 'on' : ''}">📄 Desde un PPT (.pptx)</button><button data-tab="md" class="${tab === 'md' ? 'on' : ''}">✦ Desde Claude (texto)</button></div>
      <div data-pane="ppt" ${tab === 'ppt' ? '' : 'hidden'}><label class="drop"><div class="ic">PPT</div><b>Arrastre aquí su presentación</b><small>o haga clic para elegirla · solo .pptx · se lee en este equipo, no se sube a ningún servidor</small><span class="btn">Elegir archivo</span><input type="file" accept=".pptx" hidden></label>
        <div class="tips"><div><b>🔢 Cifras y tarjetas</b>Los números grandes y los recuadros pasan a tarjetas con el estilo de la plantilla.</div><div><b>📊 Gráficos y tablas</b>Quedan editables: datos, colores y 25 tipos de gráfico.</div><div><b>🎬 Animaciones</b>Todo entra animado al presentar; la portada y el cierre son los de siempre.</div></div></div>
      <div data-pane="md" ${tab === 'md' ? '' : 'hidden'}><textarea class="md" spellcheck="false" placeholder="Pegue aquí lo que le dio Claude…">${esc(state.md || '')}</textarea>
        <details><summary>¿Qué le pido a Claude? (copie estas indicaciones en su chat)</summary><pre>${esc(AYUDA)}</pre><button type="button" class="cp" style="border:0;background:#1a1917;color:#fff;border-radius:10px;padding:8px 14px;font:700 13px Montserrat;cursor:pointer">Copiar indicaciones</button></details></div>
      ${err ? `<div class="err">⚠ ${esc(err)}</div>` : ''}`, tab === 'md' ? '<span class="sum">Use # para cada lámina</span><span style="flex:1"></span><button class="go" data-next>Revisar →</button>' : '');
    $$('[data-tab]', W).forEach(b => b.onclick = () => { const ta = $('.md', W); if (ta) state.md = ta.value; state.tab = b.dataset.tab; stepPick(); });
    const inp = $('input[type=file]', W), drop = $('.drop', W);
    if (inp && drop) { inp.onchange = () => inp.files[0] && readFile(inp.files[0]); ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); drop.classList.add('over'); })); drop.addEventListener('dragleave', () => drop.classList.remove('over')); drop.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) readFile(f); }); }
    const nx = $('[data-next]', W); if (nx) nx.onclick = () => { const md = $('.md', W).value; state.md = md; if (!md.trim()) return stepPick('Pegue primero el contenido'); const sl = readMd(md); if (!sl.length) return stepPick('No se encontraron láminas: use # al inicio de cada título'); state.slides = sl; state.src = 'el texto de Claude'; stepReview(); };
    const cp = $('.cp', W); if (cp) cp.onclick = () => navigator.clipboard && navigator.clipboard.writeText(AYUDA).then(() => { cp.textContent = '✓ Copiado'; }, () => { });
  }
  async function readFile(f) { W._busy = true; try { const sl = await readPptx(f, (t, p) => progress(t, p)); W._busy = false; if (!sl.length) return stepPick('El PPT no tiene láminas'); state.slides = sl; state.src = f.name; stepReview(); } catch (e) { W._busy = false; console.error(e); stepPick(e.message || String(e)); } }
  function stepReview() {
    const S = state.slides, cover = S[0] && S[0].cover;
    S.forEach((s, i) => { if (s.inc == null) s.inc = !(i === 0 && cover); });
    shell(2, `<div class="opts"><label><input type="checkbox" class="ia" ${state.ia ? 'checked' : ''}> ✨ Ordenar títulos y textos con IA <small style="color:#8d8a83">(opcional · solo se envía el texto)</small></label></div>
      <div class="grid">${S.map((s, i) => `<div class="sc ${s.inc ? '' : 'off'}" data-i="${i}"><label class="inc" title="Incluir esta lámina"><input type="checkbox" ${s.inc ? 'checked' : ''}></label>${mini(s)}<input class="tt" value="${esc(s.title)}" placeholder="Título de la lámina"><div class="chips">${chips(s) || '<span>solo título</span>'}</div>${i === 0 && cover ? '<div class="note">Portada del PPT: se usa la portada de la plantilla (nombre y fecha de siempre). Márquela si la quiere como lámina.</div>' : ''}</div>`).join('')}</div>`,
      '<button data-back>← Volver</button><span class="sum"></span><span style="flex:1"></span><button class="go"></button>');
    const draw = () => { const n = S.filter(s => s.inc).length, g = $('.go', W); g.disabled = !n; g.textContent = `Crear ${n} lámina${n === 1 ? '' : 's'} →`; $('.sum', W).textContent = `${S.length} láminas en ${state.src.startsWith('el ') ? state.src : '«' + state.src + '»'}`; };
    $$('.sc', W).forEach(c => { const s = S[+c.dataset.i]; $('.inc input', c).onchange = e => { s.inc = e.target.checked; c.classList.toggle('off', !s.inc); draw(); }; $('.tt', c).oninput = e => { s.title = e.target.value; const mt = $('.mt', c); if (mt) mt.textContent = s.title; }; });
    $('.ia', W).onchange = e => { state.ia = e.target.checked; };
    $('[data-back]', W).onclick = () => stepPick(); $('.go', W).onclick = create; draw();
  }
  async function create() {
    const S = state.slides.filter(s => s.inc); if (!S.length) return; W._busy = true;
    try { if (state.ia) await withIA(S, (t, p) => progress(t, p));
      const opt = Object.assign({}, state.opt), c0 = state.slides[0];
      if (opt.placeholder && c0 && c0.cover && c0.title) opt.portadaTitulo = c0.title; // solo si la portada de la plantilla aún dice «Título de la presentación»
      const r = await build(S, opt, (t, p) => progress(t, p)); finish(r, (t, p, d) => progress(t, p, d));
    } catch (e) { W._busy = false; console.error(e); stepPick('No se pudo crear: ' + (e.message || e)); }
  }
  function open(opt) {
    if (!document.getElementById('imp-css')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'imp-css', textContent: CSS }));
    if (W) W.remove(); W = document.createElement('div'); W.className = 'imp'; W.setAttribute('data-noedit', ''); document.body.appendChild(W);
    W.addEventListener('pointerdown', e => { if (e.target === W) close(); }); W.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); W.addEventListener('paste', e => e.stopPropagation(), true);
    const h1 = document.querySelector('.slide[id$="portada"] h1'); opt = Object.assign({}, opt || {}, { placeholder: !!(h1 && /t[ií]tulo de la presentaci[oó]n/i.test(h1.textContent)) });
    state = { opt, tab: 'ppt' }; stepPick();
  }
  D.importar = { open, parseMd, readMd, readSlide, cleanHtml, readPptx, build };
})();
