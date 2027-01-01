/* ==========================================================
   Editor «Pro» (complemento de editor.js), como en Canva:
   - T Texto: clic en cualquier punto de la lámina y ahí aparece el cuadro de texto.
   - Copiar formato (brocha): Ctrl+Shift+C / Ctrl+Shift+V, o botones 🖌 en los paneles.
   - Selección múltiple (Shift + clic o arrastrando un recuadro), alinear y distribuir, mover en grupo.
   - Copiar / pegar elementos (Ctrl+C / Ctrl+V), también entre láminas y presentaciones.
   - Girar (asa redonda), bloquear, menú con clic derecho.
   - Tablas: clic derecho para insertar o quitar filas y columnas en cualquier lado, unir y separar celdas,
     cambiar el ancho de las columnas arrastrando el borde y pegar celdas desde Excel.
   - Pegar celdas de Excel en la lámina crea una tabla.
   Todo queda en DECK.store (y con cloud.js, en la nube), igual que el resto del editor.
   ========================================================== */
(function () {
  'use strict';
  const D = window.DECK; if (!D || !D.editor) return;
  const $ = D.$, $$ = D.$$, store = D.store, body = document.body, E = D.editor;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const cur = () => D.slides[D.i];
  const editing = () => D.editing() && !(D.moving && D.moving());
  const typing = () => { const a = document.activeElement; return !!a && (a.isContentEditable || /INPUT|SELECT|TEXTAREA/.test(a.tagName)); };
  const lay = fid => store.layout['free:' + fid] || (store.layout['free:' + fid] = {});
  const elOf = fid => document.querySelector(`.free[data-fid="${fid}"]`);
  const selNow = () => { const el = document.querySelector('.free.fsel'); return el ? el.dataset.fid : null; };
  const toSlide = (sl, ev) => { const a = sl.getBoundingClientRect(), k = a.width / 1920; return { x: (ev.clientX - a.left) / k, y: (ev.clientY - a.top) / k }; };
  let tSave = null; const saveSoon = () => { clearTimeout(tSave); tSave = setTimeout(() => D.persist(), 400); };

  /* ---------- estilos de las herramientas nuevas ---------- */
  const css = document.createElement('style'); css.textContent = `
  body.t-tool .stage .slide.active{cursor:text}
  body.t-tool .ui [data-k=txt]{background:#c39531!important;color:#1a1917!important}
  body.painting .stage .slide.active, body.painting .stage .slide.active *{cursor:copy!important}
  .free.fmulti{outline:3px solid #2f6db5!important;outline-offset:6px}
  .free.flock .fgrip,.free.flock .frz,.free.flock .frot{display:none!important}
  .free.flock::after{content:'🔒';position:absolute;right:-12px;top:-14px;font-size:18px;pointer-events:none}
  body.editing:not(.moving) .free.fsel .frot{display:grid}
  .free .frot{display:none;place-items:center;position:absolute;left:50%;top:-58px;width:30px;height:30px;margin-left:-15px;border-radius:50%;background:#fff;border:3px solid #c39531;color:#9a7422;font:900 15px Montserrat,sans-serif;font-style:normal;cursor:grab;z-index:4;box-shadow:0 4px 12px rgba(0,0,0,.3);user-select:none}
  .free .frot::after{content:'';position:absolute;left:50%;top:27px;width:2px;height:22px;background:#c39531}
  .ep-marquee{position:absolute;z-index:60;border:2px dashed #2f6db5;background:rgba(47,109,181,.08);pointer-events:none}
  .ep-guide{position:absolute;z-index:59;background:#e11d1d;pointer-events:none;display:none}
  .ep-guide.v{width:2px;top:0;bottom:0}.ep-guide.h{height:2px;left:0;right:0}
  .ep-align{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:97;display:none;gap:4px;align-items:center;background:#1a1917;color:#fff;border-radius:14px;padding:6px 10px;box-shadow:0 20px 50px -18px rgba(0,0,0,.7);font:700 12px Montserrat,sans-serif}
  .ep-align.on{display:flex}
  body:has(.rt-bar.on) .ep-align, body:has(.modal.on) .ep-align{display:none}
  .ep-align b{color:#e8c97f;letter-spacing:.12em;text-transform:uppercase;font-size:10.5px;margin-right:4px}
  .ep-align button{font:700 13px Montserrat,sans-serif;border:0;background:rgba(255,255,255,.08);color:#fff;border-radius:8px;padding:6px 8px;cursor:pointer;min-width:30px}
  .ep-align button:hover{background:#c39531;color:#1a1917}
  .ep-ctx{position:fixed;z-index:200;background:#fff;border-radius:12px;padding:6px;min-width:230px;box-shadow:0 24px 60px -16px rgba(0,0,0,.55);font:600 13.5px Montserrat,sans-serif;display:flex;flex-direction:column}
  .ep-ctx button{display:flex;justify-content:space-between;gap:18px;text-align:left;border:0;background:none;border-radius:8px;padding:8px 12px;cursor:pointer;color:#1a1917;font:inherit}
  .ep-ctx button:hover{background:#f2e6c8}.ep-ctx button small{color:#8d8a83;font-weight:600}
  .ep-ctx button[disabled]{opacity:.4;pointer-events:none}
  .ep-ctx hr{border:0;border-top:1px solid #eee5d3;margin:4px 6px}.ep-ctx .danger{color:#b02a2a}
  .ep-ctx h6{margin:4px 12px;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#9a7422}
  body.editing [data-tbl] td.ep-csel, body.editing [data-tbl] th.ep-csel{box-shadow:inset 0 0 0 3px #2f6db5}
  body.ep-colrz, body.ep-colrz *{cursor:col-resize!important}
  .ep-tpick{position:fixed;z-index:200;background:#fff;border-radius:14px;padding:12px;box-shadow:0 24px 60px -16px rgba(0,0,0,.55);font:700 13px Montserrat,sans-serif}
  .ep-tpick .g{display:grid;grid-template-columns:repeat(10,22px);gap:3px;margin:8px 0}
  .ep-tpick i{width:22px;height:22px;border-radius:4px;background:#f3eee3;border:1px solid #e3dccb;cursor:pointer}
  .ep-tpick i.on{background:#c39531;border-color:#9a7422}
  .ep-help{font:600 12px Montserrat,sans-serif;color:#6f6b63;margin:2px 6px 6px}
  @media print{.ep-align,.ep-ctx,.ep-marquee,.ep-guide,.frot{display:none!important}}`;
  document.head.appendChild(css);

  /* ---------- giro: se guarda en el diseño (L.r) y se aplica después de la posición ---------- */
  const applyLayout0 = D.applyLayout;
  D.applyLayout = (el, L) => { applyLayout0(el, L); if (el && el.classList && el.classList.contains('free')) { el.style.rotate = L && L.r ? L.r + 'deg' : ''; el.classList.toggle('flock', !!(L && L.lock)); } };
  const reapply = () => $$('.free').forEach(el => { const L = store.layout['free:' + el.dataset.fid]; if (L && (L.r || L.lock)) D.applyLayout(el, L); });
  reapply();
  // asa de giro en cada elemento libre (se agrega a los que ya existen y a los nuevos)
  const addRot = el => { if (!el.querySelector(':scope > .frot')) el.insertAdjacentHTML('beforeend', '<i class="frot" data-noedit contenteditable="false" title="Arrastre para girar (Shift: de 15 en 15°) · doble clic: sin giro">⟳</i>'); };
  $$('.free').forEach(addRot);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList.contains('free')) { addRot(n); const L = store.layout['free:' + n.dataset.fid]; if (L && (L.r || L.lock)) D.applyLayout(n, L); } }))).observe(document.querySelector('.stage'), { childList: true, subtree: true });

  /* ================= selección múltiple ================= */
  const multi = new Set();
  const paintBar = () => { const on = editing() && (multi.size > 1 || !!selNow()); if (alignBar.classList.contains('on') !== on) alignBar.classList.toggle('on', on); const t = multi.size > 1 ? multi.size + ' elementos' : 'Alinear', b = $('b', alignBar); if (b.textContent !== t) b.textContent = t; };
  const paintMulti = () => { $$('.free.fmulti').forEach(x => { if (!multi.has(x.dataset.fid)) x.classList.remove('fmulti'); }); multi.forEach(fid => { const el = elOf(fid); if (!el) multi.delete(fid); else if (!el.classList.contains('fmulti')) el.classList.add('fmulti'); }); paintBar(); };
  const selection = () => { const s = new Set(multi); const one = selNow(); if (one) s.add(one); return [...s].filter(f => store.free[f] && store.free[f].s === cur().id); };
  const clearMulti = () => { multi.clear(); paintMulti(); };

  const alignBar = document.createElement('div'); alignBar.className = 'ep-align'; alignBar.setAttribute('data-noedit', '');
  alignBar.innerHTML = `<b>Alinear</b><button data-al="l" title="Alinear a la izquierda">⇤</button><button data-al="c" title="Centrar horizontalmente">⇹</button><button data-al="r" title="Alinear a la derecha">⇥</button><button data-al="t" title="Alinear arriba">⤒</button><button data-al="m" title="Centrar verticalmente">⇕</button><button data-al="b" title="Alinear abajo">⤓</button><button data-al="dh" title="Distribuir a lo ancho (3 o más)">⋯</button><button data-al="dv" title="Distribuir a lo alto (3 o más)">⋮</button><button data-al="same" title="Igualar el tamaño al del primero">▣ Igual tamaño</button>`;
  document.body.appendChild(alignBar);
  alignBar.addEventListener('mousedown', e => e.preventDefault());
  const box = fid => { const el = elOf(fid), L = lay(fid); return { fid, el, L, x: L.x || 0, y: L.y || 0, w: el ? el.offsetWidth : (L.w || 0), h: el ? el.offsetHeight : (L.h || 0) }; };
  alignBar.addEventListener('click', e => { const b = e.target.closest('[data-al]'); if (!b) return; const ids = selection(); if (!ids.length) return; const a = b.dataset.al, bs = ids.map(box);
    // un solo elemento: se alinea a la lámina; varios: al recuadro que los contiene
    const R = bs.length === 1 ? { x: 0, y: 0, r: 1920, b: 1080 } : { x: Math.min(...bs.map(q => q.x)), y: Math.min(...bs.map(q => q.y)), r: Math.max(...bs.map(q => q.x + q.w)), b: Math.max(...bs.map(q => q.y + q.h)) };
    if (bs.length === 1 && a !== 'same') { R.x = 60; R.y = 60; R.r = 1860; R.b = 1020; if (a === 'c' || a === 'm') { R.x = 0; R.y = 0; R.r = 1920; R.b = 1080; } }
    if (a === 'dh' || a === 'dv') { if (bs.length < 3) { D.toast('Seleccione 3 o más elementos para distribuir'); return; } const H = a === 'dh', s = bs.slice().sort((p, q) => H ? p.x - q.x : p.y - q.y), tot = s.reduce((t, q) => t + (H ? q.w : q.h), 0), span = H ? R.r - R.x : R.b - R.y, gap = (span - tot) / (s.length - 1); let p = H ? R.x : R.y; s.forEach(q => { if (H) q.L.x = Math.round(p); else q.L.y = Math.round(p); p += (H ? q.w : q.h) + gap; }); }
    else if (a === 'same') { const f = bs[0]; bs.slice(1).forEach(q => { q.L.w = f.w; q.L.h = f.h; }); }
    else bs.forEach(q => { if (q.L.lock) return; if (a === 'l') q.L.x = Math.round(R.x); if (a === 'c') q.L.x = Math.round((R.x + R.r) / 2 - q.w / 2); if (a === 'r') q.L.x = Math.round(R.r - q.w); if (a === 't') q.L.y = Math.round(R.y); if (a === 'm') q.L.y = Math.round((R.y + R.b) / 2 - q.h / 2); if (a === 'b') q.L.y = Math.round(R.b - q.h); });
    bs.forEach(q => q.el && D.applyLayout(q.el, q.L)); D.persist(); D.fire(cur(), 'edited'); D.toast('Alineado', 900); });

  // Shift + clic agrega o quita de la selección
  window.addEventListener('pointerdown', e => {
    if (!editing() || e.button) return; if (e.target.closest('.fprops,.rt-bar,.ins-menu,.ui,.modal,.ep-align,.ep-ctx,.ep-tpick')) return;
    const fr = e.target.closest('.free');
    if (e.shiftKey && fr && !e.target.closest('.frz,.frot')) { e.preventDefault(); e.stopPropagation(); const one = selNow(); if (one) multi.add(one); const f = fr.dataset.fid; if (multi.has(f)) multi.delete(f); else multi.add(f); E.selectFree(null); paintMulti(); return; }
    if (!fr && !e.target.closest('.ep-marquee')) { if (multi.size) clearMulti(); }
    else if (fr && !multi.has(fr.dataset.fid) && multi.size) clearMulti();
  }, true);

  /* ---------- mover en grupo, giro, bloqueo y guías de alineación al arrastrar ---------- */
  const guides = sl => { let v = $('.ep-guide.v', sl), h = $('.ep-guide.h', sl); if (!v) { v = sl.appendChild(Object.assign(document.createElement('div'), { className: 'ep-guide v' })); h = sl.appendChild(Object.assign(document.createElement('div'), { className: 'ep-guide h' })); } return { v, h }; };
  window.addEventListener('pointerdown', e => {
    if (!editing() || e.button || e.shiftKey) return; const fr = e.target.closest('.free'); if (!fr) return; const fid = fr.dataset.fid, L = lay(fid);
    // girar
    if (e.target.closest('.frot')) { e.preventDefault(); e.stopPropagation(); const r = fr.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const mv = ev => { let ang = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90; if (ev.shiftKey) ang = Math.round(ang / 15) * 15; else if (Math.abs(((ang % 90) + 90) % 90) < 3 || Math.abs(((ang % 90) + 90) % 90) > 87) ang = Math.round(ang / 90) * 90; ang = ((Math.round(ang) % 360) + 360) % 360; L.r = ang > 180 ? ang - 360 : ang; if (!L.r) delete L.r; D.applyLayout(fr, L); };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); D.persist(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); return; }
    if (L.lock && e.target.closest('.fgrip,.frz,.free.fimg,.free.fchart,.free.fviz')) { if (!e.target.closest('button,.slot-btns,.data-btn')) { e.preventDefault(); e.stopPropagation(); E.selectFree(fid); D.toast('Elemento bloqueado · clic derecho → Desbloquear', 1800); } return; }
    // varios seleccionados: se mueven juntos
    if (multi.size > 1 && multi.has(fid) && !e.target.closest('.frz,button,input,[contenteditable="true"]')) {
      e.preventDefault(); e.stopPropagation(); const sl = fr.closest('.slide'), k = sl.getBoundingClientRect().width / 1920, x0 = e.clientX, y0 = e.clientY, st = [...multi].map(f => ({ f, L: lay(f), x: lay(f).x || 0, y: lay(f).y || 0, el: elOf(f) })).filter(q => !q.L.lock);
      body.classList.add('dragging'); const mv = ev => { const dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k; st.forEach(q => { q.L.x = Math.round(q.x + dx); q.L.y = Math.round(q.y + dy); q.el && D.applyLayout(q.el, q.L); }); };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); body.classList.remove('dragging'); D.persist(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); return; }
    // un solo elemento: guías rojas cuando se alinea con el borde o el centro de otro elemento o de la lámina
    if (e.target.closest('.frz')) return; if (!e.target.closest('.fgrip') && !fr.matches('.fimg,.fchart,.fviz')) return; if (e.target.closest('button,input,.slot-btns,.mbox,.ftx,[contenteditable="true"]') && !e.target.closest('.fgrip')) return;
    const sl = fr.closest('.slide'), G = guides(sl), others = Object.keys(store.free).filter(f => f !== fid && store.free[f].s === sl.id).map(box).filter(q => q.el);
    const xs = [0, 960, 1920].concat(...others.map(q => [q.x, q.x + q.w / 2, q.x + q.w])), ys = [0, 540, 1080].concat(...others.map(q => [q.y, q.y + q.h / 2, q.y + q.h]));
    const mv = () => { const w = fr.offsetWidth, h = fr.offsetHeight, x = L.x || 0, y = L.y || 0; let gx = null, gy = null;
      for (const [off, m] of [[0, 0], [w / 2, 1], [w, 2]]) { const t = xs.find(v => Math.abs(v - (x + off)) < 8); if (t != null) { L.x = Math.round(t - off); gx = t; break; } }
      for (const [off] of [[0], [h / 2], [h]]) { const t = ys.find(v => Math.abs(v - (y + off)) < 8); if (t != null) { L.y = Math.round(t - off); gy = t; break; } }
      if (gx != null || gy != null) D.applyLayout(fr, L);
      G.v.style.display = gx != null ? 'block' : 'none'; if (gx != null) G.v.style.left = gx + 'px'; G.h.style.display = gy != null ? 'block' : 'none'; if (gy != null) G.h.style.top = gy + 'px'; };
    // se ejecuta después del movimiento de editor.js (que va en document); así la guía corrige la posición final
    const pm = () => requestAnimationFrame(mv), up = () => { removeEventListener('pointermove', pm); removeEventListener('pointerup', up); G.v.style.display = G.h.style.display = 'none'; setTimeout(() => D.persist(), 30); };
    addEventListener('pointermove', pm); addEventListener('pointerup', up);
  }, true);
  document.addEventListener('dblclick', e => { const r = e.target.closest('.frot'); if (!r) return; const fr = r.closest('.free'), L = lay(fr.dataset.fid); delete L.r; D.applyLayout(fr, L); D.persist(); }, true);

  /* ---------- seleccionar varios arrastrando un recuadro en un espacio vacío ---------- */
  document.querySelector('.stage').addEventListener('pointerdown', e => {
    if (!editing() || e.button || body.classList.contains('t-tool') || body.classList.contains('painting')) return; const sl = e.target.closest('.slide'); if (!sl || sl !== cur()) return;
    if (e.target.closest('.free,[contenteditable="true"],.chartbox,.slot,[data-tbl],button,input,img,canvas,.ep-ctx')) return;
    const p0 = toSlide(sl, e); let mq = null, moved = false;
    const mv = ev => { const p = toSlide(sl, ev); if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 12) return; if (!moved) { moved = true; mq = sl.appendChild(Object.assign(document.createElement('div'), { className: 'ep-marquee' })); getSelection().removeAllRanges(); }
      const x = Math.min(p.x, p0.x), y = Math.min(p.y, p0.y), w = Math.abs(p.x - p0.x), h = Math.abs(p.y - p0.y); Object.assign(mq.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); mq._r = { x, y, r: x + w, b: y + h }; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (!mq) return; const R = mq._r; mq.remove(); if (!R) return;
      multi.clear(); Object.keys(store.free).filter(f => store.free[f].s === sl.id).map(box).forEach(q => { if (q.el && q.x < R.r && q.x + q.w > R.x && q.y < R.b && q.y + q.h > R.y) multi.add(q.fid); });
      E.selectFree(null); if (multi.size === 1) { E.selectFree([...multi][0]); multi.clear(); } paintMulti(); if (multi.size) D.toast(multi.size + ' elementos seleccionados · arrástrelos juntos o use Alinear', 2200); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  new MutationObserver(ms => { if (ms.some(m => m.target.classList && m.target.classList.contains('free'))) paintBar(); }).observe(document.querySelector('.stage'), { attributes: true, subtree: true, attributeFilter: ['class'] });

  /* ================= T Texto: clic donde se quiere el texto ================= */
  const tbtn = $('.ui [data-k=txt]');
  const tTool = on => { body.classList.toggle('t-tool', on); if (on) D.toast('Haga clic en la lámina donde quiere el texto · Esc cancela', 2600); };
  if (tbtn) tbtn.onclick = e => { e.stopPropagation(); if (!D.editing()) $('.ui [data-k=edit]').click(); setTimeout(() => tTool(!body.classList.contains('t-tool')), 60); };
  document.addEventListener('pointerdown', e => {
    if (!body.classList.contains('t-tool') || e.button) return; const sl = e.target.closest('.slide'); if (!sl || sl !== cur() || e.target.closest('.ui,.fprops,.rt-bar,.ins-menu,.ep-align')) return;
    e.preventDefault(); e.stopPropagation(); tTool(false); const p = toSlide(sl, e);
    E.addFree('text', { html: 'Escriba aquí', st: { fs: 32 } }); const fid = Object.keys(store.free).pop(), L = store.layout['free:' + fid] = { x: Math.max(0, Math.round(p.x) - 10), y: Math.max(0, Math.round(p.y) - 22), w: Math.min(700, Math.max(240, 1900 - Math.round(p.x))) };
    const el = elOf(fid); if (el) D.applyLayout(el, L); D.persist();
  }, true);

  /* ================= copiar formato (brocha) ================= */
  const FMT_KEY = 'diapo-formato';
  const TXT_PROPS = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'color', 'textDecorationLine', 'backgroundColor'];
  const getFmt = () => { try { return JSON.parse(localStorage.getItem(FMT_KEY) || 'null'); } catch (e) { return null; } };
  const setFmt = f => { try { localStorage.setItem(FMT_KEY, JSON.stringify(f)); } catch (e) { } };
  // formato del texto donde está el cursor (para pegarlo en otro texto)
  const caretStyle = () => { const s = getSelection(); const n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement); if (!n || !n.closest('[contenteditable="true"]')) return null; const cs = getComputedStyle(n), o = {}; TXT_PROPS.forEach(k => o[k] = cs[k]); if (/rgba\(0, 0, 0, 0\)|transparent/.test(o.backgroundColor)) delete o.backgroundColor; return o; };
  function copyFormat() {
    const fid = selNow(), tx = caretStyle(), f = fid && store.free[fid];
    const fmt = { el: f ? JSON.parse(JSON.stringify(f.st || {})) : null, kind: f ? f.t : null, lay: f ? (({ w, h }) => ({ w, h }))(lay(fid)) : null, tx };
    if (f && !tx) { const el = elOf(fid), t = el && ($('.ftx', el) || $('table', el)); if (t) { const cs = getComputedStyle(t); fmt.tx = {}; TXT_PROPS.forEach(k => fmt.tx[k] = cs[k]); delete fmt.tx.backgroundColor; } }
    if (!fmt.el && !fmt.tx) { D.toast('Seleccione un elemento o haga clic en un texto para copiar su formato'); return false; }
    setFmt(fmt); D.toast('🖌 Formato copiado · haga clic en otro elemento o seleccione texto y pulse Ctrl+Shift+V', 3200); return true;
  }
  function pasteFormatOn(fid) {
    const fmt = getFmt(); if (!fmt) { D.toast('Primero copie un formato (Ctrl+Shift+C o 🖌)'); return; }
    const f = store.free[fid]; if (!f) return;
    if (fmt.el) { const st = Object.assign({}, fmt.el); if (f.t !== 'bubble') { delete st.shape; delete st.tail; } if (f.t === 'bubble' && fmt.kind !== 'bubble') { delete st.shape; } E.setStyle(fid, st); }
    else if (fmt.tx) { E.setStyle(fid, { ff: fmt.tx.fontFamily, fs: Math.round(parseFloat(fmt.tx.fontSize)), color: rgbHex(fmt.tx.color), bold: parseInt(fmt.tx.fontWeight, 10) >= 600, it: fmt.tx.fontStyle === 'italic' }); }
    D.toast('🖌 Formato aplicado', 1200);
  }
  function pasteFormatOnText() { // al texto seleccionado (o a todo el cuadro si no hay selección)
    const fmt = getFmt(); if (!fmt || !fmt.tx) { D.toast('Primero copie el formato de un texto (Ctrl+Shift+C)'); return; }
    const s = getSelection(), n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement), ed = n && n.closest('[contenteditable="true"]'); if (!ed) return;
    if (!s.rangeCount || s.isCollapsed) { const r = document.createRange(); r.selectNodeContents(ed); s.removeAllRanges(); s.addRange(r); }
    const r = s.getRangeAt(0), frag = r.extractContents(), sp = document.createElement('span');
    frag.querySelectorAll && frag.querySelectorAll('[style]').forEach(x => TXT_PROPS.forEach(k => x.style[k] = ''));
    frag.querySelectorAll && frag.querySelectorAll('b,strong,i,em,font').forEach(x => { const t = document.createElement('span'); while (x.firstChild) t.appendChild(x.firstChild); x.replaceWith(t); });
    TXT_PROPS.forEach(k => { if (fmt.tx[k]) sp.style[k] = fmt.tx[k]; }); sp.appendChild(frag); r.insertNode(sp);
    const nr = document.createRange(); nr.selectNodeContents(sp); s.removeAllRanges(); s.addRange(nr);
    ed.dispatchEvent(new Event('input', { bubbles: true })); D.toast('🖌 Formato aplicado al texto', 1200);
  }
  const rgbHex = c => { const m = String(c || '').match(/\d+/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('') : c; };
  // modo brocha: después de copiar, el siguiente clic en un elemento recibe el formato
  const painter = on => { body.classList.toggle('painting', on); };
  document.addEventListener('pointerdown', e => { if (!body.classList.contains('painting')) return; if (e.target.closest('.fprops,.rt-bar,.ui,.ep-align')) return; const fr = e.target.closest('.free'); painter(false); if (fr) { e.preventDefault(); e.stopPropagation(); pasteFormatOn(fr.dataset.fid); setTimeout(() => E.selectFree(fr.dataset.fid), 30); } }, true);
  // botones en el panel del elemento y en la barra de texto
  const fprops = $('.fprops'), rtbar = $('.rt-bar');
  if (fprops) { fprops.insertAdjacentHTML('beforeend', '<span class="sep"></span><button data-ep="brocha" title="Copiar formato (Ctrl+Shift+C) y aplicarlo con un clic en otro elemento">🖌 Copiar formato</button><button data-ep="pformato" title="Pegar formato copiado (Ctrl+Shift+V)">📋 Pegar formato</button><button data-ep="lock" title="Bloquear (no se mueve ni se borra por error)">🔒</button>');
    fprops.addEventListener('click', e => { const b = e.target.closest('[data-ep]'); if (!b) return; e.stopPropagation(); const fid = selNow(); if (!fid) return;
      if (b.dataset.ep === 'brocha') { if (copyFormat()) painter(true); }
      if (b.dataset.ep === 'pformato') pasteFormatOn(fid);
      if (b.dataset.ep === 'lock') toggleLock(fid); }, true); }
  if (fprops) { fprops.insertAdjacentHTML('afterbegin', '<span class="fp-tone" style="display:none;gap:4px;align-items:center">' + [['ink', '#1a1917'], ['gold', '#c39531'], ['red', '#d23c3c'], ['orange', '#e07b39'], ['green', '#1f9d5c'], ['blue', '#2f6db5']].map(([k, c]) => `<button data-tone="${k}" title="Color de la tarjeta" style="width:26px;height:26px;min-width:0;padding:0;border-radius:50%;background:${c};border:2px solid #fff"></button>`).join('') + '</span>');
    const toneBox = $('.fp-tone', fprops); new MutationObserver(() => { const f = store.free[selNow()]; toneBox.style.display = f && f.t === 'card' ? 'inline-flex' : 'none'; }).observe(fprops, { attributes: true, attributeFilter: ['class'] });
    toneBox.addEventListener('click', e => { const b = e.target.closest('[data-tone]'), fid = selNow(); if (!b || !fid || !store.free[fid]) return; e.stopPropagation(); store.free[fid].tone = b.dataset.tone; const c = $('.fcd', elOf(fid)); if (c) c.className = c.className.replace(/tone-\w+/, 'tone-' + b.dataset.tone); D.persist(); }, true); }
  if (rtbar) { rtbar.insertAdjacentHTML('beforeend', '<span class="sep"></span><button data-ep="tcopy" title="Copiar formato de este texto (Ctrl+Shift+C)">🖌</button><button data-ep="tpaste" title="Pegar formato al texto seleccionado (Ctrl+Shift+V)">📋</button>');
    rtbar.addEventListener('click', e => { const b = e.target.closest('[data-ep]'); if (!b) return; e.stopPropagation(); if (b.dataset.ep === 'tcopy') { const tx = caretStyle(); if (!tx) { D.toast('Haga clic dentro del texto'); return; } setFmt({ tx }); D.toast('🖌 Formato del texto copiado · seleccione otro texto y pulse 📋', 2600); } else pasteFormatOnText(); }, true); }
  function toggleLock(fid) { const L = lay(fid); if (L.lock) delete L.lock; else L.lock = 1; const el = elOf(fid); el && D.applyLayout(el, L); D.persist(); D.toast(L.lock ? '🔒 Bloqueado: no se mueve ni se borra' : '🔓 Desbloqueado', 1600); }

  /* ================= copiar / pegar universal (entre láminas y entre presentaciones distintas) ================= */
  const CLIP = 'diapo-portapapeles';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const canEdit = () => D.editing() && !D.soloVer;
  const canCopyView = () => !document.fullscreenElement;

  // almacén auxiliar en IndexedDB para que fotos grandes (data:image/…) nunca fallen por el límite de 5 MB de localStorage
  const memBlobs = {};
  let clipIdbP = null;
  const clipDb = () => clipIdbP || (clipIdbP = new Promise(ok => {
    try { const r = indexedDB.open('diapo-clip', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); }
  }));
  const clipBlobPut = (k, v) => { memBlobs[k] = v; clipDb().then(db => { if (!db) return; try { db.transaction('b', 'readwrite').objectStore('b').put(v, k); } catch (e) { } }); };
  const clipBlobGet = k => memBlobs[k] ? Promise.resolve(memBlobs[k]) : clipDb().then(db => !db ? null : new Promise(ok => {
    try { const q = db.transaction('b').objectStore('b').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch (e) { ok(null); }
  }));
  const resolveClipImg = v => (typeof v === 'string' && v.startsWith('clipblob:')) ? clipBlobGet(v).then(u => u || '') : Promise.resolve(v);
  function offloadImgs(obj, minLen = 80000) {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj)) { obj.forEach(x => offloadImgs(x, minLen)); return; }
    for (const k of Object.keys(obj)) {
      const v = obj[k];
      if (typeof v === 'string' && v.startsWith('data:') && v.length > minLen) { const bk = 'clipblob:' + uid(); clipBlobPut(bk, v); obj[k] = bk; }
      else if (v && typeof v === 'object') offloadImgs(v, minLen);
    }
  }

  // marca sincrónica en el portapapeles del sistema: tanto Ctrl+C como clic derecho → «Copiar» limpian capturas/textos viejos
  let inInternalCopy = false;
  function writeOSClip(id, plain, html) {
    const marker = 'DIAPO-CLIP:' + id, textOut = plain ? String(plain) : marker;
    const htmlOut = `<div data-diapo-clip="${id}" data-diapo-rich="${html ? '1' : '0'}">${html || esc(textOut).replace(/\n/g, '<br>')}</div>`;
    const sel = window.getSelection && window.getSelection(), ranges = [];
    if (sel) for (let i = 0; i < sel.rangeCount; i++) ranges.push(sel.getRangeAt(i).cloneRange());
    const act = document.activeElement;
    let ok = false;
    const onCopy = ev => {
      ev.preventDefault(); ev.stopImmediatePropagation();
      try { ev.clipboardData.setData('text/plain', textOut); ev.clipboardData.setData('text/html', htmlOut); ok = true; } catch (err) { }
    };
    inInternalCopy = true;
    document.addEventListener('copy', onCopy, true);
    const ta = document.createElement('textarea');
    ta.value = textOut; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    try { ta.focus({ preventScroll: true }); ta.select(); ok = document.execCommand('copy') || ok; } catch (err) { }
    document.removeEventListener('copy', onCopy, true);
    ta.remove();
    inInternalCopy = false;
    try {
      if (act && act.focus && act !== document.body && act.isConnected) act.focus({ preventScroll: true });
      if (sel && ranges.length) { sel.removeAllRanges(); ranges.forEach(r => { try { sel.addRange(r); } catch (e) { } }); }
    } catch (err) { }
    if (!ok && navigator.clipboard && navigator.clipboard.writeText) { try { navigator.clipboard.writeText(textOut).catch(() => { }); } catch (e) { } }
    return ok;
  }

  function saveClip(payload, plain, html) {
    payload = Object.assign({ id: 'c' + uid(), t: Date.now(), from: D.deckId }, payload);
    offloadImgs(payload, 80000);
    try { localStorage.setItem(CLIP, JSON.stringify(payload)); }
    catch (e) {
      offloadImgs(payload, 1024);
      try { localStorage.setItem(CLIP, JSON.stringify(payload)); }
      catch (e2) { D.toast('No se pudo guardar en el portapapeles (espacio lleno en el navegador)'); return false; }
    }
    writeOSClip(payload.id, plain, html);
    return true;
  }
  const readClip = () => { try { return JSON.parse(localStorage.getItem(CLIP) || 'null'); } catch (e) { return null; } };

  // limpia HTML enriquecido conservando negritas, colores, tamaños, listas y saltos de línea sin traer basura de animación o controles
  const SAFE_ST = /^(color|font-weight|font-size|font-style|font-family|background-color|text-decoration|text-decoration-line|text-align|letter-spacing|line-height)$/i;
  function cleanRichHtml(raw) {
    if (!raw) return '';
    try {
      const doc = new DOMParser().parseFromString(String(raw), 'text/html');
      let root = doc.body;
      const wrap = root.querySelector('[data-diapo-clip]');
      if (wrap && wrap.parentElement === root && root.children.length === 1) root = wrap;
      root.querySelectorAll('script,style,[data-noedit],.fgrip,.frz,.frot,.fcrop,.box-tg,.mn-tg,.slot-ui,.tbl-tool,.data-btn,.sel-box,.fm-say,.viz-ed').forEach(x => x.remove());
      root.querySelectorAll('*').forEach(el => {
        el.removeAttribute('contenteditable'); el.removeAttribute('data-editable'); el.removeAttribute('data-orig'); el.removeAttribute('data-orig0');
        el.removeAttribute('data-a'); el.removeAttribute('data-d'); el.removeAttribute('data-at'); el.removeAttribute('data-frag'); el.removeAttribute('data-tk');
        if (el.hasAttribute('class')) {
          const kc = (el.getAttribute('class') || '').split(/\s+/).filter(c => /^(f-\w+|pc|due)$/.test(c));
          if (kc.length) el.setAttribute('class', kc.join(' ')); else el.removeAttribute('class');
        }
        if (el.hasAttribute('style')) {
          const ks = (el.getAttribute('style') || '').split(';').map(s => s.trim()).filter(s => { const k = (s.split(':')[0] || '').trim(); return k && SAFE_ST.test(k); });
          if (ks.length) el.setAttribute('style', ks.join('; ')); else el.removeAttribute('style');
        }
      });
      return root.innerHTML.trim();
    } catch (e) { return esc(raw); }
  }

  D.pasteRich = (html, plain, rng) => {
    if (rng) { try { const ed0 = (rng.startContainer.nodeType === 1 ? rng.startContainer : rng.startContainer.parentElement).closest('[contenteditable="true"]'); if (ed0) { ed0.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); s.addRange(rng); } } catch (e) { } }
    const a = document.activeElement, ed = a && a.isContentEditable ? a.closest('[contenteditable="true"]') : null;
    if (!ed) return false;
    if (ed.hasAttribute('data-count')) document.execCommand('insertText', false, String(plain || '').trim());
    else {
      const clean = cleanRichHtml(html);
      if (clean) document.execCommand('insertHTML', false, clean);
      else document.execCommand('insertText', false, String(plain || ''));
    }
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    const sl = ed.closest('.slide'); if (sl && D.commitEdits) D.commitEdits(sl);
    return true;
  };

  function hasTextSel() {
    const s = window.getSelection && window.getSelection();
    if (!s || s.isCollapsed || !s.rangeCount) return false;
    if (!String(s).replace(/\u00a0/g, ' ').trim()) return false;
    const n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement);
    if (n && n.closest('.ui,.rt-bar,.fprops,.ins-menu,.ep-ctx,.ep-align,.filmstrip,.modal,.lp')) return false;
    return true;
  }
  function copySelectedText(cut, rng) {
    const s = window.getSelection && window.getSelection();
    const r = rng || (s && s.rangeCount && !s.isCollapsed ? s.getRangeAt(0) : null);
    if (!r) return false;
    const boxEl = document.createElement('div'); boxEl.appendChild(r.cloneContents());
    const plain = boxEl.textContent || String(s || ''), rich = cleanRichHtml(boxEl.innerHTML) || esc(plain).replace(/\n/g, '<br>');
    if (!plain.replace(/\u00a0/g, ' ').trim()) return false;
    if (!saveClip({ kind: 'text', plainText: plain, richHtml: rich }, plain, rich)) return false;
    if (cut && canEdit()) {
      try {
        if (rng && s) { s.removeAllRanges(); s.addRange(rng); }
        const n = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
        const ed = n && n.closest('[contenteditable="true"]');
        if (ed) { document.execCommand('delete'); ed.dispatchEvent(new Event('input', { bubbles: true })); const sl = ed.closest('.slide'); if (sl && D.commitEdits) D.commitEdits(sl); }
      } catch (e) { }
    }
    D.toast((cut ? '✂ Texto cortado' : '⧉ Texto copiado') + ' · péguelo con Ctrl+V o clic derecho → Pegar', 2200);
    return true;
  }

  // sincroniza cambios en vivo de un elemento .free y arma su paquete listo para cualquier presentación
  function freeToItem(fid) {
    const f0 = store.free[fid]; if (!f0) return null;
    const el = elOf(fid);
    if (el) {
      if (f0.t === 'text' || f0.t === 'box' || f0.t === 'bubble') { const tx = $('.ftx', el); if (tx) f0.html = tx.innerHTML; }
      else if (f0.t === 'table') { const tb = $('[data-tbl],table', el); if (tb) f0.html = D.cleanHTML(tb.innerHTML.replace(/ contenteditable="(true|false)"/g, '')); }
      else if (f0.t === 'card') { $$('[data-k]', el).forEach(x => { f0[x.dataset.k] = x.innerHTML; }); }
    }
    const f = JSON.parse(JSON.stringify(f0)), L = Object.assign({}, lay(fid));
    if (el) { if (!L.w) L.w = el.offsetWidth; if (!L.h && (f.t === 'img' || f.t === 'chart' || f.t === 'box' || f.t === 'bubble' || f.t === 'card')) L.h = el.offsetHeight; }
    let img = store.images['free-' + fid];
    if (f.t === 'img' && !img && el) { const slt = $('.slot', el), im = slt && $('img', slt); img = (slt && (slt.dataset.ref || slt.dataset.src)) || (im && im.getAttribute('src')) || undefined; }
    let chart = store.charts['fc-' + fid] ? JSON.parse(JSON.stringify(store.charts['fc-' + fid])) : undefined;
    if (f.t === 'chart' && !chart && window.HC && HC.getData && HC.getData['fc-' + fid]) { try { chart = JSON.parse(JSON.stringify(HC.getData['fc-' + fid]())); } catch (e) { } }
    return { f, L, img, chart };
  }

  function copyEls(ids, cut) {
    ids = (ids || selection()).filter(fid => store.free[fid]);
    if (!ids.length) return false;
    const items = ids.map(freeToItem).filter(Boolean);
    if (!items.length) return false;
    let plain = '', rich = '', grid = null, hasHead = false;
    if (items.length === 1) {
      const it = items[0], el = elOf(ids[0]);
      if (it.f.t === 'text' || it.f.t === 'box' || it.f.t === 'bubble') {
        rich = cleanRichHtml(it.f.html || '');
        plain = el ? ($('.ftx', el) || el).innerText.trim() : rich.replace(/<[^>]+>/g, ' ').trim();
      } else if (it.f.t === 'table' && el) {
        const tb = $('table,[data-tbl]', el);
        if (tb) { grid = extractTableGrid(tb); hasHead = !!$('thead', tb); plain = gridToTsv(grid); rich = `<table>${cleanTableHtml(tb)}</table>`; }
      }
    }
    const ok = saveClip({ kind: 'els', srcFids: ids.slice(), items, plainText: plain || undefined, richHtml: rich || undefined, grid: grid || undefined, hasHead }, plain, rich);
    if (!ok) return false;
    if (cut && canEdit()) { ids.forEach(fid => { if (!lay(fid).lock) D.onFreeDelete(fid); }); clearMulti(); }
    D.toast((cut ? '✂ Cortado' : '⧉ Copiado') + ` (${items.length}) · Ctrl+V o clic derecho → Pegar en cualquier lámina o presentación`, 2500);
    return true;
  }

  function pasteEls(c, atPt) {
    if (!canEdit()) return false;
    c = c || readClip(); if (!c || !c.items || !c.items.length) return false;
    const sl = cur(), ids = [];
    const same = !atPt && c.from === D.deckId && c.items.every(it => it.f && it.f.s === sl.id);
    let dx = same ? 36 : 0, dy = same ? 36 : 0;
    if (atPt) {
      const minX = Math.min(...c.items.map(it => (it.L && it.L.x) || 0)), minY = Math.min(...c.items.map(it => (it.L && it.L.y) || 0));
      dx = Math.round(atPt.x - minX); dy = Math.round(atPt.y - minY);
    }
    const pendImgs = [];
    c.items.forEach(raw => {
      const it = JSON.parse(JSON.stringify(raw)), nf = uid();
      store.free[nf] = Object.assign(it.f, { s: sl.id });
      const L = Object.assign({}, it.L);
      L.x = Math.max(0, Math.min(1860, Math.round((L.x || 0) + dx)));
      L.y = Math.max(0, Math.min(1030, Math.round((L.y || 0) + dy)));
      delete L.lock;
      store.layout['free:' + nf] = L;
      if (it.img !== undefined) {
        if (typeof it.img === 'string' && it.img.startsWith('clipblob:')) pendImgs.push([nf, it.img]);
        else store.images['free-' + nf] = it.img;
      }
      if (it.chart) store.charts['fc-' + nf] = it.chart;
      E.renderFree(nf); ids.push(nf);
    });
    if (c.items.some(it => it.f.t === 'chart' || it.f.t === 'viz')) D.fire(sl, 'enter');
    if (same) {
      c.items.forEach(it => { it.L.x = ((it.L && it.L.x) || 0) + 36; it.L.y = ((it.L && it.L.y) || 0) + 36; it.f.s = sl.id; });
      try { localStorage.setItem(CLIP, JSON.stringify(c)); } catch (e) { }
    }
    if (pendImgs.length) {
      Promise.all(pendImgs.map(([nf, bk]) => resolveClipImg(bk).then(u => {
        if (!u) return; store.images['free-' + nf] = u;
        const el = elOf(nf), slt = el && $('.slot', el); if (slt && D.setSlot) D.setSlot(slt, u);
      }))).then(() => D.persist());
    }
    D.persist(); E.selectFree(null); multi.clear();
    if (ids.length > 1) { ids.forEach(f => multi.add(f)); paintMulti(); } else if (ids[0]) E.selectFree(ids[0]);
    D.toast(ids.length > 1 ? `📋 ${ids.length} elementos pegados` : '📋 Pegado', 1400);
    return true;
  }

  /* ---------- convertir elementos fijos de la plantilla (fotos, gráficos, tablas, textos, cuadros) para pegarlos donde sea ---------- */
  function rectInSlide(el, sl) {
    const sr = sl.getBoundingClientRect(), k = (sr.width / 1920) || D.scale || 1, r = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1880, Math.round((r.left - sr.left) / k))),
      y: Math.max(0, Math.min(1040, Math.round((r.top - sr.top) / k))),
      w: Math.max(60, Math.min(1920, Math.round(r.width / k))),
      h: Math.max(32, Math.min(1080, Math.round(r.height / k)))
    };
  }
  const cleanTableHtml = tb => D.cleanHTML(tb.innerHTML.replace(/ contenteditable="(true|false)"/g, '')).replace(/\b(tt-row|tt-sel|ep-csel)\b/g, '');
  function extractTableGrid(tb, onlyRows) {
    const T = tgrid(tb), idxs = onlyRows ? onlyRows.map(r => T.rows.indexOf(r)).filter(i => i >= 0) : T.rows.map((_, i) => i);
    return idxs.map(r => {
      const row = [];
      for (let c = 0; c < T.W; c++) {
        const cell = T.g[r] && T.g[r][c];
        if (!cell) { row.push({ text: '', html: '&nbsp;', cls: '' }); continue; }
        const P = T.pos.get(cell);
        if (P && (P.r !== r || P.c !== c)) { row.push({ text: '', html: '', cls: '', span: 1 }); continue; }
        const cls = (cell.className || '').split(/\s+/).filter(k => /^(f-\w+|pc|due)$/.test(k)).join(' ');
        row.push({ text: cell.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(), html: cleanRichHtml(cell.innerHTML) || '&nbsp;', cls, head: cell.tagName === 'TH' });
      }
      return row;
    });
  }
  const gridToTsv = g => (g || []).map(r => r.map(c => c.text || '').join('\t')).join('\n');
  function guessChartKind(cid) {
    const k0 = window.HC && HC.kindOf && HC.kindOf(cid); if (k0) return k0;
    const ch = window.HC && HC.charts && HC.charts[cid], cfg = ch && ch.config, o = (cfg && cfg.options) || {};
    if (!cfg) return 'bar';
    if (o.hcWaffle) return 'waffle';
    if (o.hcGauge) return 'gauge';
    if (cfg.type === 'doughnut') return 'donut';
    if (cfg.type === 'pie') return 'pie';
    if (cfg.type === 'polarArea') return 'polar';
    if (cfg.type === 'radar') return 'radar';
    if (cfg.type === 'line') return 'line';
    const st = !!(o.scales && ((o.scales.x && o.scales.x.stacked) || (o.scales.y && o.scales.y.stacked)));
    if (o.indexAxis === 'y') return st ? 'hstack' : 'hbar';
    return st ? 'stack' : 'bar';
  }
  function chartDataOf(cid) {
    if (store.charts && store.charts[cid]) return JSON.parse(JSON.stringify(store.charts[cid]));
    if (window.HC && HC.getData && HC.getData[cid]) { try { const d = HC.getData[cid](); if (d) return JSON.parse(JSON.stringify(d)); } catch (e) { } }
    const ch = window.HC && HC.charts && HC.charts[cid];
    if (ch && ch.data && Array.isArray(ch.data.labels)) {
      return {
        labels: ch.data.labels.map(x => Array.isArray(x) ? x.join(' ') : String(x)),
        series: (ch.data.datasets || []).map(ds => ({ name: ds.label || 'Datos', values: (ds.data || []).map(v => +v || 0) }))
      };
    }
    return null;
  }

  function findTplCopyTarget(node, sl) {
    if (!node || !sl || node === sl) return null;
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el || !sl.contains(el) || el.closest('.ui,.rt-bar,.fprops,.ins-menu,.ep-ctx,.ep-align,.filmstrip,.modal,.lp,.sel-box,.tbl-tool')) return null;
    if (el.closest('.free')) return el.closest('.free');
    const slot = el.closest('.slot');
    if (slot && !slot.closest('.cover-bg') && !slot.classList.contains('slot-off')) return slot;
    const cb = el.closest('.chartbox'); if (cb) return cb;
    const cv = el.closest('canvas[id]'); if (cv) return cv.closest('.chartbox') || cv;
    const tb = el.closest('[data-tbl],table'); if (tb) return tb;
    const mn = el.closest('.miner'); if (mn) return mn;
    const ins = el.closest('.insight'); if (ins) return ins;
    const rich = el.closest('.rich,.card,.dm-next,.bubble-dl'); if (rich && sl.contains(rich)) return rich;
    const im = el.closest('img'); if (im && !im.closest('.cover-bg') && sl.contains(im)) return im;
    const tx = el.closest('[data-editable],[contenteditable="true"],h1,h2,h3,h4,h5,h6,p,li,dl,ul,ol,.kick,.pill,.sub,.lbl,.lead,.de-sub,.dm-ttl,.dl-tag,[data-tk]');
    if (tx && sl.contains(tx)) return tx;
    const sel = D.selectedEl && D.selectedEl();
    if (sel && sl.contains(sel) && !sel.closest('.cover-bg')) return sel;
    return null;
  }

  function tplToItem(el, sl) {
    if (!el || !sl || !sl.contains(el)) return null;
    if (el.classList && el.classList.contains('free')) { const it = freeToItem(el.dataset.fid); return it ? Object.assign({ label: 'elemento' }, it) : null; }
    // 1. casilla de foto o imagen de la plantilla
    const slot = el.matches('.slot') ? el : (el.querySelector && !el.querySelector('table,canvas,.rich,h1,h2,h3') ? el.querySelector('.slot') : null);
    if (slot && !slot.closest('.cover-bg')) {
      const im = $('img', slot), key = slot.dataset.slot;
      const src = slot.dataset.ref || (key && store.images[key]) || slot.dataset.src || (im && im.getAttribute('src')) || '';
      if (!src) return null;
      const B = rectInSlide(slot, sl), L = { x: B.x, y: B.y, w: B.w, h: B.h };
      if (im && im.naturalWidth) {
        const cs = getComputedStyle(im), nw = im.naturalWidth, nh = im.naturalHeight;
        if (cs.objectFit === 'contain') { const q = Math.min(B.w / nw, B.h / nh), iw = nw * q, ih = nh * q; L.x = Math.round(B.x + (B.w - iw) / 2); L.y = Math.round(B.y + (B.h - ih) / 2); L.w = Math.max(40, Math.round(iw)); L.h = Math.max(40, Math.round(ih)); }
      }
      const rv = getComputedStyle(slot).borderTopLeftRadius || '0', rad = rv.endsWith('%') ? parseFloat(rv) / 100 * Math.min(L.w, L.h) : parseFloat(rv) || 0;
      if (Math.round(rad) > 2 && Math.round(rad) !== 18) L.ix = { rad: Math.round(rad) };
      return { f: { s: sl.id, t: 'img' }, L, img: src, label: 'imagen' };
    }
    const onlyImg = el.matches('img') ? el : (el.querySelector && el.children.length === 1 && el.firstElementChild.tagName === 'IMG' ? el.firstElementChild : null);
    if (onlyImg && onlyImg.getAttribute('src') && !onlyImg.closest('.cover-bg')) {
      const B = rectInSlide(onlyImg, sl);
      return { f: { s: sl.id, t: 'img' }, L: { x: B.x, y: B.y, w: B.w, h: B.h }, img: onlyImg.getAttribute('src'), label: 'imagen' };
    }
    // 2. gráfico de la plantilla
    const cv = el.matches('canvas[id]') ? el : (el.querySelector && el.querySelector('canvas[id]'));
    if (cv && cv.id) {
      const def = chartDataOf(cv.id);
      if (def) {
        const boxEl = el.closest('.chartbox') || cv.closest('.chartbox') || el, B = rectInSlide(boxEl, sl), kind = guessChartKind(cv.id);
        return { f: { s: sl.id, t: 'chart', kind, def }, L: B, chart: JSON.parse(JSON.stringify(def)), label: 'gráfico' };
      }
    }
    // 3. tabla de la plantilla
    const tb = el.matches('table,[data-tbl]') ? el : (el.querySelector && el.querySelector('table,[data-tbl]'));
    if (tb) {
      const B = rectInSlide(tb, sl), html = cleanTableHtml(tb), grid = extractTableGrid(tb);
      return { f: { s: sl.id, t: 'table', auto: tb.hasAttribute('data-auto'), html }, L: { x: B.x, y: B.y, w: B.w }, grid, hasHead: !!$('thead', tb), plainText: gridToTsv(grid), richHtml: `<table>${html}</table>`, label: 'tabla' };
    }
    // 4. minero 3D de la plantilla
    const mn = el.matches('.miner') ? el : (el.querySelector && el.querySelector('.miner'));
    if (mn && !el.querySelector('.bd-head,.rich')) {
      return { f: { s: sl.id, t: 'miner', pose: mn.dataset.miner || 'wave', santa: mn.hasAttribute('data-santa'), frases: mn.dataset.frases || '' }, L: rectInSlide(mn, sl), label: 'minero 3D' };
    }
    // 5. cuadro de texto, título, tarjeta o comentario oscuro de la plantilla
    const cl = el.cloneNode(true);
    cl.querySelectorAll('script,style,[data-noedit],.box-tg,.mn-tg,.slot-ui,.tbl-tool,.data-btn,.sel-box,svg.bd-tail').forEach(x => x.remove());
    const plain = (cl.textContent || '').replace(/\u00a0/g, ' ').trim();
    if (!plain) return null;
    const html = cleanRichHtml(cl.matches('li') ? `<ul>${cl.outerHTML}</ul>` : cl.innerHTML) || esc(plain);
    const cs = getComputedStyle(el), B = rectInSlide(el, sl);
    const fs = Math.max(12, Math.min(180, Math.round(parseFloat(cs.fontSize) || 28)));
    const color = rgbHex(cs.color);
    const al = ['center', 'right', 'justify'].includes(cs.textAlign) ? cs.textAlign : '';
    const bold = parseInt(cs.fontWeight, 10) >= 650 && !cl.querySelector('p,ul,ol,li,h4,h5');
    const bgM = String(cs.backgroundColor || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
    const bgA = bgM ? (bgM[4] == null ? 1 : +bgM[4]) : 0, bgHex = bgA > 0.15 ? rgbHex(cs.backgroundColor) : '';
    const bgLum = bgM && bgA > 0.15 ? (+bgM[1] * .299 + +bgM[2] * .587 + +bgM[3] * .114) : 255;
    const bw = parseFloat(cs.borderTopWidth) || parseFloat(cs.borderLeftWidth) || 0, bc = bw >= 1 ? rgbHex(cs.borderTopColor || cs.borderLeftColor) : '';
    if (el.classList.contains('insight') || bgLum < 95) {
      return { f: { s: sl.id, t: 'box', bg: bgHex || '#1a1917', html, st: { fs, color: color || '#ffffff', al, bw: bw >= 1 ? Math.min(8, Math.round(bw)) : 0, bc: bc || '#c39531' } }, L: B, plainText: plain, richHtml: html, fromTplText: true, label: 'cuadro' };
    }
    const st = { fs, color, bold, al };
    if (bgHex) st.bg = bgHex;
    if (bw >= 1 && bc) { st.bw = Math.min(8, Math.round(bw)); st.bc = bc; }
    return { f: { s: sl.id, t: 'text', html, st }, L: { x: B.x, y: B.y, w: Math.max(140, B.w) }, plainText: plain, richHtml: html, fromTplText: true, label: bgHex || bw >= 1 ? 'cuadro' : 'texto' };
  }

  function copyTplEl(el) {
    const sl = (el && el.closest && el.closest('.slide')) || cur();
    const it = tplToItem(el, sl);
    if (!it) { D.toast('No hay contenido que copiar en ese punto'); return false; }
    const item = { f: it.f, L: it.L, img: it.img, chart: it.chart };
    const ok = saveClip({
      kind: it.grid ? 'table' : 'els',
      items: [item],
      grid: it.grid || undefined,
      hasHead: !!it.hasHead,
      plainText: it.plainText || undefined,
      richHtml: it.richHtml || undefined,
      fromTplText: !!it.fromTplText
    }, it.plainText || '', it.richHtml || '');
    if (!ok) return false;
    const cap = it.label ? it.label[0].toUpperCase() + it.label.slice(1) : 'Elemento';
    D.toast(`⧉ ${cap} copiado · péguelo con Ctrl+V o clic derecho → Pegar en cualquier diapositiva`, 2500);
    return true;
  }

  /* ---------- copiar / pegar celdas, filas o tablas enteras ---------- */
  function copyTablePart(cell, mode) {
    const tb = cell && cell.closest('table,[data-tbl]'); if (!tb) return false;
    const sl = tb.closest('.slide') || cur();
    if (mode === 'table') return copyTplEl(tb);
    if (mode === 'cell') {
      const plain = cell.textContent.replace(/\u00a0/g, ' ').trim(), rich = cleanRichHtml(cell.innerHTML) || esc(plain);
      const cls = (cell.className || '').split(/\s+/).filter(k => /^(f-\w+|pc|due)$/.test(k)).join(' ');
      if (!saveClip({ kind: 'cells', grid: [[{ text: plain, html: rich || '&nbsp;', cls }]], plainText: plain, richHtml: rich, fromTplText: true }, plain, rich)) return false;
      D.toast('⧉ Celda copiada · Ctrl+V o clic derecho → Pegar', 2000); return true;
    }
    const tr = cell.closest('tr'), sel = $$('tr.tt-sel', tb);
    const rows = (sel.length > 1 && tr && sel.includes(tr)) ? sel : (tr ? [tr] : []);
    if (!rows.length) return false;
    const grid = extractTableGrid(tb, rows), plain = gridToTsv(grid);
    const headTr = $('thead tr', tb);
    const headHtml = headTr && !rows.includes(headTr) ? `<thead><tr>${[...headTr.children].map(h => `<th>${cleanRichHtml(h.innerHTML) || '&nbsp;'}</th>`).join('')}</tr></thead>` : '';
    const bodyHtml = `<tbody>${grid.map(r => `<tr>${r.filter(c => !c.span).map(c => `<td${c.cls ? ` class="${c.cls}"` : ''}>${c.html || '&nbsp;'}</td>`).join('')}</tr>`).join('')}</tbody>`;
    const fullHtml = (headHtml || `<thead><tr>${grid[0].map((_, j) => `<th>Columna ${j + 1}</th>`).join('')}</tr></thead>`) + bodyHtml;
    const B = rectInSlide(tb, sl);
    if (!saveClip({
      kind: 'rows',
      grid,
      plainText: plain,
      richHtml: `<table>${bodyHtml}</table>`,
      tableFreeHtml: fullHtml,
      tableAuto: tb.hasAttribute('data-auto'),
      tableW: B.w
    }, plain, `<table>${bodyHtml}</table>`)) return false;
    D.toast(`⧉ ${rows.length > 1 ? rows.length + ' filas copiadas' : 'Fila copiada'} · péguelas en otra tabla o en cualquier lámina`, 2400);
    return true;
  }

  function pasteGridInTable(cell, c) {
    const t = cell && cell.closest('[data-tbl]'); if (!t || !c || !Array.isArray(c.grid) || !c.grid.length) return false;
    let rows = c.grid;
    // si se copió una tabla completa con encabezado y el cursor está en el cuerpo de una tabla con el mismo encabezado, no repetir los títulos
    if (c.hasHead && rows.length > 1 && cell.closest('tbody') && $('thead tr', t)) {
      const ths = [...$('thead tr', t).children].map(x => x.textContent.replace(/\s+/g, ' ').trim().toLowerCase());
      const r0 = rows[0].map(x => (x.text || '').toLowerCase());
      if (ths.length === r0.length && ths.every((h, i) => !h || h === r0[i])) rows = rows.slice(1);
    }
    let T = tgrid(t); const P = T.pos.get(cell); if (!P) return false;
    const maxCols = Math.max(...rows.map(r => r.length)), needC = P.c + maxCols - T.W;
    for (let i = 0; i < needC; i++) { T = tgrid(t); tOpRaw(t, T, 'colEnd'); }
    T = tgrid(t); const needR = P.r + rows.length - T.rows.length;
    for (let i = 0; i < needR; i++) {
      const last = $$('tr', t).pop(), nr = last.cloneNode(true);
      $$('td,th', nr).forEach(x => { x.innerHTML = '&nbsp;'; x.className = x.className.replace(/\bc-\w+|\bf-\w+/g, '').trim(); });
      nr.classList.remove('tt-row', 'tt-sel'); ($('tbody', t) || t).appendChild(nr);
    }
    T = tgrid(t);
    rows.forEach((row, i) => row.forEach((v, j) => {
      if (v && v.span) return;
      const x = T.g[P.r + i] && T.g[P.r + i][P.c + j];
      if (!x || T.pos.get(x).r !== P.r + i || T.pos.get(x).c !== P.c + j) return;
      const html = v && typeof v === 'object' ? (v.html || esc(v.text || '') || '&nbsp;') : (esc(v) || '&nbsp;');
      x.innerHTML = html.trim() || '&nbsp;';
      if (v && typeof v === 'object' && v.cls != null) {
        x.className = x.className.replace(/\bf-\w+/g, '').trim();
        v.cls.split(/\s+/).filter(k => /^f-\w+$/.test(k)).forEach(k => x.classList.add(k));
      }
    }));
    $$('td,th', t).forEach(x => { x.contentEditable = 'true'; });
    saveT(t);
    D.toast(rows.length === 1 && rows[0].length === 1 ? '📋 Celda pegada' : `📋 Pegadas ${rows.length} × ${maxCols} celdas`, 1600);
    return true;
  }

  function tableFromClipGrid(c, atPt) {
    if (c.items && c.items.length) return pasteEls(c, atPt);
    const html = c.tableFreeHtml;
    if (html) {
      E.addFree('table', { auto: !!c.tableAuto, html });
      const fid = Object.keys(store.free).pop(), L = store.layout['free:' + fid];
      if (L) { if (c.tableW) L.w = c.tableW; if (atPt) { L.x = Math.max(20, Math.round(atPt.x)); L.y = Math.max(20, Math.round(atPt.y)); } D.applyLayout(elOf(fid), L); D.persist(); }
      return true;
    }
    if (Array.isArray(c.grid)) { tableFromRows(c.grid.map(r => r.map(x => (x && typeof x === 'object') ? (x.text || '') : String(x || '')))); return true; }
    return false;
  }

  /* ---------- copiar / pegar una lámina entera entre presentaciones ---------- */
  function copySlide(sl) {
    sl = sl || cur(); if (!sl) return false;
    if (D.editing() && D.commitEdits) D.commitEdits(sl);
    const sDef = store.slides[sl.id] ? JSON.parse(JSON.stringify(store.slides[sl.id])) : null;
    const baseId = sDef && sDef.base ? sDef.base : (sl.dataset.extra ? null : sl.id);
    const pre = sl.id + ':', texts = {}, tables = {}, layouts = {}, hidden = {}, slots = {};
    for (const k of Object.keys(store.text)) if (k.startsWith(pre)) texts[k.slice(pre.length)] = store.text[k];
    if (D.editablesIn) {
      const list = D.editablesIn(sl);
      list.forEach(el => { const full = D.textKey(el); if (full && full.startsWith(pre)) { const sk = full.slice(pre.length); if (texts[sk] == null) texts[sk] = D.cleanHTML(el.innerHTML); } });
    }
    $$('[data-tbl]', sl).filter(t => !t.closest('.free')).forEach((t, i) => { tables[String(i)] = store.tables[pre + i] != null ? store.tables[pre + i] : cleanTableHtml(t); });
    for (const k of Object.keys(store.layout)) if (k.startsWith(pre)) layouts[k.slice(pre.length)] = JSON.parse(JSON.stringify(store.layout[k]));
    for (const k of Object.keys(store.hidden)) { const m = k.match(/^(el|miner|box|opc|tx):(.+?):(.+)$/); if (m && m[2] === sl.id) hidden[m[1] + ':' + m[3]] = store.hidden[k]; }
    $$('[data-slot]', sl).forEach(s => {
      if (s.closest('.free')) return;
      const base = s.dataset.slot.split('@')[0], im = $('img', s);
      const src = s.dataset.ref || (store.images[s.dataset.slot] !== undefined ? store.images[s.dataset.slot] : (s.dataset.src || (im && im.getAttribute('src')) || ''));
      if (src !== undefined) slots[base] = src;
    });
    const frees = Object.keys(store.free).filter(fid => store.free[fid] && store.free[fid].s === sl.id).map(freeToItem).filter(Boolean);
    // respaldo: si se pega en otra plantilla distinta (p. ej. de Reporte Diario a Presentación en Blanco), los bloques viajan como elementos libres
    const fallbackFrees = [];
    if (baseId) {
      const seen = new Set();
      $$('.sh h1,.sh h2,.dm-ttl,.dl-tag,.de-sub,.g-ttl,[data-tbl],.rich,.insight,.card,.chartbox,.slot.has', sl).forEach(el => {
        if (el.closest('.free,.cover-bg,[data-noedit],.el-off,.box-off,.slot-off')) return;
        if ([...seen].some(p => p.contains(el) || el.contains(p))) return;
        const it = tplToItem(el, sl);
        if (it) { seen.add(el); fallbackFrees.push({ f: it.f, L: it.L, img: it.img, chart: it.chart }); }
      });
    }
    const title = (sl.dataset.title || ($('h2,h1', sl) || {}).textContent || 'Lámina').trim();
    const ok = saveClip({
      kind: 'slide',
      slide: { baseId, sDef, title, dark: sl.classList.contains('dark'), empty: sl.classList.contains('vacia'), texts, tables, layouts, hidden, slots, frees, fallbackFrees }
    }, '', '');
    if (ok) D.toast(`⧉ Lámina «${title.slice(0, 34)}» copiada · péguela con Ctrl+V o clic derecho → Pegar lámina en cualquier presentación`, 3000);
    return ok;
  }

  async function pasteSlide(c, afterSlide) {
    if (D.soloVer) return false;
    c = c || readClip(); if (!c || c.kind !== 'slide' || !c.slide) return false;
    const S = c.slide, anchor = afterSlide || cur(), id = 'x' + uid(), n = Date.now();
    const idx = Math.max(0, D.slides.indexOf(anchor)) + 1;
    const hasBase = !!(S.baseId && document.getElementById(S.baseId));
    if (hasBase) {
      store.slides[id] = { n, after: anchor.id, base: S.baseId, title: S.title || 'Lámina copiada', dark: !!S.dark };
      for (const [k, v] of Object.entries(S.texts || {})) store.text[id + ':' + k] = v;
      for (const [k, v] of Object.entries(S.tables || {})) store.tables[id + ':' + k] = v;
      for (const [k, v] of Object.entries(S.layouts || {})) store.layout[id + ':' + k] = JSON.parse(JSON.stringify(v));
      for (const [k, v] of Object.entries(S.hidden || {})) { const m = k.match(/^([^:]+):(.+)$/); if (m) store.hidden[m[1] + ':' + id + ':' + m[2]] = v; }
      for (const [base, raw] of Object.entries(S.slots || {})) { const u = await resolveClipImg(raw); if (u !== undefined) store.images[base + '@' + id] = u; }
    } else if (S.sDef && !S.baseId && !S.sDef.empty) {
      store.slides[id] = Object.assign({}, JSON.parse(JSON.stringify(S.sDef)), { n, after: anchor.id });
      delete store.slides[id].removed;
      for (const [k, v] of Object.entries(S.texts || {})) store.text[id + ':' + k] = v;
      for (const [k, v] of Object.entries(S.tables || {})) store.tables[id + ':' + k] = v;
      for (const [k, v] of Object.entries(S.layouts || {})) store.layout[id + ':' + k] = JSON.parse(JSON.stringify(v));
    } else {
      store.slides[id] = { n, after: anchor.id, title: S.title || 'Lámina copiada', empty: true, dark: !!S.dark };
    }
    const allFrees = (!hasBase && S.baseId ? (S.fallbackFrees || []) : []).concat(S.frees || []);
    for (const raw of allFrees) {
      const it = JSON.parse(JSON.stringify(raw)), nf = uid();
      store.free[nf] = Object.assign(it.f, { s: id });
      const L = Object.assign({}, it.L); delete L.lock; store.layout['free:' + nf] = L;
      if (it.img !== undefined) { const u = await resolveClipImg(it.img); if (u !== undefined) store.images['free-' + nf] = u; }
      if (it.chart) store.charts['fc-' + nf] = it.chart;
    }
    if (Array.isArray(store.meta && store.meta.orden)) {
      const ord = store.meta.orden.filter(x => x !== id), pos = ord.indexOf(anchor.id);
      if (pos >= 0) ord.splice(pos + 1, 0, id); else ord.push(id);
      store.meta.orden = ord;
    }
    D.persist();
    try { sessionStorage.setItem('deck-reedit', JSON.stringify({ i: idx, msg: '📋 Lámina pegada', mv: D.moving && D.moving() })); } catch (e) { }
    setTimeout(() => { location.hash = '#' + (idx + 1); location.reload(); }, 180);
    return true;
  }

  async function pasteIntoSlot(slot, c) {
    if (!canEdit() || !slot || !slot.dataset.slot) return false;
    c = c || readClip();
    const it = c && c.items && c.items.find(x => x.f && x.f.t === 'img' && x.img);
    if (!it) return false;
    const u = await resolveClipImg(it.img);
    if (!u) return false;
    store.images[slot.dataset.slot] = u;
    delete store.hidden['slot:' + slot.dataset.slot];
    slot.classList.remove('slot-off');
    if (D.setSlot) D.setSlot(slot, u);
    D.persist();
    D.toast('🖼 Imagen pegada en la casilla', 1600);
    return true;
  }

  /* ---------- despacho inteligente para Ctrl+C / Ctrl+X / Ctrl+V y menú contextual ---------- */
  function smartCopy(cut) {
    const a = document.activeElement;
    if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return false;
    if ($('.modal.on,.lp')) return false;
    if (!D.editing() && !canCopyView()) return false;
    // 1. texto subrayado / seleccionado con el cursor
    if (hasTextSel()) return copySelectedText(cut);
    // 2. dentro de una tabla con varias filas marcadas (Ctrl+clic)
    const cell = a && a.closest && a.closest('[data-tbl] td, [data-tbl] th, table td, table th');
    if (cell) {
      const tb = cell.closest('[data-tbl],table'), selR = tb ? $$('tr.tt-sel', tb) : [];
      if (selR.length > 1) return copyTablePart(cell, 'rows');
      if (!cell.closest('.free')) return copyTablePart(cell, 'table');
    }
    // 3. elemento(s) libre(s) seleccionado(s) o con el cursor adentro (sin texto sombreado)
    const ids = selection();
    const frAct = a && a.closest && a.closest('.free');
    if (ids.length) return copyEls(ids, cut);
    if (frAct && frAct.dataset.fid) return copyEls([frAct.dataset.fid], cut);
    // 4. elemento fijo de la plantilla seleccionado (marco .sel-box o bloque editable con el cursor)
    const selEl = D.selectedEl && D.selectedEl();
    if (selEl && cur().contains(selEl)) return copyTplEl(selEl);
    if (a && a.isContentEditable && cur().contains(a)) return copyTplEl(a.closest('[contenteditable="true"]'));
    // 5. en modo vista: elemento bajo el puntero del mouse
    if (D.ptr) {
      const hit = document.elementFromPoint(D.ptr.clientX, D.ptr.clientY);
      const tgt = findTplCopyTarget(hit, cur());
      if (tgt) return tgt.classList && tgt.classList.contains('free') ? copyEls([tgt.dataset.fid], false) : copyTplEl(tgt);
    }
    return false;
  }

  function applyDiapoClip(c, opt = {}) {
    if (!c) return false;
    if (c.kind === 'slide') { pasteSlide(c, opt.afterSlide); return true; }
    if (!D.editing()) {
      if (D.soloVer || document.fullscreenElement) return false;
      const eb = $('.ui [data-k=edit]'); if (eb) eb.click();
    }
    if (opt.intoSlot) { pasteIntoSlot(opt.intoSlot, c); return true; }
    const cell = opt.cell || (document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-tbl] td, [data-tbl] th'));
    if (cell && !opt.atPt) {
      if (c.grid && c.grid.length) return pasteGridInTable(cell, c);
      if (c.richHtml || c.plainText) return D.pasteRich(c.richHtml, c.plainText, opt.range);
      if (c.items && c.items.length) return pasteEls(c);
    }
    const ed = !opt.atPt && ((opt.ed && opt.ed.isConnected ? opt.ed : null) || (document.activeElement && document.activeElement.isContentEditable ? document.activeElement.closest('[contenteditable="true"]') : null));
    if (ed) {
      const fr = ed.closest('.free'), sameSrc = !!(fr && c.srcFids && c.srcFids.includes(fr.dataset.fid));
      if (!sameSrc && (c.kind === 'text' || c.fromTplText || (!fr && c.items && c.items.length === 1 && c.items[0].f && c.items[0].f.t === 'text' && (c.richHtml || c.plainText)))) {
        return D.pasteRich(c.richHtml, c.plainText, opt.range);
      }
      if (c.items && c.items.length) return pasteEls(c);
    }
    if (c.items && c.items.length) return pasteEls(c, opt.atPt);
    if (c.grid && c.grid.length) return tableFromClipGrid(c, opt.atPt);
    if (c.richHtml || c.plainText) {
      const html = c.richHtml || esc(c.plainText || '').replace(/\n/g, '<br>');
      E.addFree('text', { html, st: { fs: 32 } });
      if (opt.atPt) { const fid = Object.keys(store.free).pop(), L = store.layout['free:' + fid] = { x: Math.round(opt.atPt.x), y: Math.round(opt.atPt.y), w: 680 }; D.applyLayout(elOf(fid), L); D.persist(); }
      D.toast('📋 Texto pegado', 1200);
      return true;
    }
    return false;
  }

  // Pegar desde el menú de clic derecho: usa lo copiado en Diapositivas al instante, y si el navegador tiene permiso o no hay nada interno, lee también imágenes/textos externos
  async function pasteFromMenu(opt = {}) {
    if (!D.editing()) { if (D.soloVer) return; const eb = $('.ui [data-k=edit]'); if (eb) eb.click(); }
    const c = readClip();
    let perm = 'prompt';
    if (navigator.permissions && navigator.permissions.query) {
      try { perm = (await navigator.permissions.query({ name: 'clipboard-read' })).state; } catch (e) { }
    }
    if ((perm === 'granted' || !c) && navigator.clipboard) {
      try {
        if (navigator.clipboard.read) {
          const items = await navigator.clipboard.read();
          for (const item of items) {
            let txt = '', html = '';
            if (item.types.includes('text/html')) html = await (await item.getType('text/html')).text();
            if (item.types.includes('text/plain')) txt = await (await item.getType('text/plain')).text();
            const mId = (txt.match(/^DIAPO-CLIP:(\S+)/) || html.match(/data-diapo-clip="([^"]+)"/) || [])[1];
            if (c && mId && c.id === mId) return applyDiapoClip(c, opt);
            const imgType = item.types.find(t => t.startsWith('image/'));
            if (imgType && !txt.trim().includes('\t')) {
              const blob = await item.getType(imgType), file = new File([blob], 'captura.png', { type: imgType });
              if (opt.intoSlot && opt.intoSlot._put) { opt.intoSlot._put(file); return true; }
              if (D.addImage) { D.addImage(file, opt.clientPt || null); return true; }
            }
            if (txt || html) {
              if (opt.cell && (/<table/i.test(html) || /\t|\n./.test(txt.trim()))) {
                const rows = (/<table/i.test(html) && gridFromHtml(html)) || txt.replace(/\r/g, '').replace(/\n$/, '').split('\n').map(l => l.split('\t'));
                if (rows) return pasteGridInTable(opt.cell, { grid: rows.map(r => r.map(x => ({ text: String(x).trim(), html: esc(String(x).trim()) }))) });
              }
              if (opt.ed) return D.pasteRich('', txt, opt.range);
              if (txt.trim().includes('\t')) { tableFromGrid(txt); return true; }
              if (/<table/i.test(html)) { const g = gridFromHtml(html); if (g) { tableFromRows(g); return true; } }
              if (txt.trim()) {
                E.addFree('text', { html: esc(txt.trim()).replace(/\n/g, '<br>'), st: { fs: 32 } });
                if (opt.atPt) { const fid = Object.keys(store.free).pop(), L = store.layout['free:' + fid] = { x: Math.round(opt.atPt.x), y: Math.round(opt.atPt.y), w: 680 }; D.applyLayout(elOf(fid), L); D.persist(); }
                return true;
              }
            }
          }
        } else if (!c && navigator.clipboard.readText) {
          const txt = await navigator.clipboard.readText();
          if (txt && txt.trim()) {
            if (opt.ed) return D.pasteRich('', txt, opt.range);
            if (txt.trim().includes('\t')) { tableFromGrid(txt); return true; }
            E.addFree('text', { html: esc(txt.trim()).replace(/\n/g, '<br>'), st: { fs: 32 } }); return true;
          }
        }
      } catch (e) { }
    }
    if (c) return applyDiapoClip(c, opt);
    D.toast('El portapapeles está vacío · copie primero un elemento, texto o imagen (Ctrl+C o clic derecho → Copiar)', 3000);
    return false;
  }

  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Escape') { if (body.classList.contains('t-tool')) tTool(false); if (body.classList.contains('painting')) painter(false); closeCtx(); if (multi.size) clearMulti(); }
    if (mod && !e.altKey && !e.shiftKey && (k === 'c' || k === 'x')) {
      const a = document.activeElement;
      if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;
      if ($('.modal.on,.lp')) return;
      if (k === 'x' && !canEdit()) return;
      if (smartCopy(k === 'x')) { e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if (!D.editing()) return;
    if (mod && e.shiftKey && k === 'c') { e.preventDefault(); e.stopImmediatePropagation(); if (copyFormat() && !typing()) painter(true); return; }
    if (mod && e.shiftKey && k === 'v') { e.preventDefault(); e.stopImmediatePropagation(); if (typing() && document.activeElement.isContentEditable) pasteFormatOnText(); else { const ids = selection(); if (ids.length) ids.forEach(pasteFormatOn); else D.toast('Seleccione el elemento al que quiere pasarle el formato'); } return; }
    if (typing()) return;
    if (mod && !e.shiftKey && k === 'a') { e.preventDefault(); multi.clear(); Object.keys(store.free).filter(f => store.free[f].s === cur().id).forEach(f => multi.add(f)); E.selectFree(null); paintMulti(); return; }
    if (mod && !e.shiftKey && k === 'l' && selection().length) { e.preventDefault(); e.stopImmediatePropagation(); selection().forEach(toggleLock); return; }
    if (multi.size > 1 && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); const ids = [...multi].filter(f => !lay(f).lock); clearMulti(); ids.forEach(f => D.onFreeDelete(f)); return; }
    if (multi.size > 1 && /^Arrow/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); const d = e.shiftKey ? 10 : 2; multi.forEach(f => { const L = lay(f); if (L.lock) return; if (e.key === 'ArrowLeft') L.x = (L.x || 0) - d; if (e.key === 'ArrowRight') L.x = (L.x || 0) + d; if (e.key === 'ArrowUp') L.y = (L.y || 0) - d; if (e.key === 'ArrowDown') L.y = (L.y || 0) + d; const el = elOf(f); el && D.applyLayout(el, L); }); saveSoon(); return; }
    const one = selNow(); if (one && lay(one).lock && (e.key === 'Delete' || e.key === 'Backspace' || /^Arrow/.test(e.key))) { e.preventDefault(); e.stopImmediatePropagation(); D.toast('Elemento bloqueado · Ctrl+L lo desbloquea', 1600); }
  }, true);

  // respaldo si el usuario dispara copy/cut desde el menú del navegador (p. ej. edición del menú superior)
  ['copy', 'cut'].forEach(ev => document.addEventListener(ev, e => {
    if (inInternalCopy) return;
    const a = document.activeElement; if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;
    if ($('.modal.on,.lp')) return;
    if (ev === 'cut' && !canEdit()) return;
    if (smartCopy(ev === 'cut')) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true));

  // Ctrl+V unificado: reconoce al instante lo copiado desde cualquier otra diapositiva o presentación, además de Excel, Word y capturas
  document.addEventListener('paste', e => {
    if (e.defaultPrevented) return;
    const a = document.activeElement;
    if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;
    if (e.target && e.target.closest && e.target.closest('.modal.on,.lp')) return;
    const cd = e.clipboardData; if (!cd) return;
    const txt = cd.getData('text/plain') || '', html = cd.getData('text/html') || '';
    const clipId = (txt.match(/^DIAPO-CLIP:(\S+)/) || html.match(/data-diapo-clip="([^"]+)"/) || [])[1];
    const c = readClip();
    const isDiapo = !!(c && ((clipId && c.id === clipId) || txt.trim() === 'DIAPO-ELEM'));
    if (isDiapo) {
      if (D.soloVer || document.fullscreenElement) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      const cell0 = e.target && e.target.closest && e.target.closest('[data-tbl] td, [data-tbl] th');
      const ed0 = e.target && e.target.closest && e.target.closest('[contenteditable="true"]');
      applyDiapoClip(c, { cell: cell0, ed: ed0 });
      return;
    }
    if (!D.editing()) return;
    // pegado externo dentro de una celda de tabla (Excel / Google Sheets / Word)
    const cell = e.target && e.target.closest && e.target.closest('[data-tbl] td, [data-tbl] th');
    if (cell) {
      let rows = null;
      if (/<table/i.test(html)) rows = gridFromHtml(html);
      if (!rows && /\t|\n./.test(txt.trim())) rows = txt.replace(/\r/g, '').replace(/\n$/, '').split('\n').map(l => l.split('\t'));
      if (!rows || (rows.length === 1 && rows[0].length === 1)) return; // texto simple: lo inserta deck.js
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      pasteGridInTable(cell, { grid: rows.map(r => r.map(x => ({ text: String(x).trim(), html: esc(String(x).trim()) }))) });
      return;
    }
    if (typing()) return;
    if (txt.trim().includes('\t')) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); tableFromGrid(txt); return; }
    if ([...cd.items || []].some(i => i.kind === 'file')) return;
    if (/<table/i.test(html)) { const g = gridFromHtml(html); if (g) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); tableFromRows(g); return; } }
    if (txt.trim()) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); E.addFree('text', { html: esc(txt.trim()).replace(/\n/g, '<br>'), st: { fs: 32 } }); }
  }, true);

  /* ================= menú con clic derecho (funciona en todas las láminas y elementos) ================= */
  let ctx = null; const closeCtx = () => { if (ctx) { ctx.remove(); ctx = null; } };
  const kbd = s => `<small>${s}</small>`;
  function openCtx(x, y, html, onClick) {
    closeCtx(); ctx = document.createElement('div'); ctx.className = 'ep-ctx'; ctx.setAttribute('data-noedit', ''); ctx.innerHTML = html; document.body.appendChild(ctx);
    const r = ctx.getBoundingClientRect(); ctx.style.left = Math.max(6, Math.min(x, innerWidth - r.width - 8)) + 'px'; ctx.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 8)) + 'px';
    ctx.addEventListener('mousedown', ev => ev.preventDefault());
    ctx.addEventListener('click', ev => { const b = ev.target.closest('[data-c]'); if (!b) return; ev.stopPropagation(); const act = b.dataset.c; closeCtx(); onClick(act); });
  }
  document.addEventListener('pointerdown', e => { if (ctx && !e.target.closest('.ep-ctx')) closeCtx(); }, true);
  addEventListener('resize', closeCtx); addEventListener('blur', closeCtx);

  document.addEventListener('contextmenu', e => {
    if (e.shiftKey) return; // Shift + clic derecho deja ver el corrector ortográfico del navegador
    if (e.target.closest('.modal.on,.lp,.ui,.rt-bar,.fprops,.ins-menu,.ep-tpick')) return;
    if (!D.editing() && !canCopyView()) return;

    const s0 = window.getSelection && window.getSelection();
    const savedRng = (s0 && s0.rangeCount) ? s0.getRangeAt(0).cloneRange() : null;
    const hasTxt = hasTextSel();
    const clipNow = readClip();
    const hasSlideClip = !!(clipNow && clipNow.kind === 'slide');
    const hasImgClip = !!(clipNow && clipNow.items && clipNow.items.some(x => x.f && x.f.t === 'img' && x.img));
    const edNow = D.editing() && !D.soloVer;

    // 1. miniatura en la tira inferior de láminas
    const fsIt = e.target.closest('.filmstrip .fs-it');
    if (fsIt) {
      const slT = D.slides.find(s => s.id === fsIt.dataset.id); if (!slT) return;
      e.preventDefault();
      openCtx(e.clientX, e.clientY, `<h6>Lámina ${D.slides.indexOf(slT) + 1}</h6>
        <button data-c="cslide">⧉ Copiar lámina completa</button>
        ${edNow ? `<button data-c="pslide" ${hasSlideClip ? '' : 'disabled'}>📋 Pegar lámina después de esta</button><button data-c="dup">⧉ Duplicar lámina</button>` : ''}`,
        act => {
          if (act === 'cslide') copySlide(slT);
          if (act === 'pslide') pasteSlide(clipNow, slT);
          if (act === 'dup') { const n = D.slides.indexOf(slT); if (n >= 0 && n !== D.i) D.go(n); setTimeout(() => E.newSlide('dup'), n !== D.i ? 350 : 0); }
        });
      return;
    }

    const sl = e.target.closest('.slide');
    if (!sl || sl !== cur()) return;
    const p = toSlide(sl, e), clientPt = { clientX: e.clientX, clientY: e.clientY };

    // 2. celda de cualquier tabla (de la plantilla o agregada)
    const cell = e.target.closest('[data-tbl] td, [data-tbl] th, table td, table th');
    if (cell) {
      e.preventDefault();
      tableMenu(cell, e.clientX, e.clientY, { hasTxt, savedRng, edNow, hasSlideClip });
      return;
    }

    // 3. elemento libre (.free: foto, texto, título, tarjeta, nube, cuadro, gráfico, minero)
    const fr = e.target.closest('.free');
    if (fr) {
      e.preventDefault();
      const fid = fr.dataset.fid;
      if (edNow && !multi.has(fid) && !hasTxt) { clearMulti(); E.selectFree(fid); }
      const L = lay(fid), ids0 = edNow ? (selection().length ? selection() : [fid]) : [fid], n = ids0.length;
      const edIn = e.target.closest('[contenteditable="true"]');
      if (!edNow) {
        openCtx(e.clientX, e.clientY, `<h6>Elemento</h6>
          ${hasTxt ? `<button data-c="ctxt">⧉ Copiar texto seleccionado ${kbd('Ctrl+C')}</button>` : ''}
          <button data-c="copy">⧉ Copiar ${hasTxt ? 'cuadro completo' : 'elemento'} ${hasTxt ? '' : kbd('Ctrl+C')}</button>
          <button data-c="cslide">⧉ Copiar toda esta lámina</button>`,
          act => { if (act === 'ctxt') copySelectedText(false, savedRng); if (act === 'copy') copyEls([fid], false); if (act === 'cslide') copySlide(sl); });
        return;
      }
      openCtx(e.clientX, e.clientY, `<h6>${n > 1 ? n + ' elementos' : 'Elemento'}</h6>
        ${hasTxt ? `<button data-c="ctxt">⧉ Copiar texto seleccionado ${kbd('Ctrl+C')}</button><button data-c="xtxt">✂ Cortar texto seleccionado ${kbd('Ctrl+X')}</button>` : ''}
        <button data-c="copy">⧉ Copiar ${n > 1 ? n + ' elementos' : (hasTxt ? 'cuadro completo' : '')} ${hasTxt ? '' : kbd('Ctrl+C')}</button>
        <button data-c="cut">✂ Cortar ${kbd('Ctrl+X')}</button>
        <button data-c="paste">📋 Pegar ${kbd('Ctrl+V')}</button>
        <button data-c="dup">⧉ Duplicar ${kbd('Ctrl+D')}</button><hr>
        <button data-c="fcopy">🖌 Copiar formato ${kbd('Ctrl+Shift+C')}</button><button data-c="fpaste" ${getFmt() ? '' : 'disabled'}>📋 Pegar formato ${kbd('Ctrl+Shift+V')}</button><hr>
        <button data-c="front">⬆ Traer al frente</button><button data-c="back">⬇ Enviar al fondo</button>
        <button data-c="lock">${L.lock ? '🔓 Desbloquear' : '🔒 Bloquear'} ${kbd('Ctrl+L')}</button>${L.r ? '<button data-c="norot">⟳ Quitar giro</button>' : ''}<hr>
        <button data-c="del" class="danger">🗑 Eliminar ${kbd('Supr')}</button>`,
        act => {
          const ids = selection().length ? selection() : [fid];
          if (act === 'ctxt') copySelectedText(false, savedRng);
          if (act === 'xtxt') copySelectedText(true, savedRng);
          if (act === 'copy') copyEls(ids);
          if (act === 'cut') copyEls(ids, true);
          if (act === 'paste') pasteFromMenu({ ed: edIn, range: savedRng, clientPt });
          if (act === 'dup') { copyEls(ids); pasteEls(); }
          if (act === 'fcopy') { if (copyFormat()) painter(true); }
          if (act === 'fpaste') ids.forEach(pasteFormatOn);
          if (act === 'front' || act === 'back') { const zs = Object.keys(store.free).filter(f => store.free[f].s === cur().id).map(f => lay(f).z || 1); let z = act === 'front' ? Math.max(1, ...zs) + 1 : Math.max(1, Math.min(1, ...zs) - 1); ids.forEach(f => { const L2 = lay(f); L2.z = z; if (act === 'front') z++; const el = elOf(f); el && D.applyLayout(el, L2); }); D.persist(); }
          if (act === 'lock') ids.forEach(toggleLock);
          if (act === 'norot') ids.forEach(f => { delete lay(f).r; const el = elOf(f); el && D.applyLayout(el, lay(f)); D.persist(); });
          if (act === 'del') { const del = ids.filter(f => !lay(f).lock); clearMulti(); E.selectFree(null); del.forEach(f => D.onFreeDelete(f)); }
        });
      return;
    }

    // 4. elemento fijo de la plantilla (foto, gráfico, cuadro de texto, observaciones, título, comentario oscuro)
    const tplEl = findTplCopyTarget(e.target, sl);
    const edIn = e.target.closest('[contenteditable="true"]');
    const slotIn = e.target.closest('.slot');
    if (tplEl) {
      e.preventDefault();
      const isSlot = !!(slotIn && !slotIn.closest('.cover-bg'));
      const hasSlotImg = isSlot && (slotIn.classList.contains('has') || !!(slotIn.dataset.ref || store.images[slotIn.dataset.slot] || slotIn.dataset.src));
      const lbl = isSlot ? 'imagen' : tplEl.matches('.chartbox,canvas') ? 'gráfico' : tplEl.matches('.miner') ? 'minero 3D' : tplEl.matches('.insight,.card') ? 'cuadro' : 'cuadro / texto';
      if (!edNow) {
        openCtx(e.clientX, e.clientY, `<h6>Diapositiva</h6>
          ${hasTxt ? `<button data-c="ctxt">⧉ Copiar texto seleccionado ${kbd('Ctrl+C')}</button>` : ''}
          ${(!isSlot || hasSlotImg) ? `<button data-c="ctpl">⧉ Copiar ${hasTxt ? 'cuadro completo' : lbl} ${hasTxt ? '' : kbd('Ctrl+C')}</button>` : ''}
          <button data-c="cslide">⧉ Copiar toda esta lámina</button>`,
          act => { if (act === 'ctxt') copySelectedText(false, savedRng); if (act === 'ctpl') copyTplEl(tplEl); if (act === 'cslide') copySlide(sl); });
        return;
      }
      openCtx(e.clientX, e.clientY, `<h6>${lbl[0].toUpperCase() + lbl.slice(1)}</h6>
        ${hasTxt ? `<button data-c="ctxt">⧉ Copiar texto seleccionado ${kbd('Ctrl+C')}</button>${edIn ? `<button data-c="xtxt">✂ Cortar texto seleccionado ${kbd('Ctrl+X')}</button>` : ''}` : ''}
        ${(!isSlot || hasSlotImg) ? `<button data-c="ctpl">⧉ Copiar ${hasTxt ? 'cuadro completo' : lbl} ${hasTxt ? '' : kbd('Ctrl+C')}</button>` : ''}
        <button data-c="paste">📋 Pegar ${kbd('Ctrl+V')}</button>
        ${(isSlot && hasImgClip) ? '<button data-c="pslot">🖼 Pegar dentro de esta casilla</button>' : ''}
        ${(clipNow && clipNow.items && clipNow.items.length) ? '<button data-c="phere">📍 Pegar aquí como elemento libre</button>' : ''}
        ${edIn ? `<hr><button data-c="tcopy">🖌 Copiar formato de texto</button><button data-c="tpaste" ${getFmt() ? '' : 'disabled'}>📋 Pegar formato</button>` : ''}
        <hr><button data-c="cslide">⧉ Copiar toda esta lámina</button>
        ${hasSlideClip ? '<button data-c="pslide">📋 Pegar lámina copiada</button>' : ''}`,
        act => {
          if (act === 'ctxt') copySelectedText(false, savedRng);
          if (act === 'xtxt') copySelectedText(true, savedRng);
          if (act === 'ctpl') copyTplEl(tplEl);
          if (act === 'paste') pasteFromMenu({ ed: edIn, range: savedRng, intoSlot: isSlot && !hasSlotImg ? slotIn : null, clientPt });
          if (act === 'pslot' && slotIn) pasteIntoSlot(slotIn, clipNow);
          if (act === 'phere') pasteFromMenu({ atPt: p, clientPt });
          if (act === 'tcopy') { if (savedRng && s0) { s0.removeAllRanges(); s0.addRange(savedRng); } const tx = caretStyle(); if (tx) { setFmt({ tx }); D.toast('🖌 Formato del texto copiado', 2000); } }
          if (act === 'tpaste') { if (savedRng && s0) { s0.removeAllRanges(); s0.addRange(savedRng); } pasteFormatOnText(); }
          if (act === 'cslide') copySlide(sl);
          if (act === 'pslide') pasteSlide(clipNow, sl);
        });
      return;
    }

    // 5. espacio libre de la lámina activa
    e.preventDefault();
    if (!edNow) {
      openCtx(e.clientX, e.clientY, `<h6>Lámina</h6>
        ${hasTxt ? `<button data-c="ctxt">⧉ Copiar texto seleccionado ${kbd('Ctrl+C')}</button>` : ''}
        <button data-c="cslide">⧉ Copiar toda esta lámina</button>`,
        act => { if (act === 'ctxt') copySelectedText(false, savedRng); if (act === 'cslide') copySlide(sl); });
      return;
    }
    openCtx(e.clientX, e.clientY, `<h6>Lámina</h6>
      <button data-c="paste">📋 Pegar ${kbd('Ctrl+V')}</button>
      ${(clipNow && clipNow.items && clipNow.items.length) ? '<button data-c="phere">📍 Pegar aquí (donde hizo clic)</button>' : ''}
      ${hasSlideClip ? '<button data-c="pslide">📋 Pegar lámina copiada</button>' : ''}
      <hr><button data-c="text">T Texto aquí</button><button data-c="table">▦ Tabla…</button>
      <button data-c="all">☐ Seleccionar todo ${kbd('Ctrl+A')}</button><hr>
      <button data-c="cslide">⧉ Copiar toda esta lámina</button>`,
      act => {
        if (act === 'paste') pasteFromMenu({ clientPt });
        if (act === 'phere') pasteFromMenu({ atPt: p, clientPt });
        if (act === 'pslide') pasteSlide(clipNow, sl);
        if (act === 'cslide') copySlide(sl);
        if (act === 'all') { multi.clear(); Object.keys(store.free).filter(f => store.free[f].s === sl.id).forEach(f => multi.add(f)); paintMulti(); }
        if (act === 'text') { E.addFree('text', { html: 'Escriba aquí', st: { fs: 32 } }); const fid = Object.keys(store.free).pop(), L = store.layout['free:' + fid] = { x: Math.round(p.x), y: Math.round(p.y), w: 640 }; D.applyLayout(elOf(fid), L); D.persist(); }
        if (act === 'table') tablePicker(e.clientX, e.clientY);
      });
  }, true);

  /* ================= tablas ================= */
  // mapa de la tabla (respeta celdas unidas): grid[fila][columna] = celda
  function tgrid(t) { const rows = $$('tr', t), g = rows.map(() => []), pos = new Map();
    rows.forEach((tr, r) => { let c = 0; [...tr.children].forEach(cell => { while (g[r][c]) c++; const cs = cell.colSpan || 1, rs = cell.rowSpan || 1; pos.set(cell, { r, c, cs, rs }); for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) if (g[r + i]) g[r + i][c + j] = cell; c += cs; }); });
    return { rows, g, pos, W: Math.max(0, ...g.map(x => x.length)) }; }
  const newCell = (tag, txt) => { const c = document.createElement(tag); c.innerHTML = txt || '&nbsp;'; c.contentEditable = 'true'; return c; };
  // inserta una celda en la fila r de modo que quede en la columna c (antes de la primera celda propia de la fila que empiece después)
  function placeCell(T, r, c, cell) { const tr = T.rows[r]; const next = [...tr.children].find(x => { const q = T.pos.get(x); return q && q.c >= c; }); tr.insertBefore(cell, next || null); }
  function saveT(t) { const any = $('td,th', t); if (any) any.dispatchEvent(new Event('input', { bubbles: true })); if (E.paintTable) E.paintTable(t); }
  // quita la fila r de la grilla respetando las celdas unidas (una celda alta que la cruza se achica y, si nacía ahí, baja a la fila siguiente)
  function delRow(T, r) { const done = new Set(); for (let c = 0; c < T.W; c++) { const x = T.g[r][c]; if (!x || done.has(x)) continue; done.add(x); const q = T.pos.get(x); if (q.rs > 1) { if (q.r === r) { x.rowSpan = q.rs - 1; placeCell(T, r + 1, q.c, x); } else x.rowSpan = q.rs - 1; } }
    T.rows[r].remove(); }
  // quitar exactamente las filas marcadas (clic en la fila; Ctrl o Shift + clic para marcar varias), de abajo hacia arriba
  D.quitarFilas = (t, rows) => { rows = [...new Set(rows)].filter(r => r.closest('[data-tbl]') === t && r.isConnected); if (!rows.length) return 0;
    const quedan = $$('tbody tr', t).filter(r => !rows.includes(r)).length; if (quedan < 1) { D.toast('La tabla necesita al menos una fila'); return 0; }
    const T0 = tgrid(t); rows.sort((a, b) => T0.rows.indexOf(b) - T0.rows.indexOf(a));
    rows.forEach(r => { const T = tgrid(t), ri = T.rows.indexOf(r); if (ri >= 0) delRow(T, ri); });
    saveT(t); D.toast(rows.length > 1 ? rows.length + ' filas quitadas · Ctrl+Z las devuelve' : 'Fila quitada · Ctrl+Z la devuelve', 1600); return rows.length; };
  function tOp(cell, op) {
    const t = cell.closest('[data-tbl]'); if (!t) return; const T = tgrid(t), P = T.pos.get(cell); if (!P) return; const tagAt = r => T.rows[r].parentElement.tagName === 'THEAD' ? 'th' : 'td';
    if (op === 'rowAbove' || op === 'rowBelow') { const r = op === 'rowAbove' ? P.r : P.r + P.rs - 1, tr = document.createElement('tr'), tag = op === 'rowAbove' ? tagAt(r) : (T.rows[r].parentElement.tagName === 'THEAD' ? 'td' : 'td'), done = new Set();
      for (let c = 0; c < T.W; c++) { const x = T.g[r][c]; if (!x) { tr.appendChild(newCell(tag)); continue; } const q = T.pos.get(x);
        const spans = op === 'rowAbove' ? q.r < r : q.r + q.rs - 1 > r; if (spans) { if (!done.has(x)) { x.rowSpan = q.rs + 1; done.add(x); } c = q.c + q.cs - 1; continue; } const n = newCell(tag); if (q.cs > 1) { n.colSpan = q.cs; c = q.c + q.cs - 1; } tr.appendChild(n); }
      if (op === 'rowBelow' && T.rows[r].parentElement.tagName === 'THEAD') { const tb = $('tbody', t) || t.appendChild(document.createElement('tbody')); tb.prepend(tr); } else if (op === 'rowAbove') T.rows[r].before(tr); else T.rows[r].after(tr); }
    if (op === 'colLeft' || op === 'colRight') { const c = op === 'colLeft' ? P.c : P.c + P.cs, done = new Set();
      T.rows.forEach((tr, r) => { const x = T.g[r][c], prev = c > 0 ? T.g[r][c - 1] : null;
        if (x && prev === x) { if (!done.has(x)) { x.colSpan = (x.colSpan || 1) + 1; done.add(x); } return; } // la columna nueva cae dentro de una celda unida: se agranda
        const n = newCell(tagAt(r), tagAt(r) === 'th' ? 'Columna' : ''); placeCell(T, r, c, n); }); }
    if (op === 'rowDel') { const sel = $$('tr.tt-sel', t); if (sel.length > 1 && sel.includes(T.rows[P.r])) { D.quitarFilas(t, sel); return; } // varias filas marcadas: se quitan todas
      const bodyRows = $$('tbody tr', t); if (T.rows[P.r].parentElement.tagName !== 'THEAD' && bodyRows.length <= 1) { D.toast('La tabla necesita al menos una fila'); return; }
      delRow(T, P.r); }
    if (op === 'colDel') { if (T.W <= 1) { D.toast('La tabla necesita al menos una columna'); return; } const c = P.c, done = new Set(); T.rows.forEach((tr, r) => { const x = T.g[r][c]; if (!x || done.has(x)) return; done.add(x); if ((x.colSpan || 1) > 1) x.colSpan = x.colSpan - 1; else x.remove(); }); }
    if (op === 'mergeR' || op === 'mergeD') { // une con las celdas vecinas que cubren exactamente el mismo alto (derecha) o ancho (abajo)
      const R = op === 'mergeR', vec = new Set(); let ok = true;
      for (let i = 0; i < (R ? P.rs : P.cs); i++) { const rr = R ? P.r + i : P.r + P.rs, cc = R ? P.c + P.cs : P.c + i, x = T.g[rr] && T.g[rr][cc]; if (!x) { ok = false; break; } vec.add(x); }
      if (!ok || !vec.size) { D.toast(R ? 'No hay celda a la derecha' : 'No hay celda debajo'); return; }
      const qs = [...vec].map(x => T.pos.get(x)), span = R ? Math.max(...qs.map(q => q.c + q.cs)) - (P.c + P.cs) : Math.max(...qs.map(q => q.r + q.rs)) - (P.r + P.rs);
      const fits = qs.every(q => R ? q.r >= P.r && q.r + q.rs <= P.r + P.rs && q.c + q.cs === P.c + P.cs + span : q.c >= P.c && q.c + q.cs <= P.c + P.cs && q.r + q.rs === P.r + P.rs + span);
      if (!fits) { D.toast('Las celdas vecinas no calzan: separe primero las celdas unidas'); return; }
      if (!R && qs.some(q => T.rows[q.r].parentElement !== T.rows[P.r].parentElement)) { D.toast('No se puede unir el encabezado con el cuerpo'); return; }
      vec.forEach(x => { joinHtml(cell, x); x.remove(); }); if (R) cell.colSpan = P.cs + span; else cell.rowSpan = P.rs + span; }
    if (op === 'split') { if (P.cs === 1 && P.rs === 1) { D.toast('La celda no está unida'); return; } const tag = cell.tagName.toLowerCase(); cell.colSpan = 1; cell.rowSpan = 1; let ref = cell; for (let j = 1; j < P.cs; j++) { const n = newCell(tag); ref.after(n); ref = n; }
      const T2 = tgrid(t); for (let i = 1; i < P.rs; i++) for (let j = 0; j < P.cs; j++) placeCell(T2, P.r + i, P.c + j, newCell(tag)); }
    if (op === 'clear') { cell.innerHTML = '&nbsp;'; }
    if (op === 'alL' || op === 'alC' || op === 'alR' || op === 'alJ') { const al = { alL: 'left', alC: 'center', alR: 'right', alJ: 'justify' }[op]; for (let r = 0; r < T.rows.length; r++) { const x = T.g[r][P.c]; if (x) x.style.textAlign = al; } }
    if (op === 'bold') cell.style.fontWeight = parseInt(getComputedStyle(cell).fontWeight, 10) >= 600 ? '400' : '800';
    if (op === 'hdr') { const tr = cell.closest('tr'); if (tr.parentElement.tagName === 'THEAD') return; let th = $('thead', t); if (!th) { th = document.createElement('thead'); t.prepend(th); } [...tr.children].forEach(c => { const n = document.createElement('th'); n.innerHTML = c.innerHTML; n.colSpan = c.colSpan; n.rowSpan = c.rowSpan; n.contentEditable = 'true'; c.replaceWith(n); }); th.appendChild(tr); }
    $$('td,th', t).forEach(c => { if (D.editing()) c.contentEditable = 'true'; }); saveT(t); D.toast('Tabla actualizada', 900);
  }
  const joinHtml = (a, b) => { const tb = b.textContent.replace(/ /g, ' ').trim(); if (tb) a.innerHTML = (a.textContent.replace(/ /g, ' ').trim() ? a.innerHTML + ' ' : '') + b.innerHTML; };
  function tableMenu(cell, x, y, info = {}) {
    const tb = cell.closest('[data-tbl],table'), isDataTbl = !!cell.closest('[data-tbl]'), selR = tb ? $$('tr.tt-sel', tb) : [], nR = (selR.length > 1 && selR.includes(cell.closest('tr'))) ? selR.length : 1;
    const edNow = info.edNow !== false && D.editing() && !D.soloVer;
    const copyBlock = `${info.hasTxt ? `<button data-c="ctxt">⧉ Copiar texto seleccionado ${kbd('Ctrl+C')}</button>` : ''}
      <button data-c="ccell">⧉ Copiar celda</button>
      <button data-c="crow">⧉ Copiar ${nR > 1 ? nR + ' filas marcadas' : 'fila'}</button>
      <button data-c="ctbl">⧉ Copiar toda la tabla ${info.hasTxt ? '' : kbd('Ctrl+C')}</button>
      ${edNow ? `<button data-c="paste">📋 Pegar ${kbd('Ctrl+V')}</button>` : '<button data-c="cslide">⧉ Copiar toda esta lámina</button>'}`;
    const editBlock = (edNow && isDataTbl) ? `<hr><button data-c="rowAbove">⬆ Insertar fila arriba</button><button data-c="rowBelow">⬇ Insertar fila abajo</button><button data-c="colLeft">⬅ Insertar columna a la izquierda</button><button data-c="colRight">➡ Insertar columna a la derecha</button><hr>
      <button data-c="rowDel" class="danger">✕ Eliminar fila</button><button data-c="colDel" class="danger">✕ Eliminar columna</button><hr>
      <button data-c="mergeR">⇥ Unir con la celda de la derecha</button><button data-c="mergeD">⤓ Unir con la celda de abajo</button><button data-c="split">⊞ Separar celdas</button><hr>
      <button data-c="alL">⯇ Columna a la izquierda</button><button data-c="alC">≡ Columna centrada</button><button data-c="alR">⯈ Columna a la derecha</button><button data-c="alJ">☰ Columna justificada</button><button data-c="bold">N Negrita en la celda</button><button data-c="hdr">▤ Convertir fila en encabezado</button><button data-c="clear">⌫ Vaciar celda</button>
      <p class="ep-help">Arrastre el borde derecho de una celda para cambiar el ancho · pegue celdas o tablas con Ctrl+V</p>` : '';
    openCtx(x, y, `<h6>Tabla</h6>${copyBlock}${editBlock}`, op => {
      if (op === 'ctxt') return copySelectedText(false, info.savedRng);
      if (op === 'ccell') return copyTablePart(cell, 'cell');
      if (op === 'crow') return copyTablePart(cell, 'rows');
      if (op === 'ctbl') return copyTablePart(cell, 'table');
      if (op === 'cslide') return copySlide(cur());
      if (op === 'paste') return pasteFromMenu({ cell: isDataTbl ? cell : null, ed: cell.isContentEditable ? cell : null, range: info.savedRng, clientPt: { clientX: x, clientY: y } });
      tOp(cell, op);
    });
  }
  // ancho de columnas: arrastrar el borde derecho de cualquier celda
  let rzCell = null;
  document.addEventListener('pointermove', e => { if (!editing() || e.buttons) return; const c = e.target.closest && e.target.closest('[data-tbl] td, [data-tbl] th'); let on = false; if (c) { const r = c.getBoundingClientRect(); on = r.right - e.clientX < 7 && r.right - e.clientX > -2 && c.nextElementSibling; } body.classList.toggle('ep-colrz', !!on); rzCell = on ? c : null; }, true);
  window.addEventListener('pointerdown', e => { if (!rzCell || !editing() || e.button) return; e.preventDefault(); e.stopPropagation(); const t = rzCell.closest('[data-tbl]'), T = tgrid(t), P = T.pos.get(rzCell), col = P.c + P.cs - 1, k = t.closest('.slide').getBoundingClientRect().width / 1920;
    const firsts = T.rows.map((_, r) => T.g[r][col]).filter(Boolean), cell0 = firsts.find(x => (x.colSpan || 1) === 1) || rzCell, nxt = T.rows.map((_, r) => T.g[r][col + 1]).find(x => x && (x.colSpan || 1) === 1), w0 = cell0.getBoundingClientRect().width / k, n0 = nxt ? nxt.getBoundingClientRect().width / k : 0, x0 = e.clientX;
    T.g[0] && T.g[0].forEach(x => { if (x && !x.style.width && (x.colSpan || 1) === 1) x.style.width = Math.round(x.getBoundingClientRect().width / k) + 'px'; });
    const mv = ev => { const dx = (ev.clientX - x0) / k, w = Math.max(40, Math.round(w0 + dx)); cell0.style.width = w + 'px'; firsts.forEach(x => { if ((x.colSpan || 1) === 1) x.style.width = w + 'px'; }); if (nxt) { const nw = Math.max(40, Math.round(n0 - (w - w0))); T.rows.forEach((_, r) => { const y = T.g[r][col + 1]; if (y && (y.colSpan || 1) === 1) y.style.width = nw + 'px'; }); } };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); body.classList.remove('ep-colrz'); rzCell = null; saveT(t); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); }, true);
  function tOpRaw(t, T, op) { if (op === 'colEnd') T.rows.forEach((tr, r) => { const tag = tr.parentElement.tagName === 'THEAD' ? 'th' : 'td'; tr.appendChild(newCell(tag, tag === 'th' ? 'Columna' : '')); }); }
  function gridFromHtml(html) { try { const doc = new DOMParser().parseFromString(html, 'text/html'), tb = doc.querySelector('table'); if (!tb) return null; const rows = [...tb.querySelectorAll('tr')].map(tr => [...tr.children].map(c => c.textContent.replace(/\s+/g, ' ').trim())).filter(r => r.length); return rows.length ? rows : null; } catch (e) { return null; } }
  // tabla nueva desde celdas pegadas (Excel / Google Sheets / Word)
  function tableFromGrid(txt) { const rows = txt.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(l => l.split('\t').map(c => c.trim())); tableFromRows(rows); }
  function tableFromRows(rows) { const W = Math.max(...rows.map(r => r.length)); rows = rows.map(r => r.concat(Array(W - r.length).fill('')));
    const cell = (tag, v) => `<${tag}>${v ? esc(v) : '&nbsp;'}</${tag}>`, head = rows[0], rest = rows.slice(1).length ? rows.slice(1) : [Array(W).fill('')];
    const html = `<thead><tr>${head.map(v => cell('th', v)).join('')}</tr></thead><tbody>${rest.map(r => `<tr>${r.map(v => cell('td', v)).join('')}</tr>`).join('')}</tbody>`;
    E.addFree('table', { html }); D.toast(`Tabla creada desde lo pegado (${rows.length} filas × ${W} columnas)`, 2600); }
  // tabla del tamaño que se elige (como en Word/PowerPoint)
  function tablePicker(x, y) { document.querySelectorAll('.ep-tpick').forEach(p => p.remove()); const p = document.createElement('div'); p.className = 'ep-tpick'; p.setAttribute('data-noedit', '');
    p.innerHTML = `<div>Tabla de <b class="sz">3 × 3</b></div><div class="g">${Array.from({ length: 80 }, (_, i) => `<i data-r="${Math.floor(i / 10) + 1}" data-c="${i % 10 + 1}"></i>`).join('')}</div><small>Primera fila = encabezado · luego clic derecho para más opciones</small>`;
    document.body.appendChild(p); const r = p.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px'; p.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    p.addEventListener('mouseover', e => { const i = e.target.closest('i'); if (!i) return; const R = +i.dataset.r, C = +i.dataset.c; $('.sz', p).textContent = `${C} columnas × ${R} filas`; $$('i', p).forEach(q => q.classList.toggle('on', +q.dataset.r <= R && +q.dataset.c <= C)); });
    p.addEventListener('click', e => { const i = e.target.closest('i'); if (!i) return; e.stopPropagation(); const R = Math.max(2, +i.dataset.r), C = +i.dataset.c; p.remove();
      tableFromRows([Array.from({ length: C }, (_, j) => 'Columna ' + (j + 1))].concat(Array.from({ length: R - 1 }, () => Array(C).fill('')))); });
    setTimeout(() => document.addEventListener('pointerdown', function off(ev) { if (!ev.target.closest('.ep-tpick')) { p.remove(); document.removeEventListener('pointerdown', off, true); } }, true), 0); }
  // en «＋ Insertar»: tabla con tamaño a elegir
  const menu = $('.ins-menu'), tb0 = menu && menu.querySelector('[data-i="table"]');
  if (tb0) { const b = document.createElement('button'); b.textContent = '▦ Tabla (elegir filas y columnas)'; b.dataset.ep = 'tpick'; tb0.after(b); b.addEventListener('click', e => { e.stopPropagation(); const r = b.getBoundingClientRect(); menu.classList.remove('on'); tablePicker(r.left, Math.max(10, r.top - 260)); }); }

  /* ---------- importar PPT o contenido de Claude (el código se carga solo al usarlo) ---------- */
  const imp = opt => { if (!D.editing()) $('.ui [data-k=edit]').click(); const go = () => D.importar.open(opt); if (D.importar) return go(); const sc = document.createElement('script'); sc.src = 'assets/js/importar.js?v=' + (window.DIAPO_V || '20261229a'); sc.onload = go; sc.onerror = () => D.toast('No se pudo cargar el importador (¿sin internet la primera vez?)'); document.head.appendChild(sc); };
  if (tb0) { tb0.insertAdjacentHTML('beforebegin', '<h5>🔢 Tarjetas</h5><div class="sub-ins"><button data-ep="c-stat">Cifra grande</button><button data-ep="c-num">Tarjeta numerada</button><button data-ep="c-plain">Tarjeta con título</button><button data-ep="c-alert">Aviso «!»</button></div>');
    menu.addEventListener('click', e => { const b = e.target.closest('[data-ep^="c-"]'); if (!b) return; e.stopPropagation(); menu.classList.remove('on'); const v = b.dataset.ep.slice(2);
      const def = { stat: { num: '56', html: 'Descripción de la cifra', tone: 'ink' }, num: { num: '1', title: 'Título', meta: 'Fecha · Lugar · Empresa', html: 'Descripción', tone: 'red' }, plain: { title: 'Título', html: 'Texto de la tarjeta', tone: 'gold' }, alert: { num: '!', html: 'Mensaje importante para el equipo', tone: 'orange' } }[v];
      E.addFree('card', Object.assign({ v }, def)); const fid = Object.keys(store.free).pop(); store.layout['free:' + fid] = v === 'alert' ? { x: 160, y: 820, w: 1600, h: 150 } : { x: 160, y: 300, w: v === 'stat' ? 330 : 520, h: v === 'stat' ? 280 : 300 }; D.applyLayout(elOf(fid), store.layout['free:' + fid]); D.persist(); }, true); }
  if (menu) { menu.insertAdjacentHTML('afterbegin', '<button data-ep="imp" style="background:#1a1917;color:#fff">📥 Importar PPT o contenido de Claude → al formato de la plantilla</button>'); menu.querySelector('[data-ep=imp]').addEventListener('click', e => { e.stopPropagation(); menu.classList.remove('on'); imp(); }); }
  // GUM: botón «📥 PPT» en la barra (igual que «📊 Excel»); y en cualquier presentación se puede soltar el .pptx encima de la lámina
  if (!body.classList.contains('solo-ver') && !D.soloVer) {
    const ui = $('.ui'); if (ui && /gum\.html/.test(location.pathname) && !$('[data-k=ppt]', ui)) { const b = document.createElement('button'); b.dataset.k = 'ppt'; b.textContent = '📥 PPT'; b.title = 'Subir un PPT (.pptx): pasa a nuestro diseño con sus textos, tablas, fotos y gráficos, animado y editable'; b.onclick = e => { e.stopPropagation(); imp(); }; ui.insertBefore(b, $('[data-k=edit]', ui) || null); }
    const esArch = e => [...((e.dataTransfer || {}).types || [])].includes('Files');
    document.addEventListener('dragover', e => { if (esArch(e)) e.preventDefault(); });
    document.addEventListener('drop', e => { if (e.defaultPrevented && e.target.closest && e.target.closest('.imp,.modal,.ga-box')) return; const f = [...((e.dataTransfer || {}).files || [])].find(x => /\.pptx?$/i.test(x.name)); if (!f || document.querySelector('.imp')) return; e.preventDefault(); e.stopPropagation(); imp({ file: f }); }, true); }
  { const q = new URLSearchParams(location.search); if (q.get('traer') && !store.meta.traido) { store.meta.traido = 1; const pt = D.slides.find(s => /portada/.test(s.id)), ej = D.slides.find(s => s.id === 'b-1'); // el contenido entra después de la portada (en la GUM, después de los índices por unidad); la portada no se toca
    const gum = !!document.getElementById('g-idx-sel'), ancla = pt; // en la GUM la presentación es la del PPT: portada + láminas del PPT + cierre (las láminas vacías de la plantilla quedan ocultas y se pueden mostrar en «Láminas»)
    const hide = gum ? D.slides.filter(s => !s.dataset.extra && !/portada|cierre/.test(s.id)).map(s => s.id) : ej ? [ej.id] : []; (D.nubeLista || Promise.resolve()).then(() => setTimeout(() => imp({ nueva: true, after: ancla ? ancla.id : null, hide }), 700)); } }
  // después de importar: ir a la primera lámina nueva
  try { const ir = sessionStorage.getItem('deck-ir'); if (ir) { sessionStorage.removeItem('deck-ir'); setTimeout(() => { const i = D.slides.findIndex(s => s.id === ir); if (i >= 0) D.go(i); }, 500); } } catch (e) { }

  /* ---------- ayuda de atajos en el menú ---------- */
  if (menu) menu.insertAdjacentHTML('beforeend', '<p class="ep-help">Atajos: T + clic = texto · Shift+clic o recuadro = varios · Ctrl+C / Ctrl+V copiar y pegar · Ctrl+Shift+C / V formato · Ctrl+L bloquear · clic derecho = más opciones</p>');
  D.pro = { copyEls, pasteEls, copySlide, pasteSlide, copyTplEl, smartCopy, pasteFromMenu, tableFromRows, tablePicker, multi, paintMulti };
  addEventListener('load', reapply);
  new MutationObserver(() => { if (!D.editing()) { tTool(false); painter(false); clearMulti(); closeCtx(); } else paintMulti(); }).observe(body, { attributes: true, attributeFilter: ['class'] });
})();
