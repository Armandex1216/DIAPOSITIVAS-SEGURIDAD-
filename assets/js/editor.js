/* ==========================================================
   Editor tipo Canva: formato de texto, insertar elementos,
   tablas con filas/columnas, láminas nuevas y duplicadas.
   Requiere deck.js y charts.js. Todo se guarda en DECK.store
   (y con cloud.js, en la nube).
   ========================================================== */
(function () {
  'use strict';
  const D = window.DECK; if (!D) return;
  const $ = D.$, $$ = D.$$, store = D.store, body = document.body;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let tSave = null; const saveSoon = () => { clearTimeout(tSave); tSave = setTimeout(() => D.persist(), 500); };
  const cur = () => D.slides[D.i];
  const goReload = n => { D.persist(); try { sessionStorage.setItem('deck-reedit', JSON.stringify({ i: n, msg: '✓ Listo', mv: D.moving && D.moving() })); } catch (e) { } setTimeout(() => { location.hash = '#' + (n + 1); location.reload(); }, 250); }; // vuelve al mismo punto y en modo edición
  try { document.execCommand('styleWithCSS', false, true); } catch (e) { }

  /* ================= barra de formato ================= */
  const COLORS = ['#1a1917', '#ffffff', '#c39531', '#9a7422', '#1f9d5c', '#d23c3c', '#e6a316', '#2f6db5', '#6b46c1', '#8d8a83'];
  const bar = document.createElement('div'); bar.className = 'rt-bar'; bar.setAttribute('data-noedit', '');
  bar.innerHTML = `
    <button data-c="bold" title="Negrita (Ctrl+B)"><b>N</b></button><button data-c="italic" title="Cursiva (Ctrl+I)"><i>K</i></button><button data-c="underline" title="Subrayado (Ctrl+U)"><u>S</u></button><button data-c="strikeThrough" title="Tachado"><s>ab</s></button>
    <span class="sep"></span>
    <button data-c="smaller" title="Achicar letra">A−</button><label class="fs-in" title="Tamaño de letra del texto seleccionado (px)"><input type="number" data-c="px" min="8" max="400" step="1" placeholder="Tam."><span>px</span></label><button data-c="bigger" title="Agrandar letra">A+</button>
    <select data-c="font" title="Tipo de letra del texto seleccionado (títulos, subtítulos y textos)"><option value="">Letra</option>${["Montserrat", "Poppins", "Bebas Neue", "Anton", "Oswald", "Roboto Slab", "Lobster", "Pacifico", "Arial", "Georgia", "Impact", "Courier New", "Comic Sans MS"].map(n => `<option value="${n}" style="font-family:${n}">${n}</option>`).join("")}</select>
    <select data-c="size" title="Tamaños rápidos"><option value="">Tamaños</option><option value="18">18 · nota</option><option value="24">24 · pequeño</option><option value="32">32 · texto</option><option value="44">44 · subtítulo</option><option value="64">64 · título</option><option value="96">96 · grande</option><option value="140">140 · enorme</option></select>
    <span class="sep"></span>
    <div class="dd"><button data-dd="fc" title="Color de letra"><span class="ic-a">A</span><i class="bar-c" style="background:#d23c3c"></i></button><div class="pal" data-pal="foreColor">${COLORS.map(c => `<i style="background:${c}" data-col="${c}"></i>`).join('')}<label title="Otro color"><input type="color" data-colin="foreColor" value="#c39531">+</label></div></div>
    <div class="dd"><button data-dd="hl" title="Resaltar"><span class="ic-hl">ab</span></button><div class="pal" data-pal="hiliteColor"><i style="background:transparent" data-col="transparent" class="none" title="Sin resaltado">×</i>${['#fff3b8', '#d5f2e0', '#fbe1e1', '#dbe8fa', '#f2e6c8', '#c39531', '#1a1917'].map(c => `<i style="background:${c}" data-col="${c}"></i>`).join('')}</div></div>
    <span class="sep"></span>
    <span class="al-g"><button data-c="justifyLeft" title="Alinear a la izquierda"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="1" width="16" height="2" rx="1"/><rect x="1" y="5" width="10" height="2" rx="1"/><rect x="1" y="9" width="16" height="2" rx="1"/><rect x="1" y="12" width="8" height="2" rx="1"/></svg></button><button data-c="justifyCenter" title="Centrar (al medio)"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="1" width="16" height="2" rx="1"/><rect x="4" y="5" width="10" height="2" rx="1"/><rect x="1" y="9" width="16" height="2" rx="1"/><rect x="5" y="12" width="8" height="2" rx="1"/></svg></button><button data-c="justifyRight" title="Alinear a la derecha"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="1" width="16" height="2" rx="1"/><rect x="7" y="5" width="10" height="2" rx="1"/><rect x="1" y="9" width="16" height="2" rx="1"/><rect x="9" y="12" width="8" height="2" rx="1"/></svg></button><button data-c="justifyFull" title="Justificar (parejo a ambos lados)"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="1" width="16" height="2" rx="1"/><rect x="1" y="5" width="16" height="2" rx="1"/><rect x="1" y="9" width="16" height="2" rx="1"/><rect x="1" y="12" width="16" height="2" rx="1"/></svg></button></span>
    <button data-c="insertUnorderedList" title="Viñetas">•≡</button>
    <button data-c="removeFormat" title="Quitar formato">⌫ Formato</button>
    <span class="sep tb-only"></span>
    <span class="tb-only tb-g"><button data-t="row+" title="Agregar fila debajo">+ Fila</button><button data-t="row-" title="Quitar esta fila">− Fila</button><button data-t="col+" title="Agregar columna a la derecha">+ Col</button><button data-t="col-" title="Quitar esta columna">− Col</button><span class="fills"><i>Relleno</i><button data-t="fill" data-v="bad" class="sw" style="--c:#e11d1d" title="Rojo (p. ej. fuera de plazo)"></button><button data-t="fill" data-v="warn" class="sw" style="--c:#f6c343" title="Amarillo"></button><button data-t="fill" data-v="blue" class="sw" style="--c:#1f5fa8" title="Azul"></button><button data-t="fill" data-v="ok" class="sw" style="--c:#16a34a" title="Verde"></button><button data-t="fill" data-v="none" class="sw none" title="Sin color">⌀</button><label title="Pintar toda la fila"><input type="checkbox" class="fillrow"> toda la fila</label></span></span><button data-c="quitar" class="rt-del" title="Quitar este texto o cuadro de la lámina (Supr con el cuadro seleccionado)">🗑 Quitar</button>`;
  document.body.appendChild(bar);
  let lastEd = null, savedRange = null;
  const activeEd = () => { const a = document.activeElement; return a && a.isContentEditable ? a.closest('[contenteditable="true"]') : null; };
  const keepSel = () => { const s = getSelection(); if (s.rangeCount && lastEd && lastEd.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange(); };
  const restoreSel = () => { if (!savedRange || !lastEd) return; lastEd.focus(); const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); };
  document.addEventListener('selectionchange', () => { if (D.editing() && activeEd()) { lastEd = activeEd(); keepSel(); showBar(); showSize(); } });
  document.addEventListener('focusin', e => { if (D.editing() && e.target.isContentEditable) { lastEd = e.target.closest('[contenteditable="true"]'); showBar(); } });
  document.addEventListener('focusout', () => setTimeout(() => { if (!bar.contains(document.activeElement) && !activeEd()) bar.classList.remove('on'); }, 200));
  function showBar() { if (D.moving && D.moving()) return; bar.classList.add('on'); bar.classList.toggle('in-table', !!(lastEd && lastEd.closest('[data-tbl] td, [data-tbl] th'))); }
  const changed = () => { if (!lastEd) return; lastEd.dispatchEvent(new Event('input', { bubbles: true })); const t = lastEd.closest('[data-tbl]'); if (t) saveTable(t); };
  function exec(cmd, val) { restoreSel(); document.execCommand(cmd, false, val); keepSel(); changed(); }
  /* Negrita que también quita la negrita que ya traen los textos (<b>, <strong>, títulos en negrita).
     Sin selección: se aplica a todo el cuadro de texto. */
  const isBoldAt = n => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return !!el && parseInt(getComputedStyle(el).fontWeight, 10) >= 600; };
  function stripBold(root) { root.querySelectorAll('b,strong').forEach(x => { const sp = document.createElement('span'); while (x.firstChild) sp.appendChild(x.firstChild); x.replaceWith(sp); }); root.querySelectorAll('[style*="font-weight"]').forEach(x => x.style.fontWeight = ''); }
  function toggleBold() {
    restoreSel(); const s = getSelection(); if (!lastEd) return;
    if (!s.rangeCount || s.isCollapsed || !lastEd.contains(s.anchorNode)) { const r = document.createRange(); r.selectNodeContents(lastEd); s.removeAllRanges(); s.addRange(r); }
    const r = s.getRangeAt(0); let first = r.startContainer;
    if (first.nodeType === 1 && first.childNodes[r.startOffset]) first = first.childNodes[r.startOffset];
    const w = document.createTreeWalker(r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode, NodeFilter.SHOW_TEXT);
    let t, bold = null; while ((t = w.nextNode())) { if (r.intersectsNode(t) && t.textContent.trim()) { bold = isBoldAt(t); break; } } if (bold == null) bold = isBoldAt(first);
    const frag = r.extractContents(), box = document.createElement('div'); box.appendChild(frag); stripBold(box);
    const sp = document.createElement('span'); sp.style.fontWeight = bold ? '400' : '800'; while (box.firstChild) sp.appendChild(box.firstChild);
    r.insertNode(sp); for (let p = sp.parentElement; p && p !== lastEd && /^(B|STRONG)$/.test(p.tagName) && p.textContent === sp.textContent; p = sp.parentElement) p.replaceWith(sp);
    lastEd.querySelectorAll('span:empty,b:empty,strong:empty').forEach(x => x.remove());
    const nr = document.createRange(); nr.selectNodeContents(sp); s.removeAllRanges(); s.addRange(nr); keepSel(); changed();
  }
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'b' || e.key === 'B') && D.editing() && activeEd()) { e.preventDefault(); e.stopImmediatePropagation(); lastEd = activeEd(); keepSel(); toggleBold(); } }, true);
  function fontPx(px) { // tamaño exacto en píxeles para el texto seleccionado (o todo el cuadro si no hay selección)
    px = Math.max(8, Math.min(400, Math.round(+px || 0))); if (!px) return;
    restoreSel(); const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) { const fr = lastEd && lastEd.closest('.free'); if (fr && D.editor && D.editor.setStyle) { D.editor.setStyle(fr.dataset.fid, { fs: px }); return; } if (lastEd) { lastEd.style.fontSize = px + 'px'; changed(); } return; }
    document.execCommand('styleWithCSS', false, false); document.execCommand('fontSize', false, '7'); document.execCommand('styleWithCSS', false, true);
    $$('font[size="7"]', lastEd).forEach(f => { const sp = document.createElement('span'); sp.style.fontSize = px + 'px'; while (f.firstChild) sp.appendChild(f.firstChild); f.replaceWith(sp); });
    changed(); showSize();
  }
  function showSize() { const inp = $('[data-c=px]', bar); if (!inp || document.activeElement === inp) return; const s = getSelection(); const n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement); if (n && lastEd && lastEd.contains(n)) inp.value = Math.round(parseFloat(getComputedStyle(n).fontSize)); }
  function fontSize(mult, rel) {
    restoreSel(); const s = getSelection(); if (!s.rangeCount || s.isCollapsed) { D.toast('Seleccione el texto que quiere cambiar'); return; }
    document.execCommand('styleWithCSS', false, false); document.execCommand('fontSize', false, '7'); document.execCommand('styleWithCSS', false, true);
    $$('font[size="7"]', lastEd).forEach(f => { const sp = document.createElement('span'); let m = mult;
      if (rel) { const cs = parseFloat(getComputedStyle(f.parentElement).fontSize) / parseFloat(getComputedStyle(lastEd).fontSize) || 1; m = Math.max(.4, Math.min(4, cs * rel)); }
      sp.style.fontSize = m + 'em'; while (f.firstChild) sp.appendChild(f.firstChild); f.replaceWith(sp); });
    changed();
  }
  bar.addEventListener('mousedown', e => { if (!e.target.closest('select,input,label')) e.preventDefault(); });
  bar.addEventListener('keydown', e => { if (e.target.dataset.c === 'px' && e.key === 'Enter') { e.preventDefault(); fontPx(e.target.value); } });
  bar.addEventListener('click', e => {
    const b = e.target.closest('button,[data-col]'); if (!b) return;
    if (b.dataset.dd) { const dd = b.parentElement; $$('.dd.open', bar).forEach(x => x !== dd && x.classList.remove('open')); dd.classList.toggle('open'); return; }
    if (b.dataset.col) { const cmd = b.closest('[data-pal]').dataset.pal; exec(cmd, b.dataset.col); if (cmd === 'foreColor') $('.bar-c', bar).style.background = b.dataset.col; b.closest('.dd').classList.remove('open'); return; }
    if (b.dataset.c === 'smaller') return fontSize(0, .85);
    if (b.dataset.c === 'bigger') return fontSize(0, 1.18);
    if (b.dataset.c === 'quitar') return quitarTexto();
    if (b.dataset.c === 'bold') return toggleBold();
    if (b.dataset.c) return exec(b.dataset.c);
    if (b.dataset.t === 'fill') return cellFill(b.dataset.v);
    if (b.dataset.t) return tableOp(b.dataset.t);
  });
  bar.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.c === 'size' && t.value) { fontPx(+t.value); t.value = ''; }
    if (t.dataset.c === 'px' && t.value) fontPx(t.value);
    if (t.dataset.c === 'font' && t.value) { exec('fontName', t.value); t.value = ''; }
    if (t.dataset.colin) { exec(t.dataset.colin, t.value); $('.bar-c', bar).style.background = t.value; }
    if (t.dataset.t === 'fill') { cellFill(t.value); t.value = ''; }
  });

  /* ================= tablas: filas, columnas y color de celda ================= */
  const tblKey = t => { if (t.closest('.free')) return null; const sl = t.closest('.slide'); return sl.id + ':' + $$('[data-tbl]', sl).filter(x => !x.closest('.free')).indexOf(t); };
  function saveTable(t) {
    const fr = t.closest('.free'); const html = D.cleanHTML(t.innerHTML.replace(/ contenteditable="(true|false)"/g, ''));
    if (fr) { store.free[fr.dataset.fid].html = html; } else { store.tables[tblKey(t)] = html; }
    paintTable(t); saveSoon();
  }
  function paintTable(t) { // colores automáticos de avance: 100% verde, intermedio amarillo, 0% rojo (si la tabla lo pide)
    if (!t.hasAttribute('data-auto')) return;
    $$('td.pc', t).forEach(td => { const v = parseFloat(td.textContent.replace(',', '.')); td.classList.remove('c-ok', 'c-warn', 'c-bad', 'c-na');
      if (/^\s*N\/?A\s*$/i.test(td.textContent)) td.classList.add('c-na'); else if (!isNaN(v)) td.classList.add(t.dataset.auto === 'lt100-red' ? (v >= 100 ? 'c-ok' : 'c-bad') : v >= 100 ? 'c-ok' : v > 0 ? 'c-warn' : (t.dataset.auto === 'zero-red' ? 'c-bad' : 'c-none')); });
    $$('td.due', t).forEach(td => { const m = td.textContent.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); td.classList.remove('c-bad'); if (!m) return;
      const y = +m[3] < 100 ? 2000 + +m[3] : +m[3], d = new Date(y, +m[2] - 1, +m[1]); const row = td.closest('tr'), pc = row && $('td.pc', row);
      if (d < new Date(new Date().toDateString()) && (!pc || parseFloat(pc.textContent) < 100)) td.classList.add('c-bad'); });
  }
  // quitar el texto que se está editando: si es un cuadro agregado se borra; si es de la plantilla se oculta (se puede devolver con Deshacer)
  function quitarTexto() { const el = lastEd; if (!el) { D.toast('Haga clic en el texto que quiere quitar'); return; }
    const fr = el.closest('.free'); if (fr) { const id = fr.dataset.fid; if (typeof selectFree === 'function') selectFree(null); D.onFreeDelete(id); bar.classList.remove('on'); return; }
    const k = D.textKey(el); if (/:-1$/.test(k)) return; store.hidden['tx:' + k] = 1; el.classList.add('el-off'); el.blur(); bar.classList.remove('on'); D.persist(); D.toast('Texto quitado de la lámina · Ctrl+Z lo devuelve', 2600); }
  function aplicarTextosQuitados() { const SEL = 'h1,h2,h3,h4,p,li,dt,dd,.edit,.lead,.kick,.pill,.sub,.lbl,.rich,[data-count],[data-ed]';
    D.slides.forEach(sl => $$(SEL, sl).forEach(el => { if (el.closest('.free,[data-tbl],.chartbox')) return; let k; try { k = D.textKey(el); } catch (e) { return; } if (store.hidden['tx:' + k]) el.classList.add('el-off'); })); }
  function cellOf() { const s = getSelection(); const n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement); return (n && n.closest('[data-tbl] td, [data-tbl] th')) || (lastEd && lastEd.closest('[data-tbl] td, [data-tbl] th')); }
  function tableOp(op) {
    const cell = cellOf(); if (!cell) { D.toast('Haga clic dentro de una celda de la tabla'); return; }
    const t = cell.closest('[data-tbl]'), row = cell.parentElement, ci = [...row.children].indexOf(cell);
    if (op === 'row+') { const nr = row.cloneNode(true); $$('td,th', nr).forEach(c => { c.innerHTML = '&nbsp;'; c.className = c.className.replace(/\bc-\w+/g, '').trim(); c.contentEditable = 'true'; }); if (row.parentElement.tagName === 'THEAD') { const tb = $('tbody', t) || t; tb.prepend(nr); } else row.after(nr); }
    if (op === 'row-') { const sel = $$('tr.tt-sel', t), quitar = sel.length ? sel : [row]; if (row.parentElement.tagName === 'THEAD' && !sel.length) { D.toast('Haga clic en la fila que quiere quitar'); return; } if (D.quitarFilas) { D.quitarFilas(t, quitar); return; } const rows = $$('tbody tr', t); if (rows.length <= quitar.length) { D.toast('La tabla necesita al menos una fila'); return; } quitar.forEach(r => r.remove()); }
    if (op === 'col+') { $$('tr', t).forEach(r => { const c = r.children[ci]; if (!c) return; const n = c.cloneNode(false); n.innerHTML = c.tagName === 'TH' ? 'Columna' : '&nbsp;'; n.contentEditable = 'true'; c.after(n); }); }
    if (op === 'col-') { if (row.children.length <= 1) return; $$('tr', t).forEach(r => r.children[ci] && r.children[ci].remove()); }
    saveTable(t); D.toast('Tabla actualizada');
  }
  /* Herramienta de tabla al pasar el mouse (modo edición): agregar o quitar filas y hacerlas más bajas o más altas */
  const tt = document.createElement('div'); tt.className = 'tbl-tool'; tt.setAttribute('data-noedit', ''); tt.setAttribute('contenteditable', 'false');
  tt.innerHTML = '<button data-tt="add" title="Agregar una fila al final">+ Fila</button><button data-tt="del" title="Quitar las filas marcadas: clic en una fila para marcarla, Ctrl o Shift + clic para marcar varias">✕ Fila</button><span></span><button data-tt="pad-" title="Filas más bajas">↕ −</button><button data-tt="pad+" title="Filas más altas">↕ +</button>';
  let ttTable = null, ttRow = null;
  const ttPlace = () => { if (!ttTable || !D.editing()) { tt.classList.remove('on'); return; } const sl = ttTable.closest('.slide'); if (tt.parentNode !== sl) sl.appendChild(tt);
    const a = sl.getBoundingClientRect(), r = ttTable.getBoundingClientRect(), k = D.scale || 1; tt.style.left = (r.right - a.left) / k + 'px'; tt.style.top = Math.max(0, (r.top - a.top) / k - 46) + 'px'; tt.classList.add('on'); };
  document.addEventListener('mouseover', e => { if (!D.editing() || (D.moving && D.moving())) return; if (e.target.closest('.tbl-tool')) return; const t = e.target.closest('[data-tbl]');
    if (t) { if (t !== ttTable) { ttTable = t; } const tr = e.target.closest('tbody tr'); if (tr && t.contains(tr)) { if (ttRow) ttRow.classList.remove('tt-row'); ttRow = tr; tr.classList.add('tt-row'); } ttPlace(); } });
  document.addEventListener('mousedown', e => { if (ttTable && !e.target.closest('[data-tbl]') && !e.target.closest('.tbl-tool') && !e.target.closest('.ep-ctx,.rt-bar,#rtbar')) { tt.classList.remove('on'); if (ttRow) ttRow.classList.remove('tt-row'); $$('tr.tt-sel').forEach(x => x.classList.remove('tt-sel')); ttTable = ttRow = null; } });
  // marcar filas para quitarlas: clic en una fila la marca; Ctrl/Shift + clic agrega o quita filas de la marca (así se quita la fila que uno quiere, no la que quedó bajo el mouse)
  function marcaFilas(t) { const n = t ? $$('tr.tt-sel', t).length : 0, b = $('[data-tt=del]', tt); if (b) b.textContent = n > 1 ? `✕ ${n} filas` : '✕ Fila'; }
  window.addEventListener('pointerdown', e => { if (e.button || !D.editing() || (D.moving && D.moving())) return; const t = e.target.closest && e.target.closest('[data-tbl]'), tr = t && e.target.closest('tbody tr'); if (!tr || !t.contains(tr)) return;
    $$('tr.tt-sel').forEach(x => { if (!t.contains(x)) x.classList.remove('tt-sel'); });
    if (e.ctrlKey || e.metaKey || e.shiftKey) tr.classList.toggle('tt-sel'); else { $$('tr.tt-sel', t).forEach(x => x !== tr && x.classList.remove('tt-sel')); tr.classList.add('tt-sel'); }
    ttTable = t; marcaFilas(t); ttPlace(); }, true);
  tt.addEventListener('mousedown', e => e.preventDefault());
  tt.addEventListener('click', e => { const b = e.target.closest('[data-tt]'); if (!b || !ttTable) return; e.stopPropagation(); const t = ttTable, tb = $('tbody', t) || t, rows = $$('tbody tr', t);
    if (b.dataset.tt === 'add') { const last = rows[rows.length - 1]; if (!last) return; const nr = last.cloneNode(true); $$('td,th', nr).forEach(c => { c.innerHTML = '&nbsp;'; c.className = c.className.replace(/\bc-\w+|\bf-\w+/g, '').trim(); c.contentEditable = 'true'; }); nr.classList.remove('tt-row'); tb.appendChild(nr); }
    if (b.dataset.tt === 'del') { const sel = $$('tr.tt-sel', t); if (!sel.length) { D.toast('Primero haga clic en la fila que quiere quitar (Ctrl + clic para marcar varias)', 2600); return; }
      if (D.quitarFilas) D.quitarFilas(t, sel); else { if (rows.length <= sel.length) { D.toast('La tabla necesita al menos una fila'); return; } sel.forEach(r => r.remove()); } ttRow = null; marcaFilas(t); ttPlace(); return; }
    if (b.dataset.tt === 'pad-' || b.dataset.tt === 'pad+') { const cells = $$('td,th', t), cur = parseFloat(getComputedStyle(cells[1] || cells[0]).paddingTop) || 10, nv = Math.max(1, Math.min(40, cur + (b.dataset.tt === 'pad+' ? 3 : -3)));
      cells.forEach(c => { c.style.paddingTop = nv + 'px'; c.style.paddingBottom = nv + 'px'; }); }
    $$('.tt-row', t).forEach(x => x.classList.remove('tt-row')); saveTable(t); paintTable(t); if (ttRow) ttRow.classList.add('tt-row'); ttPlace(); D.toast('Tabla actualizada', 1200); });
  addEventListener('resize', ttPlace);
  function cellFill(v) { const cell = cellOf(); if (!cell) { D.toast('Haga clic dentro de una celda'); return; }
    const fila = $('.fillrow', bar) && $('.fillrow', bar).checked, cells = fila ? $$('td,th', cell.closest('tr')) : [cell];
    cells.forEach(c => { c.className = c.className.replace(/\bf-\w+/g, '').trim(); if (v && v !== 'none') c.classList.add('f-' + v); });
    saveTable(cell.closest('[data-tbl]')); D.toast(v === 'none' ? 'Relleno quitado' : 'Relleno aplicado' + (fila ? ' a toda la fila' : ''), 1200); }
  // tablas de las plantillas: restaurar lo guardado
  D.slides.forEach(sl => $$('[data-tbl]', sl).filter(t => !t.closest('.free')).forEach(t => { const k = tblKey(t); if (store.tables[k] != null) t.innerHTML = store.tables[k]; paintTable(t); }));
  body.addEventListener('input', e => { const t = e.target.closest && e.target.closest('[data-tbl]'); if (t) { clearTimeout(t._s); t._s = setTimeout(() => saveTable(t), 400); } });

  /* ================= elementos libres (texto, imagen, gráfico, tabla) ================= */
  const layerOf = sl => $('.free-layer', sl) || sl.appendChild(Object.assign(document.createElement('div'), { className: 'free-layer' }));
  const esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const KINDS = { bar: 'Barras', hbar: 'Barras horizontales', line: 'Líneas', donut: 'Dona', stack: 'Barras apiladas' };
  function chartMake(kind) {
    const pal = ['#c39531', '#2f6db5', '#1f9d5c', '#d23c3c', '#e6a316', '#6b46c1', '#8d8a83'];
    return (ctx, d) => {
      const donut = kind === 'donut', P = d.colors && d.colors.length ? d.colors : pal, ds = d.series.map((s, i) => ({ label: s.name, data: s.values, borderWidth: donut ? 4 : (kind === 'line' ? 4 : 0), borderColor: donut ? '#fff' : P[i % P.length],
        backgroundColor: donut || (d.porBarra && d.series.length === 1) ? s.values.map((_, j) => P[j % P.length]) : P[i % P.length], borderRadius: kind === 'line' || donut ? 0 : 8, fill: kind === 'line' ? false : undefined, tension: .3, pointRadius: 7, pointBackgroundColor: P[i % P.length],
        datalabels: { formatter: v => v == null ? '' : (Math.round(v * 100) / 100).toLocaleString('es-PE') + (d.pct ? ' %' : ''), display: c => c.dataset.data[c.dataIndex] != null && c.dataset.data[c.dataIndex] !== 0, color: donut || kind === 'stack' ? '#fff' : '#1a1917', anchor: donut || kind === 'stack' ? 'center' : 'end', align: donut || kind === 'stack' ? 'center' : (kind === 'hbar' ? 'right' : 'top'), font: { weight: '900', size: 18 } } }));
      const cfg = { type: donut ? 'doughnut' : (kind === 'line' ? 'line' : 'bar'), data: { labels: d.labels, datasets: ds },
        options: { maintainAspectRatio: false, indexAxis: kind === 'hbar' ? 'y' : 'x', cutout: donut ? '58%' : undefined, layout: { padding: { top: 26, right: 30 } },
          plugins: { legend: { display: donut || d.series.length > 1, position: donut ? 'right' : 'top', labels: { font: { size: 18, weight: '700' }, boxWidth: 18 } } } } };
      if (!donut) cfg.options.scales = { x: HC.axis({ stacked: kind === 'stack', grid: { display: kind === 'hbar' } }), y: HC.axis({ stacked: kind === 'stack', beginAtZero: true, grid: { display: kind !== 'hbar' } }) };
      // apiladas: leyenda pequeña al costado con el total de cada nivel (Bajo · 230)
      if (kind === 'stack') { const sum = i => (d.series[i].values || []).reduce((a, b) => a + (+b || 0), 0);
        cfg.options.plugins.legend = { display: true, position: d.leyenda || 'right', labels: { font: { size: 16, weight: '700' }, boxWidth: 14, padding: 14, usePointStyle: true,
          generateLabels: ch => Chart.defaults.plugins.legend.labels.generateLabels(ch).map(l => Object.assign(l, { text: `${d.series[l.datasetIndex].name} · ${sum(l.datasetIndex).toLocaleString('es-PE')}` })) } }; }
      // cantidades dentro de cada barra (ej. «7 de 10»), además del valor encima
      if (Array.isArray(d.dentro) && d.dentro.length) ds.forEach(x => { const top = x.datalabels; x.datalabels = { labels: { value: top, inner: { display: c => d.dentro[c.dataIndex] != null && d.dentro[c.dataIndex] !== '', anchor: 'center', align: 'center', color: '#fff', textAlign: 'center', font: { weight: '900', size: 22 }, formatter: (v, c) => d.dentro[c.dataIndex] == null ? '' : String(d.dentro[c.dataIndex]) } } }; });
      return cfg;
    };
  }
  // el minero 3D se carga solo cuando se necesita (también funciona sin internet: los archivos están en la app)
  let mineroP = null;
  function cargarMinero() { if (window.Miner3D && window.THREE) return Promise.resolve(); if (mineroP) return mineroP;
    const sc = src => new Promise((ok, ko) => { if ([...document.scripts].some(x => x.src.includes(src.split('?')[0]))) return ok(); const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = ko; document.head.appendChild(t); });
    mineroP = sc('assets/lib/three.min.js').then(() => sc('assets/js/miner-ref.js?v=20270101a')).then(() => sc('assets/js/miner3d.js?v=20261117c')).catch(() => { }); return mineroP; }
  function renderFree(fid) {
    const f = store.free[fid]; if (!f) return; const sl = document.getElementById(f.s); if (!sl) return;
    let el = $(`.free[data-fid="${fid}"]`, sl); if (el) el.remove();
    el = document.createElement('div'); el.className = 'free f' + f.t; el.dataset.fid = fid;
    if (f.t === 'text') { el.innerHTML = `<div class="ftx">${f.html || 'Escriba aquí'}</div>`; const tx = $('.ftx', el); tx.addEventListener('input', () => { f.html = tx.innerHTML; saveSoon(); }); }
    if (f.t === 'img') { el.innerHTML = `<div class="slot cover" data-slot="free-${fid}" data-ph="Pegue o elija una imagen"></div>`; }
    if (f.t === 'chart') { el.innerHTML = `<div class="chartbox"><canvas id="fc-${fid}"></canvas></div>`; }
    if (f.t === 'miner') { const esc = x => String(x || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;'); el.innerHTML = `<div class="miner fminer" data-miner="${f.pose || 'wave'}" data-model="ref" ${f.santa ? 'data-santa' : ''} data-zoom=".98" data-look="3.55" data-face="-0.32" data-frases="${esc(f.frases)}"></div><button class="fm-say" data-noedit contenteditable="false" title="Cambiar las frases del minero">💬 Frases</button>`;
      setTimeout(() => cargarMinero().then(() => { const m = $('.fminer', el); try { window.Miner3D && Miner3D.mount(m); } catch (e) { } }), 60);
      $('.fm-say', el).onclick = ev => { ev.stopPropagation(); const v = prompt('Frases del minero (separe cada frase con | ). Ejemplo: ¡Buenos días!|Si hay riesgo, detente', f.frases || ''); if (v == null) return; f.frases = v; D.persist(); location.reload(); }; }
    if (f.t === 'table') { el.innerHTML = `<table class="t tt" data-tbl ${f.auto ? 'data-auto' : ''}>${f.html}</table>`; if (f.imp) $('table', el).classList.add('ti'); }
    if (f.t === 'box') { el.innerHTML = `<div class="fbox" style="background:${f.bg || '#1a1917'}"><div class="ftx">${f.html || 'Comentario'}</div></div>`; const tx = $('.ftx', el); tx.addEventListener('input', () => { f.html = tx.innerHTML; saveSoon(); }); }
    if (f.t === 'viz') { el.innerHTML = `<div class="vizbox" id="vz-${fid}"></div><button class="data-btn viz-ed" data-noedit contenteditable="false">✎ Datos del gráfico</button>`; $('.viz-ed', el).onclick = e => { e.stopPropagation(); vizEdit(fid); }; }
    if (f.t === 'bubble') { el.innerHTML = `<div class="bub"><div class="ftx">${f.html || 'Escriba aquí'}</div></div>`; const tx = $('.ftx', el); tx.addEventListener('input', () => { f.html = tx.innerHTML; saveSoon(); }); }
    if (f.t === 'card') { const v = f.v || 'plain', fx = (k, c, d) => `<div class="ftx ${c}" data-k="${k}">${f[k] != null && f[k] !== '' ? f[k] : d}</div>`;
      el.innerHTML = `<div class="fcd v-${v} tone-${f.tone || (v === 'alert' ? 'orange' : v === 'num' ? 'red' : 'ink')}">${v === 'stat' ? fx('num', 'fc-num', '0') + fx('html', 'fc-body', 'Descripción')
        : v === 'num' ? `<div class="fc-head">${fx('num', 'fc-badge', '1')}${fx('title', 'fc-title', 'Título')}</div>${f.meta ? fx('meta', 'fc-meta', '') : ''}${fx('html', 'fc-body', 'Descripción')}`
        : v === 'alert' ? `<div class="fc-ico" contenteditable="false">${esc(f.num || '!')}</div>${fx('html', 'fc-body', 'Mensaje')}`
        : `${f.title != null ? fx('title', 'fc-title', 'Título') : ''}${fx('html', 'fc-body', 'Texto')}`}</div>`;
      if (f.cv) Object.entries(f.cv).forEach(([k, x]) => $('.fcd', el).style.setProperty('--' + k, x + 'px')); // tarjeta importada: letra y márgenes a su medida
      el.addEventListener('input', ev => { const k = ev.target.closest && ev.target.closest('[data-k]'); if (!k) return; f[k.dataset.k] = k.innerHTML; saveSoon(); }); }
    el.insertAdjacentHTML('beforeend', '<i class="fgrip" data-noedit contenteditable="false" title="Arrastre para mover">✥</i><i class="frz" data-noedit contenteditable="false" title="Arrastre para cambiar el tamaño"></i>');
    layerOf(sl).appendChild(el); applyStyle(el, f);
    D.applyLayout(el, store.layout['free:' + fid]);
    if (f.t === 'img') { D.initSlot($('.slot', el));
      // al poner una imagen, el cuadro toma su proporción (así no se recorta ni se estira)
      el.addEventListener('load', ev => { const im = ev.target; if (im.tagName !== 'IMG' || !im.naturalWidth) return; const L = store.layout['free:' + fid] || (store.layout['free:' + fid] = {}); let w = L.w || el.offsetWidth, h = Math.round(w * im.naturalHeight / im.naturalWidth); if (L.fit && L.h && h > L.h + 3) { const w2 = Math.round(L.h * im.naturalWidth / im.naturalHeight); L.x = Math.round((L.x || 0) + (w - w2) / 2); L.w = w = w2; h = L.h; D.applyLayout(el, L); D.persist(); } delete L.fit;
        const arK = (im.getAttribute('src') || im.currentSrc).slice(-40); /* la ruta tal cual: igual en cualquier dominio */ if (L.ar === arK || L.ar === im.currentSrc.slice(-40) || (window.DECK_OFFLINE && L.ar)) return; if (L.ar) { delete L.crop; delete L.fx; delete L.fy; delete L.str; } L.ar = arK; if (D.imgLook) D.imgLook(el, L); /* imagen nueva: sin recorte ni volteo de la anterior */ if (Math.abs((L.h || el.offsetHeight) - h) > 3) { L.h = h; D.applyLayout(el, L); D.persist(); } }, true); }
    if (f.t === 'viz' && window.VIZ) { const L = store.layout['free:' + fid] || {}; VIZ.mount(f.s, $('.vizbox', el), f.kind, Object.assign({}, f.def, { w: L.w || (f.def || {}).w, h: L.h || (f.def || {}).h })); }
    if (f.t === 'chart' && window.HC) { HC.bind(f.s, 'fc-' + fid, KINDS[f.kind] ? chartMake(f.kind) : HC.maker(f.kind), f.def); HC.colorable['fc-' + fid] = (HC.LABEL_KINDS || []).includes(f.kind) || (f.def && f.def.porBarra) ? 'label' : 'series'; }
    if (D.editing()) setEditable(el, true);
    return el;
  }
  // datos de un gráfico especial: se editan como texto (JSON) y se vuelve a dibujar
  function vizEdit(fid) {
    const f = store.free[fid]; if (!f) return; let m = document.querySelector('.viz-modal'); if (m) m.remove();
    m = document.createElement('div'); m.className = 'modal viz-modal on'; m.setAttribute('data-noedit', '');
    m.innerHTML = `<div class="nbox" style="width:min(1100px,92vw)"><h3 style="margin:0 0 8px">Datos del gráfico</h3><p style="margin:0 0 10px;font-size:15px;color:#6f6b63">Cambie los números o nombres y pulse Aplicar. Mantenga las comillas, comas y corchetes.</p><textarea style="width:100%;height:55vh;font:14px/1.4 monospace;padding:12px;border-radius:10px;border:1px solid #d8d0bf">${JSON.stringify(f.def, null, 1).replace(/</g, '&lt;')}</textarea><p class="nerr" style="color:#b00"></p><div style="display:flex;gap:10px;justify-content:flex-end"><button data-x>Cancelar</button><button data-ok style="background:#c39531;border:0;padding:10px 18px;border-radius:10px;font-weight:800">Aplicar</button></div></div>`;
    document.body.appendChild(m); m.querySelector('[data-x]').onclick = () => m.remove();
    m.querySelector('[data-ok]').onclick = () => { try { f.def = JSON.parse(m.querySelector('textarea').value); } catch (e) { m.querySelector('.nerr').textContent = 'Revise el formato: ' + e.message; return; } m.remove(); renderFree(fid); D.persist(); D.toast('Gráfico actualizado'); };
  }
  function setEditable(root, on) { $$('.ftx, [data-tbl] td, [data-tbl] th', root).forEach(x => x.contentEditable = on && !(D.moving && D.moving()) ? 'true' : 'false'); }
  D.onFreeDelete = fid => { const f = store.free[fid]; if (!f) return; if (typeof selectFree === 'function' && selF === fid) selectFree(null); delete store.free[fid]; delete store.layout['free:' + fid]; if (f.t === 'img') delete store.images['free-' + fid]; const el = $(`.free[data-fid="${fid}"]`); if (el) el.remove(); D.persist(); D.toast('Elemento eliminado'); };

  function addFree(t, extra) {
    const sl = cur(), fid = uid();
    const L = { text: { x: 160, y: 300, w: 900, h: 0 }, bubble: { x: 640, y: 300, w: 620, h: 340 }, box: { x: 160, y: 760, w: 1600, h: 170 }, img: { x: 1100, y: 260, w: 640, h: 420 }, chart: { x: 160, y: 260, w: 1000, h: 600 }, table: { x: 120, y: 260, w: 1680, h: 0 }, miner: { x: 1300, y: 200, w: 520, h: 820 } }[t] || { x: 200, y: 200, w: 600, h: 400 };
    store.free[fid] = Object.assign({ s: sl.id, t }, extra || {}); store.layout['free:' + fid] = { x: L.x, y: L.y, w: L.w, h: L.h || undefined };
    const el = renderFree(fid); D.persist(); setTimeout(() => selectFree(fid), 60);
    if (t === 'chart') { D.fire(sl, 'enter'); setTimeout(() => HC.editData('fc-' + fid), 600); }
    setTimeout(() => { const tx = $('.ftx', el) || $('td', el); if (tx && D.editing()) { tx.focus(); document.execCommand('selectAll'); } }, 80);
    D.toast(t === 'img' || t === 'chart' ? 'Agregado · arrástrelo desde cualquier parte y cambie el tamaño con la esquina dorada' : 'Agregado · arrástrelo con ✥ y cambie el tamaño con la esquina dorada', 3200);
  }


  /* ================= lienzo tipo Canva: estilos, nubes, mover y capas ================= */
  const FONTS = [['', 'Montserrat (de la plantilla)'], ['Montserrat, sans-serif', 'Montserrat'], ['Poppins, sans-serif', 'Poppins'], ['"Bebas Neue", Impact, sans-serif', 'Bebas Neue (títulos)'], ['Anton, Impact, sans-serif', 'Anton (impacto)'], ['Oswald, sans-serif', 'Oswald'], ['"Roboto Slab", Georgia, serif', 'Roboto Slab'], ['Lobster, cursive', 'Lobster (elegante)'], ['Pacifico, cursive', 'Pacifico (a mano)'], ['Arial, Helvetica, sans-serif', 'Arial'], ['"Segoe UI", Tahoma, sans-serif', 'Segoe UI'], ['Georgia, "Times New Roman", serif', 'Georgia'], ['"Trebuchet MS", sans-serif', 'Trebuchet'], ['Impact, "Arial Black", sans-serif', 'Impact'], ['"Courier New", monospace', 'Courier'], ['"Comic Sans MS", "Comic Sans", cursive', 'Comic Sans']];
  const CH15 = [['bar', '▮', 'Barras'], ['hbar', '▬', 'Barras horizontales'], ['stack', '▤', 'Barras apiladas'], ['hstack', '☰', 'Apiladas horizontales'], ['stack100', '▥', 'Apiladas al 100 %'], ['line', '⟋', 'Líneas'], ['area', '◭', 'Área'], ['combo', '⫶', 'Barras + línea'], ['donut', '◍', 'Dona'], ['pie', '◕', 'Pastel'], ['gauge', '◠', 'Medidor'], ['polar', '✺', 'Área polar'], ['radar', '⬡', 'Radar'], ['split', '▭', 'Barra de proporción'], ['waffle', '▦', 'Cuadrícula de 100'], ['pareto', '⫽', 'Pareto (80/20)'], ['waterfall', '⧉', 'Cascada'], ['scatter', '⁘', 'Dispersión'], ['bubble', '◌', 'Burbujas'], ['funnel', '⏷', 'Embudo'], ['heatmap', '▩', 'Mapa de calor'], ['treemap', '▧', 'Mapa de árbol'], ['stackarea', '◮', 'Área apilada'], ['bullet', '⊢', 'Real vs meta'], ['histogram', '▙', 'Histograma']];
  const chartDef = k => { const u = ['Pallancata', 'Selene', 'Presa'];
    if (['donut', 'pie', 'polar', 'split', 'waffle'].includes(k)) return { labels: ['Opción A', 'Opción B', 'Opción C'], series: [{ name: 'Valores', values: [50, 30, 20] }] };
    if (k === 'pareto') return { labels: ['Caída de rocas', 'Manipulación', 'Tránsito', 'Herramientas', 'Otros'], series: [{ name: 'Eventos', values: [18, 12, 7, 4, 2] }] };
    if (k === 'waterfall') return { labels: ['Inicio del mes', 'Nuevas', 'Cerradas', 'Reabiertas'], series: [{ name: 'Observaciones abiertas', values: [40, 25, -32, 4] }], totalLabel: 'Fin del mes' };
    if (k === 'scatter') return { labels: ['Mina', 'Planta', 'Superficie', 'Taller', 'Almacén'], series: [{ name: 'Horas de capacitación', values: [120, 80, 60, 40, 20] }, { name: 'Incidentes', values: [3, 5, 6, 8, 9] }] };
    if (k === 'bubble') return { labels: ['Mina', 'Planta', 'Superficie', 'Taller'], series: [{ name: 'Inspecciones', values: [40, 25, 18, 10] }, { name: 'Hallazgos', values: [30, 22, 12, 9] }, { name: 'Trabajadores', values: [400, 220, 150, 60] }] };
    if (k === 'funnel') return { labels: ['Reportados', 'Evaluados', 'Con acción', 'Cerrados'], series: [{ name: 'Hallazgos', values: [120, 95, 70, 52] }] };
    if (k === 'heatmap') return { labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun'], series: [{ name: 'Mina', values: [8, 6, 9, 4, 3, 5] }, { name: 'Planta', values: [3, 4, 2, 5, 6, 2] }, { name: 'Superficie', values: [1, 2, 4, 3, 1, 2] }] };
    if (k === 'treemap') return { labels: ['Mina', 'Planta', 'Superficie', 'Taller', 'Almacén', 'Campamento'], series: [{ name: 'Hallazgos', values: [48, 26, 18, 12, 7, 5] }] };
    if (k === 'stackarea') return { labels: ['Semana 1', 'Semana 2', 'Semana 3', 'Semana 4'], series: [{ name: 'Pallancata', values: [12, 15, 14, 18] }, { name: 'Selene', values: [6, 8, 7, 9] }] };
    if (k === 'bullet') return { labels: ['Pallancata', 'Selene', 'Presa'], series: [{ name: 'Real', values: [92, 78, 100] }, { name: 'Meta', values: [90, 90, 90] }], pct: true };
    if (k === 'histogram') return { labels: ['0-5', '6-10', '11-15', '16-20', '21-25', '26+'], series: [{ name: 'Trabajadores', values: [4, 12, 22, 18, 9, 3] }] };
    if (k === 'gauge') return { labels: ['Avance'], series: [{ name: 'Avance', values: [75] }], pct: true };
    if (k === 'radar') return { labels: ['Liderazgo', 'Riesgos', 'Contratistas', 'Emergencias', 'Eventos'], series: [{ name: 'Puntaje', values: [80, 65, 70, 90, 60] }] };
    if (k === 'combo') return { labels: u, series: [{ name: 'Reportes', values: [12, 8, 15] }, { name: 'Meta', values: [10, 10, 10] }] };
    if (['stack', 'hstack', 'stack100'].includes(k)) return { labels: u, series: [{ name: 'Serie 1', values: [12, 8, 15] }, { name: 'Serie 2', values: [4, 6, 3] }] };
    if (k === 'line' || k === 'area') return { labels: ['Semana 1', 'Semana 2', 'Semana 3', 'Semana 4'], series: [{ name: 'Serie 1', values: [12, 18, 15, 22] }] };
    return { labels: u, series: [{ name: 'Serie 1', values: [12, 8, 15] }] }; };
  const SHAPES = { globo: 'Globo de diálogo', ovalo: 'Globo ovalado', nube: 'Nube de pensamiento', rect: 'Rectángulo', redondo: 'Rectángulo redondeado', circulo: 'Círculo', etiqueta: 'Etiqueta (flecha)', estrella: 'Explosión', triangulo: 'Triángulo', rombo: 'Rombo', hexagono: 'Hexágono', estrella5: 'Estrella', flecha: 'Flecha →', flechai: 'Flecha ←', flechaa: 'Flecha ↑', cheuron: 'Paso (cheurón)', cruz: 'Cruz', escudo: 'Escudo', linea: 'Línea' };
  const TAILS = { 'abajo-izq': 'Abajo izquierda', 'abajo-der': 'Abajo derecha', 'arriba-izq': 'Arriba izquierda', 'arriba-der': 'Arriba derecha', izq: 'Izquierda', der: 'Derecha', ninguna: 'Sin cola' };
  const cloudSvg = (fill, stroke, sw) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 150' preserveAspectRatio='none'><path d='M58 132c-30 2-50-18-44-42-18-10-12-40 12-44 0-24 28-38 50-26 12-20 46-24 62-6 18-14 50-8 56 16 26 0 42 26 30 48 16 16 4 46-22 46-8 18-36 22-50 8-16 14-44 14-58 0-12 8-28 8-36 0z' fill='${fill}' stroke='${stroke}' stroke-width='${sw}' vector-effect='non-scaling-stroke'/></svg>`)}")`;
  const burstSvg = (fill, stroke, sw) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' preserveAspectRatio='none'><polygon points='100,4 118,52 168,22 150,74 198,80 156,108 190,150 138,144 140,196 104,160 70,198 66,148 14,162 46,116 2,88 52,72 30,24 82,48' fill='${fill}' stroke='${stroke}' stroke-width='${sw}' stroke-linejoin='round' vector-effect='non-scaling-stroke'/></svg>`)}")`;
  // línea con punta de flecha (conectores de un PPT)
  const puntaClip = p => `polygon(0 40%,calc(100% - ${p}px) 40%,calc(100% - ${p}px) 0,100% 50%,calc(100% - ${p}px) 100%,calc(100% - ${p}px) 60%,0 60%)`;
  function applyStyle(el, f) {
    const st = f.st || {}, tx = f.t === 'card' ? $('.fc-body', el) : ($('.ftx', el) || (f.t === 'table' ? $('table', el) : null));
    if (tx) { tx.style.fontFamily = st.ff || ''; tx.style.fontSize = st.fs ? st.fs + 'px' : ''; tx.style.color = st.color || ''; tx.style.textAlign = st.al || ''; tx.style.textJustify = st.al === 'justify' ? 'inter-word' : ''; tx.style.fontWeight = st.bold ? '800' : st.bold === false ? '400' : ''; tx.style.fontStyle = st.it ? 'italic' : ''; tx.style.lineHeight = st.lh || ''; }
    el.style.opacity = st.op != null && st.op < 1 ? st.op : '';
    if (tx && f.t !== 'table') { const va = { middle: 'center', bottom: 'flex-end' }[st.va]; const host = tx.parentElement || el; host.style.display = va ? 'flex' : ''; host.style.flexDirection = va ? 'column' : ''; host.style.justifyContent = va || ''; if (va) tx.style.width = '100%'; else if (tx.style.width === '100%') tx.style.width = ''; }
    if (f.t === 'box') { const b = $('.fbox', el); if (b) { b.style.background = st.bg || f.bg || '#1a1917'; b.style.border = st.bw ? `${st.bw}px solid ${st.bc || '#c39531'}` : ''; } }
    if (f.t === 'text') { el.style.background = st.bg || ''; el.style.padding = st.bg || st.bw ? '18px 26px' : ''; el.style.borderRadius = st.bg || st.bw ? '18px' : ''; el.style.border = st.bw ? `${st.bw}px solid ${st.bc || '#c39531'}` : ''; }
    if (f.t === 'bubble') {
      const shape = st.shape || 'globo', bg = st.bg || '#ffffff', bc = st.bc || '#c39531', bw = st.bw == null ? 4 : st.bw, b = $('.bub', el);
      el.dataset.shape = shape; el.dataset.tail = ['globo', 'ovalo'].includes(shape) ? (st.tail || 'abajo-izq') : (shape === 'nube' ? (st.tail || 'abajo-izq') : 'ninguna');
      el.style.setProperty('--bg', bg); el.style.setProperty('--bc', bc);
      const svg = shape === 'nube' ? cloudSvg(bg, bw ? bc : 'none', bw) : shape === 'estrella' ? burstSvg(bg, bw ? bc : 'none', bw) : '';
      b.style.padding = st.pad || ''; { const pc = shape === 'linea' && st.punta; el.toggleAttribute('data-punta', !!pc); if (pc) el.style.setProperty('--pc', puntaClip(st.punta)); } b.style.backgroundImage = svg; b.style.backgroundColor = svg ? 'transparent' : bg;
      // borde que también rodea la cola: varias sombras sin desenfoque
      el.style.filter = (!svg && bw ? [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => `drop-shadow(${x * bw}px ${y * bw}px 0 ${bc})`).join(' ') + ' ' : '') + 'drop-shadow(0 14px 22px rgba(40,30,10,.22))';
    }
  }
  let selF = null;
  const fprops = document.createElement('div'); fprops.className = 'fprops'; fprops.setAttribute('data-noedit', '');
  fprops.innerHTML = `<span class="fp-t">Elemento</span>
    <select data-p="ff" title="Fuente">${FONTS.map(([v, n]) => `<option value='${v}'>${n}</option>`).join('')}</select>
    <span class="fp-g"><button data-a="fs-" title="Letra más pequeña">A−</button><input data-p="fs" type="number" min="8" max="400" title="Tamaño de letra (px)"><button data-a="fs+" title="Letra más grande">A+</button></span>
    <button data-a="bold" title="Negrita"><b>N</b></button><button data-a="it" title="Cursiva"><i>K</i></button>
    <span class="fp-g al-g"><button data-a="al:left" title="Alinear a la izquierda"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="1" width="16" height="2" rx="1"/><rect x="1" y="5" width="10" height="2" rx="1"/><rect x="1" y="9" width="16" height="2" rx="1"/><rect x="1" y="12" width="8" height="2" rx="1"/></svg></button><button data-a="al:center" title="Centrar (al medio)"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="1" width="16" height="2" rx="1"/><rect x="4" y="5" width="10" height="2" rx="1"/><rect x="1" y="9" width="16" height="2" rx="1"/><rect x="5" y="12" width="8" height="2" rx="1"/></svg></button><button data-a="al:right" title="Alinear a la derecha"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="1" width="16" height="2" rx="1"/><rect x="7" y="5" width="10" height="2" rx="1"/><rect x="1" y="9" width="16" height="2" rx="1"/><rect x="9" y="12" width="8" height="2" rx="1"/></svg></button><button data-a="al:justify" title="Justificar (parejo a ambos lados)"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="1" width="16" height="2" rx="1"/><rect x="1" y="5" width="16" height="2" rx="1"/><rect x="1" y="9" width="16" height="2" rx="1"/><rect x="1" y="12" width="16" height="2" rx="1"/></svg></button></span><span class="fp-g al-g"><button data-a="va:top" title="Texto arriba del cuadro"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="0" width="16" height="2" rx="1"/><rect x="5" y="3" width="8" height="6" rx="1"/></svg></button><button data-a="va:middle" title="Texto al medio del cuadro (vertical)"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="6" width="16" height="2" rx="1"/><rect x="5" y="3" width="8" height="8" rx="1" fill-opacity=".55"/></svg></button><button data-a="va:bottom" title="Texto abajo del cuadro"><svg class="al-ic" viewBox="0 0 18 14" width="18" height="14" aria-hidden="true"><rect x="1" y="12" width="16" height="2" rx="1"/><rect x="5" y="5" width="8" height="6" rx="1"/></svg></button></span>
    <label class="fp-c" title="Color de letra">A<input type="color" data-p="color"></label>
    <label class="fp-c fp-bg" title="Color de fondo">▇<input type="color" data-p="bg"></label><button data-a="nobg" title="Quitar fondo">∅</button>
    <label class="fp-c fp-bc" title="Color del borde">▢<input type="color" data-p="bc"></label>
    <select data-p="bw" title="Grosor del borde"><option value="0">Sin borde</option><option value="2">Borde fino</option><option value="4">Borde medio</option><option value="8">Borde grueso</option></select>
    <select data-p="shape" class="fp-sh" title="Forma">${Object.entries(SHAPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <select data-p="tail" class="fp-sh" title="Cola de la nube">${Object.entries(TAILS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <label class="fp-op" title="Transparencia">◐<input type="range" data-p="op" min="0.2" max="1" step="0.05"></label>
    <span class="sep"></span>
    <button data-a="up" title="Traer adelante">⬆</button><button data-a="down" title="Enviar atrás">⬇</button><button data-a="dup" title="Duplicar (Ctrl+D)">⧉ Duplicar</button><button data-a="del" class="fp-del" title="Eliminar (Supr)">🗑</button>`;
  document.body.appendChild(fprops);
  const fOf = fid => store.free[fid];
  function setStyle(fid, patch) { const f = fOf(fid); if (!f) return; f.st = Object.assign({}, f.st, patch); const el = $(`.free[data-fid="${fid}"]`); if (el) applyStyle(el, f); if (f.t === 'chart' && window.HC && HC.builders['fc-' + fid]) HC.builders['fc-' + fid](false); saveSoon(); if (fid === selF) paintProps(); }
  function paintProps() {
    const f = fOf(selF); if (!f) return; const st = f.st || {}, el = $(`.free[data-fid="${selF}"]`), tx = el && $('.ftx', el);
    const hasText = ['text', 'box', 'bubble', 'table', 'card'].includes(f.t);
    fprops.classList.toggle('no-text', !hasText); fprops.classList.toggle('is-bub', f.t === 'bubble'); fprops.classList.toggle('no-bg', !['text', 'box', 'bubble'].includes(f.t));
    $('.fp-t', fprops).textContent = { text: 'Texto', box: 'Recuadro', bubble: 'Nube / forma', img: 'Imagen', chart: 'Gráfico', table: 'Tabla', card: 'Tarjeta' }[f.t] || 'Elemento';
    $('[data-p=ff]', fprops).value = st.ff || ''; $('[data-p=fs]', fprops).value = st.fs || (tx ? Math.round(parseFloat(getComputedStyle(tx).fontSize)) : '');
    $('[data-p=color]', fprops).value = st.color || (f.t === 'box' ? '#ffffff' : '#1a1917'); $('[data-p=bg]', fprops).value = st.bg || (f.t === 'box' ? (f.bg || '#1a1917') : '#ffffff'); $('[data-p=bc]', fprops).value = st.bc || '#c39531';
    $('[data-p=bw]', fprops).value = String(st.bw == null ? (f.t === 'bubble' ? 4 : 0) : st.bw); $('[data-p=shape]', fprops).value = st.shape || 'globo'; $('[data-p=tail]', fprops).value = st.tail || 'abajo-izq'; $('[data-p=op]', fprops).value = st.op == null ? 1 : st.op;
    $$('[data-a=bold],[data-a=it]', fprops).forEach(b => b.classList.toggle('on', !!st[b.dataset.a]));
  }
  function selectFree(fid) {
    $$('.free.fsel').forEach(x => x.classList.remove('fsel')); selF = fid && fOf(fid) ? fid : null;
    if (selF) { const el = $(`.free[data-fid="${selF}"]`); el && el.classList.add('fsel'); paintProps(); fprops.classList.add('on'); } else fprops.classList.remove('on');
    body.classList.toggle('fp-on', !!selF);
  }
  function duplicateFree(fid) {
    const f = fOf(fid); if (!f) return; const nf = uid(); store.free[nf] = JSON.parse(JSON.stringify(f));
    const L = Object.assign({}, store.layout['free:' + fid]); L.x = (L.x || 0) + 40; L.y = (L.y || 0) + 40; store.layout['free:' + nf] = L;
    if (store.images['free-' + fid] !== undefined) store.images['free-' + nf] = store.images['free-' + fid];
    if (f.t === 'chart' && store.charts['fc-' + fid]) store.charts['fc-' + nf] = JSON.parse(JSON.stringify(store.charts['fc-' + fid]));
    renderFree(nf); if (f.t === 'chart') D.fire(document.getElementById(f.s), 'enter'); D.persist(); selectFree(nf); D.toast('Elemento duplicado');
  }
  function layer(fid, dir) { const L = store.layout['free:' + fid] || (store.layout['free:' + fid] = {}); const zs = Object.entries(store.free).filter(([, x]) => x.s === fOf(fid).s).map(([k]) => (store.layout['free:' + k] || {}).z || 1); L.z = Math.max(1, dir > 0 ? Math.max(...zs) + 1 : Math.min(...zs) - 1); D.applyLayout($(`.free[data-fid="${fid}"]`), L); D.persist(); }
  fprops.addEventListener('mousedown', e => { if (!e.target.closest('select,input,label')) e.preventDefault(); });
  fprops.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || !selF) return; const a = b.dataset.a, f = fOf(selF), st = f.st || {};
    if (a === 'fs-' || a === 'fs+') { const cur = +$('[data-p=fs]', fprops).value || 32; setStyle(selF, { fs: Math.max(8, Math.round(cur * (a === 'fs+' ? 1.12 : 1 / 1.12))) }); }
    else if (a === 'bold') { const el = $(`.free[data-fid="${selF}"]`), tx = el && ($('.ftx', el) || $('table', el)); const on = !(st.bold || (tx && parseInt(getComputedStyle(tx).fontWeight, 10) >= 600 && st.bold !== false));
      if (!on && tx) { stripBold(tx); if (f.html != null) f.html = f.t === 'table' ? tx.innerHTML : tx.innerHTML; } setStyle(selF, { bold: on }); }
    else if (a === 'it') setStyle(selF, { [a]: !st[a] });
    else if (a.startsWith('al:')) setStyle(selF, { al: a.slice(3) });
    else if (a.startsWith('va:')) setStyle(selF, { va: a.slice(3) === 'top' ? '' : a.slice(3) });
    else if (a === 'nobg') setStyle(selF, { bg: f.t === 'bubble' ? 'transparent' : '' });
    else if (a === 'up' || a === 'down') layer(selF, a === 'up' ? 1 : -1);
    else if (a === 'dup') duplicateFree(selF);
    else if (a === 'del') { const id = selF; selectFree(null); D.onFreeDelete(id); }
  });
  fprops.addEventListener('input', e => { const t = e.target, k = t.dataset.p; if (!k || !selF) return; if (k === 'fs' && !t.value) return; setStyle(selF, { [k]: ['fs', 'bw', 'op'].includes(k) ? +t.value : t.value }); });
  // seleccionar con un clic (modo edición); clic fuera para soltar
  document.addEventListener('pointerdown', e => {
    if (!D.editing() || (D.moving && D.moving())) return;
    if (e.target.closest('.fprops,.rt-bar,.ins-menu,.ui,.modal')) return;
    const fr = e.target.closest('.free'); selectFree(fr ? fr.dataset.fid : null);
  }, true);
  // mover y cambiar tamaño sin salir del modo edición: asa ✥ y esquina dorada
  document.addEventListener('pointerdown', e => {
    if (!D.editing() || (D.moving && D.moving()) || e.button) return; let h = e.target.closest('.fgrip,.frz');
    if (!h) { const fr = e.target.closest('.free.fimg,.free.fchart,.free.fviz'); if (!fr || e.target.closest('button,input,.slot-btns,.mbox,.ftx,[contenteditable="true"]')) return; h = fr; }
    e.preventDefault(); e.stopPropagation(); const el = h.closest('.free'), fid = el.dataset.fid, rz = h.classList.contains('frz');
    el._moved = false; const L = store.layout['free:' + fid] || (store.layout['free:' + fid] = {}), x0 = e.clientX, y0 = e.clientY, sx = L.x || 0, sy = L.y || 0, w0 = el.offsetWidth, h0 = el.offsetHeight, sc = D.scale || 1;
    const guide = $('.snap-v', el.closest('.slide')) || el.closest('.slide').appendChild(Object.assign(document.createElement('div'), { className: 'snap-v' }));
    body.classList.add('dragging'); const keepRatio = el.classList.contains('fimg') && !e.shiftKey && !L.str; /* «↔ Estirar»: la esquina estira libre */
    const mv = ev => { const dx = (ev.clientX - x0) / sc, dy = (ev.clientY - y0) / sc; if (Math.abs(dx) + Math.abs(dy) > 3) el._moved = true; if (!el._moved) return;
      if (rz && keepRatio) { const k = Math.max((w0 + dx) / w0, (h0 + dy) / h0, 60 / w0); L.w = Math.round(w0 * k); L.h = Math.round(h0 * k); } // imágenes: solo agrandar o achicar, sin estirar
      else if (rz) { L.w = Math.max(60, Math.round(w0 + dx)); L.h = Math.max(40, Math.round(h0 + dy)); }
      else { L.x = Math.round(sx + dx); L.y = Math.round(sy + dy); const mid = L.x + el.offsetWidth / 2; const snap = Math.abs(mid - 960) < 14; if (snap) L.x = Math.round(960 - el.offsetWidth / 2); guide.classList.toggle('on', snap); }
      D.applyLayout(el, L); };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); guide.classList.remove('on'); body.classList.remove('dragging'); D.persist(); if (rz) D.fire(el.closest('.slide'), 'edited'); const f = fOf(fid); if (f && f.t === 'chart' && HC.charts['fc-' + fid]) HC.charts['fc-' + fid].resize(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  }, true);
  // después de arrastrar no se abre el selector de archivos; con una imagen ya puesta, un clic solo la selecciona (cambiar: botón «Elegir imagen»)
  document.addEventListener('click', e => { if (!D.editing()) return; const fr = e.target.closest('.free.fimg,.free.fchart,.free.fviz'); if (!fr) return;
    if (fr._moved) { fr._moved = false; e.stopPropagation(); e.preventDefault(); return; }
    if (fr.classList.contains('fimg') && $('.slot.has', fr) && !e.target.closest('[data-s]')) { e.stopPropagation(); e.preventDefault(); } }, true);
  // teclado: Supr elimina, Ctrl+D duplica, flechas mueven (cuando no se está escribiendo)
  document.addEventListener('keydown', e => {
    if (!selF || !D.editing() || (D.moving && D.moving())) return; const a = document.activeElement; if (a && (a.isContentEditable || /INPUT|SELECT|TEXTAREA/.test(a.tagName))) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); const id = selF; selectFree(null); D.onFreeDelete(id); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); e.stopImmediatePropagation(); duplicateFree(selF); }
    else if (/^Arrow/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); const L = store.layout['free:' + selF] || (store.layout['free:' + selF] = {}), d = e.shiftKey ? 10 : 2; if (e.key === 'ArrowLeft') L.x = (L.x || 0) - d; if (e.key === 'ArrowRight') L.x = (L.x || 0) + d; if (e.key === 'ArrowUp') L.y = (L.y || 0) - d; if (e.key === 'ArrowDown') L.y = (L.y || 0) + d; D.applyLayout($(`.free[data-fid="${selF}"]`), L); saveSoon(); }
    else if (e.key === 'Escape') selectFree(null);
  }, true);

  Object.keys(store.free).forEach(renderFree); // dibujar los elementos guardados (después de definir estilos y formas)

  /* doble clic en un espacio vacío de la lámina (modo edición) → cuadro de texto ahí mismo */
  const stage = document.querySelector('.stage');
  stage.addEventListener('dblclick', e => { if (!D.editing() || (D.moving && D.moving())) return; const sl = e.target.closest('.slide'); if (!sl || sl !== cur()) return;
    if (e.target.closest('[contenteditable="true"],.free,.chartbox,.slot,[data-tbl],button,img,canvas,.rt-bar,.fprops')) return;
    const a = sl.getBoundingClientRect(), k = D.scale || 1, x = Math.round((e.clientX - a.left) / k), y = Math.round((e.clientY - a.top) / k);
    addFree('text', { html: 'Escriba aquí', st: { fs: 32 } }); const fid = Object.keys(store.free).pop(); store.layout['free:' + fid] = { x: Math.max(0, x - 20), y: Math.max(0, y - 24), w: 600 };
    const el = $(`.free[data-fid="${fid}"]`); if (el) D.applyLayout(el, store.layout['free:' + fid]); D.persist(); });
  // imagen libre (pegada, soltada o elegida): se coloca en la lámina actual y se puede mover y cambiar de tamaño
  // imagen libre: si la lámina tiene una zona guía («Pegue aquí…») se acomoda dentro, en fila; si se soltó con el mouse, va donde se soltó
  D.addImage = (file, ev) => { if (!file) return; const sl = cur(); let W0 = 520, H0 = 360, x, y;
    const sc = sl.getBoundingClientRect().width / 1920, hint = sl.querySelector('.paste-hint');
    const n = Object.values(store.free).filter(f => f.s === sl.id && f.t === 'img').length;
    const inHint = hint && hint.offsetWidth && ev && ev.clientX != null && (() => { const r = hint.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; })();
    if (ev && ev.clientX != null && ev.type !== 'drop' && !inHint) { const r = sl.getBoundingClientRect(); x = Math.round((ev.clientX - r.left) / sc - W0 / 2); y = Math.round((ev.clientY - r.top) / sc - H0 / 2); } // pegada con el mouse sobre la lámina: queda donde está el mouse
    else if (ev && ev.type === 'drop') { const r = sl.getBoundingClientRect(); x = Math.round((ev.clientX - r.left) / sc - W0 / 2); y = Math.round((ev.clientY - r.top) / sc - H0 / 2); }
    else if (hint && hint.offsetWidth) { const r = hint.getBoundingClientRect(), s0 = sl.getBoundingClientRect(); const A = { x: (r.left - s0.left) / sc, y: (r.top - s0.top) / sc, w: r.width / sc, h: r.height / sc };
      W0 = Math.min(parseFloat(hint.dataset.w || 520), A.w); H0 = Math.min(Math.round(W0 * .72), A.h); const cols = Math.max(1, Math.floor((A.w + 24) / (W0 + 24)));
      const used = cols * (W0 + 24) - 24, i = n % (cols * 2), row = Math.floor(i / cols);
      x = Math.round(A.x + (A.w - used) / 2 + (i % cols) * (W0 + 24)); y = Math.round(A.y + (A.h - H0) / 2 + row * 40); }
    else if (ev && ev.clientX != null) { const r = sl.getBoundingClientRect(); x = Math.round((ev.clientX - r.left) / sc - W0 / 2); y = Math.round((ev.clientY - r.top) / sc - H0 / 2); }
    else { x = 700 + (n % 6) * 50; y = 300 + (n % 6) * 45; }
    x = Math.max(10, Math.min(1920 - W0 - 10, x)); y = Math.max(10, Math.min(1080 - H0 - 10, y));
    addFree('img'); const fid = Object.keys(store.free).pop(); const L = store.layout['free:' + fid]; if (L) { L.x = x; L.y = y; L.w = W0; L.h = H0; L.fit = 1; }
    const el = document.querySelector(`.free[data-fid="${fid}"]`); if (el) { D.applyLayout(el, L); const sk = el.querySelector('.slot'); sk && sk._put && sk._put(file); } D.persist(); };
  D.addText = () => { addFree('text', { html: 'Escribe tu texto aquí', st: { fs: 32 } }); };
  D.addTitle = () => { addFree('text', { html: 'Coloca el título aquí', st: { fs: 72, bold: true, color: '#12305a' } }); const fid = Object.keys(store.free).pop(); store.layout['free:' + fid] = { x: 110, y: 90, w: 1500 }; D.applyLayout($(`.free[data-fid="${fid}"]`), store.layout['free:' + fid]); D.persist(); };

  /* ================= láminas ================= */
  const hasCharts = sl => !!$('canvas, .needle', sl) && !sl.dataset.extra;
  function newSlide(kind) {
    const sl = cur(), id = 'x' + uid(), n = Date.now();
    if (kind === 'empty') { store.slides[id] = { n, after: sl.id, title: 'Lámina vacía', empty: true }; return goReload(D.i + 1); }
    if (kind === 'blank' || kind === 'dark') { store.slides[id] = { n, after: sl.id, title: 'Coloca el título aquí', kick: 'Escribe la sección', dark: kind === 'dark' }; return goReload(D.i + 1); }
    if (kind === 'opt') { // cuadro de OPT nuevo: misma tabla y animaciones que «Programa OPT», con 3 filas vacías para llenar
      const pc = '<td class="pc">0%</td>', fila = n => `<tr><td>${String(n).padStart(2, '0')}</td><td>Área</td><td>Nombre</td><td>PETS / estándar a revisar</td><td>dd/mm/aaaa</td>${pc}${pc}${pc}</tr>`;
      store.slides[id] = { n, after: sl.id, base: 'r-cia', title: 'Cuadro de OPT' };
      store.text[id + ':0'] = 'PROGRAMA DE OPT · Coloca el título aquí';
      store.tables[id + ':0'] = '<thead><tr><th>N°</th><th>Área</th><th>Nombre</th><th>PETS / estándar a revisar</th><th>Fecha de ejecución</th><th>Ejec.</th><th>Safety HOC</th><th>PPT</th></tr></thead><tbody>' + fila(1) + fila(2) + fila(3) + '</tbody>';
      D.persist(); D.toast('Cuadro de OPT creado: escriba en las celdas · «+ Fila» agrega más', 3600); return goReload(D.i + 1); }
    if (kind === 'dup') {
      if ($('canvas, .needle', sl) && !$$('canvas', sl).every(c => c.id && c.id.startsWith('fc-'))) { D.toast('Esta lámina tiene gráficos propios de la plantilla: cree una lámina en blanco e inserte un gráfico', 4200); return; }
      const baseId = store.slides[sl.id] && store.slides[sl.id].base ? store.slides[sl.id].base : (sl.dataset.extra ? null : sl.id);
      store.slides[id] = { n, after: sl.id, base: baseId, title: (sl.dataset.title || 'Lámina') + ' (copia)', dark: sl.classList.contains('dark') };
      const pre = sl.id + ':';
      for (const k of Object.keys(store.text)) if (k.startsWith(pre)) store.text[id + ':' + k.slice(pre.length)] = store.text[k];
      for (const k of Object.keys(store.layout)) if (k.startsWith(pre)) store.layout[id + ':' + k.slice(pre.length)] = store.layout[k];
      for (const k of Object.keys(store.tables)) if (k.startsWith(pre)) store.tables[id + ':' + k.slice(pre.length)] = store.tables[k];
      for (const k of Object.keys(store.hidden)) { const m = k.match(/^(el|miner):(.+?):(.+)$/); if (m && m[2] === sl.id) store.hidden[m[1] + ':' + id + ':' + m[3]] = store.hidden[k]; }
      $$('[data-slot]', sl).forEach(s => { const base = s.dataset.slot.split('@')[0]; if (s.closest('.free')) return; if (store.images[s.dataset.slot] !== undefined) store.images[base + '@' + id] = store.images[s.dataset.slot]; else if (s.dataset.src) store.images[base + '@' + id] = s.dataset.src; });
      for (const [fid, f] of Object.entries(store.free)) if (f.s === sl.id) { const nf = uid(); store.free[nf] = JSON.parse(JSON.stringify(Object.assign({}, f, { s: id }))); if (store.layout['free:' + fid]) store.layout['free:' + nf] = store.layout['free:' + fid]; if (store.images['free-' + fid] !== undefined) store.images['free-' + nf] = store.images['free-' + fid]; if (f.t === 'chart' && store.charts['fc-' + fid]) store.charts['fc-' + nf] = store.charts['fc-' + fid]; }
      return goReload(D.i + 1);
    }
    if (kind === 'restaurar') { store.meta.borradas = []; D.persist(); D.toast('Láminas restauradas', 2000); return goReload(D.i); }
    if (kind === 'del') {
      if (D.slides.length <= 1) { D.toast('No se puede eliminar la única lámina'); return; }
      if (!confirm('¿Eliminar esta lámina de la presentación?\n(Ctrl+Z la devuelve; también «Restaurar láminas eliminadas» en ＋ Insertar)')) return;
      if (!sl.dataset.extra) { const m = store.meta = store.meta || {}; m.borradas = [...new Set([...(m.borradas || []), sl.id])]; delete store.hidden[sl.id]; for (const [fid, f] of Object.entries(store.free)) if (f.s === sl.id) delete store.free[fid]; D.persist(); D.toast('Lámina eliminada', 2000); return goReload(Math.max(0, D.i - 1)); }
      store.slides[sl.id].removed = true; for (const [fid, f] of Object.entries(store.free)) if (f.s === sl.id) delete store.free[fid];
      return goReload(Math.max(0, D.i - 1));
    }
    if (kind === 'left' || kind === 'right') { // mover la lámina actual (cualquiera) junto a la lámina visible vecina
      const vis = D.slides.map((s, i) => i).filter(i => !D.slides[i].classList.contains('is-hidden')), p = vis.indexOf(D.i), q = vis[p + (kind === 'left' ? -1 : 1)];
      if (q == null) return; D.move(D.i, q); D.toast('Lámina movida', 1200); return;
    }
  }

  /* ================= menú «＋ Insertar» ================= */
  const ui = $('.ui'); const ins = document.createElement('button'); ins.dataset.k = 'ins'; ins.className = 'ins-btn'; ins.textContent = '＋ Insertar'; ins.title = 'Agregar texto, imagen, gráfico, tabla o una lámina nueva';
  ui && ui.insertBefore(ins, $('[data-k=move]', ui) ? $('[data-k=move]', ui).nextSibling : null);
  const tbtn = document.createElement('button'); tbtn.dataset.k = 'txt'; tbtn.textContent = 'T Texto'; tbtn.title = 'Agregar un cuadro de texto (también: doble clic en un espacio vacío en modo edición)';
  tbtn.onclick = e => { e.stopPropagation(); if (!D.editing()) document.querySelector('.ui [data-k=edit]').click(); setTimeout(() => D.addText(), 80); };
  ui && ui.insertBefore(tbtn, ins.nextSibling);
  const hbtn = document.createElement('button'); hbtn.dataset.k = 'tit'; hbtn.textContent = 'H Título'; hbtn.title = 'Agregar un título grande que puede escribir y mover';
  hbtn.onclick = e => { e.stopPropagation(); if (!D.editing()) document.querySelector('.ui [data-k=edit]').click(); setTimeout(() => D.addTitle(), 80); };
  ui && ui.insertBefore(hbtn, tbtn);
  const dbtn = document.createElement('button'); dbtn.dataset.k = 'dupl'; dbtn.textContent = '⧉ Duplicar'; dbtn.title = 'Duplicar la lámina actual (la copia queda justo después y se edita aparte)';
  dbtn.onclick = e => { e.stopPropagation(); newSlide('dup'); };
  // «Duplicar» ya está en la tira de láminas de abajo (⧉ en cada miniatura)
  const ibtn = document.createElement('button'); ibtn.dataset.k = 'img'; ibtn.textContent = '🖼 Imagen'; ibtn.title = 'Agregar una imagen de su PC (también puede pegarla con Ctrl+V o arrastrarla a la lámina)';
  const iinp = document.createElement('input'); iinp.type = 'file'; iinp.accept = 'image/*'; iinp.multiple = true; iinp.hidden = true; document.body.appendChild(iinp);
  iinp.onchange = () => { [...iinp.files].forEach((f, i) => setTimeout(() => D.addImage(f), i * 120)); iinp.value = ''; };
  ibtn.onclick = e => { e.stopPropagation(); if (!D.editing()) document.querySelector('.ui [data-k=edit]').click(); iinp.click(); };
  ui && ui.insertBefore(ibtn, tbtn.nextSibling);
  const menu = document.createElement('div'); menu.className = 'ins-menu'; menu.setAttribute('data-noedit', '');
  menu.innerHTML = `<h5>Textos</h5>
    <div class="sub-ins"><button data-i="text" data-pre="title" class="pre-t">Título</button><button data-i="text" data-pre="sub" class="pre-s">Subtítulo</button><button data-i="text" data-pre="body">Texto normal</button><button data-i="box">▭ Recuadro oscuro</button></div>
    <h5>Nubes de texto y formas</h5>
    <div class="sub-ins shapes">${Object.entries(SHAPES).map(([k, v]) => `<button data-i="bubble" data-shape="${k}" title="${v}"><i class="sh-${k}"></i>${v}</button>`).join('')}</div>
    <h5>En esta lámina</h5>
    <button data-i="img">🖼 Imagen</button>
    <h5>🧑‍🏭 Minero animado 3D</h5><div class="sub-ins"><button data-i="miner" data-pose="wave">👋 Saludando</button><button data-i="miner" data-pose="point">👉 Señalando</button><button data-i="miner" data-pose="thumbs">👍 Pulgar arriba</button><button data-i="miner" data-pose="wave" data-santa="1">🎅 Navideño</button></div>
    <h5>📊 Gráficos · 25 tipos (luego escriba o pegue sus datos)</h5><div class="sub-ins charts">${CH15.map(([k, ic, v]) => `<button data-i="chart" data-kind="${k}"><i>${ic}</i>${v}</button>`).join('')}</div>
    <button data-i="table">▦ Tabla</button>
    <h5>Láminas</h5>
    <button data-i="empty">＋ Lámina vacía (diseñar desde cero)</button><button data-i="blank">＋ Lámina en blanco con título (clara)</button><button data-i="dark">＋ Lámina en blanco (oscura)</button><button data-i="dup">⧉ Duplicar esta lámina</button>${(store.meta && (store.meta.borradas || []).length) ? `<button data-i="restaurar">↺ Restaurar láminas eliminadas (${store.meta.borradas.length})</button>` : ''}${document.getElementById('r-cia') ? '<button data-i="opt">＋ Lámina con cuadro de OPT (tabla con avance %)</button>' : ''}
    <div class="row2"><button data-i="left" title="Mover la lámina a la izquierda">◀ Mover</button><button data-i="right" title="Mover la lámina a la derecha">Mover ▶</button></div>
    <button data-i="del" class="danger">🗑 Eliminar / ocultar esta lámina</button>`;
  document.body.appendChild(menu);
  ins.addEventListener('click', e => { e.stopPropagation(); if (!D.editing()) { $('[data-k=edit]', ui).click(); } menu.classList.toggle('on'); });
  document.addEventListener('click', e => { if (!menu.contains(e.target) && e.target !== ins) menu.classList.remove('on'); if (!e.target.closest('.dd')) $$('.dd.open', bar).forEach(x => x.classList.remove('open')); });
  menu.addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return; e.stopPropagation(); menu.classList.remove('on'); const k = b.dataset.i;
    if (k === 'text') { const pre = b.dataset.pre; if (pre === 'title') D.addTitle(); else if (pre === 'sub') addFree('text', { html: 'Escribe el subtítulo aquí', st: { fs: 48, bold: true, color: '#9a7422' } }); else D.addText(); }
    else if (k === 'bubble') { const sh = b.dataset.shape; addFree('bubble', { html: sh === 'estrella' ? '<b>¡Atención!</b>' : 'Escriba aquí su mensaje', st: { shape: sh, fs: sh === 'estrella' ? 44 : 32, al: 'center', bg: sh === 'estrella' ? '#e6a316' : sh === 'etiqueta' ? '#c39531' : '#ffffff', bw: ['estrella', 'etiqueta'].includes(sh) ? 0 : 4 } }); }
    else if (k === 'box') addFree('box', { html: 'Escriba aquí el comentario o conclusión.' });
    else if (k === 'img') addFree('img');
    else if (k === 'chart') { const kind = b.dataset.kind; addFree('chart', { kind, def: chartDef(kind) }); if (kind === 'gauge') { const fid = Object.keys(store.free).pop(); store.layout['free:' + fid] = { x: 560, y: 300, w: 800, h: 480 }; D.applyLayout($(`.free[data-fid="${fid}"]`), store.layout['free:' + fid]); D.persist(); } }
    else if (k === 'miner') { addFree('miner', { pose: b.dataset.pose, santa: !!b.dataset.santa, frases: '¡Hola, equipo!|Si hay riesgo, detente|Trabajemos seguros' }); const fid = Object.keys(store.free).pop(); store.layout['free:' + fid] = { x: 1300, y: 200, w: 520, h: 820 }; D.applyLayout($(`.free[data-fid="${fid}"]`), store.layout['free:' + fid]); D.persist(); D.toast('Minero agregado · muévalo con ✥ · «💬 Frases» cambia lo que dice · Supr lo quita', 4200); }
    else if (k === 'table') addFree('table', { auto: true, html: '<thead><tr><th>Columna 1</th><th>Columna 2</th><th>Columna 3</th><th>Avance</th></tr></thead><tbody><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td class="pc">0%</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td class="pc">0%</td></tr></tbody>' });
    else newSlide(k);
  });

  /* ================= activar / desactivar según el modo ================= */
  const sync = () => { const ed = D.editing(), mv = D.moving && D.moving();
    $$('.free-layer').forEach(l => setEditable(l, ed));
    $$('[data-tbl]').filter(t => !t.closest('.free')).forEach(t => $$('td,th', t).forEach(c => c.contentEditable = ed && !mv ? 'true' : 'false'));
    if (!ed || mv) { bar.classList.remove('on'); menu.classList.remove('on'); if (typeof selectFree === 'function') selectFree(null); }
    if (!ed) $$('[data-tbl]').forEach(paintTable);
  };
  new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] }); sync();
  // entrada animada de los elementos agregados (cuadros, textos, tarjetas, tablas, imágenes y gráficos):
  // empieza al terminar el cambio de lámina y entran uno por uno en orden de lectura; las filas de las tablas
  // caen en cascada y las cifras de las tarjetas cuentan desde 0. Solo al presentar (al editar se ve todo quieto).
  const numFmt = (txt) => { const m = String(txt).match(/^(\D*?)(-?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?|-?\d+(?:[.,]\d+)?)(.*)$/s); if (!m) return null; let raw = m[2], dec = 0, n;
    if (/^-?\d{1,3}([.,]\d{3})+$/.test(raw)) n = parseFloat(raw.replace(/[.,]/g, '')); else { const p = raw.split(/[.,]/); dec = p[1] ? p[1].length : 0; n = parseFloat(raw.replace(',', '.')); }
    return isNaN(n) ? null : { pre: m[1], n, dec, post: m[3], sep: /,/.test(raw) && !/\./.test(raw) ? 'es' : 'en' }; };
  function entrar(sl) {
    if (D.editing() || !window.gsap) return; const L = e => store.layout['free:' + e.dataset.fid] || {};
    const els = $$('.free', sl).filter(e => !e.classList.contains('el-off') && getComputedStyle(e).display !== 'none').sort((a, b) => Math.round((L(a).y || 0) / 80) - Math.round((L(b).y || 0) / 80) || (L(a).x || 0) - (L(b).x || 0));
    if (!els.length) return; salir(sl); const tl = sl._ftl = gsap.timeline({ delay: .62 });
    const ID = sl.dataset.imp; let nImg = 0; // láminas importadas de un PPT: entradas más vistosas
    els.forEach((e, i) => { const t = Math.min(i * (ID && els.length > 14 ? .08 : .13), 1.8), img = e.classList.contains('fimg'), box = e.classList.contains('fbox'), viz = e.classList.contains('fviz');
      e.dataset.ent = (.62 + t).toFixed(2); // viz.js arranca el gráfico a esta hora, cuando su cuadro ya se ve
      // la posición del elemento está en «translate»: se anima con margin-top y opacidad (GSAP no toca translate) y el zoom va en el contenido
      tl.fromTo(e, { opacity: 0, marginTop: img || box || viz ? 0 : 40 }, { opacity: 1, marginTop: 0, duration: img ? 1 : viz ? .5 : .8, ease: 'power3.out', clearProps: 'opacity,marginTop' }, t);
      const inn = e.firstElementChild; if (inn && !inn.matches('.fgrip,.frz,.frot')) {
        // cuadros oscuros: se deslizan desde su lado de la lámina; gráficos: aparecen sin moverse (el gráfico se dibuja solo)
        const derecha = (L(e).x || 0) + (L(e).w || 0) / 2 > 960;
        if (box) tl.fromTo(inn, { x: derecha ? 70 : -70, scale: .97 }, { x: 0, scale: 1, duration: .9, ease: 'power3.out', clearProps: 'transform' }, t);
        else if (ID && e.classList.contains('fbubble')) { const lin = /^(flecha|flechai|linea)$/.test(e.dataset.shape); // flechas y líneas se trazan; las figuras saltan
          tl.fromTo(inn, lin ? { scaleX: 0, transformOrigin: e.dataset.shape === 'flechai' ? '100% 50%' : '0% 50%' } : { scale: .55, transformOrigin: '50% 50%' }, { scaleX: 1, scale: 1, duration: lin ? .55 : .75, ease: lin ? 'power2.out' : 'back.out(1.9)', clearProps: 'transform,transformOrigin' }, t); }
        else if (ID && img && !L(e).str) { const lado = nImg++ % 2; tl.fromTo(inn, { clipPath: lado ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', scale: 1.06 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.05, ease: 'power3.inOut', clearProps: 'transform,clipPath' }, t); }
        else tl.fromTo(inn, { scale: img ? 1.08 : viz ? 1 : .96 }, { scale: 1, duration: img ? 1.2 : .8, ease: 'power3.out', clearProps: 'transform' }, t);
      }
      if (ID) { const lis = $$('.ftx > ul > li, .ftx > ol > li', e).slice(0, 20); if (lis.length > 1) tl.fromTo(lis, { opacity: 0, x: -26 }, { opacity: 1, x: 0, duration: .45, stagger: .09, ease: 'power2.out', clearProps: 'opacity,transform' }, t + .35); }
      if (box) { const kids = $$('.ftx > div > div, .ftx > div > b', e).filter(k => getComputedStyle(k).display !== 'inline').slice(0, 12); /* un texto en línea (negrita) movido con GSAP se cambiaba de lugar */ if (kids.length) tl.fromTo(kids, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, stagger: .08, ease: 'power2.out', clearProps: 'opacity,transform' }, t + .3); }
      const rows = $$('tbody tr', e); if (rows.length) tl.fromTo(rows, { opacity: 0, x: -34 }, { opacity: 1, x: 0, duration: .5, stagger: .07, ease: 'power2.out', clearProps: 'opacity,transform' }, t + .22);
      const parts = $$('.fc-badge,.fc-ico', e); if (parts.length) tl.fromTo(parts, { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, ease: 'back.out(2.2)', clearProps: 'opacity,transform' }, t + .2);
      const txt = $$('.fc-title,.fc-meta,.fcd .fc-body,.fbox .ftx', e); if (txt.length) tl.fromTo(txt, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .5, stagger: .08, ease: 'power2.out', clearProps: 'opacity,transform' }, t + .25);
      const cifras = $$('.fc-num', e); if (ID && e.classList.contains('fbubble')) { const b = $('.ftx', e), h = b && (b.children.length === 1 && !b.children[0].children.length ? b.children[0] : b); if (h && /^[^\p{L}]{1,12}$/u.test(h.textContent.trim()) && /\d/.test(h.textContent) && !/\d\s*\/\s*\d/.test(h.textContent)) cifras.push(h); }
      cifras.forEach(nEl => { nEl.dataset.cifra = 1; const orig = nEl.innerHTML, f = numFmt(nEl.textContent.trim()); if (!f) return; const o = { v: 0 }, fmt = v => f.pre + (f.sep === 'es' ? v.toFixed(f.dec).replace('.', ',') : v.toLocaleString('es-PE', { minimumFractionDigits: f.dec, maximumFractionDigits: f.dec })) + f.post;
        nEl.textContent = fmt(0); tl.to(o, { v: f.n, duration: 1.4, ease: 'power2.out', onUpdate: () => { nEl.textContent = fmt(o.v); }, onComplete: () => { nEl.innerHTML = orig; } }, t + .15); nEl._orig = orig; });
      const bar = $('.fcd', e); if (bar) tl.fromTo(bar, { '--fcw': '0%' }, { '--fcw': '100%', duration: .9, ease: 'power2.inOut' }, t + .1);
    });
  }
  function salir(sl) { if (sl._ftl) { sl._ftl.kill(); sl._ftl = null; } $$('.free', sl).forEach(e => { gsap.set(e, { clearProps: 'opacity,marginTop' }); const inn = [...e.children].filter(c => !c.matches('.fgrip,.frz,.frot')), sub = $$('tbody tr,.fc-badge,.fc-ico,.fc-title,.fc-meta,.fc-body,.fbox .ftx,.fcd,.ftx > div > div,.ftx > div > b', e); const all = [...inn, ...sub, ...$$('.ftx > ul > li, .ftx > ol > li', e)].filter(k => getComputedStyle(k).display !== 'inline'); /* GSAP cambia de lugar los textos en línea */ if (all.length) gsap.set(all, { clearProps: 'opacity,transform,transformOrigin,clipPath,--fcw' }); $$('.fc-num,[data-cifra]', e).forEach(n => { if (n._orig != null) { n.innerHTML = n._orig; n._orig = null; } }); }); }
  D.slides.forEach(sl => { D.on(sl.id, 'enter', () => entrar(sl)); D.on(sl.id, 'edit', () => window.gsap && salir(sl)); D.on(sl.id, 'print', () => window.gsap && salir(sl)); D.on(sl.id, 'leave', () => setTimeout(() => window.gsap && !sl.classList.contains('active') && salir(sl), 950)); });

  /* ================= presentación nueva: plantilla limpia con indicaciones («Coloca el título aquí»…) ================= */
  // Solo en las plantillas con data-limpiar (GUM, riesgos OPT y riesgos corporativo), al crearlas sin copiar la anterior (?limpia=1).
  function limpiarPlantilla() {
    const SEL = 'h1,h2,h3,h4,p,li,td,th,dt,dd,.edit,.lead,.kick,.pill,.sub,.lbl,.rich,[data-count],[data-ed]';
    const NUM = /^[\s\d.,:%/+\-–()#]*\d[\s\d.,:%/+\-–()#]*$/, FECHA = /^\d{1,2}\/\d{1,2}\/\d{2,4}$/;
    let n = 0;
    D.slides.forEach(sl => {
      if (/portada|cierre/.test(sl.id) || sl.dataset.extra || sl.hasAttribute('data-nolimpiar')) return;
      const leaf = $$(SEL, sl).filter(el => !el.closest('[data-noedit],.chartbox,[data-tbl],.free-layer,[data-fecha],[data-mes],.vizbox') && (el.classList.contains('rich') || !el.querySelector(SEL)) && !(el.parentElement && el.parentElement.closest('.rich')));
      let titulo = false;
      leaf.forEach(el => {
        const txt = el.textContent.replace(/\s+/g, ' ').trim(); if (!txt || el.querySelector('[data-fecha],[data-mes]')) { if (el.matches('h1,h2')) titulo = true; else if (el.querySelector('[data-count]')) { const k = D.textKey(el); $$('[data-count]', el).forEach(c => { c.dataset.count = '0'; c.textContent = '0'; }); if (!/:-1$/.test(k)) store.text[k] = el.innerHTML; } return; }
        let v = null;
        if (el.matches('h1,h2')) { if (!titulo) { titulo = true; return; } v = 'Coloca el título aquí'; }
        else if (el.matches('th,.kick,.pill,.lbl')) return;
        else if (el.hasAttribute('data-count') || NUM.test(txt)) v = FECHA.test(txt) ? 'dd/mm/aaaa' : (/%\s*$/.test(txt) ? '0 %' : '0');
        else if (el.matches('h3,h4')) v = txt.length > 24 && /[a-záéíóúñ]/.test(txt) ? 'Escribe el subtítulo aquí' : null;
        else if (el.classList.contains('rich') && el.querySelector('[data-count]')) { $$('[data-count]', el).forEach(c => { c.dataset.count = '0'; c.textContent = '0'; }); v = el.innerHTML; }
        else if ((txt.length > 30 || txt.split(' ').length >= 4) && /[a-záéíóúñ]/.test(txt)) v = el.matches('li') ? 'Escribe aquí' : 'Escribe aquí el texto';
        if (v == null) return;
        const k = D.textKey(el); if (/:-1$/.test(k)) return;
        if (el.hasAttribute('data-count')) { el.dataset.count = '0'; el.textContent = '0'; } else el.innerHTML = v;
        store.text[k] = el.innerHTML; n++;
      });
      // tablas: se quedan los encabezados y una fila vacía para escribir
      $$('[data-tbl]', sl).filter(t => !t.closest('.free')).forEach(t => { const rows = $$('tbody tr', t); if (!rows.length) return; rows.slice(1).forEach(r => r.remove()); $$('thead th', t).forEach(h => { if (h.textContent.trim().length > 30) h.innerHTML = 'Escribe aquí el título'; });
        $$('td', rows[0]).forEach((c, i) => { c.innerHTML = c.classList.contains('pc') ? '0%' : i ? '&nbsp;' : 'Escribe aquí'; }); paintTable(t); saveTable(t); n++; });
      // gráficos de la plantilla: mismas etiquetas, valores en cero
      $$('canvas[id]', sl).filter(c => !c.id.startsWith('fc-') && HC.getData && HC.getData[c.id]).forEach(c => { try { const d = JSON.parse(JSON.stringify(HC.getData[c.id]())); d.series.forEach(x => x.values = x.values.map(() => 0)); if (d.dentro) delete d.dentro; store.charts[c.id] = d; HC.builders[c.id] && HC.builders[c.id](false); n++; } catch (e) { } });
      // fotos de la plantilla: casillas vacías («Pegue aquí una imagen»)
      $$('.slot', sl).filter(x => !x.closest('.free,.cover-bg') && x.dataset.slot).forEach(x => { store.images[x.dataset.slot] = ''; const im = $('img', x); if (im) im.removeAttribute('src'); x.classList.remove('has'); delete x.dataset.ref; n++; });
    });
    store.meta.limpio = new Date().toISOString(); D.persist();
    D.toast('Plantilla limpia: escriba en cada «Coloca el título aquí» / «Escribe aquí el texto»', 5200);
  }
  /* ================= minero de la plantilla: quitar / volver a poner ================= */
  function minerosPlantilla() { D.slides.forEach(sl => $$('.miner', sl).filter(m => !m.closest('.free')).forEach((m, i) => { const k = 'miner:' + sl.id + ':' + i;
    m.classList.toggle('mn-off', !!store.hidden[k]); if (m._mnBtn) return;
    const b = document.createElement('button'); b.className = 'mn-tg'; b.setAttribute('data-noedit', ''); b.contentEditable = 'false';
    const paint = () => { b.textContent = store.hidden[k] ? '↺ Poner minero' : '✕ Quitar minero'; m.classList.toggle('mn-off', !!store.hidden[k]); };
    b.onclick = e => { e.stopPropagation(); e.preventDefault(); if (store.hidden[k]) delete store.hidden[k]; else store.hidden[k] = 1; D.persist(); paint(); D.toast(store.hidden[k] ? 'Minero quitado de esta lámina (no sale al presentar)' : 'Minero de vuelta', 2600); };
    m.parentNode.insertBefore(b, m.nextSibling); m._mnBtn = b; const pos = () => { b.style.left = (m.offsetLeft + 10) + 'px'; b.style.top = (m.offsetTop + 10) + 'px'; }; pos(); setTimeout(pos, 1500); paint(); })); }
  minerosPlantilla(); try { aplicarTextosQuitados(); } catch (e) { }
  const qsE = new URLSearchParams(location.search);
  if (qsE.get('limpia') && body.hasAttribute('data-limpiar') && !store.meta.limpio) { const go = () => setTimeout(limpiarPlantilla, 400); document.readyState === 'complete' ? go() : addEventListener('load', go); }
  // presentación vacía: abre directo en modo edición
  // se abre directo en el editor (como Canva); «▶ Presentar» pone la pantalla completa. ?presentar=1 abre en modo presentación
  if (!qsE.has('presentar') && !D.soloVer && !/\bprint\b/.test(location.search) && !D.editing()) setTimeout(() => { const b = document.querySelector('.ui [data-k=edit]'); b && !D.editing() && b.click(); }, 700);
  D.editor = { puntaClip, addFree, newSlide, renderFree, paintTable, setStyle, selectFree, limpiarPlantilla };
})();
