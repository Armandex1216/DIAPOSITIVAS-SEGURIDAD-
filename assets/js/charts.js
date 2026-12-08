/* Tema de gráficos Hochschild + ayudas para crear/destruir gráficos al entrar/salir de una lámina */
(function () {
  if (!window.Chart) return;
  Chart.register(ChartDataLabels);
  Chart.defaults.font.family = 'Montserrat, system-ui, sans-serif';
  // nitidez en proyectores y pantallas grandes: el escenario 1920×1080 se escala, así que se dibuja con más resolución
  Chart.defaults.devicePixelRatio = Math.max(2, (window.devicePixelRatio || 1) * Math.max(1, Math.min(innerWidth / 1920, innerHeight / 1080)) );
  Chart.defaults.font.size = 20; Chart.defaults.color = '#4c4a46';
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.tooltip.backgroundColor = '#1a1917'; Chart.defaults.plugins.tooltip.padding = 14;
  Chart.defaults.plugins.tooltip.titleFont = { weight: '700', size: 18 }; Chart.defaults.plugins.tooltip.bodyFont = { size: 17 };
  Chart.defaults.plugins.datalabels = Object.assign(Chart.defaults.plugins.datalabels || {}, { display: false });
  /* ---------- efectos: sombra suave, total en el centro de las donas y animaciones de entrada ---------- */
  const shade = (hex, amt) => { const h = String(hex || '').replace('#', ''); if (!/^[0-9a-f]{6}$/i.test(h)) return hex; const n = parseInt(h, 16); const f = c => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt)))); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); };
  Chart.register({ id: 'hcShadow',
    beforeDatasetDraw(c) { if (c.config.options.hcShadow === false) return; const x = c.ctx; x.save(); x.shadowColor = 'rgba(40,30,10,.22)'; x.shadowBlur = 18; x.shadowOffsetY = 8; },
    afterDatasetDraw(c) { if (c.config.options.hcShadow === false) return; c.ctx.restore(); } });
  Chart.register({ id: 'hcCenter', // total que sube contando en el centro de la dona
    beforeInit(c) { c.$hcT0 = performance.now(); },
    afterDraw(c) { const o = c.config.options.hcCenter; if (!o || c.config.type !== 'doughnut') return; const m = c.getDatasetMeta(0); if (!m || !m.data[0]) return;
      const { x: cx, y: cy } = m.data[0], tot = (c.data.datasets[0].data || []).reduce((a, b) => a + (+b || 0), 0);
      const t = c.config.options.animation === false ? 1 : Math.min(1, (performance.now() - c.$hcT0) / 1500), e = 1 - Math.pow(1 - t, 3), v = Math.round(tot * e);
      const x = c.ctx, r = m.data[0].innerRadius || 80; x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1a1917';
      x.font = `900 ${Math.round(r * .62)}px Montserrat, sans-serif`; x.fillText(v.toLocaleString('es-PE'), cx, cy - r * .1);
      x.font = `700 ${Math.round(r * .2)}px Montserrat, sans-serif`; x.fillStyle = '#8d8a83'; x.fillText(o.label || 'TOTAL', cx, cy + r * .36); x.restore();
      if (t < 1) requestAnimationFrame(() => { try { c.draw(); } catch (e) { } }); } });
  const lum = hex => { const h = String(hex || '').replace('#', ''); if (!/^[0-9a-f]{6}$/i.test(h)) return 0; const n = parseInt(h, 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  Chart.register({ id: 'hcGauge', afterDraw(c) { const g = c.config.options.hcGauge; if (!g) return; const m = c.getDatasetMeta(0).data[0]; if (!m) return; const x = c.ctx;
      x.save(); x.textAlign = 'center'; x.fillStyle = '#1a1917'; x.font = `900 ${Math.round(m.outerRadius * .42)}px Montserrat`; x.textBaseline = 'alphabetic'; x.fillText(g.txt, m.x, m.y - m.outerRadius * .08);
      x.font = `700 ${Math.max(14, Math.round(m.outerRadius * .13))}px Montserrat`; x.fillStyle = '#6f6b63'; x.fillText(g.lab, m.x, m.y + m.outerRadius * .14); x.restore(); } });
  Chart.register({ id: 'hcStackTotal', // total encima (o a la derecha) de cada barra apilada
    afterDatasetsDraw(c) { const o = c.config.options; if (!o.hcStackTotal) return; const metas = c.data.datasets.map((_, i) => c.getDatasetMeta(i)).filter(m => !m.hidden && m.data.length); if (!metas.length) return;
      const horiz = o.indexAxis === 'y', x = c.ctx, n = c.data.labels.length, sz = o.hcStackTotal.size || 22;
      x.save(); x.font = `900 ${sz}px Montserrat, sans-serif`; x.fillStyle = '#1a1917'; x.textAlign = horiz ? 'left' : 'center'; x.textBaseline = horiz ? 'middle' : 'bottom';
      for (let i = 0; i < n; i++) { let tot = 0, edge = null, cross = null;
        metas.forEach(m => { const v = +c.data.datasets[m.index].data[i] || 0, el = m.data[i]; if (!el) return; tot += v; const p = el.getProps(['x', 'y'], false); if (v > 0) { edge = edge == null ? (horiz ? p.x : p.y) : (horiz ? Math.max(edge, p.x) : Math.min(edge, p.y)); } cross = horiz ? p.y : p.x; });
        if (!tot || edge == null) continue; const txt = tot.toLocaleString('es-PE');
        if (horiz) x.fillText(txt, edge + 10, cross); else x.fillText(txt, cross, edge - 8); }
      x.restore(); } });
  Chart.register({ id: 'hcWaffle', // cuadrícula de 100 cuadros: cada cuadro = 1 % del total; se llena cuadro por cuadro
    beforeInit(c) { c.$hcW0 = performance.now(); },
    afterDraw(c) { const o = c.config.options.hcWaffle; if (!o) return; const a = c.chartArea || { left: 0, top: 0, right: c.width, bottom: c.height }, x = c.ctx;
      const v = o.values.map(n => Math.max(0, +n || 0)), tot = v.reduce((p, q) => p + q, 0); if (!tot) return;
      const ex = v.map(n => n / tot * 100), cnt = ex.map(Math.floor); let rest = 100 - cnt.reduce((p, q) => p + q, 0);
      ex.map((e, i) => [e - Math.floor(e), i]).sort((p, q) => q[0] - p[0]).forEach(([, i]) => { if (rest > 0) { cnt[i]++; rest--; } });
      const cells = []; cnt.forEach((k, i) => { for (let j = 0; j < k; j++) cells.push(i); });
      const W = a.right - a.left, H = a.bottom - a.top, side = Math.min(H, W * .56), g = side / 10, pad = Math.max(3, g * .12), x0 = a.left + 10, y0 = a.top + (H - side) / 2;
      const t = c.config.options.animation === false ? 1 : Math.min(1, (performance.now() - c.$hcW0) / 1600), shown = Math.round(100 * (1 - Math.pow(1 - t, 2)));
      x.save();
      for (let k = 0; k < 100; k++) { const col = k % 10, row = Math.floor(k / 10), px = x0 + col * g, py = y0 + (9 - row) * g; // se llena de abajo hacia arriba
        x.fillStyle = k < shown ? o.colors[cells[k] % o.colors.length] : '#eee8dc'; const r = g * .18, w = g - pad;
        x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + w, r); x.arcTo(px + w, py + w, px, py + w, r); x.arcTo(px, py + w, px, py, r); x.arcTo(px, py, px + w, py, r); x.fill(); }
      // leyenda grande a la derecha: color, nombre, cantidad y %
      const lx = x0 + side + 40, lw = a.right - lx, n = o.labels.length, lh = Math.min(110, side / Math.max(1, n)), ly0 = y0 + (side - lh * n) / 2;
      o.labels.forEach((lab, i) => { const y = ly0 + i * lh, fade = Math.min(1, Math.max(0, (t * 1.6) - i * .15));
        x.globalAlpha = fade; x.fillStyle = o.colors[i % o.colors.length]; x.fillRect(lx, y + 8, 14, lh * .62);
        x.fillStyle = '#1a1917'; x.textBaseline = 'top'; x.font = `900 ${Math.round(Math.min(46, lh * .42))}px Montserrat, sans-serif`;
        x.fillText((o.pct ? (Math.round(v[i] * 10) / 10).toLocaleString('es-PE') + ' %' : Math.round(ex[i] * 10) / 10 + ' %'), lx + 30, y + 4);
        x.font = `700 ${Math.round(Math.min(22, lh * .22))}px Montserrat, sans-serif`; x.fillStyle = '#4c4a46';
        const txt = String(lab) + (o.pct ? '' : ' · ' + v[i].toLocaleString('es-PE')); x.fillText(txt.length * 11 > lw ? txt.slice(0, Math.floor(lw / 11)) + '…' : txt, lx + 30, y + lh * .48); });
      x.restore(); if (t < 1) requestAnimationFrame(() => { try { c.draw(); } catch (e) { } }); } });
  // aplica las animaciones y el estilo «Hochschild» a una configuración de Chart.js
  function fx(cfg) {
    const type = cfg.type, o = cfg.options = cfg.options || {}, ds = (cfg.data && cfg.data.datasets) || [];
    const ix = c => c.type === 'data' && c.mode === 'default' ? c.dataIndex : 0, di = c => c.type === 'data' && c.mode === 'default' ? c.datasetIndex : 0;
    if (type === 'doughnut' || type === 'pie') {
      o.animation = Object.assign({ animateRotate: true, animateScale: true, duration: 1700, easing: 'easeOutQuart' }, o.animation || {});
      if (o.hcCenter === undefined) o.hcCenter = { label: 'TOTAL' };
      ds.forEach(d => { const v = (d.data || []).map(Number), max = Math.max(...v); d.offset = v.map(x => x === max && v.length > 1 && !o.hcGauge ? 22 : 0); d.hoverOffset = 30; d.spacing = d.spacing == null ? 3 : d.spacing; d.borderRadius = d.borderRadius == null ? 8 : d.borderRadius; d.borderWidth = d.borderWidth == null ? 0 : d.borderWidth; });
    } else if (type === 'polarArea') {
      o.animation = Object.assign({ animateRotate: true, animateScale: true, duration: 1800, easing: 'easeOutBack' }, o.animation || {});
      ds.forEach(d => { d.borderWidth = 3; d.borderColor = '#fff'; d.hoverOffset = 18; });
    } else if (type === 'radar') {
      o.animation = Object.assign({ duration: 1600, easing: 'easeOutElastic' }, o.animation || {});
      ds.forEach(d => { const col = d.borderColor || '#c39531'; d.backgroundColor = shade(col, .55) + '88'; d.borderWidth = 4; d.pointRadius = 7; d.pointBackgroundColor = col; d.pointBorderColor = '#fff'; d.pointBorderWidth = 3; });
    } else if (type === 'line') {
      const n = Math.max(1, ...ds.map(d => (d.data || []).length)), step = Math.min(90, 1600 / n);
      o.animations = Object.assign({ x: { type: 'number', easing: 'linear', duration: step, from: NaN, delay: c => c.type === 'data' && !c.xStarted ? (c.xStarted = true, c.index * step) : 0 },
        y: { type: 'number', easing: 'easeOutQuad', duration: step, from: c => c.index === 0 ? c.chart.scales.y.getPixelForValue(0) : c.chart.getDatasetMeta(c.datasetIndex).data[c.index - 1].getProps(['y'], true).y, delay: c => c.type === 'data' && !c.yStarted ? (c.yStarted = true, c.index * step) : 0 } }, o.animations || {});
      ds.forEach(d => { const col = d.borderColor || '#c39531', v = (d.data || []).map(Number), max = Math.max(...v);
        d.borderWidth = d.borderWidth || 5; d.tension = .25; d.cubicInterpolationMode = 'monotone'; d.clip = false; d.fill = d.fill == null ? 'origin' : d.fill;
        const solid = d.hcSolid; d.backgroundColor = c => { const a = c.chart.chartArea; if (!a) return shade(col, .7); const g = c.chart.ctx.createLinearGradient(0, a.top, 0, a.bottom); g.addColorStop(0, shade(col, solid ? .1 : .45) + (solid ? 'ee' : 'aa')); g.addColorStop(1, shade(col, solid ? .55 : .9) + (solid ? '88' : '11')); return g; };
        d.pointRadius = v.map(x => x === max ? 11 : x === 0 ? 8 : 6); d.pointHoverRadius = 13; d.pointBorderWidth = 3; d.pointBorderColor = '#fff';
        d.pointBackgroundColor = v.map(x => x === max ? '#c39531' : x === 0 ? '#e11d1d' : col); });
    } else if (type === 'bar') {
      o.animation = Object.assign({ duration: 1100, easing: 'easeOutBack', delay: c => ix(c) * 110 + di(c) * 200 }, o.animation || {});
      const horiz = o.indexAxis === 'y', stacked = !!(o.scales && ((o.scales.x && o.scales.x.stacked) || (o.scales.y && o.scales.y.stacked)));
      if (stacked && !o.hcRaw) { // cantidad dentro de cada nivel y total encima de la barra
        if (o.hcStackTotal === undefined) o.hcStackTotal = {}; o.layout = o.layout || {}; o.layout.padding = Object.assign({}, o.layout.padding || {}, horiz ? { right: 70 } : { top: 46 });
        ds.forEach(d => { const col = Array.isArray(d.backgroundColor) ? d.backgroundColor[0] : d.backgroundColor;
          d.datalabels = Object.assign({}, d.datalabels || {}, { display: c => +c.dataset.data[c.dataIndex] > 0, anchor: 'center', align: 'center', clamp: true, color: lum(col) > .62 ? '#1a1917' : '#fff', font: { weight: '900', size: 22 }, formatter: v => (+v).toLocaleString('es-PE') }); });
      }
      ds.forEach(d => { const base = d.backgroundColor; if (typeof base === 'function' || Array.isArray(base)) { if (Array.isArray(base)) d.backgroundColor = c => grad(c, base[c.dataIndex % base.length], horiz); return; } d.backgroundColor = c => grad(c, base, horiz); if (d.borderRadius == null) d.borderRadius = 10; if (!stacked) d.borderSkipped = false; });
    }
    // escalas: números enteros cuando todos los datos lo son; espacio arriba para la etiqueta del máximo
    if (o.scales) { const ints = ds.every(d => (d.data || []).every(v => v == null || Number.isInteger(+v)));
      Object.values(o.scales).forEach(sc => { if (sc && ints) sc.ticks = Object.assign({ precision: 0 }, sc.ticks || {}); }); }
    if (type === 'line') { o.layout = o.layout || {}; o.layout.padding = Object.assign({}, o.layout.padding || {}, { top: 44, right: 34 }); }
    return cfg;
  }
  function grad(c, col, horiz) { const a = c.chart.chartArea; if (!a || typeof col !== 'string') return col; const g = horiz ? c.chart.ctx.createLinearGradient(a.left, 0, a.right, 0) : c.chart.ctx.createLinearGradient(0, a.bottom, 0, a.top); g.addColorStop(0, col); g.addColorStop(1, shade(col, .28)); return g; }
  const HC = window.HC = {
    gold: '#c39531', goldD: '#9a7422', goldL: '#e8c97f', char: '#2b2a28', gray: '#b4b5b7', grid: 'rgba(60,50,30,.09)',
    ok: '#1f9d5c', warn: '#e6a316', bad: '#d23c3c', blue: '#2f6db5', violet: '#7a5bd6', lime: '#c6d800',
    zone: { Presa: '#2f6db5', Selene: '#e07b39', Pallancata: '#1f9d8a' },
    lvl: { BAJO: '#9aa7b6', MEDIO: '#e6a316', ALTO: '#d23c3c' },
    charts: {}, fx, shade,
    grad(ctx, a, b, h = 700) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); return g; },
    // crea al entrar a la lámina (para que la animación se repita) y destruye al salir.
    // def (opcional) = datos por defecto {labels:[], series:[{name, values:[]}]}; si se da, el gráfico se puede editar en modo edición.
    bind(slideId, canvasId, make, def) {
      const getData = () => def ? JSON.parse(JSON.stringify((DECK.store.charts[canvasId]) || def)) : null;
      const build = (anim = true, over) => { const cv = document.getElementById(canvasId); if (!cv) return; if (HC.charts[canvasId]) HC.charts[canvasId].destroy(); const k = HC.kindOf(canvasId), mk = k ? HC.maker(k, HC.defColors[canvasId]) : make; const cfg = fx(mk(cv.getContext('2d'), over || getData())); if (!anim) { cfg.options = cfg.options || {}; cfg.options.animation = false; cfg.options.animations = false; } HC.charts[canvasId] = new Chart(cv, cfg); };
      HC.builders[canvasId] = build; HC.defs[canvasId] = def; HC.getData[canvasId] = getData;
      DECK.on(slideId, 'enter', () => setTimeout(() => build(!DECK.editing()), DECK.editing() ? 50 : 450));
      DECK.on(slideId, 'edit', () => build(false));
      DECK.on(slideId, 'leave', () => setTimeout(() => { if (HC.charts[canvasId]) { HC.charts[canvasId].destroy(); delete HC.charts[canvasId]; } }, 900));
      DECK.on(slideId, 'print', () => build(false));
      if (def) { const cv = document.getElementById(canvasId); const box = cv && cv.closest('.chartbox'); if (box) { const b = document.createElement('button'); b.className = 'data-btn'; b.textContent = '✎ Datos del gráfico'; b.onclick = e => { e.stopPropagation(); HC.editData(canvasId); }; box.appendChild(b);
        const t = document.createElement('button'); t.className = 'data-btn kind-btn'; t.textContent = '◐ Tipo de gráfico'; t.onclick = e => { e.stopPropagation(); HC.kindMenu(canvasId, t); }; box.appendChild(t); } }
      if (document.getElementById(slideId).classList.contains('active')) setTimeout(() => build(true), 700);
    },
    builders: {}, defs: {}, getData: {}, colorable: {}, defColors: {},
    PALETAS: [
      { n: 'Riesgo', c: ['#1f9d5c', '#f6c343', '#e11d1d', '#1f5fa8', '#8d8a83'], byName: t => /bajo|cerrad|segur|bien|ok|cumpl|mismo d/i.test(t) ? '#1f9d5c' : /medio|proceso|pendien|1 a 2|1 d/i.test(t) ? '#f6c343' : /alto|abiert|desv|critic|más de|7 d|vencid/i.test(t) ? '#e11d1d' : '' },
      { n: 'Hochschild', c: ['#c39531', '#1a1917', '#8d8a83', '#e8c97f', '#9a7422', '#4c4a46'] },
      { n: 'Corporativo', c: ['#1f5fa8', '#c39531', '#7f95c3', '#1a1917', '#2f6db5', '#8d8a83'] },
      { n: 'Vivos', c: ['#e11d1d', '#e07b39', '#f6c343', '#1f9d5c', '#1f5fa8', '#6b46c1'] },
      { n: 'Océano', c: ['#0f766e', '#14b8a6', '#1f5fa8', '#60a5fa', '#1e3a8a', '#5eead4'] },
      { n: 'Suaves', c: ['#7fb3d5', '#82c9a0', '#f7d774', '#f19c9c', '#b4a7d6', '#f6b26b'] },
      { n: 'Grises', c: ['#c39531', '#4c4a46', '#8d8a83', '#b4b5b7', '#2b2a28', '#d6d3cc'] },
    ],
    COLORES: ['#1f9d5c', '#16a34a', '#82c9a0', '#f6c343', '#e6a316', '#e07b39', '#e11d1d', '#d23c3c', '#f19c9c', '#1f5fa8', '#2f6db5', '#7f95c3', '#0f766e', '#14b8a6', '#6b46c1', '#c39531', '#9a7422', '#e8c97f', '#1a1917', '#4c4a46', '#8d8a83', '#b4b5b7', '#d6d3cc', '#ffffff'],
    /* ---------- tipo de gráfico elegido por el usuario: la misma data en otra forma ---------- */
    KINDS: { split: ['▭', 'Barra de proporción'], waffle: ['▦', 'Cuadrícula de 100'], donut: ['◍', 'Dona'], pie: ['◕', 'Pastel'], polar: ['✺', 'Área polar'], bar: ['▮', 'Barras'], hbar: ['▬', 'Barras horizontales'], line: ['⟋', 'Líneas'], radar: ['⬡', 'Radar'], stack: ['▤', 'Barras apiladas'], hstack: ['☰', 'Apiladas horizontales'], stack100: ['▥', 'Apiladas al 100 %'], area: ['◭', 'Área'], combo: ['⫶', 'Barras + línea'], gauge: ['◠', 'Medidor (semicírculo)'] },
    kindOf(id) { const t = DECK.store.meta && DECK.store.meta.tipos; return (t && t[id]) || null; },
    setKind(id, k) { const m = DECK.store.meta; m.tipos = Object.assign({}, m.tipos || {}); if (k) m.tipos[id] = k; else delete m.tipos[id]; HC.colorable[id] = (HC.LABEL_KINDS || []).includes(k) ? 'label' : HC.colorable0[id] || HC.colorable[id]; DECK.persist(); if (HC.builders[id]) HC.builders[id](true); },
    colorable0: {},
    kindMenu(id, btn) {
      let m = document.querySelector('.kind-pop'); if (m) { m.remove(); if (m.dataset.id === id) return; }
      const d = HC.getData[id] ? HC.getData[id]() : null, multi = d && d.series.length > 1, cur = HC.kindOf(id);
      m = document.createElement('div'); m.className = 'kind-pop'; m.dataset.id = id;
      m.innerHTML = `<b>Mostrar la misma data como</b>${Object.entries(HC.KINDS).filter(([k]) => k !== 'stack' || multi).map(([k, [ic, n]]) => `<button data-k="${k}" class="${k === cur ? 'on' : ''}"><i>${ic}</i>${n}</button>`).join('')}<button data-k="" class="${cur ? '' : 'on'}"><i>↺</i>Original</button>${multi ? '<small>Dona, pastel y área polar muestran la primera serie.</small>' : ''}`;
      btn.closest('.chartbox').appendChild(m); if (HC.colorable0[id] == null) HC.colorable0[id] = HC.colorable[id];
      m.onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-k]'); if (!b) return; m.remove(); HC.setKind(id, b.dataset.k || null); DECK.toast('Tipo de gráfico: ' + (b.dataset.k ? HC.KINDS[b.dataset.k][1] : 'original'), 1500); };
      setTimeout(() => document.addEventListener('click', function off() { m.remove(); document.removeEventListener('click', off); }), 0);
    },
    maker(kind, cols0) {
      const cols = cols0 && cols0.length ? cols0 : ['#c39531', '#2f6db5', '#1f9d5c', '#d23c3c', '#e6a316', '#6b46c1', '#8d8a83'];
      const fmt = v => v == null ? '' : (Math.round(v * 100) / 100).toLocaleString('es-PE');
      return (ctx, d) => {
        const C = d.colors && d.colors.length ? d.colors : cols, one = d.series.length === 1; let pc = d.pct ? ' %' : '';
        const perLabel = d.labels.map((_, i) => C[i % C.length]);
        if (kind === 'waffle') return { type: 'bar', data: { labels: [], datasets: [] }, options: { maintainAspectRatio: false, hcShadow: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } },
          hcWaffle: { labels: d.labels, values: d.series[0].values, colors: perLabel, pct: !!d.pct } } };
        if (kind === 'split') { // una sola barra al 100 %: cada parte con su nombre, cantidad y %
          const v = d.series[0].values.map(n => +n || 0), tot = v.reduce((a, b) => a + b, 0), sh = v.map(n => tot ? n / tot * 100 : 0);
          return { type: 'bar', data: { labels: [''], datasets: d.labels.map((l, i) => ({ label: l, data: [sh[i]], backgroundColor: perLabel[i], borderRadius: 0, borderSkipped: false, barThickness: 160, borderColor: '#fff', borderWidth: { left: i ? 3 : 0 },
            datalabels: { display: sh[i] > 7, anchor: 'center', align: 'center', textAlign: 'center', color: '#fff',
              font: { weight: '900', size: sh[i] > 14 ? 34 : 20, lineHeight: 1.2 }, formatter: () => (Math.round(sh[i] * 10) / 10).toLocaleString('es-PE') + ' %' + (d.pct ? '' : '\n' + fmt(v[i])) } })) },
            options: { maintainAspectRatio: false, indexAxis: 'y', hcRaw: true, hcStackTotal: false, layout: { padding: { top: 10, bottom: 10, right: 20 } },
              plugins: { legend: { display: true, position: 'bottom', labels: { font: { size: 18, weight: '700' }, padding: 20, generateLabels: ch => ch.data.datasets.map((x, i) => ({ text: `${x.label}: ${fmt(v[i])}${pc}`, fillStyle: perLabel[i], strokeStyle: perLabel[i], pointStyle: 'rectRounded', datasetIndex: i })) } }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmt(v[c.datasetIndex])}${pc} (${Math.round(c.raw * 10) / 10} %)` } } },
              scales: { x: { stacked: true, max: 100, display: false }, y: { stacked: true, display: false } } } };
        }
        if (kind === 'donut' || kind === 'pie' || kind === 'polar') {
          const v = d.series[0].values, tot = v.reduce((a, b) => a + (+b || 0), 0), share = x => tot ? Math.round(x / tot * 1000) / 10 : 0;
          const lab = kind === 'donut'
            ? { display: c => +c.dataset.data[c.dataIndex] > 0, anchor: 'end', align: 'end', offset: 8, textAlign: 'center', color: '#1a1917', font: { weight: '800', size: 16 }, formatter: (x, c) => String(c.chart.data.labels[c.dataIndex]).toUpperCase() + '\n' + fmt(x) + pc }
            : { display: c => +c.dataset.data[c.dataIndex] > 0, anchor: 'center', align: 'center', textAlign: 'center', color: '#fff', textStrokeColor: 'rgba(0,0,0,.35)', textStrokeWidth: 3, font: { weight: '900', size: 20 }, formatter: x => fmt(x) + pc + (kind === 'pie' && !d.pct ? '\n' + share(x) + ' %' : '') };
          const cfg = { type: kind === 'donut' ? 'doughnut' : kind === 'pie' ? 'pie' : 'polarArea', data: { labels: d.labels, datasets: [{ label: d.series[0].name, data: v, backgroundColor: perLabel, borderColor: '#fff', borderWidth: 3 }] },
            options: { maintainAspectRatio: false, layout: { padding: kind === 'donut' ? { top: 60, bottom: 60, left: 120, right: 120 } : { top: 20, bottom: 20 } },
              plugins: { legend: { display: kind !== 'donut', position: 'right', labels: { font: { size: 18, weight: '700' }, padding: 16 } }, tooltip: { callbacks: { label: c => ` ${c.label}: ${fmt(c.raw)}${pc} (${share(c.raw)} %)` } }, datalabels: lab } } };
          if (kind === 'donut') cfg.options.cutout = '52%';
          if (kind === 'polar') cfg.options.scales = { r: { ticks: { display: false }, grid: { color: 'rgba(60,50,30,.12)' }, angleLines: { display: false } } };
          return cfg;
        }
        if (kind === 'gauge') { // medidor: el primer valor sobre el máximo (por defecto 100)
          const v = +d.series[0].values[0] || 0, mx = +d.max || (d.pct || v <= 100 ? 100 : v), p = Math.max(0, Math.min(v, mx)), col = C[0];
          return { type: 'doughnut', data: { labels: [d.labels[0] || '', ''], datasets: [{ data: [p, mx - p], backgroundColor: [col, '#e9e4d8'], borderWidth: 0, borderRadius: 10 }] },
            options: { maintainAspectRatio: false, circumference: 180, rotation: -90, cutout: '70%', layout: { padding: { top: 10, bottom: 10, left: 20, right: 20 } }, hcShadow: false, hcCenter: false,
              plugins: { legend: { display: false }, tooltip: { enabled: false }, datalabels: { display: false } }, hcGauge: { txt: fmt(v) + pc, lab: d.labels[0] || '', col } } };
        }
        const ex = HC.maker2(kind, d, C, perLabel, fmt, pc); if (ex) return ex;
        const horiz = kind === 'hbar' || kind === 'hstack', stack = kind === 'stack' || kind === 'hstack' || kind === 'stack100';
        if (kind === 'stack100') { const tot = d.labels.map((_, j) => d.series.reduce((a, s) => a + (+s.values[j] || 0), 0)); d = Object.assign({}, d, { pct: true, series: d.series.map(s => ({ name: s.name, values: s.values.map((x, j) => tot[j] ? Math.round((+x || 0) / tot[j] * 1000) / 10 : 0) })) }); pc = ' %'; }
        const ds = d.series.map((s, i) => ({ label: s.name, data: s.values, borderColor: one && kind !== 'line' && kind !== 'radar' ? perLabel : C[i % C.length],
          backgroundColor: one && (kind === 'bar' || kind === 'hbar') ? perLabel : C[i % C.length],
          datalabels: { display: c => c.dataset.data[c.dataIndex] != null && (stack ? +c.dataset.data[c.dataIndex] > 0 : true), anchor: stack ? 'center' : 'end', align: stack ? 'center' : horiz ? 'right' : 'top', offset: 4, color: stack ? '#fff' : '#1a1917', font: { weight: '800', size: 18 }, formatter: x => fmt(x) + pc } }));
        if (kind === 'line' || kind === 'radar') ds.forEach((x, i) => { x.borderColor = C[i % C.length]; });
        if (kind === 'area') ds.forEach((x, i) => { const c = C[i % C.length]; Object.assign(x, { fill: 'origin', hcSolid: true, backgroundColor: c + '99', borderColor: c, borderWidth: 4, tension: .35, pointRadius: 6, pointBackgroundColor: c }); });
        if (kind === 'line') ds.forEach(x => Object.assign(x, { fill: false, borderWidth: 4, tension: .3, pointRadius: 7, pointBackgroundColor: x.borderColor }));
        if (kind === 'combo') ds.forEach((x, i) => { const c = C[i % C.length]; if (i) Object.assign(x, { type: 'line', borderColor: c, backgroundColor: c, borderWidth: 4, tension: .3, pointRadius: 7, order: 0, datalabels: Object.assign({}, x.datalabels, { align: 'top' }) }); else Object.assign(x, { order: 1, borderRadius: 8, backgroundColor: c, datalabels: Object.assign({}, x.datalabels, { anchor: 'center', align: 'center', color: '#fff' }) }); });
        if (!['line', 'area', 'radar', 'combo'].includes(kind)) ds.forEach(x => { x.borderRadius = stack ? 4 : 8; x.borderSkipped = false; });
        const cfg = { type: kind === 'line' || kind === 'area' ? 'line' : kind === 'radar' ? 'radar' : 'bar', data: { labels: d.labels, datasets: ds },
          options: { maintainAspectRatio: false, indexAxis: horiz ? 'y' : 'x', layout: { padding: { top: 30, right: horiz ? 70 : 30 } },
            plugins: { legend: { display: !one || stack || kind === 'combo', position: 'top', labels: { font: { size: 17, weight: '700' } } } } } };
        if (kind === 'radar') { cfg.options.scales = { r: { beginAtZero: true, ticks: { display: false }, grid: { color: 'rgba(60,50,30,.14)' }, pointLabels: { font: { size: 18, weight: '700' }, color: '#1a1917' } } }; ds.forEach(x => x.datalabels = { display: false }); }
        else cfg.options.scales = { x: HC.axis({ stacked: stack, beginAtZero: true, grid: { display: horiz } }), y: HC.axis({ stacked: stack, beginAtZero: true, grid: { display: !horiz } }) };
        if (kind === 'stack100') { const ax = horiz ? 'x' : 'y'; cfg.options.scales[ax].max = 100; cfg.options.hcStackTotal = false; }
        return cfg;
      };
    },
    editData(id) {
      const data = HC.getData[id](); let m = document.querySelector('.modal'); if (!m) { m = document.createElement('div'); m.className = 'modal'; document.body.appendChild(m); }
      const cm = HC.colorable[id], dc = HC.defColors[id] || ['#c39531', '#2f6db5', '#1f9d5c', '#d23c3c', '#e6a316', '#6b46c1', '#8d8a83']; const col = i => (data.colors && data.colors[i]) || dc[i % dc.length];
      const render = () => {
        m.innerHTML = `<div class="mbox"><h4 class="mdrag">Datos del gráfico <small>· arrastre aquí para mover el panel</small></h4><p>El gráfico se actualiza mientras escribe. Use punto para decimales (ej. 95.07).</p><div class="mpal"><span>Paletas</span>${HC.PALETAS.map((p, k) => `<button data-pal="${k}" title="${p.n}">${p.c.slice(0, 6).map(c => `<i style="background:${c}"></i>`).join('')}<small>${p.n}</small></button>`).join('')}</div><div class="mtab"><table><thead><tr><th>Etiqueta</th>${data.series.map((s, j) => `<th><input data-sn="${j}" value="${s.name.replace(/"/g, '&quot;')}">${cm === 'series' ? `<button class="msw" data-cs="${j}" data-val="${col(j)}" style="background:${col(j)}" title="Color de la serie"></button>` : ''}</th>`).join('')}${cm === 'label' ? '<th>Color</th>' : ''}${data.dentro ? '<th>Texto dentro</th>' : ''}<th></th></tr></thead><tbody>${data.labels.map((l, i) => `<tr><td><input data-l="${i}" value="${String(l).replace(/"/g, '&quot;')}"></td>${data.series.map((s, j) => `<td><input data-v="${i}:${j}" value="${s.values[i] ?? ''}" inputmode="decimal"></td>`).join('')}${cm === 'label' ? `<td><button class="msw" data-cl="${i}" data-val="${col(i)}" style="background:${col(i)}" title="Color"></button></td>` : ''}${data.dentro ? `<td><input data-in="${i}" value="${String(data.dentro[i] ?? '').replace(/"/g, '&quot;')}"></td>` : ''}<td><button data-del="${i}" title="Quitar fila">✕</button></td></tr>`).join('')}</tbody></table></div>
        <div class="macts"><button data-m="add">+ Fila</button><button data-m="sadd" title="Agregar una columna de datos (serie)">+ Serie</button>${data.series.length > 1 ? '<button data-m="sdel" title="Quitar la última serie">− Serie</button>' : ''}<button data-m="paste" title="Copie las celdas en Excel (con encabezados) y péguelas aquí">📋 Pegar desde Excel</button><span style="flex:1"></span><button data-m="reset">Restablecer</button><button data-m="cancel">Cancelar</button><button data-m="ok" class="ok">Guardar</button></div></div>`;
      };
      const read = () => { m.querySelectorAll('[data-l]').forEach(i => data.labels[+i.dataset.l] = i.value); m.querySelectorAll('[data-sn]').forEach(i => data.series[+i.dataset.sn].name = i.value); m.querySelectorAll('[data-v]').forEach(i => { const [r, c] = i.dataset.v.split(':').map(Number); const t = i.value.trim().replace(',', '.'); data.series[c].values[r] = t === '' ? null : parseFloat(t); }); const cs = [...m.querySelectorAll('[data-cl],[data-cs]')]; if (cs.length) data.colors = cs.map(i => i.dataset.val || i.value); m.querySelectorAll('[data-in]').forEach(i => { data.dentro[+i.dataset.in] = i.value; }); };
      const live = () => { read(); HC.builders[id](false, JSON.parse(JSON.stringify(data))); };
      render(); m.classList.add('on'); m.oninput = live;
      m.onpointerdown = e => { const h = e.target.closest('.mdrag'); if (!h) return; const box = m.querySelector('.mbox'), r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
        const mv = ev => { box.style.position = 'fixed'; box.style.left = (ev.clientX - dx) + 'px'; box.style.top = (ev.clientY - dy) + 'px'; box.style.margin = 0; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); };
      m.onclick = e => { const b = e.target.closest('button'); if (e.target === m) { m.classList.remove('on'); HC.builders[id](false); return; } if (!b) return;
        // paletas predefinidas (como en Canva): «Riesgo» pone verde/amarillo/rojo según el nombre (Bajo, Medio, Alto, Cerrado, Abierto…)
        const sws = [...m.querySelectorAll('.msw')], setSw = (el, c) => { el.dataset.val = c; el.style.background = c; };
        if (b.dataset.pal != null) { const P = HC.PALETAS[+b.dataset.pal]; sws.forEach((el, k) => { const name = el.dataset.cl != null ? data.labels[+el.dataset.cl] : (data.series[+el.dataset.cs] || {}).name; setSw(el, (P.byName && P.byName(String(name || ''))) || P.c[k % P.c.length]); }); live(); return; }
        if (b.classList.contains('msw')) { m.querySelectorAll('.msw-pop').forEach(x => x.remove()); const pop = document.createElement('div'); pop.className = 'msw-pop'; pop.innerHTML = HC.COLORES.map(c => `<button data-pick="${c}" style="background:${c}" title="${c}"></button>`).join(''); m.appendChild(pop); const rr = b.getBoundingClientRect(); pop.style.left = Math.min(innerWidth - 200, rr.left) + 'px'; pop.style.top = Math.min(innerHeight - 150, rr.bottom + 6) + 'px'; pop._sw = b; return; }
        if (b.dataset.pick) { const pop = b.closest('.msw-pop'); setSw(pop._sw, b.dataset.pick); pop.remove(); live(); return; }
        if (b.dataset.del != null) { read(); const i = +b.dataset.del; data.labels.splice(i, 1); data.series.forEach(s => s.values.splice(i, 1)); if (cm === 'label' && data.colors) data.colors.splice(i, 1); if (data.dentro) data.dentro.splice(i, 1); render(); live(); }
        else if (b.dataset.m === 'sadd') { read(); data.series.push({ name: 'Serie ' + (data.series.length + 1), values: data.labels.map(() => 0) }); render(); live(); }
        else if (b.dataset.m === 'sdel') { read(); if (data.series.length > 1) data.series.pop(); render(); live(); }
        else if (b.dataset.m === 'paste') { const go = t => { const g = HC.parseGrid(t); if (!g) { DECK.toast('No se reconocieron los datos: copie desde Excel incluyendo la fila de encabezados', 4200); return; } data.labels = g.labels; data.series = g.series; if (data.dentro) data.dentro = g.labels.map(() => ''); if (cm === 'label' && data.colors) data.colors = g.labels.map((_, i) => data.colors[i] || dc[i % dc.length]); render(); live(); DECK.toast('Datos pegados: ' + g.labels.length + ' filas · ' + g.series.length + ' series', 2400); };
          const ask = () => { const v = prompt('Pegue aquí las celdas copiadas de Excel (Ctrl+V) y pulse Aceptar.\nPrimera fila: nombres de las series · primera columna: etiquetas'); if (v) go(v); };
          if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(t => HC.parseGrid(t) ? go(t) : ask(), ask); else ask(); }
        else if (b.dataset.m === 'add') { read(); data.labels.push('Nuevo'); data.series.forEach(s => s.values.push(0)); render(); live(); }
        else if (b.dataset.m === 'cancel') { m.classList.remove('on'); HC.builders[id](false); }
        else if (b.dataset.m === 'reset') { delete DECK.store.charts[id]; DECK.persist(); m.classList.remove('on'); HC.builders[id](false); DECK.toast('Datos originales restablecidos'); }
        else if (b.dataset.m === 'ok') { read(); DECK.store.charts[id] = data; DECK.persist(); m.classList.remove('on'); HC.builders[id](true); DECK.toast('Gráfico actualizado'); } };
    },
    axis(o = {}) { return Object.assign({ grid: { color: HC.grid, drawTicks: false }, border: { display: false }, ticks: { padding: 10, font: { size: 19, weight: '600' } } }, o); },
    refLine(value, label, color = '#2b2a28', horizontal = false) {
      return { id: 'ref' + Math.random(), afterDatasetsDraw(c) { const s = horizontal ? c.scales.x : c.scales.y, a = c.chartArea, x = c.ctx, p = s.getPixelForValue(value);
        x.save(); x.strokeStyle = color; x.lineWidth = 3; x.setLineDash([12, 8]); x.beginPath(); if (horizontal) { x.moveTo(p, a.top - 6); x.lineTo(p, a.bottom); } else { x.moveTo(a.left, p); x.lineTo(a.right, p); } x.stroke(); x.setLineDash([]);
        x.fillStyle = color; x.font = '800 19px Montserrat'; if (horizontal) { x.textAlign = 'center'; x.fillText(label, p, a.top - 14); } else { x.textAlign = 'left'; x.textBaseline = 'middle'; const parts = String(label).split('|'); parts.forEach((t, k) => x.fillText(t, a.right + 14, p + (k - (parts.length - 1) / 2) * 24)); } x.restore(); } };
    }
  };
  /* ================= 10 gráficos más (25 en total) =================
     pareto, cascada, dispersión, burbujas, embudo, mapa de calor, mapa de árbol, área apilada, viñeta (real vs meta) e histograma.
     Usan el mismo formato de datos {labels, series:[{name, values}]} y se editan en «✎ Datos del gráfico». */
  Object.assign(HC.KINDS, { pareto: ['⫽', 'Pareto (80/20)'], waterfall: ['⧉', 'Cascada'], scatter: ['⁘', 'Dispersión'], bubble: ['◌', 'Burbujas'], funnel: ['⏷', 'Embudo'], heatmap: ['▩', 'Mapa de calor'], treemap: ['▧', 'Mapa de árbol'], stackarea: ['◮', 'Área apilada'], bullet: ['⊢', 'Real vs meta (viñeta)'], histogram: ['▙', 'Histograma'] });
  HC.LABEL_KINDS = ['donut', 'pie', 'polar', 'split', 'waffle', 'gauge', 'funnel', 'treemap'];
  const easeT = (c, key, ms) => { if (c.config.options.animation === false) return 1; if (!c[key]) c[key] = performance.now(); return Math.min(1, (performance.now() - c[key]) / ms); };
  const rr = (x, px, py, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); };
  const fitTxt = (x, t, w) => { t = String(t == null ? '' : t); if (x.measureText(t).width <= w) return t; while (t.length > 1 && x.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; };
  // mapa de calor: filas = series, columnas = etiquetas; color más intenso = valor más alto
  Chart.register({ id: 'hcHeat', afterDraw(c) { const o = c.config.options.hcHeat; if (!o) return; const a = c.chartArea || { left: 0, top: 0, right: c.width, bottom: c.height }, x = c.ctx;
    const R = o.rows.length, K = o.cols.length; if (!R || !K) return; const all = o.rows.flatMap(r => r.values.map(v => +v || 0)), mx = Math.max(1, ...all), mn = Math.min(0, ...all);
    const lw = Math.min(260, (a.right - a.left) * .22), th = 44, gw = (a.right - a.left - lw) / K, gh = (a.bottom - a.top - th) / R, t = easeT(c, '$hcH0', 1200);
    x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
    o.cols.forEach((l, j) => { x.font = `700 ${Math.min(18, gw * .2)}px Montserrat, sans-serif`; x.fillStyle = '#4c4a46'; x.fillText(fitTxt(x, l, gw - 6), a.left + lw + gw * (j + .5), a.top + th / 2); });
    o.rows.forEach((r, i) => { const y = a.top + th + i * gh; x.textAlign = 'right'; x.font = `800 ${Math.min(20, gh * .3)}px Montserrat, sans-serif`; x.fillStyle = '#1a1917'; x.fillText(fitTxt(x, r.name, lw - 16), a.left + lw - 14, y + gh / 2); x.textAlign = 'center';
      o.cols.forEach((_, j) => { const v = r.values[j], k = Math.max(0, Math.min(1, ((+v || 0) - mn) / (mx - mn || 1))), show = Math.min(1, Math.max(0, t * 2 - (i * K + j) / (R * K)));
        x.globalAlpha = show; x.fillStyle = o.scale ? o.scale(k) : shade(o.color, .92 - k * .92); rr(x, a.left + lw + gw * j + 3, y + 3, gw - 6, gh - 6, 8); x.fill();
        x.fillStyle = o.scale ? '#1a1917' : (k > .55 ? '#fff' : '#1a1917'); x.font = `900 ${Math.min(26, gh * .36, gw * .3)}px Montserrat, sans-serif`; if (v != null && v !== '') x.fillText((+v).toLocaleString('es-PE') + (o.pct ? '%' : ''), a.left + lw + gw * (j + .5), y + gh / 2); x.globalAlpha = 1; }); });
    x.restore(); if (t < 1) requestAnimationFrame(() => { try { c.draw(); } catch (e) { } }); } });
  // mapa de árbol: rectángulos proporcionales al valor (algoritmo «squarify»)
  function squarify(items, X, Y, W, H) { const out = [], tot = items.reduce((s, i) => s + i.v, 0); if (!tot || W <= 0 || H <= 0) return out; const sc = W * H / tot; let rest = items.map(i => Object.assign({}, i, { a: i.v * sc }));
    const worst = (row, w) => { const s = row.reduce((p, q) => p + q.a, 0), mx = Math.max(...row.map(r => r.a)), mn = Math.min(...row.map(r => r.a)); return Math.max(w * w * mx / (s * s), s * s / (w * w * mn)); };
    while (rest.length) { const w = Math.min(W, H); const row = [rest[0]]; let k = 1; while (k < rest.length && worst(row.concat(rest[k]), w) <= worst(row, w)) row.push(rest[k++]);
      const s = row.reduce((p, q) => p + q.a, 0); if (W >= H) { const cw = s / H; let yy = Y; row.forEach(r => { const hh = r.a / cw; out.push(Object.assign(r, { x: X, y: yy, w: cw, h: hh })); yy += hh; }); X += cw; W -= cw; }
      else { const ch = s / W; let xx = X; row.forEach(r => { const ww = r.a / ch; out.push(Object.assign(r, { x: xx, y: Y, w: ww, h: ch })); xx += ww; }); Y += ch; H -= ch; } rest = rest.slice(k); }
    return out; }
  Chart.register({ id: 'hcTree', afterDraw(c) { const o = c.config.options.hcTree; if (!o) return; const a = c.chartArea || { left: 0, top: 0, right: c.width, bottom: c.height }, x = c.ctx;
    const items = o.labels.map((l, i) => ({ l, v: Math.max(0, +o.values[i] || 0), c: o.colors[i % o.colors.length] })).filter(i => i.v > 0).sort((p, q) => q.v - p.v), tot = items.reduce((s, i) => s + i.v, 0);
    const rects = squarify(items, a.left, a.top, a.right - a.left, a.bottom - a.top), t = easeT(c, '$hcT1', 1300); x.save();
    rects.forEach((r, i) => { const p = Math.min(1, Math.max(0, t * 1.8 - i * .08)), e = 1 - Math.pow(1 - p, 3), w = Math.max(0, (r.w - 6) * e), h = Math.max(0, (r.h - 6) * e), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      x.globalAlpha = p; x.fillStyle = r.c; rr(x, cx - w / 2, cy - h / 2, w, h, 10); x.fill();
      if (p > .6 && r.w > 70 && r.h > 50) { x.fillStyle = lum(r.c) > .62 ? '#1a1917' : '#fff'; x.textAlign = 'left'; x.textBaseline = 'top'; const fs = Math.max(13, Math.min(40, r.w * .12, r.h * .26));
        x.font = `900 ${fs}px Montserrat, sans-serif`; x.fillText(r.v.toLocaleString('es-PE') + (o.pct ? ' %' : ''), r.x + 16, r.y + 14);
        x.font = `700 ${Math.max(12, fs * .5)}px Montserrat, sans-serif`; x.fillText(fitTxt(x, r.l, r.w - 30), r.x + 16, r.y + 20 + fs); if (!o.pct && r.h > fs * 2.6) x.fillText(Math.round(r.v / tot * 1000) / 10 + ' %', r.x + 16, r.y + 26 + fs * 1.6); } });
    x.restore(); if (t < 1) requestAnimationFrame(() => { try { c.draw(); } catch (e) { } }); } });
  // viñeta: marca de la meta sobre cada barra
  Chart.register({ id: 'hcBullet', afterDatasetsDraw(c) { const o = c.config.options.hcBullet; if (!o) return; const m = c.getDatasetMeta(0), sx = c.scales.x, x = c.ctx; if (!sx) return; x.save();
    o.meta.forEach((v, i) => { const el = m.data[i]; if (!el || v == null || v === '') return; const p = sx.getPixelForValue(+v), h = (el.height || 40) * 1.5; x.fillStyle = '#1a1917'; x.fillRect(p - 4, el.y - h / 2, 8, h);
      x.font = '800 15px Montserrat, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.fillText('Meta ' + (+v).toLocaleString('es-PE') + (o.pct ? '%' : ''), p, el.y - h / 2 - 4); }); x.restore(); } });

  HC.maker2 = function (kind, d, C, perLabel, fmt, pc) {
    const S0 = (d.series[0] || { values: [] }).values.map(v => +v || 0), base = { maintainAspectRatio: false, hcRaw: true, hcStackTotal: false };
    const leg = on => ({ display: on, position: 'top', labels: { font: { size: 17, weight: '700' } } });
    const canvasOnly = extra => ({ type: 'bar', data: { labels: [], datasets: [] }, options: Object.assign({ maintainAspectRatio: false, hcShadow: false, layout: { padding: 10 }, plugins: { legend: { display: false }, tooltip: { enabled: false }, datalabels: { display: false } }, scales: { x: { display: false }, y: { display: false } } }, extra) });
    if (kind === 'pareto') { // barras de mayor a menor + % acumulado (línea) con la marca del 80 %
      const idx = S0.map((v, i) => i).sort((a, b) => S0[b] - S0[a]), v = idx.map(i => S0[i]), L = idx.map(i => d.labels[i]), tot = v.reduce((a, b) => a + b, 0); let acc = 0; const cum = v.map(x => (acc += x, tot ? Math.round(acc / tot * 1000) / 10 : 0));
      const c2 = C[1 % C.length] === C[0] ? '#1a1917' : C[1 % C.length];
      const ref = { id: 'p80', afterDatasetsDraw(ch) { const s = ch.scales.y1, a = ch.chartArea, x = ch.ctx; if (!s) return; const p = s.getPixelForValue(80); x.save(); x.strokeStyle = '#d23c3c'; x.lineWidth = 2; x.setLineDash([10, 7]); x.beginPath(); x.moveTo(a.left, p); x.lineTo(a.right, p); x.stroke(); x.setLineDash([]); x.fillStyle = '#d23c3c'; x.font = '800 16px Montserrat'; x.textAlign = 'right'; x.fillText('80 %', a.right - 4, p - 8); x.restore(); } };
      return { type: 'bar', plugins: [ref], data: { labels: L, datasets: [
        { type: 'bar', label: d.series[0].name, data: v, backgroundColor: C[0], order: 2, borderRadius: 8, yAxisID: 'y', datalabels: { display: true, anchor: 'end', align: 'top', color: '#1a1917', font: { weight: '800', size: 18 }, formatter: x => fmt(x) + pc } },
        { type: 'line', label: '% acumulado', data: cum, borderColor: c2, backgroundColor: c2, yAxisID: 'y1', order: 1, fill: false, borderWidth: 4, tension: .2, pointRadius: 6, pointBackgroundColor: c2, datalabels: { display: true, anchor: 'end', align: 'top', color: c2, font: { weight: '800', size: 15 }, formatter: x => fmt(x) + ' %' } }] },
        options: Object.assign({}, base, { layout: { padding: { top: 34, right: 20 } }, plugins: { legend: leg(true) }, scales: { x: HC.axis({ grid: { display: false } }), y: HC.axis({ beginAtZero: true }), y1: HC.axis({ position: 'right', min: 0, max: 100, grid: { display: false }, ticks: { callback: x => x + ' %', font: { size: 16, weight: '600' } } }) } }) };
    }
    if (kind === 'waterfall') { // el primer valor es el punto de partida; los demás suman o restan; al final, el total
      let run = 0; const bars = S0.map((v, i) => { const a = i ? run : 0; run = i ? run + v : v; return [a, run]; }), L = d.labels.concat(d.totalLabel || 'Total'); bars.push([0, run]);
      const cols = bars.map((b, i) => i === 0 || i === bars.length - 1 ? C[0] : (b[1] >= b[0] ? '#1f9d5c' : '#d23c3c'));
      return { type: 'bar', data: { labels: L, datasets: [{ label: d.series[0].name, data: bars, backgroundColor: cols, borderRadius: 6, borderSkipped: false,
        datalabels: { display: true, anchor: 'end', align: 'top', color: '#1a1917', font: { weight: '800', size: 18 }, formatter: (b, c) => { const i = c.dataIndex, last = i === bars.length - 1; const v = i === 0 || last ? b[1] : b[1] - b[0]; return (i && !last && v > 0 ? '+' : '') + fmt(v) + pc; } } }] },
        options: Object.assign({}, base, { layout: { padding: { top: 34, right: 20 } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${fmt(c.raw[1] - c.raw[0])}${pc}` } } }, scales: { x: HC.axis({ grid: { display: false } }), y: HC.axis({ beginAtZero: true }) } }) };
    }
    if (kind === 'scatter' || kind === 'bubble') { // X = primera serie, Y = segunda, tamaño = tercera (burbujas)
      const X = d.series[0] ? d.series[0].values : [], Y = d.series[1] ? d.series[1].values : X.map((_, i) => i + 1), Z = d.series[2] ? d.series[2].values.map(v => +v || 0) : [], zm = Math.max(1, ...Z);
      const pts = d.labels.map((l, i) => ({ x: +X[i] || 0, y: +Y[i] || 0, r: kind === 'bubble' ? 10 + 40 * Math.sqrt((Z[i] || 0) / zm) : 11, l }));
      return { type: kind, data: { datasets: [{ label: (d.series[1] || d.series[0] || {}).name || '', data: pts, backgroundColor: pts.map((_, i) => (kind === 'bubble' ? perLabel[i] : C[0]) + 'cc'), borderColor: pts.map((_, i) => kind === 'bubble' ? perLabel[i] : C[0]), borderWidth: 3, pointRadius: 11, pointHoverRadius: 14,
        datalabels: { display: true, anchor: kind === 'bubble' ? 'center' : 'end', align: kind === 'bubble' ? 'center' : 'top', offset: 6, color: kind === 'bubble' ? '#fff' : '#1a1917', textStrokeColor: 'rgba(0,0,0,.35)', textStrokeWidth: kind === 'bubble' ? 3 : 0, font: { weight: '800', size: 16 }, formatter: p => p.l } }] },
        options: Object.assign({}, base, { layout: { padding: { top: 40, right: 40 } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.raw.l}: ${(d.series[0] || {}).name || 'X'} ${fmt(c.raw.x)} · ${(d.series[1] || {}).name || 'Y'} ${fmt(c.raw.y)}` + (Z.length ? ` · ${(d.series[2] || {}).name} ${fmt(Z[c.dataIndex])}` : '') } } },
          scales: { x: HC.axis({ type: 'linear', title: { display: true, text: (d.series[0] || {}).name || '', font: { size: 17, weight: '800' } } }), y: HC.axis({ beginAtZero: true, title: { display: !!d.series[1], text: (d.series[1] || {}).name || '', font: { size: 17, weight: '800' } } }) } }) };
    }
    if (kind === 'funnel') { // embudo: barras centradas de mayor a menor, con % respecto a la primera etapa
      const first = S0[0] || 1, mx = Math.max(1, ...S0);
      return { type: 'bar', data: { labels: d.labels, datasets: [{ label: d.series[0].name, data: S0.map(v => [-v / 2, v / 2]), backgroundColor: perLabel, borderRadius: 8, borderSkipped: false, barPercentage: .92, categoryPercentage: 1,
        datalabels: { display: true, anchor: 'center', align: 'center', color: '#fff', textStrokeColor: 'rgba(0,0,0,.3)', textStrokeWidth: 3, textAlign: 'center', font: { weight: '900', size: 22 }, formatter: (b, c) => fmt(S0[c.dataIndex]) + pc + (c.dataIndex && !d.pct ? '  ·  ' + Math.round(S0[c.dataIndex] / first * 1000) / 10 + ' %' : '') } }] },
        options: Object.assign({}, base, { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${fmt(S0[c.dataIndex])}${pc}` } } }, scales: { x: { display: false, min: -mx / 2, max: mx / 2 }, y: HC.axis({ grid: { display: false }, ticks: { font: { size: 19, weight: '800' }, color: '#1a1917' } }) } }) };
    }
    if (kind === 'heatmap') return canvasOnly({ hcHeat: { cols: d.labels, rows: d.series, color: C[0], pct: !!d.pct, scale: d.riesgo ? k => k < .34 ? '#82c9a0' : k < .67 ? '#f6c343' : '#f19c9c' : null } });
    if (kind === 'treemap') return canvasOnly({ hcTree: { labels: d.labels, values: S0, colors: perLabel, pct: !!d.pct } });
    if (kind === 'stackarea') return { type: 'line', data: { labels: d.labels, datasets: d.series.map((s, i) => { const c = C[i % C.length]; return { label: s.name, data: s.values, fill: i ? '-1' : 'origin', hcSolid: true, borderColor: c, backgroundColor: c + 'aa', borderWidth: 3, tension: .35, pointRadius: 5, pointBackgroundColor: c, datalabels: { display: false } }; }) },
      options: Object.assign({}, base, { plugins: { legend: leg(true) }, scales: { x: HC.axis({ grid: { display: false } }), y: HC.axis({ stacked: true, beginAtZero: true }) } }) };
    if (kind === 'bullet') { // real (barra) contra la meta (marca negra); verde si llega a la meta, rojo si no
      const meta = d.series[1] ? d.series[1].values : [], mx = Math.max(+d.max || 0, ...S0, ...meta.map(v => +v || 0)) * 1.12 || 100;
      return { type: 'bar', data: { labels: d.labels, datasets: [{ label: d.series[0].name, data: S0, backgroundColor: S0.map((v, i) => meta[i] == null || meta[i] === '' ? C[0] : v >= +meta[i] ? '#1f9d5c' : '#d23c3c'), borderRadius: 8, borderSkipped: false, barPercentage: .55,
        datalabels: { display: true, anchor: 'end', align: 'right', offset: 8, color: '#1a1917', font: { weight: '900', size: 20 }, formatter: x => fmt(x) + pc } }] },
        options: Object.assign({}, base, { indexAxis: 'y', layout: { padding: { top: 30, right: 80 } }, hcBullet: { meta, pct: !!d.pct }, plugins: { legend: { display: false } }, scales: { x: HC.axis({ beginAtZero: true, max: d.pct ? Math.max(100, Math.ceil(mx)) : Math.ceil(mx), grid: { display: true } }), y: HC.axis({ grid: { display: false }, ticks: { font: { size: 19, weight: '800' }, color: '#1a1917' } }) } }) };
    }
    if (kind === 'histogram') return { type: 'bar', data: { labels: d.labels, datasets: [{ label: d.series[0].name, data: S0, backgroundColor: C[0], borderColor: '#fff', borderWidth: 2, borderRadius: 2, barPercentage: 1, categoryPercentage: 1,
      datalabels: { display: true, anchor: 'end', align: 'top', color: '#1a1917', font: { weight: '800', size: 18 }, formatter: x => fmt(x) + pc } }] },
      options: Object.assign({}, base, { layout: { padding: { top: 34 } }, plugins: { legend: { display: false } }, scales: { x: HC.axis({ grid: { display: false } }), y: HC.axis({ beginAtZero: true }) } }) };
    return null;
  };
  // pegar datos desde Excel (o Google Sheets): primera fila = nombres de las series, primera columna = etiquetas
  HC.parseGrid = txt => { const rows = String(txt || '').replace(/\r/g, '').split('\n').filter(l => l.trim()).map(l => l.split(l.includes('\t') ? '\t' : l.includes(';') ? ';' : ',').map(c => c.trim()));
    if (rows.length < 2 || rows[0].length < 2) return null; const num = s => { s = String(s).replace(/\s|%/g, ''); if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(',', '.'); const n = parseFloat(s); return isNaN(n) ? null : n; };
    const head = rows[0], body = rows.slice(1); return { labels: body.map(r => r[0]), series: head.slice(1).map((n, j) => ({ name: n || 'Serie ' + (j + 1), values: body.map(r => num(r[j + 1])) })) }; };
})();
