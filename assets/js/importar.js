/* ==========================================================
   Importar al formato de la presentación (se carga solo cuando se usa)
   Paso 1 · Elegir: un PPT (.pptx, se lee en este equipo) o el texto que dio Claude (Markdown).
   Paso 2 · Revisar: vista previa de cada lámina (elegir cuáles, corregir títulos, IA opcional).
   Paso 3 · Crear: láminas con el encabezado, letras, colores y animaciones de la plantilla.
   Conversión fiel: título, textos, tablas, fotos (con su recorte), gráficos (con sus colores) y formas quedan donde
   estaban en el PPT; cada texto se mide en la página y se achica hasta entrar, así nada sale cortado.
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
  const loadScript = src => new Promise((ok, ko) => { if ([...document.scripts].some(s => s.src.includes(src.split('?')[0]))) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('No se pudo cargar el lector de PPT (revise la conexión e intente otra vez)')); document.head.appendChild(s); });
  const plain = html => { const d = document.createElement('div'); d.innerHTML = String(html || '').replace(/<\/(p|li|div)>|<br\s*\/?>/gi, ' $&'); return d.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); };
  const imgLoad = src => new Promise(ok => { if (!src) return ok(null); const im = new Image(); im.onload = () => ok(im.naturalWidth && im.naturalHeight ? im : null); im.onerror = () => ok(null); im.src = src; });
  // foto lista para guardar: WebP liviano (si pesa mucho se achica otra vez, nunca se pierde); los GIF animados quedan tal cual
  async function shrink(src, im) {
    if (/^data:image\/gif/.test(src) && src.length < 2000000) return src;
    if (/^data:image\/svg/.test(src) && src.length < 900000) return src;
    im = im || await imgLoad(src); if (!im) return '';
    for (const [max, q] of [[1800, .84], [1500, .78], [1200, .72], [900, .65]]) {
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
      let u = c.toDataURL('image/webp', q); if (!/^data:image\/webp/.test(u)) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', q); }
      if (u.length < 1500000) return u; }
    return ''; }
  const maxPt = html => { let m = 0; (html || '').replace(/font-size:\s*([\d.]+)pt/g, (_, v) => { m = Math.max(m, +v); }); return m; };
  const rgb = c => { c = String(c || '').trim(); let m = c.match(/^#?([0-9a-f]{6})(?:[0-9a-f]{2})?$/i); if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; } m = c.match(/rgba?\((\d+)\D+(\d+)\D+(\d+)/i); return m ? [+m[1], +m[2], +m[3]] : null; };
  const hex = c => { const v = rgb(c); return v ? '#' + v.map(n => n.toString(16).padStart(2, '0')).join('') : null; };
  const lum = c => { const v = rgb(c); return v ? (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255 : 1; };
  const sat = c => { const v = rgb(c); return v ? Math.max(...v) - Math.min(...v) : 0; };
  const toneOf = c => { const v = rgb(c); if (!v) return 'ink'; const [r, g, b] = v; if (r > 150 && g < 140 && b < 120 && r - g > 60) return g > 95 && r > 200 ? 'orange' : 'red'; if (g > r + 25 && g > b) return 'green'; if (b > r + 25 && b > g) return 'blue'; if (r > 160 && g > 110 && b < 90 && r - b > 90) return 'gold'; return 'ink'; };
  const colorIn = html => { const m = String(html || '').match(/(?:^|[;"'\s])color:\s*(#[0-9a-f]{6}|rgba?\([^)]*\))/i); return m ? m[1] : null; };
  const NUM = /^[-+]?(\d{1,3}([.,]\d{3})+|\d+)([.,]\d+)?\s*(%|‰|pts?|h|d)?$|^\d+\s*\/\s*\d+$|^[-+]?\d+([.,]\d+)?\s*[kKmM]$/;
  const VIN = /^\s*[•▪●○◦■□➢➤✓✔\-–]\s+/;
  // texto del PPT → HTML sencillo: letra de la plantilla; quedan negritas, cursivas, subrayado, viñetas (con niveles), saltos y los colores de énfasis
  // keep = conservar todos los colores (texto sobre una figura o sobre una foto)
  function cleanHtml(html, keep) {
    const src = document.createElement('div'); src.innerHTML = html || '';
    const inl = n => { if (n.nodeType === 3) return esc(n.textContent.replace(/\u00a0/g, ' ')); if (n.nodeType !== 1) return ''; if (n.tagName === 'BR') return '<br>'; if (/^(UL|OL)$/.test(n.tagName)) return ''; const st = n.getAttribute('style') || ''; let s = [...n.childNodes].map(inl).join(''); if (!s.trim()) return s;
      if (n.tagName === 'SPAN') { const cm = st.match(/(?:^|;)\s*color:\s*(#[0-9a-f]{6}|rgba?\([^)]*\))/i), c = cm && hex(cm[1]); if (c && (keep ? true : sat(c) > 60 && lum(c) < .72)) s = `<span style="color:${c}">${s}</span>`; }
      if (/^(B|STRONG)$/.test(n.tagName) || /font-weight:\s*(bold|[6-9]00)/.test(st)) s = '<b>' + s + '</b>'; if (/^(I|EM)$/.test(n.tagName) || /font-style:\s*italic/.test(st)) s = '<i>' + s + '</i>'; if (n.tagName === 'U' || /text-decoration[^;]*underline/.test(st)) s = '<u>' + s + '</u>'; return s; };
    const lista = l => `<${l.tagName.toLowerCase()}>` + [...l.children].map(li => { if (/^(UL|OL)$/.test(li.tagName)) return lista(li); const t = inl(li).trim(), sub = [...li.querySelectorAll(':scope > ul, :scope > ol')].map(lista).join(''); return t || sub ? '<li>' + t + sub + '</li>' : ''; }).join('') + `</${l.tagName.toLowerCase()}>`;
    const out = [], blocks = [...src.children].some(x => /^(P|DIV|UL|OL|H\d)$/.test(x.tagName)) ? [...src.children] : [src]; let list = null; const flush = () => { if (list) { out.push('<ul>' + list.join('') + '</ul>'); list = null; } };
    blocks.forEach(b => { if (/^(UL|OL)$/.test(b.tagName)) { flush(); const h = lista(b); if (plain(h)) out.push(h); return; }
      const t = inl(b).replace(/(<br>\s*)+$/, '').trim(); if (!plain(t)) return;
      if (VIN.test(plain(t) + ' ')) (list = list || []).push('<li>' + t.replace(/^((?:<[^>]+>)*)\s*[•▪●○◦■□➢➤✓✔\-–]\s*/, '$1') + '</li>'); else { flush(); out.push('<div>' + t + '</div>'); } });
    flush(); return out.join('');
  }
  const alignOf = html => { const c = {}; String(html || '').replace(/text-align:\s*(left|center|right|justify)/g, (_, a) => { c[a] = (c[a] || 0) + 1; }); const m = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return m ? m[0] : 'left'; };
  // párrafos de un texto del PPT con su color y tamaño (para reconocer cifras y títulos)
  const paras = (html, keep) => { const d = document.createElement('div'); d.innerHTML = html || ''; const ps = [...d.querySelectorAll('p')].filter(p => !p.querySelector('p')); return (ps.length ? ps : [d]).map(p => ({ t: plain(p.innerHTML), html: cleanHtml(p.outerHTML, keep).replace(/^<div>|<\/div>$/g, ''), color: colorIn(p.innerHTML), pt: maxPt(p.outerHTML), bold: /font-weight:\s*(bold|[6-9]00)|<b>|<strong>/i.test(p.innerHTML) })).filter(x => x.t); };

  /* ================= archivo .pptx por dentro: láminas ocultas y títulos / formato % de los gráficos ================= */
  async function unzip(buf, want) {
    const v = new DataView(buf), u = new Uint8Array(buf), out = {}; let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return out;
    let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), td = new TextDecoder();
    for (let i = 0; i < n && v.getUint32(p, true) === 0x02014b50; i++) { const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true), name = td.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      if (!want.test(name)) continue; const s = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = u.subarray(s, s + cs);
      out[name] = td.decode(m === 0 ? raw : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
    return out; }
  async function extras(buf) {
    const r = { ocultas: [], charts: [] };
    try { const f = await unzip(buf, /^ppt\/(presentation\.xml|_rels\/presentation\.xml\.rels|slides\/slide\d+\.xml|charts\/chart[^/]*\.xml)$/), dom = x => new DOMParser().parseFromString(x, 'text/xml'), all = (d, t) => [...d.getElementsByTagName(t)];
      const rel = {}; all(dom(f['ppt/_rels/presentation.xml.rels'] || '<a/>'), 'Relationship').forEach(x => { rel[x.getAttribute('Id')] = 'ppt/' + x.getAttribute('Target').replace(/^\/?(ppt\/)?/, ''); });
      all(dom(f['ppt/presentation.xml'] || '<a/>'), 'p:sldId').forEach((x, i) => { const s = f[rel[x.getAttribute('r:id')]]; if (s && /<p:sld\b[^>]*\bshow="(0|false)"/.test(s)) r.ocultas.push(i); });
      Object.entries(f).filter(([k]) => /charts\//.test(k)).forEach(([, x]) => { const d = dom(x), t = all(d, 'c:title').find(q => q.parentNode.nodeName === 'c:chart'), val = all(d, 'c:val')[0] || all(d, 'c:yVal')[0]; if (!val) return;
        r.charts.push({ sig: all(val, 'c:v').slice(0, 12).map(q => +(+q.textContent).toFixed(4)).join('|'), title: t ? all(t, 'a:t').map(q => q.textContent).join('').trim() : '', pct: /%/.test(all(d, 'c:formatCode').map(q => q.textContent).join(' ') + all(d, 'c:numFmt').map(q => q.getAttribute('formatCode')).join(' ')) }); });
    } catch (e) { console.warn('PPT: datos extra', e); } return r; }

  /* ================= gráficos y tablas del PPT ================= */
  function chartOf(el, ex) {
    const t = el.chartType, g = el.grouping || '', bar = el.barDir === 'bar';
    if (t === 'scatterChart' || t === 'bubbleChart') { const s0 = (el.data || [])[0] || { values: [] }; return { kind: t === 'bubbleChart' ? 'bubble' : 'scatter', def: { labels: s0.values.map((_, i) => 'P' + (i + 1)), series: [{ name: 'X', values: s0.values.map(p => p.x) }, { name: s0.key || 'Y', values: s0.values.map(p => p.y) }].concat(t === 'bubbleChart' ? [{ name: 'Tamaño', values: s0.values.map(p => p.size) }] : []) } }; }
    let data = el.data, kind, cols = el.colors || [];
    if (t === 'comboChart') { data = (el.groups || []).flatMap(gr => gr.data || []); if (!cols.length) cols = (el.groups || []).flatMap(gr => gr.colors || []); kind = 'combo'; }
    else kind = /bar/i.test(t) ? (/percentStacked/.test(g) ? 'stack100' : /stacked/.test(g) ? (bar ? 'hstack' : 'stack') : (bar ? 'hbar' : 'bar')) : /line/i.test(t) ? 'line' : /area/i.test(t) ? (/stacked/i.test(g) ? 'stackarea' : 'area') : /pie/i.test(t) ? 'pie' : t === 'doughnutChart' ? 'donut' : t === 'radarChart' ? 'radar' : 'bar';
    data = data || []; const s0 = data[0] || { values: [] }, labels = s0.values.map((v, i) => String((s0.xlabels && s0.xlabels[i]) || (v.x !== String(i) && v.x) || 'Dato ' + (i + 1)));
    const vals = data.map(s => (s.values || []).map(v => v.y == null || v.y === '' || isNaN(+v.y) ? null : +v.y)), sig = (vals[0] || []).filter(v => v != null).slice(0, 12).map(v => +v.toFixed(4)).join('|'), x = ((ex && ex.charts) || []).find(c => c.sig === sig);
    const flat = vals.flat().filter(v => v != null), uno = flat.length && flat.every(v => Math.abs(v) <= 1.5), pct = uno && ((x && x.pct) || (/pie|donut/.test(kind) && Math.abs(flat.reduce((a, b) => a + b, 0) - 1) < .02));
    const def = { labels, series: data.map((s, j) => ({ name: s.key || 'Serie ' + (j + 1), values: pct ? vals[j].map(v => v == null ? null : Math.round(v * 1000) / 10) : vals[j] })) }; if (pct) def.pct = true;
    // los colores del PPT se mantienen (rojo = alto, verde = cerrado…); si el PPT usa los de Office, se ponen los de la plantilla y los de riesgo por nombre
    const porNombre = /pie|donut|polar/.test(kind), nombres = porNombre ? labels : def.series.map(s => s.name), c = nombres.map((_, i) => hex(cols[i])), pal = ['#c39531', '#1f5fa8', '#1f9d5c', '#e07b39', '#7f95c3', '#6b46c1', '#1a1917', '#d23c3c'];
    const riesgo = n => /\bbajos?\b|cerrad|segur|cumpl|conforme|ejecutad/i.test(n) && !/insegur|incumpl|no /i.test(n) ? '#1f9d5c' : /\bmedios?\b|proceso|pendiente/i.test(n) ? '#f6c343' : /\baltos?\b|abiert|desv|cr[ií]tic|vencid|insegur|incumpl/i.test(n) ? '#e11d1d' : null;
    if (c.length && c.every(Boolean) && (c.length === 1 || new Set(c).size > 1)) def.colors = c; else { const rs = nombres.map(riesgo); def.colors = rs.length > 1 && rs.every(Boolean) && new Set(rs).size === rs.length ? rs : nombres.map((_, i) => pal[i % pal.length]); }
    return { kind, def, titulo: (x && x.title) || '' };
  }
  const tableHtml = (rows, colW) => { const W = Math.max(1, ...rows.map(r => r.length)), suma = (colW || []).reduce((a, b) => a + b, 0), tot = colW && colW.length > 1 && Math.max(...colW) / Math.min(...colW) < 1.05 ? 0 : suma; /* columnas todas iguales: el navegador reparte según el texto */ const real = r => r.filter(x => !x.hMerge && !x.vMerge);
    const txt = x => x.text ? (x.raw ? x.text : cleanHtml(x.text, !!x.fillColor && lum(x.fillColor) < .6).replace(/^<div>|<\/div>$/g, '').replace(/<\/div><div>/g, '<br>')) || '&nbsp;' : '&nbsp;';
    // si la primera fila es un solo título unido, la segunda también es encabezado
    const doble = rows.length > 2 && rows[0] && real(rows[0]).length === 1 && W > 1, nH = doble ? 2 : 1; let anchos = !!tot;
    const c = (tag, x, i, r) => { const st = []; if (anchos && !doble && r === 0 && colW[i] && !(x.colSpan > 1)) st.push(`width:${(colW[i] / tot * 100).toFixed(1)}%`); if (anchos && doble && r === 1 && colW[i] && !(x.colSpan > 1)) st.push(`width:${(colW[i] / tot * 100).toFixed(1)}%`);
      const f = tag === 'td' && x.fillColor && hex(x.fillColor); if (f && lum(f) < .97) st.push(`background:${f}`, `color:${lum(f) < .55 ? '#ffffff' : '#111111'}`); const largo = tag === 'td' && plain(x.text).length > 26;
      return `<${tag}${largo ? ' class="l"' : ''}${st.length ? ` style="${st.join(';')}"` : ''}${x.colSpan > 1 ? ` colspan="${x.colSpan}"` : ''}${x.rowSpan > 1 ? ` rowspan="${x.rowSpan}"` : ''}>${txt(x)}</${tag}>`; };
    const fila = (r, tag, n) => { let i = -1; return `<tr>${r.map(x => { i++; return x.hMerge || x.vMerge ? '' : c(tag, x, i, n); }).join('')}</tr>`; };
    const head = rows.slice(0, nH), rest = rows.slice(nH);
    return `<thead>${head.map((r, n) => fila(r, 'th', n)).join('') || '<tr><th>&nbsp;</th></tr>'}</thead><tbody>${rest.map((r, n) => fila(r, 'td', n + nH)).join('') || `<tr>${'<td>&nbsp;</td>'.repeat(W)}</tr>`}</tbody>`; };

  /* ================= tarjetas: cifras, tarjetas numeradas y avisos ================= */
  function cardFrom(ps, badge) {
    if (!ps.length && !badge) return null; const p0 = ps[0];
    if (!badge && p0 && NUM.test(p0.t) && p0.t.length <= 9 && ps.length <= 4) return { v: 'stat', num: esc(p0.t), html: ps.slice(1).map(p => p.html).join('<br>') || '&nbsp;', tone: toneOf(p0.color) };
    // la cifra puede venir debajo de su nombre
    const pn = ps[ps.length - 1]; if (!badge && ps.length === 2 && NUM.test(pn.t) && pn.t.length <= 9 && pn.pt >= p0.pt * 1.3) return { v: 'stat', num: esc(pn.t), html: p0.html, tone: toneOf(pn.color) };
    if (badge || (p0 && /^\d{1,2}$/.test(p0.t) && ps.length >= 2)) { const rest = badge ? ps : ps.slice(1), num = badge ? badge.t : p0.t, title = rest[0], meta = rest.slice(1).find(p => /·|\|/.test(p.t) && p.t.length < 90 && (!title || !title.pt || p.pt <= title.pt)), tn = toneOf(badge ? badge.fill : p0.color);
      return { v: 'num', num: esc(num), title: title ? title.html : '', meta: meta ? meta.html : '', html: rest.slice(1).filter(p => p !== meta).map(p => p.html).join('<br>') || '&nbsp;', tone: tn === 'ink' ? 'gold' : tn }; }
    const title = ps.length > 1 && ps[0].t.length <= 70 && (ps[0].bold || ps[0].pt > (ps[1].pt || 0) || (ps[0].t.length < 32 && ps[1].t.length > ps[0].t.length)) ? ps[0] : null;
    return { v: 'plain', title: title ? title.html : undefined, html: ps.filter(p => p !== title).map(p => p.html).join('<br>'), tone: 'gold' };
  }
  // subtítulos cortos dentro de un texto largo («¿Qué pasó?», «Causas inmediatas»): en negrita dorada
  const conSubtitulos = html => { const d = document.createElement('div'); d.innerHTML = html; const ks = [...d.children]; ks.forEach((k, i) => { const t = k.textContent.trim(), nx = ks[i + 1]; if (k.tagName === 'DIV' && nx && t.length <= 48 && !/[.;,]$/.test(t) && (nx.tagName !== 'DIV' || nx.textContent.trim().length > 60)) k.innerHTML = `<b><span style="color:#9a7422">${esc(t)}</span></b>`; }); return d.innerHTML; };
  // forma de PowerPoint → forma del editor (se puede cambiar de color, tamaño y forma después); [forma, giro]
  const SHAPE_OF = { rect: 'rect', roundRect: 'redondo', snipRoundRect: 'redondo', round1Rect: 'redondo', round2SameRect: 'redondo', round2DiagRect: 'redondo', snip1Rect: 'rect', snip2SameRect: 'rect', snip2DiagRect: 'rect', ellipse: 'circulo', donut: 'circulo', triangle: 'triangulo', rtTriangle: 'triangulo', flowChartMerge: ['triangulo', 180], diamond: 'rombo', hexagon: 'hexagono', octagon: 'hexagono', heptagon: 'hexagono', star5: 'estrella5', star4: 'estrella5', star6: 'estrella5', star7: 'estrella5', star8: 'estrella5', irregularSeal1: 'estrella', irregularSeal2: 'estrella', rightArrow: 'flecha', notchedRightArrow: 'flecha', stripedRightArrow: 'flecha', leftArrow: 'flechai', upArrow: 'flechaa', downArrow: ['flechaa', 180], chevron: 'cheuron', homePlate: 'etiqueta', pentagon: 'hexagono', plus: 'cruz', mathPlus: 'cruz', line: 'linea', straightConnector1: 'linea', bentConnector2: 'linea', bentConnector3: 'linea', bentConnector4: 'linea', bentConnector5: 'linea', curvedConnector2: 'linea', curvedConnector3: 'linea', curvedConnector4: 'linea', curvedConnector5: 'linea', wedgeRectCallout: 'globo', wedgeRoundRectCallout: 'globo', wedgeEllipseCallout: 'ovalo', cloudCallout: 'nube', cloud: 'nube', plaque: 'redondo', flowChartProcess: 'rect', flowChartAlternateProcess: 'redondo', flowChartTerminator: 'redondo', flowChartDecision: 'rombo', flowChartPreparation: 'hexagono', flowChartConnector: 'circulo', flowChartOffpageConnector: 'escudo' };
  const shapeOf = e => { const t = e.shapType || '', m = SHAPE_OF[t]; return Array.isArray(m) ? m : [m || (/arrow/i.test(t) ? 'flecha' : /star/i.test(t) ? 'estrella5' : /connector|line/i.test(t) ? 'linea' : /round|flowChart/i.test(t) ? 'redondo' : 'rect'), 0]; };
  const CAJA = /^(rect|redondo)$/;
  function flatten(els, dx = 0, dy = 0, out = []) { (els || []).forEach(e => { if (e.type === 'group' || (e.type === 'diagram' && (e.elements || []).length)) flatten(e.elements, dx + e.left, dy + e.top, out); else out.push(Object.assign({}, e, { left: e.left + dx, top: e.top + dy, _i: out.length })); }); return out; }
  const inside = (e, p, tol = 4) => { const cx = e.left + e.width / 2, cy = e.top + e.height / 2; return cx > p.left - tol && cx < p.left + p.width + tol && cy > p.top - tol && cy < p.top + p.height + tol; };

  /* ================= una lámina del PPT → elementos de la plantilla ================= */
  function readSlide(s, size, ex) {
    const W = size.width, H = size.height, k = 1920 / W, A = W * H, els = flatten(s.elements).sort((a, b) => (a.order || 0) - (b.order || 0) || a._i - b._i), avisos = [];
    const fillOf = e => { const f = e.fill; if (!f || !f.value) return null; if (f.type === 'color') return /transparent/i.test(f.value) || /^#[0-9a-f]{6}0[0-9a-f]$/i.test(f.value) ? null : hex(f.value); if (f.type === 'gradient') { const cs = (f.value.colors || []).map(c => rgb(c.color)).filter(Boolean); if (!cs.length) return null; return '#' + [0, 1, 2].map(i => Math.round(cs.reduce((t, c) => t + c[i], 0) / cs.length).toString(16).padStart(2, '0')).join(''); } return null; };
    const hasTxt = e => (e.type === 'text' || e.type === 'shape') && plain(e.content), area = e => e.width * e.height;
    const bcOf = e => e.borderWidth > 0 && e.borderColor && !/^#?(4f81bd|427abc)$/i.test(e.borderColor) ? hex(e.borderColor) : null;
    const isBadge = e => e.type === 'shape' && /ellipse|oval|circle/i.test(e.shapType || '') && e.width < W * .13 && e.height < H * .2 && /^(\d{1,2}|[!¡⚠iI?✓✔✗✘xX]|)$/.test(plain(e.content));
    const isBand = e => (e.type === 'shape' || e.type === 'text') && fillOf(e) && e.width > W * .55 && e.height < H * .26 && e.top < H * .12;
    const isPanel = e => (e.type === 'shape' || e.type === 'text') && !isBadge(e) && !isBand(e) && CAJA.test(shapeOf(e)[0]) && (fillOf(e) || bcOf(e)) && area(e) > A * .006 && area(e) < A * .55 && e.height > H * .05 && e.width > W * .06;
    const full = els.filter(e => (e.type === 'image' && area(e) > A * .8) || (e.type === 'shape' && !hasTxt(e) && fillOf(e) && area(e) > A * .8));
    const foto = full.filter(e => e.type === 'image').pop() || (s.fill && s.fill.type === 'image' && s.fill.value && (s.fill.value.base64 || s.fill.value.picBase64) && els.filter(e => e.type !== 'text').length === 0 ? { type: 'image', base64: s.fill.value.base64 || s.fill.value.picBase64, left: 0, top: 0, width: W, height: H } : null);
    const txt = els.filter(hasTxt), panels = els.filter(isPanel), enPanel = e => panels.some(p => p !== e && area(p) > area(e) * .8 && inside(e, p));
    /* título: el marcador de título; si no hay, el texto más grande de arriba que no sea una cifra ni esté dentro de un recuadro */
    let title = txt.find(e => /^(title|t[ií]tulo|centered title|ctrtitle)/i.test(e.name || '') && !/sub/i.test(e.name || '') && plain(e.content).length <= 160);
    // el texto que está sobre la franja de arriba (o la franja misma) es el título, aunque haya otro más grande debajo
    if (!title) { const fr = els.filter(isBand); title = fr.length ? txt.filter(e => fr.some(b => e === b || inside(e, b, 0)) && plain(e.content).length > 2 && !NUM.test(plain(e.content))).sort((a, b) => maxPt(b.content) - maxPt(a.content))[0] : null; }
    if (!title) title = txt.filter(e => e.top + e.height / 2 < H * .27 && !isPanel(e) && !isBadge(e) && !enPanel(e) && !NUM.test(plain(e.content)) && plain(e.content).length > 2 && e.width > W * .14 && paras(e.content)[0].t.length <= 140)
      .sort((a, b) => maxPt(b.content) - maxPt(a.content) || a.top - b.top)[0];
    if (title && !/title|t[ií]tulo/i.test(title.name || '')) { const enFr = els.some(b => isBand(b) && (b === title || inside(title, b, 0))), mio = enFr ? 999 : maxPt(title.content), otros = txt.filter(e => e !== title && e.top > title.top + title.height * .5 && !NUM.test(plain(e.content)) && !enPanel(e) && !isPanel(e)); if (title.top > H * .16 && otros.some(e => maxPt(e.content) >= mio)) title = null; }
    let tt = title ? paras(title.content) : [], resto = []; if (tt.length > 1 && (plain(title.content).length > 90 || tt[0].pt > (tt[1].pt || 0) * 1.25)) { resto = tt.slice(1); tt = tt.slice(0, 1); }
    // sin título: la primera línea corta del texto de arriba pasa a ser el título
    let prestado = ''; if (!title && !foto) { const e = txt.filter(x => !isPanel(x) && !isBadge(x) && !enPanel(x) && x.type === 'text').sort((a, b) => a.top - b.top)[0], ps = e ? paras(e.content) : []; if (e && ps.length > 2 && e.top < H * .3 && ps[0].t.length <= 70 && !NUM.test(ps[0].t)) { const d = document.createElement('div'); d.innerHTML = e.content; const p = [...d.querySelectorAll('p')].find(q => plain(q.innerHTML)); if (p && !p.closest('li')) { prestado = ps[0].t; p.remove(); e.content = d.innerHTML; } } }
    const sub = txt.find(e => e !== title && /subtitle|subt[ií]tulo/i.test(e.name || '')), titulo = prestado || tt.map(p => p.t).join(' ');
    const used = new Set(title ? [title] : []), items = [], box = e => ({ x: e.left * k, y: e.top * k, w: e.width * k, h: e.height * k });
    const pxOf = e => { const p = maxPt(e.content); return p ? p * k : 32; };
    // adornos que la plantilla ya trae: franja del título, barras y líneas de los bordes, logo de la esquina, número de lámina y pie
    els.forEach(e => { if (used.has(e)) return; const borde = e.top < H * .16 || e.top + e.height > H * .9, t = hasTxt(e) ? plain(e.content) : '';
      if (e.type === 'shape' && !t && ((title && inside(title, e, 0) && e.height < H * .3) || (borde && e.width > W * .5 && e.height < H * .2) || (title && e.height < H * .03 && e.width > W * .1 && Math.abs(e.top - (title.top + title.height)) < H * .05) || (e.width < W * .06 && e.height > H * .7))) used.add(e);
      else if (e.type === 'image' && e.width < W * .17 && e.height < H * .16 && ((e.top < H * .12 && (e.left > W * .74 || e.left + e.width < W * .2)) || (e.top + e.height > H * .92 && (e.left > W * .74 || e.left + e.width < W * .2)))) used.add(e);
      else if (t && e.top > H * .9 && (/^(‹#›|<#>|\d{1,3}|p[aá]g\w*\.?\s*\d+)$/i.test(t) || /slide number|n[uú]mero de diapositiva|footer|pie de p|date placeholder|marcador de fecha/i.test(e.name || ''))) used.add(e); });
    const base = { title: titulo, subtitle: sub ? plain(sub.content) : '', items, avisos };
    /* lámina hecha sobre una foto o imagen completa: se respeta tal cual, a pantalla completa, con sus textos encima */
    if (foto && !(els.some(e => ['table', 'chart'].includes(e.type)))) { base.raw = true; used.clear(); full.forEach(e => used.add(e)); items.push({ t: 'img', full: true, src: foto.base64, crop: foto.rect, box: { x: 0, y: 0, w: 1920, h: H * k } });
      if (title) { used.add(title); items.push({ t: 'text', box: box(title), html: cleanHtml(title.content, true), fs: pxOf(title), al: alignOf(title.content), bold: true, raw: true }); } resto = [];
      els.forEach(e => { if (used.has(e) || !hasTxt(e) || (e.type === 'shape' && (fillOf(e) || bcOf(e)))) return; used.add(e); items.push({ t: 'text', box: box(e), html: cleanHtml(e.content, true), fs: pxOf(e), al: alignOf(e.content), raw: true }); }); }
    else full.forEach(e => used.add(e)); // fondo de la lámina: lo pone la plantilla
    if (resto.length) items.push({ t: 'text', box: { x: title.left * k, y: (title.top + title.height * .5) * k, w: title.width * k, h: title.height * .5 * k }, html: resto.map(p => '<div>' + p.html + '</div>').join(''), fs: Math.max(24, (resto[0].pt || 14) * k), al: alignOf(title.content), sub: true });
    // 1) recuadros con texto (dentro o encima): cifra → tarjeta de cifra; recuadro de color → forma con su color; recuadro claro → tarjeta blanca
    panels.sort((a, b) => area(a) - area(b)).forEach(p => {
      if (used.has(p)) return; const inner = els.filter(e => e !== p && !used.has(e) && (hasTxt(e) || isBadge(e)) && !isPanel(e) && (e.type !== 'shape' || isBadge(e) || !fillOf(e)) && inside(e, p) && e.width < p.width * 1.15), badgeEl = inner.find(isBadge), f = fillOf(p) || '#ffffff', oscuro = lum(f) < .74 && (sat(f) > 40 || lum(f) < .5);
      if (els.some(e => !used.has(e) && e !== p && ['image', 'chart', 'table'].includes(e.type) && inside(e, p, 0)) || els.some(e => e !== p && !used.has(e) && isPanel(e) && inside(e, p, 0) && area(e) < area(p))) { if (!hasTxt(p) || inner.length) return; } // marco que agrupa fotos o tarjetas: queda como fondo
      const txs = inner.filter(e => e !== badgeEl && hasTxt(e)).sort((a, b) => a.top - b.top || a.left - b.left), col = txs.length > 1 && txs.some((e, i) => i && Math.abs(e.top - txs[i - 1].top) < Math.min(e.height, txs[i - 1].height) * .5); if (col && !badgeEl) return; // textos en columnas dentro del recuadro: cada uno en su lugar
      const ps = (hasTxt(p) ? paras(p.content, false) : []).concat(...txs.map(e => paras(e.content, false))); if (!ps.length) return; used.add(p); inner.forEach(e => used.add(e));
      const c = cardFrom(ps, badgeEl && plain(badgeEl.content) ? { t: plain(badgeEl.content), fill: fillOf(badgeEl) } : null); if (!c) return;
      if (c.v === 'plain' && oscuro) { const hs = [p, ...txs].filter(hasTxt), h = hs.map(e => cleanHtml(e.content)).join(''); items.push({ t: 'shape', shape: shapeOf(p)[0] === 'rect' ? 'redondo' : shapeOf(p)[0], bg: f, bw: 0, html: h.replace(/<span style="color:[^"]*">/g, '<span>'), dark: lum(f) < .62, fs: Math.max(...hs.map(pxOf)), al: ps.length > 3 ? 'left' : alignOf(hs[0].content), box: box(p) }); return; }
      if (c.v === 'plain') { const hs = [p, ...txs].filter(hasTxt); if (hs.some(e => /<li/.test(cleanHtml(e.content))) || ps.length > 4) { c.html = conSubtitulos(hs.map(e => cleanHtml(e.content)).join('')); c.title = undefined; } if (c.title == null) c.al = alignOf(hs[0].content); }
      if (oscuro && c.v === 'stat') c.tone = toneOf(f) === 'ink' && lum(f) < .4 && sat(f) > 25 ? 'blue' : toneOf(f);
      items.push(Object.assign({ t: 'card', box: box(p), fs: Math.max(...ps.slice(c.v === 'stat' ? 1 : 0).map(x => x.pt || 0), 0) * k || 26 }, c)); });
    // 2) círculos sueltos con «!» o un número y el texto a su derecha → aviso o tarjeta numerada
    els.filter(e => isBadge(e) && !used.has(e)).forEach(b => {
      const cy = b.top + b.height / 2, next = txt.filter(e => !used.has(e) && e !== b && !isPanel(e) && e.left >= b.left + b.width * .6 && e.left < b.left + b.width + W * .06 && Math.abs((e.top + e.height / 2) - cy) < Math.max(b.height, e.height) * .7).sort((x, y) => x.left - y.left)[0];
      const bt = plain(b.content); if (!next || (!bt && !fillOf(b))) return; used.add(b); used.add(next); const r = { left: b.left, top: Math.min(b.top, next.top), width: next.left + next.width - b.left, height: Math.max(b.top + b.height, next.top + next.height) - Math.min(b.top, next.top) };
      if (/^[!¡⚠iI?]$/.test(bt) || !bt) { const tn = toneOf(fillOf(b)); items.push({ t: 'card', v: 'alert', num: bt && !/^[iI]$/.test(bt) ? bt : '!', html: paras(next.content).map(x => x.html).join('<br>'), tone: tn === 'ink' ? 'orange' : tn, fs: pxOf(next), box: box(r) }); }
      else { const c = cardFrom(paras(next.content), { t: bt, fill: fillOf(b) }); if (c) items.push(Object.assign({ t: 'card', box: box(r), fs: pxOf(next) }, c)); } });
    // 3) lo demás: textos, fotos, tablas, gráficos, formas (flechas, estrellas, líneas…), SmartArt y ecuaciones
    els.forEach(e => {
      if (used.has(e)) return; const bx = box(e), r = Math.round(e.rotate || 0) % 360 || 0;
      if (e.type === 'shape') { const [sh, gira] = shapeOf(e), f = fillOf(e), bc = bcOf(e);
        if (sh === 'linea') { const c = hex(e.borderColor) || '#1a1917', g = Math.max(4, Math.min(12, (e.borderWidth || 1) * k)), fx = !!e.isFlipH, fy = !!e.isFlipV, x1 = fx ? bx.x + bx.w : bx.x, x2 = fx ? bx.x : bx.x + bx.w, y1 = fy ? bx.y + bx.h : bx.y, y2 = fy ? bx.y : bx.y + bx.h, col = /^#(4f81bd|427abc)$/i.test(c) ? '#8a6a1f' : c;
          const punta = q => q && q.type && q.type !== 'none', ini = punta(e.headEnd), fin = punta(e.tailEnd) || /arrow/i.test(e.shapType || '');
          const giro = (x, y) => { const a = r * Math.PI / 180, cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2; return [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]; };
          const tramo = (ax, ay, bx2, by, flecha, inv) => { [ax, ay] = giro(ax, ay); [bx2, by] = giro(bx2, by); let L = Math.hypot(bx2 - ax, by - ay); if (L < 3) return; let ang = Math.atan2(by - ay, bx2 - ax) * 180 / Math.PI; if (inv) ang += 180; const h = flecha ? Math.max(26, g * 4) : g; items.push({ t: 'shape', shape: 'linea', punta: flecha ? Math.round(h * .95) : 0, bg: col, bw: 0, html: '', rot: Math.round(ang * 10) / 10, linea: true, box: { x: (ax + bx2) / 2 - L / 2, y: (ay + by) / 2 - h / 2, w: L, h } }); };
          if (/^(bent|curved)/.test(e.shapType || '') && Math.abs(x2 - x1) > 14 && Math.abs(y2 - y1) > 14) { if (/2$/.test(e.shapType)) { tramo(x1, y1, x2, y1, ini, true); tramo(x2, y1, x2, y2, fin); } else { const mx = (x1 + x2) / 2; tramo(x1, y1, mx, y1, ini, true); tramo(mx, y1, mx, y2); tramo(mx, y2, x2, y2, fin); } }
          else tramo(x1, y1, x2, y2, ini || fin, ini && !fin); return; }
        if (!hasTxt(e) && !f && !bc) { if (e.fill && e.fill.type === 'image' && e.fill.value && e.fill.value.base64) items.push({ t: 'img', box: bx, src: e.fill.value.base64, rot: r, redonda: sh === 'circulo' }); return; }
        if (f || bc || !CAJA.test(sh)) { const bg = f || (hasTxt(e) ? '#ffffff' : 'rgba(255,255,255,0)'), num = NUM.test(plain(e.content)); items.push({ t: 'shape', shape: sh, bg, bc: bc || '#c39531', bw: bc ? Math.max(3, Math.min(8, e.borderWidth * k)) : 0, html: hasTxt(e) ? cleanHtml(e.content, true).replace(/<span style="color:#(ffffff|000000)">/g, '<span>') : '', fs: pxOf(e), num, al: sh === 'circulo' || num || plain(e.content).length < 60 ? 'center' : alignOf(e.content), dark: !!f && lum(f) < .62, rot: (r + gira) % 360 || 0, box: bx }); return; } }
      if (bx.w < 8 || bx.h < 6) { if (!hasTxt(e)) return; }
      if (hasTxt(e)) { const ps = paras(e.content); // un número grande suelto con su explicación debajo también es una cifra
        if (ps.length >= 2 && ps.length <= 3 && NUM.test(ps[0].t) && ps[0].pt >= 28) { items.push(Object.assign({ t: 'card', box: bx, fs: (ps[1].pt || 14) * k }, cardFrom(ps))); return; }
        const f = fillOf(e), html = conSubtitulos(cleanHtml(e.content)), len = plain(e.content).length; const li = /<li/.test(html);
        if (!base.raw && !r && (len > 190 || (li && ps.length >= 3 && len > 60)) && bx.w > 420) { items.push({ t: 'card', v: 'plain', html, tone: 'gold', fs: pxOf(e), al: alignOf(e.content), flex: true, box: bx }); return; }
        items.push({ t: 'text', box: bx, html, fs: pxOf(e), al: alignOf(e.content), bold: !li && len < 70 && (ps.every(p => p.bold) || (ps.length === 1 && maxPt(e.content) >= 26)), rot: r, bg: f && lum(f) < .97 ? f : null, sub: e === sub, len }); return; }
      if (e.type === 'image') { items.push({ t: 'img', box: bx, src: e.base64 || '', crop: e.rect, rot: r, fx: e.isFlipH, fy: e.isFlipV, redonda: /ellipse/i.test(e.geom || '') }); return; }
      if (e.type === 'table' && e.data && e.data.length) { const m = e.data.flat().map(c => maxPt(c.text)).filter(Boolean).sort((a, b) => a - b); items.push({ t: 'table', box: bx, data: e.data, colW: e.colWidths, html: tableHtml(e.data, e.colWidths), rows: e.data.length, fs: (m[Math.floor(m.length / 2)] || 14) * k }); return; }
      if (e.type === 'chart') { try { const c = chartOf(e, ex); if (c.def.labels.length) { const b2 = Object.assign({}, bx); if (c.titulo && c.titulo.toLowerCase() !== titulo.toLowerCase()) { items.push({ t: 'text', box: { x: bx.x, y: bx.y, w: bx.w, h: 46 }, html: '<div>' + esc(c.titulo) + '</div>', fs: 28, al: 'center', bold: true, len: c.titulo.length }); b2.y += 54; b2.h -= 54; } items.push(Object.assign({ t: 'chart', box: b2 }, c)); } else avisos.push('un gráfico sin datos'); } catch (err) { avisos.push('un gráfico que no se pudo leer'); } return; }
      if (e.type === 'diagram' && e.textList && e.textList.length) { items.push({ t: 'card', v: 'plain', tone: 'gold', box: bx, html: '<ul>' + e.textList.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>', fs: 28 }); return; }
      if (e.type === 'math' && (e.picBase64 || e.text)) { if (e.picBase64) items.push({ t: 'img', box: bx, src: e.picBase64 }); else items.push({ t: 'text', box: bx, html: esc(e.text), fs: 30 }); return; }
      if (e.type === 'video') avisos.push('un video (agréguelo desde su PC: no va a la nube)'); else if (e.type === 'audio') avisos.push('un audio');
    });
    const capa = i => i.full ? -1 : i.t === 'shape' && !i.html ? (i.linea ? 1 : 0) : 2; items.forEach((it, i) => { it._o = i; }); items.sort((a, b) => capa(a) - capa(b) || a._o - b._o); // formas sin texto detrás de lo demás
    return base;
  }

  /* ================= acomodo: respeta el lugar de cada cosa en el PPT y usa toda la zona de contenido ================= */
  const lineasTitulo = t => { const n = String(t || '').length; return n <= 36 ? 1 : 2; };
  function fit(S) {
    const items = S.items; if (!items.length) return;
    if (S.raw) { const alto = Math.max(...items.filter(i => i.full).map(i => i.box.h), 1080), s = 1080 / alto, ox = (1920 - 1920 * s) / 2; items.forEach(i => { i.L = i.full ? { x: 0, y: 0, w: 1920, h: 1080 } : { x: Math.round(ox + i.box.x * s), y: Math.round(i.box.y * s), w: Math.round(i.box.w * s), h: Math.round(i.box.h * s) }; i.fs = (i.fs || 30) * s; if (i.rot) i.L.r = i.rot; }); return; }
    const top = lineasTitulo(S.title) > 1 ? 236 : 186, Z = { x: 80, y: top, w: 1760, h: 1036 - top };
    const R = { x: Math.min(...items.map(i => i.box.x)), y: Math.min(...items.map(i => i.box.y)) }; R.r = Math.max(...items.map(i => i.box.x + i.box.w)); R.b = Math.max(...items.map(i => i.box.y + i.box.h));
    const rw = Math.max(1, R.r - R.x), rh = Math.max(1, R.b - R.y), s = Math.min(Z.w / rw, Z.h / rh, 1.35), sx = Math.min(Z.w / rw, s * 1.45), ox = Z.x + (Z.w - rw * sx) / 2, oy = Z.y + Math.min(80, (Z.h - rh * s) / 2);
    items.forEach(i => { const fijo = i.rot || (i.t === 'shape' && !CAJA.test(i.shape)), cx = ox + (i.box.x + i.box.w / 2 - R.x) * sx, cy = oy + (i.box.y + i.box.h / 2 - R.y) * s; let w = i.box.w * (fijo && !i.linea ? s : sx), h = i.box.h * s;
      if (i.linea) { const a = (i.rot || 0) * Math.PI / 180; w = Math.hypot(i.box.w * Math.cos(a) * sx, i.box.w * Math.sin(a) * s); h = i.box.h; }
      if (i.t === 'card') w -= 8; i.L = { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(Math.max(i.t === 'shape' ? 6 : 90, w)), h: Math.round(Math.max(i.t === 'shape' ? 6 : 40, h)) }; if (i.rot) i.L.r = i.rot; i.fs = (i.fs || 30) * Math.min(1.1, s); });
    // un texto no se monta sobre lo que tiene a su derecha (nuestra letra es más ancha que la del PPT)
    items.filter(i => i.t === 'text' && !i.rot).forEach(i => items.forEach(o => { if (o === i || (o.t === 'shape' && !o.html)) return; const cy = o.L.y + o.L.h / 2; if (cy > i.L.y && cy < i.L.y + i.L.h && o.L.x > i.L.x + i.L.w * .55 && o.L.x < i.L.x + i.L.w + 8) i.L.w = Math.max(90, o.L.x - i.L.x - 14); }));
    S.zona = Z; gridCards(items.filter(i => i.t === 'card' && i.v !== 'alert' && !i.flex));
  }
  // tarjetas de una misma fila: mismo alto
  function gridCards(cards) { const rows = []; cards.slice().sort((a, b) => a.L.y - b.L.y).forEach(c => { const r = rows.find(r => Math.abs(r[0].L.y - c.L.y) < 40 && Math.abs(r[0].L.h - c.L.h) < 90); if (r) r.push(c); else rows.push([c]); });
    rows.forEach(r => { if (r.length < 2) return; const y = Math.min(...r.map(c => c.L.y)), h = Math.max(...r.map(c => c.L.h)); r.forEach(c => { c.L.y = y; c.L.h = h; }); }); }

  /* ================= medir de verdad: cada texto se prueba en la página con su letra y se achica hasta que entra ================= */
  let banco = null;
  const abreBanco = () => { banco = document.createElement('div'); banco.className = 'ibanco'; banco.setAttribute('data-noedit', ''); banco.style.cssText = 'position:fixed;left:-6000px;top:0;width:1920px;height:1080px;visibility:hidden;pointer-events:none'; document.body.appendChild(banco); };
  const cierraBanco = () => { if (banco) banco.remove(); banco = null; };
  // marcado de cada elemento igual al del editor (sirve para medir y para la vista previa)
  function marca(i) {
    const L = i.L, al = `text-align:${i.al || 'left'}`;
    if (i.t === 'text') return `<div class="free ftext" style="width:${L.w}px;${i.bg ? `background:${i.bg};padding:18px 26px;border-radius:18px;box-sizing:border-box;` : ''}"><div class="ftx" style="font-size:${i.fs}px;${al};${i.bold ? 'font-weight:800;' : ''}${i.color ? `color:${i.color}` : ''}">${i.html}</div></div>`;
    if (i.t === 'table') return `<div class="free ftable" style="width:${L.w}px"><table class="t tt ti" style="font-size:${i.fs}px">${i.html}</table></div>`;
    if (i.t === 'shape') return `<div class="free fbubble" data-shape="${i.shape}" data-tail="ninguna" style="width:${L.w}px;height:${L.h}px;--bg:${i.bg};--bc:${i.bc || '#c39531'}"><div class="bub" style="${i.pad ? `padding:${i.pad};` : ''}${i.punta ? `clip-path:${D.editor.puntaClip(i.punta)};` : ''}${i.bw ? `box-shadow:inset 0 0 0 ${i.bw}px ${i.bc};` : ''}"><div class="ftx" style="font-size:${i.fs}px;font-weight:${i.bold ? 800 : 600};text-align:${i.al || 'center'};color:${i.dark ? '#fff' : '#1a1917'}">${i.html}</div></div></div>`;
    if (i.t === 'card') { const x = (c, h, st) => `<div class="ftx ${c}" style="${st || ''}">${h}</div>`, body = `font-size:${i.fs}px;${i.v === 'alert' ? '' : al}`;
      return `<div class="free fcard" style="width:${L.w}px;height:${L.h}px"><div class="fcd v-${i.v} tone-${i.tone || 'gold'}" style="${cardVars(i)}">${i.v === 'stat' ? x('fc-num', i.num) + x('fc-body', i.html, body) : i.v === 'num' ? `<div class="fc-head">${x('fc-badge', i.num)}${x('fc-title', i.title || '')}</div>${i.meta ? x('fc-meta', i.meta) : ''}${x('fc-body', i.html, body)}` : i.v === 'alert' ? `<div class="fc-ico">${esc(i.num || '!')}</div>${x('fc-body', i.html, body)}` : (i.title != null ? x('fc-title', i.title) : '') + x('fc-body', i.html, body)}</div></div>`; }
    return ''; }
  const cardVars = i => Object.entries(i.cv || {}).map(([k, v]) => `--${k}:${v}px`).join(';');
  const pon = i => { banco.innerHTML = marca(i); return banco.firstElementChild; };
  // sitio libre debajo de un elemento hasta el siguiente (o hasta el pie de la lámina)
  const libre = (S, i) => { const pie = S.raw ? 1070 : S.zona ? S.zona.y + S.zona.h : 1036; let b = pie; S.items.forEach(o => { if (o === i || !o.L || (o.t === 'shape' && !o.html) || o.full) return; const cruza = Math.min(o.L.x + o.L.w, i.L.x + i.L.w) - Math.max(o.L.x, i.L.x) > 24; if (cruza && o.L.y >= i.L.y + Math.min(i.L.h, 60) * .6) b = Math.min(b, o.L.y - 10); }); return Math.max(24, b - i.L.y); };
  function ajustar(S) {
    S.items.forEach(i => { if (!i.L) return;
      if (i.t === 'text') { const max = Math.max(libre(S, i), Math.min(i.L.h, 1070 - i.L.y)); i.fs = Math.round(Math.min(i.raw ? 130 : i.sub ? 40 : 60, Math.max(i.raw ? 18 : 22, i.fs || 30)));
        for (let n = 0; n < 40; n++) { const el = pon(i), t = el.firstElementChild; if ((el.offsetHeight <= max && t.scrollWidth <= el.clientWidth + 2) || i.fs <= 16) { i.alto = el.offsetHeight; break; } i.fs = Math.max(16, Math.floor(i.fs * .94)); }
        if (i.alto > max && i.L.y > (S.zona ? S.zona.y : 0) && i.L.y + i.alto > 1050) i.L.y = Math.max(S.zona ? S.zona.y : 0, 1050 - i.alto); delete i.L.h; }
      else if (i.t === 'table') { const max = libre(S, i); i.fs = Math.round(Math.max(18, Math.min(30, i.fs || 24)));
        for (let n = 0; n < 30; n++) { const el = pon(i); i.alto = el.offsetHeight; if ((i.alto <= max && el.firstElementChild.offsetWidth <= i.L.w + 2) || i.fs <= 13) break; i.fs -= 1; } i.cabe = i.alto <= max + 4; i.max = max; delete i.L.h; }
      else if (i.t === 'shape' && i.html) { i.fs = Math.round(Math.min(i.num ? 64 : 46, Math.max(16, i.fs || 26))); i.pad = CAJA.test(i.shape) || i.shape === 'circulo' ? (i.shape === 'circulo' ? '8%' : `${Math.round(Math.min(26, i.L.h * .12))}px ${Math.round(Math.min(32, i.L.w * .08))}px`) : ''; i.bold = plain(i.html).length < 60;
        for (let n = 0; n < 40; n++) { const b = pon(i).firstElementChild, t = b.firstElementChild, cs = getComputedStyle(b), hh = b.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); if ((t.offsetHeight <= hh + 2 && t.scrollWidth <= t.clientWidth + 2) || i.fs <= 13) { if (t.offsetHeight > hh + 2 && CAJA.test(i.shape)) i.L.h = Math.ceil(Math.min(libre(S, i), i.L.h + t.offsetHeight - hh)); break; } i.fs = Math.max(13, Math.floor(i.fs * .93)); } }
      else if (i.t === 'card') { const max = Math.max(i.L.h, libre(S, i)); if (i.v === 'stat') i.L.h = Math.min(max, Math.max(i.L.h, 150)); i.fs = Math.round(Math.max(18, Math.min(i.flex ? (S.items.length === 1 ? 46 : 34) : 30, (i.fs || 26) * (i.flex && S.items.length === 1 ? 1.35 : 1)))); const chico = i.L.h < 230 || i.L.w < 330; i.cv = { ph: Math.round(Math.max(16, Math.min(36, i.L.w * .07))), pt: Math.round(chico ? 24 : 40), gap: chico ? 6 : 14, nfs: 108, tfs: Math.round(Math.max(22, Math.min(34, i.fs * 1.2))), bfs: chico ? 48 : 66 }; if (i.v === 'alert') { i.cv.pt = 14; i.cv.bfs = Math.round(Math.max(40, Math.min(86, i.L.h - 34))); } if (i.v === 'stat') i.cv.nfs = Math.round(Math.min(108, i.L.h * .42));
        for (let n = 0; n < 60; n++) { const el = pon(i), c = el.firstElementChild, num = c.querySelector('.fc-num'), ancho = num && num.scrollWidth > num.clientWidth + 1, tx = [...c.querySelectorAll('.ftx')].some(t => t.scrollWidth > t.clientWidth + 2), alto = c.scrollHeight > c.clientHeight + 2;
          if (!ancho && !alto && !tx) break; if (ancho && i.cv.nfs > 30) { i.cv.nfs = Math.floor(i.cv.nfs * .92); continue; }
          if (alto && i.fs <= 22 && i.L.h < max) { i.L.h = Math.min(max, i.L.h + Math.max(8, c.scrollHeight - c.clientHeight)); continue; }
          if (i.fs <= 14 && i.cv.nfs <= 40) break; i.fs = Math.max(14, i.fs * .95); i.cv.tfs = Math.max(17, Math.round(i.cv.tfs * .95)); if (i.v === 'stat' && alto) i.cv.nfs = Math.max(38, Math.floor(i.cv.nfs * .95)); if (i.fs < 22) i.cv.pt = Math.max(16, i.cv.pt - 2); } i.fs = Math.round(i.fs * 10) / 10;
        if (i.flex) { const c = pon(i).firstElementChild; c.style.height = 'auto'; i.L.h = Math.min(max, Math.max(120, c.offsetHeight)); } }
    });
    gridCards(S.items.filter(i => i.t === 'card' && i.v !== 'alert' && !i.flex)); }
  // tabla con demasiadas filas para leerse en el proyector: sigue en otra lámina con el mismo título y encabezado
  function partirTablas(slides) { const out = []; slides.forEach(S => { out.push(S); const t = S.items.filter(i => i.t === 'table'); const max = n => n === 0 ? t[0].max : (S.zona ? S.zona.h : 780); if (t.length !== 1 || !t[0].data || t[0].rows < 9 || t[0].data.some(r => r.some(c => c.rowSpan > 1 || c.vMerge)) || (t[0].cabe && t[0].fs >= 15)) return; const i = t[0], real = r => r.filter(x => !x.hMerge).length, nH = real(i.data[0]) === 1 && i.data[0].length > 1 ? 2 : 1, head = i.data.slice(0, nH), body = i.data.slice(nH), solo = Object.assign({}, i, { fs: 19, L: Object.assign({}, i.L) });
      const alto = f => { solo.fs = fs; solo.html = tableHtml(head.concat(f), i.colW); return pon(solo).offsetHeight; }, corta = () => { const trozos = []; let act = [];
      body.forEach(r => { if (act.length && alto(act.concat([r])) > max(trozos.length)) { trozos.push(act); act = [r]; } else act.push(r); }); if (act.length) trozos.push(act); return trozos; }; let fs = 20, trozos = null, mejor = 20; for (const q of [20, 18, 17, 16]) { fs = q; const t2 = corta(); if (!trozos || t2.length < trozos.length) { trozos = t2; mejor = q; } } fs = mejor;
      if (trozos.length > 1) { const n = trozos.length, por = Math.ceil(body.length / n), par = Array.from({ length: n }, (_, j) => body.slice(j * por, (j + 1) * por)).filter(x => x.length); if (par.every((f, j) => alto(f) <= max(j) + 2)) trozos = par; } // parejo: no queda una lámina con una sola fila
      if (trozos.length < 2 || trozos.length > 8) return;
      trozos.forEach((f, n) => { const it = Object.assign({}, i, { fs: mejor, data: head.concat(f), html: tableHtml(head.concat(f), i.colW), rows: f.length + nH, cabe: true, L: Object.assign({}, i.L) }); if (!n) { S.items[S.items.indexOf(i)] = it; S.partes = trozos.length; S.t0 = S.title; S.title = `${S.t0} (1/${trozos.length})`; } else { it.L.y = S.zona ? S.zona.y : 186; out.push(Object.assign({}, S, { title: `${S.t0} (${n + 1}/${trozos.length})`, items: [it], avisos: [] })); } }); }); return out; }

  // rótulo de sección e ícono según el tema de la lámina (el rótulo se cambia con un clic)
  const kickOf = S => { const has = (t, v) => S.items.some(i => i.t === t && (!v || i.v === v)); return has('card', 'stat') ? 'Indicadores' : has('card', 'num') ? 'Hallazgos' : has('chart') ? 'Estadísticas' : has('table') ? 'Seguimiento' : has('img') ? 'Registro' : 'Información'; };
  const TEMAS = [[/ambient|agua|residuo|clima|comunidad|gesti[oó]n social/i, 'hoja'], [/accident|incident|evento|atrapam|lesi[oó]n|golpe|ca[ií]da/i, 'alerta'], [/tr[aá]nsito|veh[ií]cul|camion|cami[oó]n|conduc|transporte/i, 'camion'], [/campa[nñ]a|difusi[oó]n|comunicad|mensaje/i, 'megafono'], [/capacit|lecci|aprend|entrenam|induccion|inducción|charla/i, 'libro'], [/acuerdo|pedido|pendiente|compromiso|plan de acci|seguimiento|cumplimiento|programa|avance/i, 'lista'], [/hallazgo|inspecci|observaci|oto\b|opt\b|reporte/i, 'lupa'], [/riesgo|cr[ií]tic|peligro|control/i, 'escudo'], [/estad[ií]st|[ií]ndice|indicador|frecuencia|severidad|hht|horas/i, 'barras'], [/reconoc|felicit|premi|logro/i, 'trofeo'], [/salud|m[eé]dic|covid|higiene|fatiga/i, 'cruz'], [/proceso|flujo|procedimiento|pets/i, 'flujo']];
  const icoOf = S => { const t = S.title || ''; for (const [re, k] of TEMAS) if (re.test(t)) return k; const has = x => S.items.some(i => i.t === x); return has('chart') ? 'barras' : has('table') ? 'lista' : has('img') ? 'foto' : 'casco'; };
  /* ================= crear las láminas ================= */
  async function build(slides, opt, prog) {
    opt = opt || {}; const n0 = Date.now(); let after = opt.after || D.slides[D.i].id, first = null, made = 0, imgs = 0; const fallas = [];
    if (opt.reemplaza) { const viejas = Object.entries(store.slides).filter(([, v]) => v && v.imp && !v.removed).map(([id]) => id); const set = new Set(viejas); if (set.has(after)) { const i = D.slides.findIndex(s => s.id === viejas[0]); after = i > 0 ? D.slides[i - 1].id : after; }
      viejas.forEach(id => { store.slides[id].removed = true; Object.entries(store.free).forEach(([fid, f]) => { if (f.s !== id) return; delete store.free[fid]; delete store.layout['free:' + fid]; delete store.images['free-' + fid]; }); }); }
    const tot = slides.reduce((t, S) => t + S.items.filter(i => i.t === 'img').length, 0) || 1;
    for (let i = 0; i < slides.length; i++) {
      const S = slides[i]; prog && prog(`Creando la lámina ${i + 1} de ${slides.length}…`, .1 + .75 * i / slides.length);
      const id = 'x' + uid(); store.slides[id] = S.raw ? { n: n0 + i, after, title: S.title || 'Lámina ' + (i + 1), empty: true, imp: 1 } : { n: n0 + i, after, title: S.title || 'Lámina ' + (i + 1), kick: S.kick || opt.kick || kickOf(S), dark: !!S.dark, imp: 1, ico: S.dark ? undefined : icoOf(S) }; after = id; first = first || id; made++;
      let z = 2;
      for (const it of S.items) {
        const fid = uid(), L = Object.assign({ z: z++ }, it.L || {});
        if (it.t === 'text') store.free[fid] = it.quote ? { s: id, t: 'box', html: it.html, st: { bg: it.bg && lum(it.bg) < .35 ? it.bg : '#1a1917' } } : { s: id, t: 'text', html: it.html, st: Object.assign({ fs: it.fs || 30 }, it.al && it.al !== 'left' ? { al: it.al } : {}, it.bold || (it.sub && !S.raw) ? { bold: true } : {}, it.sub && !S.raw ? { color: '#9a7422' } : {}, it.bg ? { bg: it.bg, color: lum(it.bg) < .55 ? '#ffffff' : '#1a1917' } : {}) };
        else if (it.t === 'card') store.free[fid] = { s: id, t: 'card', v: it.v, num: it.num, title: it.title, meta: it.meta, html: it.html, tone: it.tone, cv: it.cv, st: Object.assign(it.cv ? { fs: it.fs } : {}, it.al && it.al !== 'left' ? { al: it.al } : {}) };
        else if (it.t === 'img') { prog && prog(`Preparando fotos (${imgs + 1} de ${tot})…`, .1 + .75 * i / slides.length); const im = await imgLoad(it.src), u = im ? await shrink(it.src, im) : ''; if (!u) { fallas.push(S.title || 'Lámina ' + (i + 1)); continue; }
          const c = it.crop ? { l: Math.max(0, (it.crop.l || 0) / 100), r: Math.max(0, (it.crop.r || 0) / 100), t: Math.max(0, (it.crop.t || 0) / 100), b: Math.max(0, (it.crop.b || 0) / 100) } : null, rec = c && (c.l || c.r || c.t || c.b) && c.l + c.r < .95 && c.t + c.b < .95; const ar = im.naturalWidth * (rec ? 1 - c.l - c.r : 1) / (im.naturalHeight * (rec ? 1 - c.t - c.b : 1));
          if (rec) L.crop = c; if (it.fx) L.fx = 1; if (it.fy) L.fy = 1; if (it.redonda) L.ix = { rad: 999 }; L.ar = u.slice(-40);
          // la foto conserva su proporción (no se estira ni se corta) y queda centrada en su lugar
          const w0 = L.w, h0 = L.h; if (it.full) { const lleno = ar > 1.42 && ar < 2.15; if (lleno) L.str = 1; else { const w = Math.min(1920, 1080 * ar), h = w / ar; Object.assign(L, { x: Math.round((1920 - w) / 2), y: Math.round((1080 - h) / 2), w: Math.round(w), h: Math.round(h) }); } }
          else if (Math.abs(w0 / h0 / ar - 1) > .02) { const w = Math.min(w0, h0 * ar), h = w / ar; L.x += Math.round((w0 - w) / 2); L.y += Math.round((h0 - h) / 2); L.w = Math.round(w); L.h = Math.round(h); }
          store.free[fid] = { s: id, t: 'img' }; store.images['free-' + fid] = u; imgs++; }
        else if (it.t === 'table') store.free[fid] = Object.assign({ s: id, t: 'table', html: it.html, imp: 1 }, it.fs ? { st: { fs: it.fs } } : {});
        else if (it.t === 'chart') store.free[fid] = { s: id, t: 'chart', kind: it.kind, def: it.def };
        else if (it.t === 'shape') store.free[fid] = { s: id, t: 'bubble', html: it.html || '<br>', st: { shape: it.shape, bg: it.bg, bc: it.bc, bw: it.bw || 0, tail: 'ninguna', al: it.al || 'center', va: 'middle', fs: it.fs || 26, color: it.dark ? '#ffffff' : '#1a1917', bold: it.bold !== false, pad: it.pad || undefined, punta: it.punta || undefined } };
        else continue;
        store.layout['free:' + fid] = L;
      }
    }
    if (opt.portadaTitulo) { const h1 = document.querySelector('.slide[id$="portada"] h1'); if (h1) try { store.text[D.textKey(h1)] = esc(opt.portadaTitulo); } catch (e) { } }
    (opt.hide || []).forEach(h => { store.hidden[h] = true; });
    return { first, made, imgs, fallas };
  }
  // guarda y abre la primera lámina nueva. Espera a que TODO suba a la nube: si se recargara antes, las fotos que no caben en el navegador se perderían
  function finish(r, prog) {
    D.persist(); const hasCloud = !!document.querySelector('.ui [data-k=nube]'), DIRTY = D.LSK + ':pendiente', t0 = Date.now();
    const local = () => { try { const s = JSON.parse(localStorage.getItem(D.LSK) || '{}'); return !!(s.slides && s.slides[r.first]) && Object.keys(store.images || {}).every(k => s.images && s.images[k]); } catch (e) { return false; } };
    const go = () => { prog(`¡Listo! ${r.made} lámina${r.made === 1 ? '' : 's'} en el formato de la plantilla${r.fallas.length ? ` · ${r.fallas.length} imagen${r.fallas.length > 1 ? 'es' : ''} no se pudo leer (${[...new Set(r.fallas)].slice(0, 3).join(', ')}): cópiela en el PPT y péguela con Ctrl+V` : ''}`, 1, true); try { sessionStorage.setItem('deck-ir', r.first); } catch (e) { } setTimeout(() => location.reload(), r.fallas.length ? 6000 : 1100); };
    if (!hasCloud) return setTimeout(go, 400);
    prog(r.imgs ? `Guardando en la nube (${r.imgs} fotos)…` : 'Guardando en la nube…', .92);
    const wait = () => { const t = Date.now() - t0; if (!localStorage.getItem(DIRTY) && t > 2800) return go(); if ((!navigator.onLine || t > 60000) && local()) return go(); if (t > 60000) prog(navigator.onLine ? 'La conexión está lenta: siguen subiendo las fotos… no cierre esta ventana' : 'Sin internet: conéctese para terminar de guardar las fotos (no cierre esta ventana)', .95); setTimeout(wait, 700); }; setTimeout(wait, 1500);
  }

  /* ================= leer un PPT ================= */
  async function readPptx(file, prog) {
    if (!/\.pptx$/i.test(file.name)) throw new Error(/\.ppt$/i.test(file.name) ? 'Es un .ppt antiguo: ábralo en PowerPoint y use «Guardar como» → .pptx' : 'Elija un archivo de PowerPoint (.pptx)');
    prog('Abriendo el lector de PPT…', .08); await loadScript('assets/lib/pptxtojson.min.js?v=3.0.2');
    prog(`Leyendo «${file.name}» en este equipo…`, .2); const buf = await file.arrayBuffer(); let res; const ex = await extras(buf);
    try { res = await window.pptxtojson.parse(buf, { imageMode: 'base64', videoMode: 'none', audioMode: 'none' }); } catch (e) { console.error(e); throw new Error('No se pudo abrir el PPT. Ábralo en PowerPoint, use «Guardar como» → .pptx (sin contraseña) e intente otra vez'); }
    prog('Reconociendo títulos, cifras, tarjetas, tablas y gráficos…', .7); if (document.fonts) try { await Promise.all([600, 700, 800, 900, 500, 400].map(w => document.fonts.load(w + ' 30px Montserrat'))); } catch (e) { }
    // una imagen chica que se repite en casi todas las láminas es el logo: la plantilla ya lo trae
    const veces = {}; res.slides.forEach(s => new Set(flatten(s.elements).filter(e => e.type === 'image' && e.width * e.height < res.size.width * res.size.height * .05).map(e => e.ref)).forEach(r => { veces[r] = (veces[r] || 0) + 1; }));
    const logo = e => e.type === 'image' && veces[e.ref] >= 3 && veces[e.ref] > res.slides.length * .4 && e.width * e.height < res.size.width * res.size.height * .05;
    let slides = res.slides.map((s, i) => { let S; try { S = readSlide(Object.assign({}, s, { elements: (s.elements || []).filter(e => !logo(e)) }), res.size, ex); } catch (e) { console.error('lámina', i + 1, e); S = { title: 'Lámina ' + (i + 1), items: [], avisos: ['no se pudo leer esta lámina: hágala a mano o péguela como imagen'] }; }
      S.nro = i + 1; const texts = S.items.filter(x => x.t === 'text'), todo = S.title + ' ' + texts.map(x => plain(x.html)).join(' ');
      S.cover = i === 0 && S.items.filter(x => x.t === 'shape' && x.html).length < 2 && !S.items.some(x => ['table', 'chart', 'card'].includes(x.t)) && texts.length <= 4 && !!todo.trim() && todo.length < 220;
      S.fin = i === res.slides.length - 1 && i > 0 && /gracias|preguntas|\bfin\b/i.test(todo) && todo.trim().length < 90 && !S.items.some(x => ['table', 'chart', 'card'].includes(x.t));
      S.oculta = ex.ocultas.includes(i); S.vacia = !S.items.length && !S.title; return S; });
    for (const S of slides) for (const i of S.items.slice()) if (i.t === 'img' && !i.full) { if (!await imgLoad(i.src)) { S.avisos.push('una imagen en un formato que el navegador no lee (EMF/WMF/TIFF): en PowerPoint cópiela y péguela aquí con Ctrl+V'); S.items.splice(S.items.indexOf(i), 1); } } else if (i.full) { const im = await imgLoad(i.src), ar = im ? im.naturalWidth / im.naturalHeight : 0; i._ll = ar > 1.42 && ar < 2.15; }
    abreBanco(); try { slides.forEach(S => { try { fit(S); ajustar(S); } catch (e) { console.error(e); } }); slides = partirTablas(slides); } finally { cierraBanco(); }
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
  function readMd(md) { const slides = parseMd(md); abreBanco(); try { slides.forEach(S => { S.avisos = []; autoLayout(S); S.items.filter(i => i.quote).forEach(i => { i._q = i.t; i.t = 'quote'; }); ajustar(S); S.items.filter(i => i._q).forEach(i => { i.t = i._q; }); }); } finally { cierraBanco(); } return slides; }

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
  .imp .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
  .imp .sc{background:#fff;border-radius:16px;padding:10px;border:2px solid #eee5d3;transition:.2s;position:relative}.imp .sc.off{opacity:.45;filter:grayscale(.8)}.imp .sc:hover{border-color:#d6c49a}
  .imp .sc .mini{position:relative;aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:#fbf6ea;border-top:4px solid #c39531}.imp .sc .mini.dk{background:#232220}
  .imp .sc .mini i{position:absolute;border-radius:3px;display:block}.imp .sc .mini .mt{position:absolute;left:6%;top:9%;right:14%;font:800 10.5px/1.15 Montserrat;color:#1a1917;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.imp .sc .mini.dk .mt{color:#fff}
  .imp .sc .mini .mk{position:absolute;left:6%;top:4%;font:800 6px Montserrat;letter-spacing:.2em;color:#9a7422;text-transform:uppercase}
  .imp .sc .mini .lz{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;transform:scale(var(--mk,.12));pointer-events:none;background:linear-gradient(135deg,#fdfaf3,#f8f1e2)}.imp .sc .mini.dk .lz{background:#232220}.imp .sc .mini.dk h2{color:#fff}.imp .lz .free{position:static;outline:none!important}.imp .lz .free .ftx{outline:none}
  .imp .sc .mini{border-top-width:2px;cursor:zoom-in}.imp .sc.big{grid-column:1/-1;order:-1}.imp .sc.big .mini{cursor:zoom-out}
  .imp .sc .av{font-size:11.5px;line-height:1.35;color:#9e3d12;background:#fdf0e5;border-radius:8px;padding:6px 8px;font-weight:700;margin-top:6px}
  .imp .sc .n{position:absolute;left:16px;bottom:auto;top:16px;z-index:2;background:#1a1917;color:#fff;font:800 11px Montserrat;border-radius:8px;padding:3px 8px}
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
  // vista previa real: la lámina tal como va a quedar (mismos estilos del editor, a escala)
  const foto = (i, p) => { const c = i.crop, l = c && c.l > 0 ? c.l / 100 : 0, r = c && c.r > 0 ? c.r / 100 : 0, t = c && c.t > 0 ? c.t / 100 : 0, b = c && c.b > 0 ? c.b / 100 : 0, w = 1 - l - r, h = 1 - t - b, rec = (l || r || t || b) && w > .05 && h > .05;
    return `<div style="${p}width:${i.L.w}px;height:${i.L.h}px;overflow:hidden;border-radius:${i.full ? 0 : i.redonda ? '50%' : '18px'}"><img alt="" src="${esc(i.src || '')}" style="position:absolute;${rec ? `width:${100 / w}%;height:${100 / h}%;left:${-l / w * 100}%;top:${-t / h * 100}%;object-fit:fill` : `inset:0;width:100%;height:100%;object-fit:${i.full && i._ll !== false ? 'fill' : 'contain'}`}"></div>`; };
  function vista(S) { const pos = i => { const L = i.L; return `position:absolute;left:${L.x}px;top:${L.y}px;${L.r ? `rotate:${L.r}deg;` : ''}`; };
    const cab = S.raw ? '' : `<div class="sh${icoOf(S) && !S.dark ? ' ico' : ''}">${S.dark ? '' : D.icono ? D.icono(icoOf(S)) : ''}<div class="kick">${esc(S.kick || kickOf(S))}</div><h2${lineasTitulo(S.title) > 1 ? ' class="lg"' : ''}>${esc(S.title || 'Sin título')}</h2></div>`;
    return `<div class="mini ${S.dark ? 'dk' : ''}"><div class="lz">${cab}${S.items.filter(i => i.L).map(i => i.t === 'img' ? foto(i, pos(i)) : i.t === 'chart' ? `<div style="${pos(i)}width:${i.L.w}px;height:${i.L.h}px;background:#fff;border-radius:22px;padding:20px;box-sizing:border-box"><canvas data-g="${S.items.indexOf(i)}" width="${Math.round(i.L.w - 40)}" height="${Math.round(i.L.h - 40)}" style="width:100%;height:100%"></canvas></div>` : i.quote ? `<div class="free fbox" style="${pos(i)}width:${i.L.w}px"><div class="fbox"><div class="ftx">${i.html}</div></div></div>` : `<div style="${pos(i)}">${marca(i)}</div>`).join('')}</div></div>`; }
  function pintaGraficos(c, S) { $$('canvas[data-g]', c).forEach(cv => { const i = S.items[+cv.dataset.g]; try { const cfg = HC.maker(i.kind, i.def.colors)(cv.getContext('2d'), JSON.parse(JSON.stringify(i.def))); cfg.options = Object.assign({}, cfg.options, { animation: false, responsive: false, devicePixelRatio: 1, events: [] }); W._ch.push(new Chart(cv, cfg)); } catch (e) { } }); }
  function chips(S) { const c = {}; S.items.forEach(i => { c[i.t] = (c[i.t] || 0) + 1; }); return Object.entries(c).map(([t, n]) => { const x = CHIP[t] || ['•', t, t]; return `<span>${x[0]} ${n} ${n > 1 ? x[2] : x[1]}</span>`; }).join(''); }
  function steps(n) { return `<div class="steps">${['Elegir', 'Revisar', 'Crear'].map((t, i) => `<span class="${i + 1 === n ? 'on' : i + 1 < n ? 'ok' : ''}"><b>${i + 1 < n ? '✓' : i + 1}</b>${t}</span>`).join('')}</div>`; }
  function shell(n, body, foot) { W.innerHTML = `<div class="ib"><div class="ih"><div style="font-size:30px">📥</div><div><h3>Traer contenido al formato de la plantilla</h3><p>Encabezado, letras, colores y animaciones de esta presentación · la portada de siempre no se toca</p></div><button class="ix" title="Cerrar">✕</button></div>${steps(n)}<div class="bd">${body}</div>${foot ? `<div class="ft">${foot}</div>` : ''}</div>`; $('.ix', W).onclick = close; }
  const sueltaGraf = () => { if (W && W._ch) W._ch.forEach(c => { try { c.destroy(); } catch (e) { } }); if (W) W._ch = []; };
  const close = () => { if (W && !W._busy) { sueltaGraf(); W.remove(); W = null; } };
  function progress(t, p, done) { if (!W) return; let pr = $('.prog', W); if (!pr) { shell(3, '<div class="prog"><div class="big">⏳</div><p></p><div class="bar"><i></i></div><small style="color:#8d8a83;font-weight:600">No cierre esta ventana</small></div>'); pr = $('.prog', W); }
    $('p', pr).textContent = t; $('.bar i', pr).style.width = Math.round((p || 0) * 100) + '%'; if (done) { pr.classList.add('done'); $('.big', pr).textContent = '✅'; } }
  function stepPick(err) {
    const tab = state.tab || 'ppt';
    shell(1, `<div class="tabs"><button data-tab="ppt" class="${tab === 'ppt' ? 'on' : ''}">📄 Desde un PPT (.pptx)</button><button data-tab="md" class="${tab === 'md' ? 'on' : ''}">✦ Desde Claude (texto)</button></div>
      <div data-pane="ppt" ${tab === 'ppt' ? '' : 'hidden'}><label class="drop"><div class="ic">PPT</div><b>Arrastre aquí su presentación</b><small>o haga clic para elegirla · archivo de PowerPoint (.pptx) · se lee en este equipo, no se sube a ningún servidor</small><span class="btn">Elegir archivo</span><input type="file" accept=".pptx" hidden></label>
        <div class="tips"><div><b>✅ Igual que su PPT</b>Títulos, textos, tablas, fotos y colores de los gráficos quedan en su lugar, con nuestro diseño.</div><div><b>✏ Todo editable</b>Textos, tablas, datos y tipo de cada gráfico, fotos y formas.</div><div><b>🎬 Con animaciones</b>Los íconos se dibujan, las cifras cuentan y todo entra en orden; la portada y el cierre son los de siempre.</div></div></div>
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
    const S = state.slides, cover = S[0] && S[0].cover, cierre = !!document.querySelector('.slide[id$="cierre"]'), previas = Object.values(store.slides).filter(v => v && v.imp && !v.removed).length; sueltaGraf();
    S.forEach((s, i) => { if (s.inc == null) s.inc = !(i === 0 && cover) && !s.oculta && !s.vacia && !(s.fin && cierre); });
    const nota = (s, i) => i === 0 && cover ? 'Portada del PPT: se usa la portada de la plantilla (nombre y fecha de siempre). Márquela si la quiere como lámina.' : s.oculta ? 'Está oculta en el PPT. Márquela si la quiere.' : s.fin && cierre ? 'Cierre del PPT: se usa el cierre de la plantilla. Márquela si la quiere.' : s.vacia ? 'Lámina sin contenido.' : '';
    shell(2, `<div class="opts"><label><input type="checkbox" class="ia" ${state.ia ? 'checked' : ''}> ✨ Ordenar títulos y textos con IA <small style="color:#8d8a83">(opcional · solo se envía el texto)</small></label>${previas ? `<label><input type="checkbox" class="rp" ${state.rp ? 'checked' : ''}> 🔁 Reemplazar las ${previas} láminas importadas antes <small style="color:#8d8a83">(quita las anteriores y pone estas)</small></label>` : ''}<span class="sum2" style="color:#6f6b63;font-size:13px">Así van a quedar · clic en una lámina para verla grande</span></div>
      <div class="grid">${S.map((s, i) => `<div class="sc ${s.inc ? '' : 'off'}" data-i="${i}"><label class="inc" title="Incluir esta lámina"><input type="checkbox" ${s.inc ? 'checked' : ''}></label>${vista(s)}<input class="tt" value="${esc(s.title)}" placeholder="Título de la lámina"><div class="chips"><span style="background:#1a1917;color:#fff">Lámina ${s.nro || i + 1}</span>${chips(s) || '<span>solo título</span>'}</div>${nota(s, i) ? `<div class="note">${nota(s, i)}</div>` : ''}${(s.avisos || []).length ? `<div class="av">⚠ No se pudo traer: ${esc([...new Set(s.avisos)].join(', '))}</div>` : ''}</div>`).join('')}</div>`,
      '<button data-back>← Volver</button><span class="sum"></span><span style="flex:1"></span><button class="go"></button>');
    const draw = () => { const n = S.filter(s => s.inc).length, g = $('.go', W); g.disabled = !n; g.textContent = `Crear ${n} lámina${n === 1 ? '' : 's'} →`; $('.sum', W).textContent = `${S.length} láminas en ${state.src.startsWith('el ') ? state.src : '«' + state.src + '»'}`; };
    $$('.sc', W).forEach(c => { const s = S[+c.dataset.i]; $('.inc input', c).onchange = e => { s.inc = e.target.checked; c.classList.toggle('off', !s.inc); draw(); }; $('.tt', c).oninput = e => { s.title = e.target.value; const mt = $('.lz h2', c); if (mt) mt.textContent = s.title; };
      const m = $('.mini', c), esc1 = () => m.style.setProperty('--mk', m.clientWidth / 1920); esc1(); m.onclick = () => { const b = c.classList.contains('big'); $$('.sc.big', W).forEach(x => { x.classList.remove('big'); const q = $('.mini', x); q.style.setProperty('--mk', q.clientWidth / 1920); }); if (!b) { c.classList.add('big'); c.scrollIntoView({ block: 'nearest' }); } esc1(); }; });
    S.forEach((s, i) => setTimeout(() => { const c = W && $(`.sc[data-i="${i}"]`, W); if (c) pintaGraficos(c, s); }, 30 + i * 25)); // los gráficos se pintan de a poco para no trabar la ventana
    const rp = $('.rp', W); if (rp) rp.onchange = () => { state.rp = rp.checked; };
    $('.ia', W).onchange = e => { state.ia = e.target.checked; };
    $('[data-back]', W).onclick = () => stepPick(); $('.go', W).onclick = create; draw();
  }
  async function create() {
    const S = state.slides.filter(s => s.inc); if (!S.length) return; W._busy = true;
    try { if (state.ia) await withIA(S, (t, p) => progress(t, p));
      const opt = Object.assign({}, state.opt, { reemplaza: !!state.rp }), c0 = state.slides[0];
      if (opt.placeholder && c0 && c0.cover && c0.title) opt.portadaTitulo = c0.title; // solo si la portada de la plantilla aún dice «Título de la presentación»
      const r = await build(S, opt, (t, p) => progress(t, p)); finish(r, (t, p, d) => progress(t, p, d));
    } catch (e) { W._busy = false; console.error(e); stepPick('No se pudo crear: ' + (e.message || e)); }
  }
  function open(opt) {
    if (!document.getElementById('imp-css')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'imp-css', textContent: CSS }));
    if (W) W.remove(); W = document.createElement('div'); W.className = 'imp'; W._ch = []; W.setAttribute('data-noedit', ''); document.body.appendChild(W);
    W.addEventListener('pointerdown', e => { if (e.target === W) close(); }); W.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); W.addEventListener('paste', e => e.stopPropagation(), true);
    const h1 = document.querySelector('.slide[id$="portada"] h1'); opt = Object.assign({}, opt || {}, { placeholder: !!(h1 && /t[ií]tulo de la presentaci[oó]n/i.test(h1.textContent)) });
    state = { opt, tab: 'ppt' }; stepPick(); if (opt.file) readFile(opt.file);
  }
  D.importar = { open, parseMd, readMd, readSlide, cleanHtml, readPptx, build };
})();
