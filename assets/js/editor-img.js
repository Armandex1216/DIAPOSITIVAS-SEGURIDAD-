/* ==========================================================
   Imágenes como en Canva (complemento de editor.js y editor-pro.js)
   - ✂ Recortar: asas en los 4 lados; al arrastrar un lado se recorta ese lado (la foto no se deforma).
   - ✋ Encuadre: doble clic en la foto (o botón) → arrastrar la foto dentro del marco y acercar con la rueda o la barra.
   - ↔ Estirar: los lados y la esquina estiran la foto libremente (sin mantener la proporción).
   - Girar 90° (el número de la foto queda arriba a la izquierda y derecho), voltear horizontal / vertical.
   - Brillo, contraste, saturación, blanco y negro, esquinas redondeadas, sombra y borde.
   - ⊞ Ordenar fotos: acomoda todas las fotos de la lámina en fila (o en dos filas) del mismo alto.
   - ⛶ Fondo: la foto ocupa toda la lámina, detrás de lo demás.
   Todo se guarda en el diseño del elemento (store.layout['free:<id>']), así viaja a la nube y al archivo descargado.
   ========================================================== */
(function () {
  'use strict';
  const D = window.DECK; if (!D || !D.editor || D.imgLook) return;
  const $ = D.$, $$ = D.$$, store = D.store, body = document.body;
  const lay = fid => store.layout['free:' + fid] || (store.layout['free:' + fid] = {});
  const elOf = fid => document.querySelector(`.free[data-fid="${fid}"]`);
  const editing = () => D.editing() && !(D.moving && D.moving());
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r4 = v => Math.round(v * 10000) / 10000;
  let tSave = null; const saveSoon = () => { clearTimeout(tSave); tSave = setTimeout(() => D.persist(), 350); };

  /* ---------- estilos ---------- */
  const css = document.createElement('style'); css.textContent = `
  .free.fimg{--rot:0deg}
  .free .fcrop{display:none;position:absolute;z-index:4;background:#fff;border:3px solid #c39531;box-shadow:0 3px 10px rgba(0,0,0,.35);border-radius:6px}
  body.editing:not(.moving) .free.fimg.fsel.fhas .fcrop{display:block}
  .free .fcrop[data-c=n],.free .fcrop[data-c=s]{left:50%;width:46px;height:12px;margin-left:-23px;cursor:ns-resize}
  .free .fcrop[data-c=n]{top:-7px}.free .fcrop[data-c=s]{bottom:-7px}
  .free .fcrop[data-c=e],.free .fcrop[data-c=w]{top:50%;width:12px;height:46px;margin-top:-23px;cursor:ew-resize}
  .free .fcrop[data-c=e]{right:-7px}.free .fcrop[data-c=w]{left:-7px}
  .free.fimg.fstr .fcrop{border-color:#2f6db5}
  .free.fimg.fpan{outline:3px solid #2f6db5!important;outline-offset:3px}
  .free.fimg.fpan .slot{overflow:visible!important}
  .free.fimg.fpan .slot img{cursor:move;opacity:1}
  .free.fimg.fpan .slot::after{content:'';position:absolute;inset:0;border:3px dashed #fff;box-shadow:0 0 0 9999px rgba(20,18,15,.55);pointer-events:none;z-index:3;border-radius:inherit}
  .free.fimg.fpan .fcrop,.free.fimg.fpan .frz,.free.fimg.fpan .fgrip,.free.fimg.fpan .frot{display:none!important}
  .fprops .fp-img{display:none;flex-basis:100%;justify-content:center;align-items:center;gap:4px;flex-wrap:wrap;border-top:1px solid rgba(255,255,255,.12);margin-top:5px;padding-top:6px}
  .fprops.is-img .fp-img{display:flex}
  .fprops .fp-img .lbl{color:#e8c97f;font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:900;padding:0 4px}
  .fprops .fp-img label.rg{display:inline-flex;align-items:center;gap:4px;background:rgba(255,255,255,.08);border-radius:9px;padding:4px 8px;font-size:12px}
  .fprops .fp-img label.rg input{width:74px;accent-color:#c39531}
  .fprops .fp-img .fp-c{width:30px;height:30px}
  .fprops .fp-img .fp-hint{flex-basis:100%;text-align:center;color:#b9b2a3;font:600 11.5px Montserrat,sans-serif;margin-top:2px}
  @media print{.fcrop{display:none!important}}`;
  document.head.appendChild(css);

  /* ---------- cómo se ve la foto (recorte, estirado, volteo, filtros) ---------- */
  function look(el, L) {
    if (!el || !el.classList || !el.classList.contains('fimg')) return;
    L = L || {}; const slot = el.querySelector('.slot'), im = slot && slot.querySelector('img');
    el.style.setProperty('--rot', (L.r || 0) + 'deg');
    el.dataset.rq = String(((Math.round((L.r || 0) / 90) * 90) % 360 + 360) % 360); // el número de la foto se ubica en la esquina que se ve arriba a la izquierda
    el.classList.toggle('fstr', !!L.str);
    el.classList.toggle('fhas', !!(slot && slot.classList.contains('has')));
    if (!im) return;
    const s = im.style, c = L.crop;
    if (c) { const w = 1 - c.l - c.r, h = 1 - c.t - c.b; s.inset = 'auto'; s.objectFit = 'fill'; s.width = 100 / w + '%'; s.height = 100 / h + '%'; s.left = -c.l / w * 100 + '%'; s.top = -c.t / h * 100 + '%'; s.maxWidth = 'none'; }
    else { s.inset = ''; s.left = ''; s.top = ''; s.width = ''; s.height = ''; s.maxWidth = ''; s.objectFit = L.str ? 'fill' : ''; }
    s.transform = (L.fx ? 'scaleX(-1) ' : '') + (L.fy ? 'scaleY(-1)' : '');
    const x = L.ix || {};
    s.filter = [x.b != null && x.b !== 100 ? `brightness(${x.b}%)` : '', x.c != null && x.c !== 100 ? `contrast(${x.c}%)` : '', x.s != null && x.s !== 100 ? `saturate(${x.s}%)` : '', x.g ? 'grayscale(1)' : ''].filter(Boolean).join(' ');
    slot.style.borderRadius = x.rad != null ? x.rad + 'px' : '';
    slot.style.boxShadow = x.sh ? '0 26px 48px -20px rgba(0,0,0,.6)' : '';
    slot.style.border = x.bw ? `${x.bw}px solid ${x.bc || '#ffffff'}` : '';
  }
  D.imgLook = look;
  const a0 = D.applyLayout; D.applyLayout = (el, L) => { a0(el, L); look(el, L); };
  const handles = el => { if (!el.querySelector(':scope > .fcrop')) el.insertAdjacentHTML('beforeend', ['n', 's', 'e', 'w'].map(c => `<i class="fcrop" data-c="${c}" data-noedit contenteditable="false" title="Arrastre para recortar este lado (en «↔ Estirar»: estira)"></i>`).join('')); };
  const prep = el => { handles(el); look(el, store.layout['free:' + el.dataset.fid]); };
  $$('.free.fimg').forEach(prep);
  new MutationObserver(ms => ms.forEach(m => {
    m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.classList.contains('free') && n.classList.contains('fimg')) setTimeout(() => prep(n), 0); else if (n.tagName === 'IMG' && n.closest && n.closest('.free.fimg')) { const f = n.closest('.free.fimg'); look(f, store.layout['free:' + f.dataset.fid]); } });
    if (m.type === 'attributes' && m.target.classList && m.target.classList.contains('slot')) { const f = m.target.closest('.free.fimg'); if (f) { f.classList.toggle('fhas', m.target.classList.contains('has')); if (f.classList.contains('fsel')) paintBar(); } }
  })).observe(document.querySelector('.stage') || body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

  /* ---------- medidas ---------- */
  const imgOf = el => el.querySelector('.slot img');
  const nat = el => { const im = imgOf(el); return im && im.naturalWidth ? { w: im.naturalWidth, h: im.naturalHeight } : null; };
  const box = (el, L) => ({ x: L.x || 0, y: L.y || 0, w: L.w || el.offsetWidth, h: L.h || el.offsetHeight });
  // recorte equivalente a lo que se ve ahora (la foto llena el marco: «cover»)
  function ensureCrop(el, L) {
    if (L.crop) return L.crop; const n = nat(el), b = box(el, L); let c = { l: 0, r: 0, t: 0, b: 0 };
    if (n && !L.str) { const k = Math.max(b.w / n.w, b.h / n.h), iw = n.w * k, ih = n.h * k, ox = (iw - b.w) / 2 / iw, oy = (ih - b.h) / 2 / ih; c = { l: r4(ox), r: r4(ox), t: r4(oy), b: r4(oy) }; }
    L.crop = c; return c;
  }
  // un desplazamiento en pantalla → en el sistema de la foto (que puede estar girada)
  const toLocal = (dx, dy, deg) => { const a = -(deg || 0) * Math.PI / 180; return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }; };
  const toWorld = (dx, dy, deg) => { const a = (deg || 0) * Math.PI / 180; return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }; };

  /* ---------- arrastres: lados (recortar / estirar) y encuadre (mover la foto dentro del marco) ---------- */
  addEventListener('pointerdown', e => {
    if (!editing() || e.button) return;
    const hd = e.target.closest && e.target.closest('.fcrop'), fr = e.target.closest && e.target.closest('.free.fimg');
    if (hd) return sideDrag(e, hd.closest('.free'), hd.dataset.c);
    if (fr && fr.classList.contains('fpan') && !e.target.closest('button,.slot-btns')) return panDrag(e, fr);
    // clic fuera de la foto en encuadre: termina el encuadre
    $$('.free.fpan').forEach(x => { if (x !== fr) panOff(x); });
  }, true);

  function sideDrag(e, el, side) {
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const fid = el.dataset.fid, L = lay(fid), b0 = box(el, L), sc = D.scale || 1, X0 = e.clientX, Y0 = e.clientY;
    const crop = !L.str, c0 = crop ? Object.assign({}, ensureCrop(el, L)) : null;
    const iw = crop ? b0.w / (1 - c0.l - c0.r) : 0, ih = crop ? b0.h / (1 - c0.t - c0.b) : 0; // tamaño de la foto completa en la lámina
    body.classList.add('dragging');
    const mv = ev => {
      const d = toLocal((ev.clientX - X0) / sc, (ev.clientY - Y0) / sc, L.r); let w = b0.w, h = b0.h, c = c0 ? Object.assign({}, c0) : null;
      if (side === 'e') { w = b0.w + d.x; if (c) { w = clamp(w, 40, iw * (1 - c0.l)); c.r = r4(1 - c0.l - w / iw); } }
      if (side === 'w') { w = b0.w - d.x; if (c) { w = clamp(w, 40, iw * (1 - c0.r)); c.l = r4(1 - c0.r - w / iw); } }
      if (side === 's') { h = b0.h + d.y; if (c) { h = clamp(h, 40, ih * (1 - c0.t)); c.b = r4(1 - c0.t - h / ih); } }
      if (side === 'n') { h = b0.h - d.y; if (c) { h = clamp(h, 40, ih * (1 - c0.b)); c.t = r4(1 - c0.b - h / ih); } }
      w = Math.max(40, Math.round(w)); h = Math.max(40, Math.round(h));
      // el lado opuesto queda quieto (también con la foto girada)
      const dcx = side === 'e' ? (w - b0.w) / 2 : side === 'w' ? -(w - b0.w) / 2 : 0, dcy = side === 's' ? (h - b0.h) / 2 : side === 'n' ? -(h - b0.h) / 2 : 0, g = toWorld(dcx, dcy, L.r);
      L.x = Math.round(b0.x + b0.w / 2 + g.x - w / 2); L.y = Math.round(b0.y + b0.h / 2 + g.y - h / 2); L.w = w; L.h = h; if (c) L.crop = c;
      D.applyLayout(el, L);
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); body.classList.remove('dragging'); if (L.crop && !L.crop.l && !L.crop.r && !L.crop.t && !L.crop.b) delete L.crop; D.applyLayout(el, L); D.persist(); D.fire && D.fire(el.closest('.slide'), 'edited'); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  }

  function panOn(el) { if (!el || !el.querySelector('.slot.has')) return; const L = lay(el.dataset.fid); if (L.str && !L.crop) { D.toast('En «↔ Estirar» la foto llena el marco: quite «Estirar» para encuadrar', 3200); return; } ensureCrop(el, L); D.applyLayout(el, L); el.classList.add('fpan'); paintBar(); D.toast('Encuadre: arrastre la foto dentro del marco · rueda del mouse o la barra = acercar · Enter o Esc para terminar', 4200); }
  function panOff(el) { if (!el) return; el.classList.remove('fpan'); const L = lay(el.dataset.fid); if (L.crop && !L.crop.l && !L.crop.r && !L.crop.t && !L.crop.b) { delete L.crop; D.applyLayout(el, L); } D.persist(); paintBar(); }
  function panDrag(e, el) {
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const L = lay(el.dataset.fid), b = box(el, L), sc = D.scale || 1, X0 = e.clientX, Y0 = e.clientY, c0 = Object.assign({}, ensureCrop(el, L));
    const iw = b.w / (1 - c0.l - c0.r), ih = b.h / (1 - c0.t - c0.b);
    const mv = ev => { const d = toLocal((ev.clientX - X0) / sc, (ev.clientY - Y0) / sc, L.r);
      const sx = c0.l + c0.r, sy = c0.t + c0.b, l = clamp(c0.l - d.x / iw, 0, sx), t = clamp(c0.t - d.y / ih, 0, sy);
      L.crop = { l: r4(l), r: r4(sx - l), t: r4(t), b: r4(sy - t) }; D.applyLayout(el, L); };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); saveSoon(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  }
  // acercar / alejar la foto dentro del marco (z > 1 acerca), sin salirse de la foto
  function zoomBy(el, k) {
    const L = lay(el.dataset.fid), c = ensureCrop(el, L), vw = 1 - c.l - c.r, vh = 1 - c.t - c.b, cx = c.l + vw / 2, cy = c.t + vh / 2;
    k = Math.max(k, vw, vh); // no alejar más que la foto completa
    const nw = clamp(vw / k, .04, 1), nh = clamp(vh / k, .04, 1);
    let l = clamp(cx - nw / 2, 0, 1 - nw), t = clamp(cy - nh / 2, 0, 1 - nh);
    L.crop = { l: r4(l), r: r4(1 - nw - l), t: r4(t), b: r4(1 - nh - t) }; D.applyLayout(el, L); saveSoon(); paintZoom();
  }
  const zoomOf = L => { const c = L.crop; if (!c) return 1; return 1 / Math.max(1 - c.l - c.r, 1 - c.t - c.b); };
  addEventListener('wheel', e => { const fr = e.target.closest && e.target.closest('.free.fimg.fpan'); if (!fr || !editing()) return; e.preventDefault(); zoomBy(fr, Math.exp(-e.deltaY * .0015)); }, { passive: false, capture: true });
  document.addEventListener('dblclick', e => { if (!editing()) return; const fr = e.target.closest('.free.fimg'); if (!fr || e.target.closest('.frot,.fcrop,button')) return; e.preventDefault(); e.stopPropagation(); fr.classList.contains('fpan') ? panOff(fr) : panOn(fr); }, true);
  addEventListener('keydown', e => { const p = document.querySelector('.free.fpan'); if (!p) return; if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); panOff(p); } }, true);

  /* ---------- barra de la imagen (debajo del panel del elemento) ---------- */
  const fp = document.querySelector('.fprops'); if (!fp) return;
  const bar = document.createElement('div'); bar.className = 'fp-img';
  bar.innerHTML = `<span class="lbl">Foto</span>
    <button data-i="crop" title="Recortar: arrastre las asas blancas de los lados">✂ Recortar</button>
    <button data-i="pan" title="Mover la foto dentro del marco y acercar (también con doble clic en la foto)">✋ Encuadre</button>
    <label class="rg" title="Acercar la foto dentro del marco">🔍<input type="range" data-z min="1" max="4" step="0.02"></label>
    <button data-i="str" title="Estirar: los lados y la esquina deforman la foto libremente">↔ Estirar</button>
    <button data-i="fill" title="Llenar el marco recortando lo que sobra (sin deformar)">▣ Llenar</button>
    <button data-i="nat" title="Volver a la foto completa con su forma original">↺ Original</button>
    <span class="sep"></span>
    <button data-i="rl" title="Girar 90° a la izquierda">⟲ 90°</button><button data-i="rr" title="Girar 90° a la derecha">⟳ 90°</button>
    <button data-i="fx" title="Voltear horizontal (espejo)">⇋</button><button data-i="fy" title="Voltear vertical">⇅</button>
    <span class="sep"></span>
    <label class="rg" title="Brillo">☀<input type="range" data-x="b" min="40" max="170" step="1"></label>
    <label class="rg" title="Contraste">◑<input type="range" data-x="c" min="40" max="180" step="1"></label>
    <label class="rg" title="Saturación (color)">🎨<input type="range" data-x="s" min="0" max="200" step="1"></label>
    <button data-i="g" title="Blanco y negro">B/N</button>
    <span class="sep"></span>
    <label class="rg" title="Esquinas redondeadas (al máximo: círculo)">▢<input type="range" data-x="rad" min="0" max="540" step="1"></label>
    <button data-i="sh" title="Sombra">▣ Sombra</button>
    <select data-x="bw" title="Borde de la foto"><option value="0">Sin borde</option><option value="4">Borde fino</option><option value="8">Borde medio</option><option value="14">Borde grueso</option></select>
    <span class="fp-c" title="Color del borde">■<input type="color" data-x="bc"></span>
    <span class="sep"></span>
    <button data-i="arr" title="Acomodar todas las fotos de esta lámina en fila, del mismo alto">⊞ Ordenar fotos</button>
    <button data-i="bg" title="La foto ocupa toda la lámina, detrás de lo demás">⛶ Fondo</button>
    <button data-i="rep" title="Cambiar por otra foto">🔄 Cambiar</button>
    <select data-mv title="Llevar esta foto a otra lámina (queda en el mismo lugar)"><option value="">↪ Llevar a lámina…</option></select>
    <button data-i="fx0" title="Quitar los ajustes de color, esquinas, sombra y borde">✕ Ajustes</button>
    <div class="fp-hint">Recortar: asas blancas de los lados · Encuadre: doble clic en la foto · Esquina dorada: tamaño (Shift = estirar) · ⟳ arriba: girar libre</div>`;
  fp.appendChild(bar);
  const cur = () => { const el = document.querySelector('.free.fimg.fsel'); return el && el.querySelector('.slot.has') ? el : null; };
  // la barra «Alinear» de editor-pro baja para no tapar la fila de la foto
  function placeAlign() { const al = document.querySelector('.ep-align'); if (!al) return; al.style.top = fp.classList.contains('is-img') && fp.classList.contains('on') ? Math.round(fp.getBoundingClientRect().bottom + 8) + 'px' : ''; }
  addEventListener('resize', () => setTimeout(placeAlign, 50));
  function paintZoom() { const el = cur(); if (!el) return; $('[data-z]', bar).value = zoomOf(lay(el.dataset.fid)).toFixed(2); }
  function paintBar() {
    const el = cur(); fp.classList.toggle('is-img', !!el); placeAlign(); if (!el) return; const L = lay(el.dataset.fid), x = L.ix || {};
    const on = (k, v) => { const b = $(`[data-i="${k}"]`, bar); b && b.classList.toggle('on', !!v); };
    on('str', L.str); on('pan', el.classList.contains('fpan')); on('crop', !!L.crop); on('fx', L.fx); on('fy', L.fy); on('g', x.g); on('sh', x.sh);
    $('[data-x=b]', bar).value = x.b == null ? 100 : x.b; $('[data-x=c]', bar).value = x.c == null ? 100 : x.c; $('[data-x=s]', bar).value = x.s == null ? 100 : x.s;
    $('[data-x=rad]', bar).value = x.rad == null ? 18 : x.rad; $('[data-x=bw]', bar).value = String(x.bw || 0); $('[data-x=bc]', bar).value = x.bc || '#ffffff'; paintZoom();
  }
  new MutationObserver(paintBar).observe(fp, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('pointerup', () => setTimeout(paintBar, 0), true);
  bar.addEventListener('mousedown', e => { if (!e.target.closest('select,input,label')) e.preventDefault(); });
  const setX = (el, patch) => { const L = lay(el.dataset.fid); L.ix = Object.assign({}, L.ix, patch); Object.keys(L.ix).forEach(k => { if (L.ix[k] == null || L.ix[k] === '') delete L.ix[k]; }); if (!Object.keys(L.ix).length) delete L.ix; look(el, L); saveSoon(); };
  bar.addEventListener('focusin', e => { const sel = e.target.closest('[data-mv]'); if (!sel) return; const el = cur(); const here = el && el.closest('.slide');
    sel.innerHTML = '<option value="">↪ Llevar a lámina…</option>' + D.slides.map((x, i) => x === here ? '' : `<option value="${x.id}">${i + 1} · ${(x.dataset.title || x.id).replace(/</g, '&lt;').slice(0, 44)}</option>`).join(''); });
  bar.addEventListener('change', e => { const sel = e.target.closest('[data-mv]'); if (!sel || !sel.value) return; const el = cur(); if (!el) return; moverA(el.dataset.fid, sel.value); sel.value = ''; });
  bar.addEventListener('input', e => { const el = cur(); if (!el) return; const t = e.target; if (t.dataset.mv != null) return;
    if (t.dataset.z != null) { const L = lay(el.dataset.fid); zoomBy(el, +t.value / zoomOf(L)); return; }
    const k = t.dataset.x; if (!k) return; let v = k === 'bc' ? t.value : +t.value;
    if ((k === 'b' || k === 'c' || k === 's') && v === 100) v = null; if (k === 'rad' && v === 18) v = null; if (k === 'bw' && !v) v = null;
    setX(el, { [k]: v }); });
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-i]'), el = cur(); if (!b || !el) return; e.stopPropagation(); const a = b.dataset.i, fid = el.dataset.fid, L = lay(fid), n = nat(el), bx = box(el, L);
    const keepCenter = (w, h) => { L.x = Math.round(bx.x + bx.w / 2 - w / 2); L.y = Math.round(bx.y + bx.h / 2 - h / 2); L.w = Math.round(w); L.h = Math.round(h); };
    if (a === 'crop') { if (L.str) { delete L.str; } ensureCrop(el, L); D.toast('Recortar: arrastre las asas blancas de los lados. Doble clic en la foto para moverla dentro del marco', 3800); }
    else if (a === 'pan') { el.classList.contains('fpan') ? panOff(el) : panOn(el); return; }
    else if (a === 'str') { if (L.str) { delete L.str; D.toast('Estirar desactivado: la foto vuelve a mantener su forma', 2600); } else { L.str = 1; D.toast('Estirar: arrastre los lados o la esquina para deformar la foto libremente', 3200); } }
    else if (a === 'fill') { delete L.str; delete L.crop; ensureCrop(el, L); }
    else if (a === 'nat') { delete L.str; delete L.crop; if (n) { const w = Math.sqrt(bx.w * bx.h * n.w / n.h); keepCenter(w, w * n.h / n.w); } }
    else if (a === 'rl' || a === 'rr') { let r = (L.r || 0) + (a === 'rr' ? 90 : -90); r = ((r % 360) + 360) % 360; if (r > 180) r -= 360; if (r) L.r = r; else delete L.r; }
    else if (a === 'fx' || a === 'fy') { if (L[a]) delete L[a]; else L[a] = 1; const c = L.crop; if (c) L.crop = a === 'fx' ? { l: c.r, r: c.l, t: c.t, b: c.b } : { l: c.l, r: c.r, t: c.b, b: c.t }; } // se voltea lo que se ve, sin cambiar el recorte
    else if (a === 'g' || a === 'sh') { const x = L.ix || {}; setX(el, { [a]: x[a] ? null : 1 }); paintBar(); return; }
    else if (a === 'fx0') { delete L.ix; }
    else if (a === 'rep') { const btn = el.querySelector('.slot [data-s=pick]'); if (btn) btn.click(); return; }
    else if (a === 'bg') { delete L.r; delete L.str; L.x = 0; L.y = 0; L.w = 1920; L.h = 1080; delete L.crop; ensureCrop(el, L); const ix = Object.assign({}, L.ix); ix.rad = 0; delete ix.sh; delete ix.bw; L.ix = ix;
      const zs = Object.entries(store.free).filter(([, f]) => f.s === store.free[fid].s).map(([k]) => (store.layout['free:' + k] || {}).z || 1); L.z = Math.min(...zs, 1) - 1; D.toast('Foto de fondo: ocupa toda la lámina, detrás de lo demás', 2800); }
    else if (a === 'arr') { ordenar(el.closest('.slide')); return; }
    D.applyLayout(el, L); D.persist(); paintBar(); D.fire && D.fire(el.closest('.slide'), 'edited');
  });

  /* ---------- ⊞ Ordenar fotos de la lámina ---------- */
  function ordenar(sl) {
    if (!sl) return; const items = $$('.free.fimg', sl).filter(el => el.querySelector('.slot.has')).map(el => { const L = lay(el.dataset.fid), b = box(el, L), q = Math.abs(Math.round((L.r || 0) / 90)) % 2 === 1;
      return { el, L, b, ar: q ? b.h / b.w : b.w / b.h, vis: q ? { x: b.x + b.w / 2 - b.h / 2, y: b.y + b.h / 2 - b.w / 2, w: b.h, h: b.w } : b, q }; }).filter(o => !(o.b.w >= 1900 && o.b.h >= 1060)); // las fotos de fondo no se mueven
    if (items.length < 2) { D.toast('Ordenar fotos: hacen falta 2 fotos o más en la lámina', 2600); return; }
    const X1 = Math.max(40, Math.min(...items.map(o => o.vis.x))), X2 = Math.min(1880, Math.max(...items.map(o => o.vis.x + o.vis.w))), Y1 = Math.max(40, Math.min(...items.map(o => o.vis.y))), Y2 = Math.min(1060, Math.max(...items.map(o => o.vis.y + o.vis.h)));
    let W = Math.max(600, X2 - X1), H = Math.max(240, Y2 - Y1), AX = X1, AY = Y1; const gap = 22;
    // si la plantilla tiene una zona para fotos (p. ej. hallazgos), se usa esa zona
    const hint = sl.querySelector('.paste-hint'), hr = hint && hint.getBoundingClientRect(), sr = sl.getBoundingClientRect(), k = sr.width / 1920;
    if (hr && hr.width > 20 && hr.height > 20) { AX = (hr.left - sr.left) / k; AY = (hr.top - sr.top) / k; W = hr.width / k; H = hr.height / k; }
    items.sort((a, b) => Math.abs(a.vis.y - b.vis.y) > 80 ? a.vis.y - b.vis.y : a.vis.x - b.vis.x);
    // filas: la cantidad que deje las fotos más grandes
    let best = null; for (let rows = 1; rows <= Math.min(3, items.length); rows++) { const per = Math.ceil(items.length / rows), groups = []; for (let i = 0; i < items.length; i += per) groups.push(items.slice(i, i + per));
      const hRow = Math.min(...groups.map(g => (W - gap * (g.length - 1)) / g.reduce((t, o) => t + o.ar, 0)), (H - gap * (rows - 1)) / rows); if (!best || hRow > best.h) best = { h: hRow, groups }; }
    const hRow = Math.floor(best.h), totH = hRow * best.groups.length + gap * (best.groups.length - 1); let y = AY + Math.max(0, (H - totH) / 2);
    best.groups.forEach(g => { const rowW = g.reduce((t, o) => t + o.ar * hRow, 0) + gap * (g.length - 1); let x = AX + (W - rowW) / 2;
      g.forEach(o => { const vw = Math.round(o.ar * hRow), vh = hRow, w = o.q ? vh : vw, h = o.q ? vw : vh; o.L.w = w; o.L.h = h; o.L.x = Math.round(x + vw / 2 - w / 2); o.L.y = Math.round(y + vh / 2 - h / 2); D.applyLayout(o.el, o.L); x += vw + gap; });
      y += hRow + gap; });
    D.persist(); D.fire && D.fire(sl, 'edited'); D.toast('Fotos ordenadas · Ctrl+Z para deshacer', 2600);
  }
  /* ---------- llevar un elemento libre a otra lámina ---------- */
  function moverA(fid, sid) { const f = store.free[fid], dst = document.getElementById(sid); if (!f || !dst) return; const old = elOf(fid); if (old) old.remove(); f.s = sid;
    D.editor.renderFree(fid); D.persist(); const i = D.slides.indexOf(dst); if (i >= 0) D.go(i); setTimeout(() => D.editor.selectFree(fid), 400); D.toast('Foto llevada a la lámina ' + (i + 1) + ' · Ctrl+Z para deshacer', 2600); }

  /* ---------- ⇱ Soltar foto: la foto de una casilla fija pasa a ser libre (misma posición y encuadre) ---------- */
  D.slotToFree = (slot, key) => {
    const sl = slot.closest('.slide'), im = slot.querySelector('img'); if (!sl || !im) return; const src = slot.dataset.ref || store.images[key] || slot.dataset.src || im.getAttribute('src'); if (!src) { D.toast('La casilla no tiene foto'); return; }
    const sr = sl.getBoundingClientRect(), k = sr.width / 1920, r = slot.getBoundingClientRect(), b = { x: (r.left - sr.left) / k, y: (r.top - sr.top) / k, w: r.width / k, h: r.height / k };
    const cs = getComputedStyle(im), nw = im.naturalWidth || b.w, nh = im.naturalHeight || b.h, L = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h), ar: (im.getAttribute('src') || '').slice(-40) };
    if (cs.objectFit === 'contain') { const q = Math.min(b.w / nw, b.h / nh), iw = nw * q, ih = nh * q; L.x = Math.round(b.x + (b.w - iw) / 2); L.y = Math.round(b.y + (b.h - ih) / 2); L.w = Math.round(iw); L.h = Math.round(ih); }
    else { const [px, py] = (cs.objectPosition || '50% 50%').split(' ').map(v => v.endsWith('%') ? parseFloat(v) / 100 : .5), q = Math.max(b.w / nw, b.h / nh), iw = nw * q, ih = nh * q, ox = iw - b.w, oy = ih - b.h;
      const c = { l: r4(ox * px / iw), r: r4(ox * (1 - px) / iw), t: r4(oy * py / ih), b: r4(oy * (1 - py) / ih) }; if (c.l + c.r + c.t + c.b > .002) L.crop = c; }
    const rv = getComputedStyle(slot).borderTopLeftRadius || '0', rad = rv.endsWith('%') ? parseFloat(rv) / 100 * Math.min(b.w, b.h) : parseFloat(rv) || 0; /* círculos (50 %) siguen redondos */ if (Math.round(rad) !== 18) L.ix = { rad: Math.round(rad) };
    L.z = Math.max(1, ...Object.entries(store.free).filter(([, f]) => f.s === sl.id).map(([id]) => ((store.layout['free:' + id] || {}).z || 1))) + 1;
    const fid = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    store.free[fid] = { s: sl.id, t: 'img' }; store.images['free-' + fid] = src; store.layout['free:' + fid] = L;
    store.images[key] = ''; store.hidden['slot:' + key] = 1; im.removeAttribute('src'); delete slot.dataset.ref; slot.classList.remove('has'); slot.classList.add('slot-off');
    D.editor.renderFree(fid); D.persist(); setTimeout(() => D.editor.selectFree(fid), 60);
    D.toast('Foto suelta: arrástrela a donde quiera, cambie el tamaño con la esquina dorada o recórtela. «↺ Mostrar casilla» devuelve la casilla vacía', 4200);
  };

  /* ---------- texto: interlineado, espaciado entre letras, sombra y MAYÚSCULAS (barra de formato) ---------- */
  const rt = document.querySelector('.rt-bar');
  if (rt) {
    let root = null, rng = null;
    document.addEventListener('selectionchange', () => { const s = getSelection(); if (!s.rangeCount) return; const n = s.anchorNode, el = n && (n.nodeType === 1 ? n : n.parentElement), r0 = el && el.closest && el.closest('[contenteditable="true"]'); if (r0 && !r0.closest('.rt-bar,.fprops')) { root = r0; rng = s.getRangeAt(0).cloneRange(); } });
    const BL = 'p,div,li,h1,h2,h3,h4,h5,h6,blockquote';
    const blocks = () => { if (!root || !root.isConnected) return []; let k = [...root.querySelectorAll(BL)].filter(b => !b.querySelector(BL) && !b.closest('[data-noedit]'));
      if (rng && !rng.collapsed) { const k2 = k.filter(b => rng.intersectsNode(b)); if (k2.length) k = k2; }
      if (!k.length) { const w = document.createElement('div'); while (root.firstChild) w.appendChild(root.firstChild); root.appendChild(w); k = [w]; } return k; };
    const apply = (prop, val) => { const k = blocks(); if (!k.length) { D.toast('Haga clic dentro del texto que quiere cambiar'); return; } k.forEach(b => { b.style[prop] = val; }); root.dispatchEvent(new Event('input', { bubbles: true })); };
    const g = document.createElement('span'); g.className = 'rt-x'; g.setAttribute('data-noedit', '');
    g.innerHTML = `<span class="sep"></span>
      <select data-x="lineHeight" title="Interlineado (espacio entre renglones)"><option value="">↕ Interlineado</option><option value="1">1,0 · junto</option><option value="1.15">1,15</option><option value="1.3">1,3</option><option value="1.5">1,5</option><option value="1.8">1,8</option><option value="2.2">2,2 · amplio</option></select>
      <select data-x="letterSpacing" title="Espaciado entre letras"><option value="">↔ Espaciado</option><option value="-0.03em">Junto</option><option value="normal">Normal</option><option value="0.04em">Algo separado</option><option value="0.1em">Separado</option><option value="0.22em">Muy separado</option></select>
      <button data-x="shadow" title="Sombra del texto (resalta sobre fotos)">S̲ Sombra</button>
      <button data-x="upper" title="MAYÚSCULAS / normal">Aa</button>`;
    rt.appendChild(g);
    g.addEventListener('mousedown', e => { if (!e.target.closest('select')) e.preventDefault(); });
    g.addEventListener('change', e => { const t = e.target.closest('select[data-x]'); if (!t || !t.value) return; apply(t.dataset.x, t.value); t.value = ''; });
    g.addEventListener('click', e => { const b = e.target.closest('button[data-x]'); if (!b) return; const k = blocks(); if (!k.length) return;
      if (b.dataset.x === 'shadow') { const on = !k[0].style.textShadow; k.forEach(x => x.style.textShadow = on ? '0 3px 14px rgba(0,0,0,.55), 0 1px 2px rgba(0,0,0,.4)' : ''); }
      if (b.dataset.x === 'upper') { const on = k[0].style.textTransform !== 'uppercase'; k.forEach(x => x.style.textTransform = on ? 'uppercase' : ''); }
      root.dispatchEvent(new Event('input', { bubbles: true })); });
  }
  D.imgTools = { look, ordenar, panOn, panOff, moverA };
})();
