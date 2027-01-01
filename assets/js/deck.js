/* ==========================================================
   Motor de presentaciones (sin dependencias de red)
   Requiere gsap.min.js. Uso: <body data-deck="csst-2026-11" data-transition="push">
   Todo lo editable se guarda en: localStorage (este equipo) y, para llevarlo a otra PC,
   en el archivo data/<deck>-cambios.js que genera el botón «Guardar cambios».
   ========================================================== */
(function () {
  'use strict';
  const W = 1920, H = 1080;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const qs = new URLSearchParams(location.search);
  // enlace público de solo lectura: /navidad, /ver/... o ?ver → se presenta con animaciones pero no se edita
  const SOLO_VER = !!window.DECK_OFFLINE /* archivo descargado: solo para ver (se edita en el sistema) */ || qs.has('ver') || /^\/(navidad|ver)(\/|$)/.test(location.pathname);
  if (SOLO_VER) document.body.classList.add('solo-ver');
  const body = document.body, deckId = (qs.get('d') || body.dataset.deck || 'deck').replace(/[^\w\-]/g, ''), LSK = 'deck:' + deckId;
  const stage = $('.stage'); let slides = [];
  const hooks = {};

  /* ---------- almacén de cambios ---------- */
  const blank = () => ({ text: {}, charts: {}, images: {}, hidden: {}, layout: {}, slides: {}, free: {}, tables: {}, meta: {} });
  const merge = (a, b) => { const o = blank(); for (const k of Object.keys(o)) o[k] = Object.assign({}, (a || {})[k], (b || {})[k]); return o; };
  let fileEdits = (window.DECK_EDITS && window.DECK_EDITS[deckId]) || null;
  let local = null; try { local = JSON.parse(localStorage.getItem(LSK) || 'null'); } catch (e) { }
  const store = merge(fileEdits, local);
  // ocultos dañados ({} en vez de false, por el error de la nube ya corregido): cuentan como «visible»
  for (const k of Object.keys(store.hidden)) if (store.hidden[k] != null && typeof store.hidden[k] === 'object') store.hidden[k] = false;
  if (store.images) for (const k of Object.keys(store.images)) if (store.images[k] != null && typeof store.images[k] !== 'string') delete store.images[k]; // limpia valores dañados
  /* ---------- láminas creadas por el usuario (en blanco o duplicadas) ---------- */
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // íconos de las láminas importadas: se dibujan solos al entrar (data-draw)
  const ICO = {"hoja": "<path d=\"M11 53C10 26 28 12 54 10c1 28-13 44-36 40\"/><path d=\"M11 55c6-14 16-24 28-31\"/>", "alerta": "<path d=\"M32 9 57 53H7Z\"/><path d=\"M32 25v14\"/><path d=\"M32 46v1\"/>", "camion": "<path d=\"M5 16h32v28H5Z\"/><path d=\"M37 26h12l10 10v8H37\"/><circle cx=\"17\" cy=\"47\" r=\"6\"/><circle cx=\"47\" cy=\"47\" r=\"6\"/>", "megafono": "<path d=\"M9 26v12h10l28 13V13L19 26Z\"/><path d=\"M19 38l5 15h7l-4-11\"/><path d=\"M53 25c4 4 4 10 0 14\"/>", "libro": "<path d=\"M32 17C24 11 15 10 7 12v38c8-2 17-1 25 5 8-6 17-7 25-5V12c-8-2-17-1-25 5Z\"/><path d=\"M32 17v38\"/>", "lista": "<path d=\"M14 10h36v46H14Z\"/><path d=\"M21 24l3 3 5-6\"/><path d=\"M34 25h10\"/><path d=\"M21 40l3 3 5-6\"/><path d=\"M34 41h10\"/>", "lupa": "<circle cx=\"27\" cy=\"27\" r=\"17\"/><path d=\"M40 40l16 16\"/><path d=\"M19 28l6 6 11-12\"/>", "escudo": "<path d=\"M32 7l22 8v15c0 14-9 23-22 28C19 53 10 44 10 30V15Z\"/><path d=\"M22 31l7 7 13-14\"/>", "barras": "<path d=\"M8 8v48h48\"/><path d=\"M19 47V33\"/><path d=\"M31 47V21\"/><path d=\"M43 47V28\"/><path d=\"M53 14 43 20 31 13 19 25\"/>", "trofeo": "<path d=\"M19 9h26v16c0 9-6 15-13 15s-13-6-13-15Z\"/><path d=\"M19 14H9c0 9 4 14 11 15\"/><path d=\"M45 14h10c0 9-4 14-11 15\"/><path d=\"M32 40v10\"/><path d=\"M21 55h22\"/>", "cruz": "<path d=\"M25 9h14v16h16v14H39v16H25V39H9V25h16Z\"/>", "flujo": "<path d=\"M7 10h18v14H7Z\"/><path d=\"M39 40h18v14H39Z\"/><path d=\"M25 17h23v18\"/><path d=\"M42 30l6 6 6-6\"/>", "foto": "<path d=\"M7 18h12l5-7h16l5 7h12v35H7Z\"/><circle cx=\"32\" cy=\"35\" r=\"10\"/>", "casco": "<path d=\"M9 42C9 25 19 15 32 15s23 10 23 27\"/><path d=\"M5 42h54v7H5Z\"/><path d=\"M26 16v15\"/><path d=\"M38 16v15\"/>"};
  const icono = k => ICO[k] ? `<div class="sh-ico" data-a="pop" aria-hidden="true"><svg viewBox="0 0 64 64">${ICO[k].replace(/<(path|circle)/g, (() => { let n = 0; return (m, t) => `<${t} data-draw="${(.35 + n++ * .22).toFixed(2)}" data-dur=".8"`; })())}</svg></div>` : '';
  const CAB = v => { const lg = String(v.title || '').length > 36; return BLANK(v.title, v.kick).replace('<div class="sh">', `<div class="sh${v.ico ? ' ico' : ''}">${v.ico ? icono(v.ico) : ''}`).replace('<h2 ', lg ? '<h2 class="lg" ' : '<h2 '); };
  const BLANK = (t, k) => `<div class="hexbg"></div><div class="topbar" data-a="grow"></div><img class="mark" src="assets/img/logo-mark.png?v=2" alt=""><div class="sh"><div class="kick" data-a="left">${esc(k || 'Sección')}</div><h2 data-a="up">${esc(t || 'Título de la lámina')}</h2></div>`;
  /* lámina vacía: sin contenido, pero con el mismo fondo, colores y adornos (hexágonos, barra dorada, logo) de las láminas de la presentación */
  const DECO = '.hexbg,.topbar,.mark,.logo,[class*=deco],[class*=shade],[class*=band],[class*=frame],[class*=marco],[class*=fondo]';
  function emptyLook(refId) {
    const isContent = s => !!s && s.classList.contains('slide') && !s.classList.contains('dark') && !s.classList.contains('vacia') && !s.querySelector('.cover-bg') && s.dataset.transition !== 'zoom';
    let ref = refId && document.getElementById(refId); if (!isContent(ref)) ref = $$('.slide', stage).find(isContent) || null;
    if (!ref) return { cls: 'light', html: '<div class="hexbg"></div><div class="topbar" data-a="grow"></div><img class="mark" src="assets/img/logo-mark.png?v=2" alt="">' };
    const cls = [...ref.classList].filter(c => !/^(active|leaving|vacia|slide)$/.test(c)).join(' ');
    const deco = [...ref.children].filter(ch => { if (ch.matches('.slot,.vslot,.free-layer,[data-noedit],script,style,.sh,h1,h2,h3,p,table,ul,ol')) return false;
      if (ch.querySelector('.slot,.vslot,canvas,table,video,iframe,[data-tbl],.chartbox,.free')) return false; if ((ch.textContent || '').trim()) return false;
      return ch.matches(DECO) || ch.getAttribute('aria-hidden') === 'true'; });
    return { cls, html: deco.map(d => { const c = d.cloneNode(true); c.removeAttribute('id'); c.classList.remove('el-off'); return c.outerHTML; }).join('') };
  }
  (function buildExtraSlides() {
    const base = {}; $$('.slide', stage).forEach(sl => base[sl.id] = sl.cloneNode(true));
    const list = Object.entries(store.slides).filter(([, v]) => v && !v.removed).sort((a, b) => (a[1].n || 0) - (b[1].n || 0));
    list.forEach(([id, v]) => {
      let sl;
      if (v.base && base[v.base]) { sl = base[v.base].cloneNode(true); sl.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); sl.querySelectorAll('[data-slot]').forEach(e => e.dataset.slot = e.dataset.slot + '@' + id); sl.removeAttribute('data-hidden'); sl.dataset.base = v.base; }
      else if (v.empty) { const lk = emptyLook(v.look || v.after); sl = document.createElement('section'); sl.className = 'slide ' + lk.cls + ' vacia'; sl.innerHTML = lk.html + '<p class="vacia-hint" data-noedit>Lámina vacía · use «H Título», «T Texto», «🖼 Imagen» o «＋ Insertar» para diseñarla</p>'; }
      else { sl = document.createElement('section'); sl.className = 'slide ' + (v.dark ? 'dark' : 'light'); sl.innerHTML = v.imp ? CAB(v) : BLANK(v.title, v.kick); }
      sl.id = id; sl.dataset.title = v.title || (v.base ? 'Copia' : 'Lámina nueva'); sl.dataset.extra = '1'; if (v.imp) sl.dataset.imp = '1';
      const after = v.after && document.getElementById(v.after);
      if (after && after.parentNode === stage) after.after(sl); else stage.appendChild(sl);
    });
  })();
  // láminas de la plantilla eliminadas por el usuario (meta.borradas): se quitan de la presentación
  ((store.meta && store.meta.borradas) || []).forEach(id => { const el = document.getElementById(id); if (el && el.parentNode === stage && $$('.slide', stage).length > 1) el.remove(); });
  /* ---------- orden de las láminas elegido por el usuario (meta.orden) ---------- */
  // Las láminas que no están en la lista (nuevas) quedan justo después de la que tenían antes.
  function applyOrder() {
    const cur = $$('.slide', stage), orden = (store.meta && Array.isArray(store.meta.orden)) ? store.meta.orden : null; if (!orden) return cur;
    const byId = Object.fromEntries(cur.map(s => [s.id, s])), out = orden.filter(id => byId[id]).filter((id, i, a) => a.indexOf(id) === i);
    cur.forEach((s, i) => { if (out.includes(s.id)) return; let j = i - 1; while (j >= 0 && !out.includes(cur[j].id)) j--; out.splice(j < 0 ? 0 : out.indexOf(cur[j].id) + 1, 0, s.id); });
    out.forEach(id => stage.appendChild(byId[id])); return out.map(id => byId[id]);
  }
  slides = applyOrder();

  /* deshacer / rehacer (Ctrl+Z / Ctrl+Y): fotos del estado antes de cada cambio en modo edición; los cambios seguidos (< 0,7 s) cuentan como uno */
  const UK = 'deck-undo:' + LSK; let UND = { u: [], r: [] }; try { UND = JSON.parse(sessionStorage.getItem(UK)) || UND; } catch (e) { }
  let lastSnap = null, burst = 0;
  const saveUnd = () => { for (let i = 0; i < 3; i++) { try { sessionStorage.setItem(UK, JSON.stringify(UND)); return; } catch (e) { UND.u.splice(0, Math.ceil(UND.u.length / 2)); } } };
  const snap = () => { const now = JSON.stringify(store); if (lastSnap == null) { lastSnap = now; return; } if (now === lastSnap) return;
    if (D.editing && D.editing() && !D._restoring) { if (!burst) { UND.u.push(lastSnap); if (UND.u.length > 40) UND.u.shift(); UND.r = []; saveUnd(); } clearTimeout(burst); burst = setTimeout(() => { burst = 0; }, 700); }
    lastSnap = now; };
  const restore = (from, to, msg) => { if (!UND[from].length) { toast(from === 'u' ? 'No hay nada que deshacer' : 'No hay nada que rehacer'); return; }
    UND[to].push(JSON.stringify(store)); const st = UND[from].pop(); saveUnd();
    try { localStorage.setItem(LSK, st); } catch (e) { } if (D.onPersist) try { D.onPersist(); } catch (e) { }
    sessionStorage.setItem('deck-reedit', JSON.stringify({ i: D.i, msg, mv: D.moving && D.moving() }));
    location.hash = String(D.i + 1); location.reload(); };
  const undo = () => restore('u', 'r', '↶ Deshecho'), redo = () => restore('r', 'u', '↷ Rehecho');
  addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || e.altKey) return; const k = e.key.toLowerCase(); if (k !== 'z' && k !== 'y') return;
    const a = document.activeElement; if (a && (a.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return; // dentro de un texto: deshacer normal del texto
    if (!D.editing || !D.editing()) return; e.preventDefault(); e.stopImmediatePropagation(); if (k === 'y' || e.shiftKey) redo(); else undo(); }, true);
  // modo proyector: los proyectores lavan los colores y el contraste; esto los compensa (se recuerda en este equipo)
  const setProy = on => { body.classList.toggle('proyector', on); try { localStorage.setItem('deck-proyector', on ? '1' : ''); } catch (e) { } const b = document.querySelector('.ui [data-k=proy]'); if (b) b.classList.toggle('on', on); if (typeof toast === 'function' && setProy._init) toast(on ? '☀ Modo proyector activado: más contraste y nitidez' : 'Modo proyector desactivado'); setProy._init = 1; };
  addEventListener('keydown', e => { if ((e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.metaKey && !e.altKey && !(document.activeElement && document.activeElement.isContentEditable) && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) setProy(!body.classList.contains('proyector')); });
  const persist = () => { if (D.strip) D.strip.refrescar(false); snap(); try { localStorage.setItem(LSK, JSON.stringify(store)); } catch (e) { toast('No hay espacio en el navegador: use «Guardar cambios» para no perderlos'); } if (D.onPersist) try { D.onPersist(); } catch (e) { console.error(e); } };

  const D = window.DECK = { soloVer: SOLO_VER, icono,
    i: 0, slides, busy: false, frags: [], store, deckId, LSK, $, $$,
    on(id, ev, fn) { (hooks[id + ':' + ev] = hooks[id + ':' + ev] || []).push(fn); },
    fire(sl, ev) { (hooks[sl.id + ':' + ev] || []).forEach(f => { try { f(sl); } catch (e) { console.error(e); } }); },
    go, next, prev, persist, editing: () => body.classList.contains('editing'),
    move: (from, to) => moveSlide(from, to),
    aplicarOcultas: () => { applyHidden(); if (D.strip) D.strip.refrescar(true); },
    num(el) { return parseNum(el ? el.textContent : '0'); }
  };

  /* ---------- escala ---------- */
  // al editar, la lámina se achica para no quedar tapada por la barra de formato (arriba) ni por los controles (a la derecha)
  // al guardar, se quitan los restos de las animaciones (translate/rotate/scale/transform/opacity en línea) y marcas del editor
  D.cleanHTML = h => String(h).replace(/\s*style="([^"]*)"/g, (m, st) => { const keep = st.split(';').map(x => x.trim()).filter(x => x && !/^(translate|rotate|scale|transform|opacity|visibility|will-change|filter)\s*:/i.test(x)); return keep.length ? ` style="${keep.join('; ')};"` : ''; })
    .replace(/\s*class="([^"]*)"/g, (m, c) => { const k = c.split(/\s+/).filter(x => x && !/^(tt-row|tt-sel|is-sel|sel-on)$/.test(x)); return k.length ? ` class="${k.join(' ')}"` : ''; });
  function fit() { const ed = body.classList.contains('editing') || body.classList.contains('moving'), R = ed ? 128 : 0, T = ed ? 70 : 0, Bm = ed ? 168 : 0, Lm = ed ? 300 : 0; // a la izquierda va la barra de edición (dock)
    const s = Math.min((innerWidth - R - Lm) / W, (innerHeight - T - Bm) / H), dx = (Lm - R) / 2, dy = (T - Bm) / 2;
    stage.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${s})`; D.scale = s; if (D.drawSel) D.drawSel(); }
  new MutationObserver(() => { const k = body.classList.contains('editing') + ':' + body.classList.contains('moving'); if (k !== fit._k) { fit._k = k; fit(); } }).observe(body, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', fit); fit();

  /* ---------- UI ---------- */
  const ui = document.createElement('div'); ui.className = 'ui';
  ui.innerHTML = `<button data-k="prev" title="Anterior (←)">◀</button><span class="num"></span><button data-k="next" title="Siguiente (→)">▶</button>
  <button data-k="dl" title="Descargar la presentación en UN archivo que se abre con doble clic, sin internet, con animaciones, Lucho y video">⬇ Descargar</button><button data-k="proy" title="Modo proyector: más contraste, colores más vivos y letras más gruesas (tecla L)">☀ Proyector</button><button data-k="edit" title="Editar textos, cifras, gráficos e imágenes (E)">✎ Editar</button><button data-k="undo" class="ed-only" title="Deshacer el último cambio (Ctrl+Z)">↶ Deshacer</button><button data-k="redo" class="ed-only" title="Rehacer (Ctrl+Y)">↷ Rehacer</button><button data-k="move" title="Mover y cambiar tamaño de los elementos, como en Canva (M)">✥ Mover</button>
  <button data-k="save" title="Descargar los cambios para llevarlos a otra PC">💾 Guardar cambios</button><button data-k="load" title="Cargar un archivo de cambios">📂 Abrir</button>
  <button data-k="fs" title="Pantalla completa (F)">⛶</button><button data-k="pdf" title="Guardar PDF (P)">PDF</button>`;
  document.body.appendChild(ui);
  const prog = document.createElement('div'); prog.className = 'progress'; document.body.appendChild(prog);
  const hint = document.createElement('div'); hint.className = 'hint'; hint.textContent = 'clic o → para el siguiente punto'; document.body.appendChild(hint);
  const badge = document.createElement('div'); badge.className = 'edit-badge'; badge.innerHTML = 'MODO EDICIÓN · clic en un texto o cifra para cambiarlo · «✎ Datos» en los gráficos · E para salir'; document.body.appendChild(badge);
  const tst = document.createElement('div'); tst.className = 'toast'; document.body.appendChild(tst);
  function toast(m, t = 2600) { tst.textContent = m; tst.classList.add('on'); clearTimeout(tst._t); tst._t = setTimeout(() => tst.classList.remove('on'), t); }
  D.toast = toast; D.compress = (f, cb) => compress(f, cb);
  if (!body.dataset.nohome && !SOLO_VER) { const h = document.createElement('button'); h.dataset.k = 'home'; h.className = 'ui-home'; h.title = 'Volver al menú con todas las presentaciones (se guarda antes de salir)'; h.innerHTML = '⌂ Menú'; ui.prepend(h); }
  // volver al menú: si hay cambios sin subir, se guardan en la nube primero (máx. 8 s; si no hay internet quedan en el equipo y se suben después)
  // Portal de Seguridad: si las presentaciones se abren desde el portal (…/presentaciones/), el portal es la raíz del sitio
  D.PORTAL = /^\/presentaciones(\/|$)/.test(location.pathname) ? '/' : (window.PORTAL_URL || '');
  async function irAlMenu() { const b = ui.querySelector('[data-k=home]'); try { if (D.editing && D.editing()) commitEdits(slides[D.i]); } catch (e) { } persist();
    if (D.guardarYa && localStorage.getItem(LSK + ':pendiente') && navigator.onLine) { if (b) b.textContent = 'Guardando…'; try { D.guardarYa(); const t0 = Date.now(); while (localStorage.getItem(LSK + ':pendiente') && Date.now() - t0 < 8000) await new Promise(r => setTimeout(r, 300)); } catch (e) { } }
    location.href = D.destino || 'index.html'; }
  // navegación siempre visible arriba a la izquierda: volver al menú de presentaciones o al Portal de Seguridad
  if (!body.dataset.nohome && !SOLO_VER) { const P = D.PORTAL, nv = document.createElement('nav'); nv.className = 'navtop'; nv.setAttribute('data-noedit', '');
    nv.innerHTML = `<button data-nv="menu" title="Guardar y volver a la lista de todas las presentaciones">← Presentaciones</button>${P ? '<button data-nv="portal" title="Guardar y volver al Portal de Seguridad Industrial">⌂ Portal</button>' : ''}`;
    document.body.appendChild(nv); nv.addEventListener('click', e => { const b = e.target.closest('[data-nv]'); if (!b) return; e.stopPropagation(); b.textContent = 'Guardando…'; D.destino = b.dataset.nv === 'portal' ? P : 'index.html'; irAlMenu(); }); }
  const ov = document.createElement('div'); ov.className = 'overview'; document.body.appendChild(ov);
  const lb = document.createElement('div'); lb.className = 'lightbox'; lb.innerHTML = '<img alt="">'; document.body.appendChild(lb);
  const fileIn = document.createElement('input'); fileIn.type = 'file'; fileIn.accept = '.js,.json'; fileIn.hidden = true; document.body.appendChild(fileIn);
  lb.onclick = () => lb.classList.remove('on');
  document.addEventListener('click', e => { const z = e.target.closest('.zoomable'); if (z && !D.editing()) { e.stopPropagation(); const im = z.tagName === 'IMG' ? z : z.querySelector('img'); if (!im || !im.src) return; $('img', lb).src = im.src; lb.classList.add('on'); } }, true);
  // la barra de controles solo aparece al acercar el mouse al borde derecho (o al editar), y se puede ocultar del todo con «Ocultar» o la tecla H
  let uiT; const wake = e => { if (body.classList.contains('ui-hidden')) return; if (e && !D.editing() && !body.classList.contains('moving') && e.clientX < innerWidth - 170) return; body.classList.add('ui-on'); clearTimeout(uiT); uiT = setTimeout(() => body.classList.remove('ui-on'), 2200); };
  addEventListener('mousemove', wake);
  const UIH = 'deck-ui-oculta', setUiHidden = h => { body.classList.toggle('ui-hidden', h); body.classList.remove('ui-on'); try { h ? localStorage.setItem(UIH, '1') : localStorage.removeItem(UIH); } catch (e) { } };
  try { if (localStorage.getItem(UIH)) body.classList.add('ui-hidden'); } catch (e) { }
  const hideB = document.createElement('button'); hideB.dataset.k = 'hide'; hideB.className = 'ui-hide'; hideB.title = 'Ocultar esta barra (tecla H)'; hideB.textContent = 'Ocultar ⟩'; ui.prepend(hideB);
  const tab = document.createElement('button'); tab.className = 'ui-tab'; tab.title = 'Mostrar los controles (tecla H)'; tab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'; tab.onclick = e => { e.stopPropagation(); setUiHidden(false); }; document.body.appendChild(tab);
  hideB.addEventListener('click', e => { e.stopPropagation(); setUiHidden(true); });
  addEventListener('keydown', e => { if ((e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.metaKey && !e.altKey && !(document.activeElement && (document.activeElement.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)))) setUiHidden(!body.classList.contains('ui-hidden')); });
  ui.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const f = ({ prev, next, ov: toggleOv, edit: toggleEdit, move: () => toggleMove(), fs: toggleFs, pdf: () => printDeck(), save: exportEdits, load: () => fileIn.click(), undo: () => undo(), redo: () => redo(), proy: () => setProy(!body.classList.contains('proyector')), dl: () => openDownloads(), home: irAlMenu })[b.dataset.k]; if (typeof f === 'function') f(); };

  /* ---------- números ---------- */
  function parseNum(t) {
    let s = String(t || '').replace(/[^\d.,\-]/g, '');
    if (!s) return { v: 0, dec: 0 };
    if (s.includes(',') && s.includes('.')) s = s.replace(/,/g, '');
    else if (s.includes(',')) s = /^\-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    else if (/^\-?\d{1,3}(\.\d{3}){2,}$/.test(s)) s = s.replace(/\./g, '');
    const v = parseFloat(s); const dec = (s.split('.')[1] || '').length;
    return { v: isFinite(v) ? v : 0, dec };
  }
  function fmtNum(v, el) { const dec = +(el.dataset.dec || 0); const s = v.toLocaleString('es-PE', { minimumFractionDigits: dec, maximumFractionDigits: dec }); return (el.dataset.pre || '') + (el.dataset.pad && Math.abs(v) < 10 && !dec ? '0' : '') + s + (el.dataset.suf || ''); }
  function syncCount(el) { // la cifra escrita pasa a ser el valor animado
    const raw = el.textContent; const { v, dec } = parseNum(raw); el.dataset.count = v; el.dataset.dec = dec;
    const m = raw.match(/^([^\d\-]*)[\-\d.,]+(.*)$/); if (m) { el.dataset.pre = m[1]; el.dataset.suf = m[2]; }
  }

  /* ---------- animaciones de entrada ---------- */
  const FROM = {
    up: { y: 60, opacity: 0 }, down: { y: -50, opacity: 0 }, left: { x: -80, opacity: 0 }, right: { x: 80, opacity: 0 },
    zoom: { scale: .82, opacity: 0 }, pop: { scale: .3, opacity: 0, ease: 'back.out(2)' }, fade: { opacity: 0 },
    flip: { rotationX: -90, opacity: 0, transformOrigin: '50% 0%' }, grow: { scaleX: 0, transformOrigin: '0% 50%' },
    rise: { y: 140, opacity: 0, scale: .96 }, blur: { opacity: 0, filter: 'blur(14px)', scale: 1.06 }
  };
  const animTargets = sl => $$('[data-a]', sl).filter(el => !el.closest('[data-frag]'));
  // Los elementos animados guardan su posición de «Mover» dentro de GSAP (x/y): si se usara la propiedad CSS «translate»,
  // GSAP la absorbe al animar y el elemento vuelve a su lugar original.
  const ANIM_SEL = '[data-a],[data-frag],[data-tbl] tbody tr,.rich li,ul.cmb li,.rings .r,.gpct,.cm,.side-txt,.fl';
  const bx = el => (el._lay && el._lay.x) || 0, by = el => (el._lay && el._lay.y) || 0;
  function resetSlide(sl) {
    if (D.editing()) return;
    animTargets(sl).forEach(el => { gsap.killTweensOf(el); const f = FROM[el.dataset.a] || FROM.up; const { ease, ...st } = f; st.x = (st.x || 0) + bx(el); st.y = (st.y || 0) + by(el); gsap.set(el, st); });
    $$('[data-frag]', sl).forEach(el => { gsap.set(el, { opacity: 0, x: bx(el), y: by(el) + 30 }); el.classList.remove('shown'); });
    $$('[data-draw]', sl).forEach(p => { const L = p.getTotalLength ? p.getTotalLength() : 1000; gsap.set(p, { strokeDasharray: L, strokeDashoffset: L }); });
    $$('[data-count]', sl).forEach(el => { el.textContent = fmtNum(0, el); });
  }
  function showAll(sl) {
    animTargets(sl).forEach(el => { gsap.killTweensOf(el); gsap.set(el, { opacity: 1, x: bx(el), y: by(el), scale: 1, scaleX: 1, rotationX: 0, filter: 'none' }); });
    $$('[data-frag]', sl).forEach(el => { gsap.set(el, { opacity: 1, x: bx(el), y: by(el) }); el.classList.add('shown'); });
    $$('[data-draw]', sl).forEach(p => gsap.set(p, { strokeDashoffset: 0 }));
    $$('[data-count]', sl).forEach(el => { gsap.killTweensOf(el._o || {}); el.textContent = fmtNum(parseFloat(el.dataset.count), el); });
  }
  function enterSlide(sl, base = 0) {
    try { D.relayout && D.relayout(sl); } catch (e) { }
    if (D.editing()) { showAll(sl); D.fire(sl, 'enter'); try { D.relayout && D.relayout(sl); } catch (e) { } return; }
    const tl = gsap.timeline({ delay: base }); let t = 0;
    animTargets(sl).forEach(el => {
      const f = FROM[el.dataset.a] || FROM.up; const d = parseFloat(el.dataset.d || 0);
      const to = { x: bx(el), y: by(el), scale: 1, scaleX: 1, rotationX: 0, opacity: 1, duration: parseFloat(el.dataset.dur || .8), ease: f.ease || 'power3.out' };
      if (el.dataset.a === 'blur') { to.filter = 'blur(0px)'; to.clearProps = 'filter'; }
      const at = el.dataset.at != null ? parseFloat(el.dataset.at) : t + d;
      tl.to(el, to, at); t = at + parseFloat(el.dataset.gap || .09);
    });
    $$('[data-draw]', sl).forEach(p => tl.to(p, { strokeDashoffset: 0, duration: parseFloat(p.dataset.dur || 1.4), ease: 'power2.inOut' }, parseFloat(p.dataset.draw || .3)));
    $$('[data-count]', sl).filter(el => !el.closest('[data-frag]')).forEach(el => countUp(el, base + parseFloat(el.dataset.cd || .4)));
    D.frags = $$('[data-frag]', sl).sort((a, b) => (+a.dataset.frag || 0) - (+b.dataset.frag || 0));
    hint.classList.toggle('on', D.frags.length > 0);
    D.fire(sl, 'enter');
  }
  function countUp(el, delay) { const target = parseFloat(el.dataset.count); const o = el._o = { v: 0 }; gsap.to(o, { v: target, duration: parseFloat(el.dataset.cdur || 1.6), delay, ease: 'power2.out', onUpdate: () => { el.textContent = fmtNum(o.v, el); } }); }
  function showFrag(el) { el.classList.add('shown'); gsap.to(el, { opacity: 1, y: by(el), duration: .55, ease: 'power3.out' }); $$('[data-count]', el).forEach(c => countUp(c, .1)); D.fire(slides[D.i], 'frag'); }

  /* ---------- láminas ocultas ---------- */
  const isHidden = sl => { const v = store.hidden[sl.id]; return v != null && typeof v !== 'object' ? !!v : sl.hasAttribute('data-hidden'); };
  const visibleIdx = () => slides.map((s, i) => isHidden(s) ? -1 : i).filter(i => i >= 0);
  function applyHidden() { slides.forEach(s => s.classList.toggle('is-hidden', isHidden(s))); }

  /* ---------- transiciones ---------- */
  const TR = {
    push: (a, b, d) => [[a, { xPercent: -100 * d, duration: .9, ease: 'power3.inOut' }], [b, { xPercent: 100 * d }, { xPercent: 0, duration: .9, ease: 'power3.inOut' }]],
    cube: (a, b, d) => [[a, { rotationY: -90 * d, transformOrigin: d > 0 ? '100% 50%' : '0% 50%', duration: 1, ease: 'power2.inOut' }], [b, { rotationY: 90 * d, transformOrigin: d > 0 ? '0% 50%' : '100% 50%' }, { rotationY: 0, duration: 1, ease: 'power2.inOut' }]],
    zoom: (a, b) => [[a, { scale: .85, opacity: 0, duration: .7, ease: 'power2.in' }], [b, { scale: 1.18, opacity: 0 }, { scale: 1, opacity: 1, duration: .9, ease: 'power3.out', delay: .25 }]],
    fade: (a, b) => [[a, { opacity: 0, duration: .6 }], [b, { opacity: 0 }, { opacity: 1, duration: .8, delay: .2 }]],
    rise: (a, b, d) => [[a, { yPercent: -30 * d, opacity: 0, duration: .8, ease: 'power3.in' }], [b, { yPercent: 40 * d, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .9, ease: 'power3.out', delay: .2 }]],
    flip: (a, b, d) => [[a, { rotationX: 90 * d, opacity: 0, transformOrigin: '50% 100%', duration: .8, ease: 'power2.in' }], [b, { rotationX: -90 * d, opacity: 0, transformOrigin: '50% 0%' }, { rotationX: 0, opacity: 1, duration: .9, ease: 'power3.out', delay: .3 }]]
  };
  D.go = (n, dir) => go(n, dir);
  function go(n, dir) {
    if (n < 0 || n >= slides.length || n === D.i || D.busy) return;
    $$('video', slides[D.i] || document).forEach(v => { try { v.pause(); } catch (e) { } }); // el video se pausa al cambiar de lámina
    dir = dir || (n > D.i ? 1 : -1);
    const a = slides[D.i], b = slides[n];
    const ed = D.editing();
    const type = 'push'; // única transición: deslizar la lámina
    D.busy = true; D.fire(a, 'leave'); if (ed) commitEdits(a);
    resetSlide(b); b.classList.add('active'); a.classList.add('leaving');
    const [[ea, ta], [eb, fb, tb]] = (TR[type] || TR.push)(a, b, dir);
    gsap.set(b, { xPercent: 0, yPercent: 0, rotationY: 0, rotationX: 0, scale: 1, opacity: 1, ...fb });
    gsap.to(ea, ta);
    gsap.to(eb, { ...tb, onComplete: () => { a.classList.remove('active', 'leaving'); gsap.set(a, { clearProps: 'all' }); D.busy = false; } });
    D.i = n; update();
    enterSlide(b, type === 'push' || type === 'cube' ? .55 : .45);
  }
  function step(d) { const v = visibleIdx(); const cur = v.indexOf(D.i); let n; if (cur < 0) n = v.find(i => d > 0 ? i > D.i : false) ?? [...v].reverse().find(i => i < D.i); else n = v[cur + d]; if (n != null) go(n, d); }
  function next() {
    if (!D.editing() && D.frags.some(f => !f.classList.contains('shown'))) { const f = D.frags.find(f => !f.classList.contains('shown')); showFrag(f); hint.classList.toggle('on', D.frags.some(f => !f.classList.contains('shown'))); return; }
    step(1);
  }
  function prev() { step(-1); }
  function update() {
    const v = visibleIdx(); const pos = v.indexOf(D.i);
    $('.num', ui).textContent = (pos >= 0 ? pos + 1 : '–') + ' / ' + v.length; prog.style.width = ((pos + 1) / v.length * 100) + '%';
    history.replaceState(null, '', '#' + (D.i + 1));
    if (D.strip) D.strip.mark();
  }

  /* ---------- teclado, clic, gestos ---------- */
  addEventListener('keydown', e => {
    const k = e.key, ed = D.editing && D.editing();
    // en el editor (como Canva): Re Pág / Av Pág cambian de lámina aunque esté escribiendo
    if (ed && (k === 'PageDown' || k === 'PageUp') && !$('.modal.on')) { e.preventDefault(); if (e.target.blur) e.target.blur(); return k === 'PageDown' ? next() : prev(); }
    if (e.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (k === 'Escape') e.target.blur(); return; }
    if ($('.modal.on')) return;
    if (ed && (k === 'Backspace' || k === 'Delete')) return; // en edición no retrocede de lámina
    if (ed && k === 'Escape') { if (D.moving()) toggleMove(); else { ov.classList.remove('on'); lb.classList.remove('on'); } return; }
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(visibleIdx()[0]); else if (k === 'End') go(visibleIdx().slice(-1)[0]);
    else if ((k === 'o' || k === 'O') && !SOLO_VER) toggleOv(); else if (k === 'f' || k === 'F') toggleFs();
    else if ((k === 'e' || k === 'E') && !SOLO_VER) toggleEdit(); else if ((k === 'm' || k === 'M') && !SOLO_VER) toggleMove(); else if ((k === 'p' || k === 'P') && !SOLO_VER) printDeck();
    else if (k === 'Escape') { ov.classList.remove('on'); lb.classList.remove('on'); if (D.moving()) toggleMove(); else if (D.editing()) toggleEdit(); }
  });
  stage.parentElement.addEventListener('click', e => {
    if (D.editing() || e.target.closest('a,button,[data-go],.zoomable,.miner,canvas,[data-noclick],.slot')) return;
    const sel = window.getSelection && window.getSelection(); if (sel && !sel.isCollapsed && String(sel).trim()) return;
    (e.clientX < innerWidth * .25 ? prev : next)();
  });
  let tx = null; addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) (dx < 0 ? next : prev)(); tx = null; });
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g && !D.editing()) { e.stopPropagation(); const t = g.dataset.go; const n = /^\d+$/.test(t) ? +t - 1 : slides.findIndex(s => s.id === t); if (n >= 0) go(n); } });

  /* ---------- mover láminas (vista «Láminas» y editor) ---------- */
  function moveSlide(from, to) {
    if (from === to || from < 0 || to < 0 || from >= slides.length || to >= slides.length) return false;
    const curEl = slides[D.i], [el] = slides.splice(from, 1); slides.splice(to, 0, el);
    slides.forEach(sl => stage.appendChild(sl)); store.meta.orden = slides.map(sl => sl.id);
    D.i = Math.max(0, slides.indexOf(curEl)); persist(); update(); if (D.strip) D.strip.refrescar(true); return true;
  }
  /* ---------- vista general (ir / ocultar) ---------- */
  function toggleOv() {
    if (ov.classList.toggle('on')) renderOv();
  }
  function renderOv() {
    ov.innerHTML = `<h4>${document.title} · ${visibleIdx().length} de ${slides.length} láminas visibles</h4><p class="ovp">Clic en una lámina para ir a ella. Arrástrela (o use ◀ ▶) para cambiar el orden. «Ocultar» la saca de la presentación y del PDF.</p><div class="ov-grid">${slides.map((s, i) => `<div class="ov ${i === D.i ? 'cur' : ''} ${isHidden(s) ? 'off' : ''}" data-n="${i}"><b>${String(i + 1).padStart(2, '0')}</b>${(s.dataset.title || ($('h2,h1', s) || {}).textContent || 'Lámina').trim()}<button class="eye" data-h="${s.id}">${isHidden(s) ? '👁 Mostrar' : '🚫 Ocultar'}</button><span class="mv"><button data-mv="-1" title="Mover antes">◀</button><button data-dup title="Duplicar esta lámina (queda justo después)">⧉</button><button data-mv="1" title="Mover después">▶</button></span></div>`).join('')}</div>`;
    $$('.ov', ov).forEach(c => c.onclick = e => { if (e.target.closest('.eye')) return; ov.classList.remove('on'); go(+c.dataset.n); });
    $$('.ov', ov).forEach(c => { c.draggable = true;
      c.ondragstart = e => { c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.dataset.n); };
      c.ondragend = () => c.classList.remove('drag');
      c.ondragover = e => { e.preventDefault(); c.classList.add('over'); }; c.ondragleave = () => c.classList.remove('over');
      c.ondrop = e => { e.preventDefault(); c.classList.remove('over'); const f = +e.dataTransfer.getData('text/plain'), t = +c.dataset.n; if (moveSlide(f, t)) renderOv(); }; });
    $$('[data-mv]', ov).forEach(b => b.onclick = e => { e.stopPropagation(); const n = +b.closest('.ov').dataset.n; if (moveSlide(n, n + +b.dataset.mv)) renderOv(); });
    $$('[data-dup]', ov).forEach(b => b.onclick = e => { e.stopPropagation(); if (SOLO_VER) return; const n = +b.closest('.ov').dataset.n; if (!D.editor || !D.editor.newSlide) return toast('Abra el modo edición (E) para duplicar');
      ov.classList.remove('on'); go(n); setTimeout(() => D.editor.newSlide('dup'), 350); });
    $$('.eye', ov).forEach(b => b.onclick = e => { e.stopPropagation(); const s = $('#' + b.dataset.h); store.hidden[s.id] = !isHidden(s); persist(); applyHidden(); update(); renderOv(); });
  }
  function toggleFs() { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => { }); else document.exitFullscreen(); }

  /* ---------- tira de láminas abajo (como Canva) y botón Presentar ---------- */
  // Cada miniatura es una copia de la lámina dentro de un shadow DOM (no choca con ids ni con el resto de la app)
  let sheetAll = null;
  function hojaEstilos() { if (sheetAll) return sheetAll; let css = '';
    for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch (e) { continue; } const base = sh.href || location.href;
      for (const r of rules) css += r.cssText.replace(/url\((['"]?)(?!data:|https?:|blob:)([^'")]+)\1\)/g, (m, q, u) => { try { return `url("${new URL(u, base).href}")`; } catch (e) { return m; } }) + '\n'; }
    css += ':host{all:initial;font-family:Montserrat,sans-serif;color:#1a1917}.th-stage{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;pointer-events:none}.th-stage .slide{position:absolute!important;inset:0;opacity:1!important;visibility:visible!important;transform:none!important;display:block!important}.th-stage [data-a],.th-stage .frag{opacity:1!important;visibility:visible!important}.th-stage .slot-ui,.th-stage .sel-box,.th-stage .mn-tg,.th-stage .fgrip,.th-stage .frz,.th-stage .fm-say,.th-stage .mn-say,.th-stage .slot-off,.th-stage .el-off,.th-stage .box-off,.th-stage .mn-off{display:none!important}';
    try { sheetAll = new CSSStyleSheet(); sheetAll.replaceSync(css); } catch (e) { sheetAll = null; } return sheetAll; }
  function miniatura(sl, host) {
    const c = sl.cloneNode(true); c.classList.add('active'); c.removeAttribute('data-hidden');
    c.querySelectorAll('[style*="opacity"],[style*="visibility"],[data-a],.frag,.shown,tr').forEach(e => { e.style.opacity = ''; e.style.visibility = ''; if (e.hasAttribute('data-a') || e.tagName === 'TR') { e.style.transform = ''; e.style.translate = ''; e.style.rotate = ''; e.style.scale = ''; } });
    const orig = $$('canvas', sl), cl = $$('canvas', c);
    cl.forEach((cv, i) => { const o = orig[i]; const im = document.createElement('img'); im.style.cssText = cv.style.cssText + ';width:100%;height:100%;object-fit:contain'; try { if (o && o.width) im.src = o.toDataURL(); } catch (e) { } cv.replaceWith(im); });
    c.querySelectorAll('video,iframe,script').forEach(e => e.remove());
    const sr = host.shadowRoot || host.attachShadow({ mode: 'open' }); const sh = hojaEstilos(); if (sh) sr.adoptedStyleSheets = [sh];
    sr.innerHTML = ''; const st = document.createElement('div'); st.className = 'th-stage'; st.style.transform = `scale(${host.clientWidth / 1920 || .1})`; st.appendChild(c); sr.appendChild(st);
  }
  const strip = document.createElement('div'); strip.className = 'filmstrip'; strip.setAttribute('data-noedit', ''); document.body.appendChild(strip);
  let stripT = 0;
  function pintarTira(todas) {
    if (!body.classList.contains('editing') && !body.classList.contains('moving')) return;
    // la tira se vuelve a dibujar entera si cambió el orden, la cantidad o qué láminas están ocultas (antes quedaban números viejos y el 🚫 ocultaba otra lámina)
    const firma = slides.map(sl => sl.id + (isHidden(sl) ? '·o' : '')).join('|');
    if (todas || strip._firma !== firma || strip.children.length !== slides.length + 1) {
      strip._firma = firma;
      strip.innerHTML = slides.map((sl, i) => `<div class="fs-it ${isHidden(sl) ? 'off' : ''}" data-n="${i}" data-id="${sl.id}" draggable="true" title="${(sl.dataset.title || '').replace(/"/g, '')}"><div class="fs-th"></div><span class="fs-n">${i + 1}</span>${isHidden(sl) ? '<span class="fs-oc">oculta</span>' : ''}<span class="fs-b"><button data-f="eye" title="${isHidden(sl) ? 'Mostrar esta lámina al presentar' : 'Ocultar esta lámina al presentar (no se borra)'}">${isHidden(sl) ? '👁' : '🚫'}</button><button data-f="dup" title="Duplicar">⧉</button><button data-f="del" title="Eliminar u ocultar">🗑</button></span></div>`).join('') + '<button class="fs-add" title="Agregar una lámina en blanco, vacía, después de la actual">＋<small>Lámina en blanco</small></button>';
      const its = $$('.fs-it', strip); let k = 0; const next = () => { const t = performance.now(); while (k < its.length && performance.now() - t < 30) { const it = its[k]; miniatura(slides[+it.dataset.n], $('.fs-th', it)); k++; } if (k < its.length) requestAnimationFrame(next); }; requestAnimationFrame(next);
    } else { const it = strip.querySelector(`.fs-it[data-n="${D.i}"]`); if (it) miniatura(slides[D.i], $('.fs-th', it)); }
    strip.mark();
  }
  strip.mark = () => { $$('.fs-it', strip).forEach(it => it.classList.toggle('cur', +it.dataset.n === D.i)); const c = strip.querySelector('.fs-it.cur'); if (c) { const r = c.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth - 130) c.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } };
  strip.refrescar = todas => { clearTimeout(stripT); stripT = setTimeout(() => pintarTira(todas), todas ? 50 : 900); };
  strip.addEventListener('click', e => { const b = e.target.closest('[data-f]'), it = e.target.closest('.fs-it');
    if (e.target.closest('.fs-add')) { if (D.editor) D.editor.newSlide('empty'); return; }
    if (!it) return; const n = slides.findIndex(sl => sl.id === it.dataset.id); if (n < 0) { strip.refrescar(true); return; } // por id, no por posición
    if (b && b.dataset.f === 'eye') { e.stopPropagation(); const sl = slides[n]; store.hidden[sl.id] = !isHidden(sl); persist(); applyHidden(); update(); strip.refrescar(true); toast(isHidden(sl) ? 'Lámina oculta: no sale al presentar ni en el PDF' : 'Lámina visible otra vez', 2200); return; }
    if (b) { e.stopPropagation(); if (n !== D.i) go(n); setTimeout(() => D.editor && D.editor.newSlide(b.dataset.f), n !== D.i ? 350 : 0); return; }
    if (n !== D.i) go(n); });
  strip.addEventListener('dragstart', e => { const it = e.target.closest('.fs-it'); if (it) e.dataTransfer.setData('text/plain', it.dataset.id); });
  strip.addEventListener('dragover', e => { if (e.target.closest('.fs-it')) e.preventDefault(); });
  strip.addEventListener('drop', e => { const it = e.target.closest('.fs-it'); if (!it) return; e.preventDefault(); const fid = e.dataTransfer.getData('text/plain'), f = slides.findIndex(sl => sl.id === fid), t = slides.findIndex(sl => sl.id === it.dataset.id); if (f >= 0 && t >= 0 && moveSlide(f, t)) strip.refrescar(true); });
  strip.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { strip.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  D.strip = strip;
  // Presentar: sale del editor y pone pantalla completa; al salir de pantalla completa vuelve a editar
  const presBtn = document.createElement('button'); presBtn.className = 'btn-presentar'; presBtn.innerHTML = '▶ Presentar'; presBtn.title = 'Presentar en pantalla completa (Esc para volver a editar)'; document.body.appendChild(presBtn);
  let desdeEditor = false;
  presBtn.onclick = () => { desdeEditor = true; if (D.editing()) toggleEdit(); document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => { }); };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && desdeEditor) { desdeEditor = false; if (!D.editing()) toggleEdit(); } });

  /* ---------- edición de textos y cifras ---------- */
  const EDIT_SEL = 'h1,h2,h3,h4,p,li,td,th,dt,dd,.edit,.lead,.kick,.pill,.sub,.lbl,.rich,[data-count],[data-ed],[data-tk]';
  // Todo texto de la plantilla se puede editar: etiquetas, cintillos y textos sueltos (span, div, b…) reciben una clave propia (data-tk),
  // sin mover las claves de los textos que ya estaban guardados.
  const AUTO_TX = 'span,div,b,strong,small,em,i,label,a,h5,h6,figcaption,blockquote,u,mark';
  const NO_AUTO = 'svg,button,select,option,script,style,[data-noedit],.slot,.chartbox,[data-tbl],.free-layer,.free,.vizbox,.miner,.lv,.mn-say,.mn-name,.sel-box,.filmstrip,.nv-hill,.ornaments,.lights,.snow,.ui,.toast';
  slides.forEach(sl => { let k = 0; $$(AUTO_TX, sl).forEach(el => { if (el.children.length || el.hasAttribute('data-tk') || el.matches('.edit,.lead,.kick,.pill,.sub,.lbl,.rich,[data-count],[data-ed]')) return; const t = el.textContent.trim(); if (!t || !/[\p{L}\p{N}]/u.test(t)) return;
    if (el.closest(NO_AUTO) || (el.parentElement && el.parentElement.closest('h1,h2,h3,h4,p,li,td,th,dt,dd,.edit,.lead,.kick,.pill,.sub,.lbl,.rich,[data-count],[data-ed]'))) return; el.setAttribute('data-tk', 'a' + (k++)); }); });
  const editablesIn = sl => $$(EDIT_SEL, sl).filter(el => !el.closest('[data-noedit]') && (el.classList.contains('rich') || !el.querySelector(EDIT_SEL)) && !(el.parentElement && el.parentElement.closest('.rich')) && !el.closest('.chartbox') && !el.closest('[data-tbl]') && !el.closest('.free-layer'));
  const keyOf = (sl, el, list) => el.dataset.tk ? sl.id + ':' + el.dataset.tk : sl.id + ':' + list.filter(x => !x.dataset.tk).indexOf(el);
  function loadEdits() {
    slides.forEach(sl => { const list = editablesIn(sl); list.forEach(el => { const k = keyOf(sl, el, list); if (store.text[k] != null) { el.innerHTML = store.text[k]; if (el.classList.contains('rich')) $$('[data-count]', el).forEach(syncCount); } if (el.hasAttribute('data-count')) { if (store.text[k] != null) syncCount(el); el.dataset.orig0 = el.dataset.count; } }); });
  }
  function commitEdits(scope) {
    const sls = scope ? [scope] : slides;
    sls.forEach(sl => { const list = editablesIn(sl); list.forEach(el => { if (el.dataset.orig == null) return; if (el.hasAttribute('data-count')) syncCount(el); if (el.classList.contains('rich')) $$('[data-count]', el).forEach(syncCount); const k = keyOf(sl, el, list); if (el.innerHTML !== el.dataset.orig) store.text[k] = D.cleanHTML(el.innerHTML); el.dataset.orig = el.innerHTML; }); });
    persist();
  }
  function toggleEdit() {
    if (SOLO_VER && !D.editing()) return;
    const on = !D.editing(); if (!on && D.moving && D.moving()) toggleMove();
    if (on) { slides.forEach(s => showAll(s)); }
    body.classList.toggle('editing', on); $('[data-k=edit]', ui).classList.toggle('on', on);
    slides.forEach(sl => editablesIn(sl).forEach(el => { if (on) { el.dataset.orig = el.innerHTML; el.setAttribute('data-editable', ''); el.contentEditable = 'true'; } else { el.removeAttribute('data-editable'); el.contentEditable = 'false'; } }));
    if (!on) { commitEdits(); toast('Cambios guardados en este equipo. Para llevarlos a otra PC: «💾 Guardar cambios»'); }
    D.fire(slides[D.i], on ? 'edit' : 'enter');
    if (!on) { resetSlide(slides[D.i]); enterSlide(slides[D.i], .1); }
    fit(); if (on) strip.refrescar(true);
  }
  document.addEventListener('paste', e => {
    if (e.defaultPrevented || !e.target.isContentEditable) return;
    const cd = e.clipboardData || window.clipboardData; if (!cd) return;
    const t = cd.getData('text/plain') || cd.getData('text') || '', h = cd.getData('text/html') || '';
    if (t.startsWith('DIAPO-CLIP:')) { e.preventDefault(); return; }
    e.preventDefault();
    if (!e.target.hasAttribute('data-count') && /data-diapo-rich="1"/.test(h) && D.pasteRich) { D.pasteRich(h, t); return; }
    document.execCommand('insertText', false, t);
  });
  document.addEventListener('blur', e => { if (e.target.isContentEditable) { const sl = e.target.closest('.slide'); if (sl) { if (e.target.hasAttribute('data-count')) syncCount(e.target); commitEdits(sl); D.fire(sl, 'edited'); } } }, true);

  /* ---------- casillas de imagen (pegar / soltar / elegir) ---------- */
  function compress(file, cb) {
    const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const max = 1600, sc = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); let u = c.toDataURL('image/webp', .8); /* WebP: ~30 % menos peso en la nube que JPEG */ if (!/^data:image\/webp/.test(u)) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', .8); } cb(u); }; img.src = r.result; }; r.readAsDataURL(file);
  }
  function setSlot(slot, src) { const im = $('img', slot); delete slot.dataset.ref;
    if (src && src.startsWith('dbimg:')) { slot.dataset.ref = src; slot.classList.add('has'); if (D.resolveImg) D.resolveImg(src).then(u => { if (u && slot.dataset.ref === src) im.src = u; }); return; } // imagen guardada en la nube
    if (src) { im.src = src; slot.classList.add('has'); } else { im.removeAttribute('src'); slot.classList.remove('has'); } }
  function initSlots() {
    $$('.slot').forEach(initSlot);
    // Ctrl+V con una imagen copiada: va a la casilla bajo el mouse, si no a una casilla vacía; si no hay, queda como imagen libre que se puede mover
    // Ctrl+V con una imagen copiada: si el mouse está sobre una casilla VACÍA (no un fondo) la llena; si no, queda como imagen libre chica, seleccionada para moverla y cambiarle el tamaño
    let overSlot = null; D.ptr = null;
    document.addEventListener('pointerover', e => { overSlot = e.target.closest && e.target.closest('.slot'); });
    document.addEventListener('pointermove', e => { D.ptr = { clientX: e.clientX, clientY: e.clientY }; }, { passive: true });
    const isBg = x => !!x.closest('.cover-bg');
    document.addEventListener('paste', e => { if (!D.editing() || (e.target.closest && e.target.closest('.lp'))) return; const cd = e.clipboardData || {}, txt = (cd.getData && cd.getData('text/plain')) || '', htm = (cd.getData && cd.getData('text/html')) || ''; if (txt.startsWith('DIAPO-CLIP:') || /data-diapo-clip=/.test(htm) || txt.trim().includes('\t')) return; const it = [...(cd.items || [])].find(i => i.type.startsWith('image/')); if (!it) return; e.preventDefault(); e.stopPropagation(); const sl = slides[D.i], f = it.getAsFile() || [...(cd.files || [])].find(x => x.type.startsWith('image/')); if (!f) return;
      const slot = null; // la foto pegada siempre queda libre (se mueve, se agranda y se recorta donde uno quiera); las casillas se llenan con clic o arrastrando el archivo encima
      if (slot) slot._put(f); else if (D.addImage) { const r = sl.getBoundingClientRect(), p = D.ptr; D.addImage(f, p && p.clientX > r.left && p.clientX < r.right && p.clientY > r.top && p.clientY < r.bottom ? p : null); } }, true);
    // soltar una imagen fuera de las casillas: imagen libre
    document.addEventListener('dragover', e => { if (D.editing() && [...(e.dataTransfer || {}).types || []].includes('Files')) e.preventDefault(); });
    document.addEventListener('drop', e => { if (!D.editing() || e.defaultPrevented) return; const f = [...(e.dataTransfer.files || [])].find(x => x.type.startsWith('image/')); if (!f) return; e.preventDefault(); D.addImage && D.addImage(f, e); });
  }
  function initSlot(slot) {
    if (slot._put) return; {
      const key = slot.dataset.slot; if (!$('img', slot)) slot.insertAdjacentHTML('afterbegin', '<img alt="">');
      const bgS = !!slot.closest('.cover-bg'), inFree = !!slot.closest('.free');
      if (!$('.slot-ui', slot)) slot.insertAdjacentHTML('beforeend', bgS
        ? '<div class="slot-ui bg-ui" data-noedit contenteditable="false"><div class="slot-btns"><button data-s="pick">🖼 Cambiar fondo</button><button data-s="orig">↺ Fondo original</button></div></div>'
        : `<div class="slot-ui"><b>${slot.dataset.ph || 'Pegue aquí una imagen'}</b><span>Modo edición: clic para elegir archivo, arrastre la imagen o péguela con Ctrl+V</span><div class="slot-btns"><button data-s="pick">Elegir imagen</button><button data-s="clear">Quitar imagen</button>${inFree ? '' : '<button data-s="free" class="sb-free" title="La foto sale de la casilla y queda libre: se mueve a cualquier lugar o lámina, se agranda, se recorta y se gira">⇱ Soltar foto</button><button data-s="hide">✕ Ocultar casilla</button>'}</div><button class="slot-show" data-s="show">↺ Mostrar casilla</button></div>`);
      const hk = 'slot:' + key, paintOff = () => slot.classList.toggle('slot-off', !!store.hidden[hk]); paintOff();
      const def = slot.dataset.src || '';
      setSlot(slot, store.images[key] !== undefined ? store.images[key] : def);
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true; slot.appendChild(inp);
      const put = f => { if (!f || !/^image\//.test(f.type)) return; compress(f, url => { store.images[key] = url; persist(); setSlot(slot, url); toast('Imagen colocada'); }); };
      inp.onchange = () => { put(inp.files[0]); inp.value = ''; };
      slot.addEventListener('click', e => { if (!D.editing()) return; const b = e.target.closest('[data-s]');
        if (bgS && !b) return; // el fondo no se toca por un clic: solo con «Cambiar fondo»
        e.stopPropagation(); const a = b && b.dataset.s;
        if (a === 'clear') { store.images[key] = ''; persist(); setSlot(slot, ''); return; }
        if (a === 'free') { if (D.slotToFree) D.slotToFree(slot, key); return; }
        if (a === 'orig') { delete store.images[key]; persist(); setSlot(slot, def); toast('Fondo original'); return; }
        if (a === 'hide') { store.hidden[hk] = 1; persist(); paintOff(); toast('Casilla oculta (no sale al presentar) · «Mostrar casilla» la devuelve'); return; }
        if (a === 'show') { delete store.hidden[hk]; persist(); paintOff(); return; }
        if (slot.classList.contains('slot-off')) return; inp.click(); });
      slot.addEventListener('dragover', e => { if (D.editing()) { e.preventDefault(); slot.classList.add('drag'); } });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag'));
      slot.addEventListener('drop', e => { if (!D.editing() || slot.closest('.cover-bg')) return; e.preventDefault(); slot.classList.remove('drag'); put(e.dataTransfer.files[0]); });
      slot._put = put;
    }
  }
  D.initSlot = initSlot;

  /* ---------- espacio para video (.vslot): archivo del equipo (queda guardado en este equipo, funciona sin internet)
     o enlace de YouTube / Google Drive / mp4 (se guarda con la presentación y se ve en cualquier equipo) ---------- */
  const VDB = () => new Promise((ok, ko) => { const r = indexedDB.open('diapo-videos', 1); r.onupgradeneeded = () => r.result.createObjectStore('v'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const vGet = async k => { const db = await VDB(); return new Promise(ok => { const q = db.transaction('v').objectStore('v').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); };
  const vPut = async (k, v) => { const db = await VDB(); return new Promise(ok => { const t = db.transaction('v', 'readwrite'); v == null ? t.objectStore('v').delete(k) : t.objectStore('v').put(v, k); t.oncomplete = () => ok(); t.onerror = () => ok(); }); };
  const embed = u => { const y = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/); if (y) return { t: 'if', src: `https://www.youtube.com/embed/${y[1]}?rel=0` };
    const g = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/); if (g) return { t: 'if', src: `https://drive.google.com/file/d/${g[1]}/preview` }; if (/1drv\.ms|onedrive\.live\.com|sharepoint\.com/.test(u)) return { t: 'if', src: u.replace('/redir?', '/embed?') }; return { t: 'vid', src: u }; };
  function initVSlot(box) {
    const k = box.dataset.vslot, key = (document.body.dataset.deck || '') + ':' + (new URLSearchParams(location.search).get('d') || '') + ':' + k;
    const ui = `<div class="vs-ui" data-noedit contenteditable="false"><b>🎬 Video</b><span>Video del equipo (se guarda solo en esta PC, funciona sin internet) o enlace de YouTube / Google Drive / OneDrive (se ve en todas las PC)</span><div><button data-v="file">📁 Video del equipo</button><button data-v="link">🔗 Pegar enlace</button></div></div>`;
    const MAXMB = 500, setMeta = v => { const m = store.meta.videos = Object.assign({}, store.meta.videos || {}); if (v == null) delete m[k]; else m[k] = v; persist(); };
    const msg = t => { let el = box.querySelector('.vs-msg'); if (!t) { el && el.remove(); return; } if (!el) { el = document.createElement('div'); el.className = 'vs-msg'; el.setAttribute('data-noedit', ''); box.appendChild(el); } el.textContent = t; };
    let busyV = false;
    // video subido en partes (la nube gratuita acepta hasta 50 MB por archivo): se baja una vez, se arma y queda guardado en el equipo
    const fetchParts = async info => { if (busyV) return; busyV = true; try { const bl = []; let got = 0;
        for (let i = 0; i < info.parts.length; i++) { const r = await fetch(info.parts[i]); if (!r.ok) throw new Error('parte ' + i); const reader = r.body.getReader(), ch = [];
          for (;;) { const { done, value } = await reader.read(); if (done) break; ch.push(value); got += value.length; msg(`⏬ Descargando video… ${Math.min(99, Math.round(got / info.size * 100))} %`); }
          bl.push(new Blob(ch)); }
        const blob = new Blob(bl, { type: info.type || 'video/mp4' }); await vPut(key, blob); msg(''); draw(); }
      catch (e) { console.warn(e); msg('No se pudo descargar el video (revise la conexión)'); } finally { busyV = false; } };
    const draw = async () => { box.querySelectorAll('video,iframe,.vs-ui,.vs-x,.vs-msg').forEach(x => x.remove()); box.classList.remove('has'); let url = null;
      const link = (store.meta.videos || {})[k], local = await vGet(key).catch(() => null);
      if (local) { url = URL.createObjectURL(local); const v = document.createElement('video'); v.src = url; v.controls = true; v.preload = 'auto'; box.appendChild(v); box.classList.add('has');
        /* los videos NO se suben a la nube (cuidamos el plan gratis): queda en este equipo; para otras PC se pega un enlace */ }
      else if (link && typeof link === 'object' && link.parts) { box.classList.add('has'); fetchParts(link); }
      else if (link) { const e = embed(link); if (e.t === 'vid' && /supabase\.co\/storage/.test(link)) fetch(link).then(r => r.ok ? r.blob() : null).then(b => b && vPut(key, b)).catch(() => { }); /* copia para presentar sin internet */ const el = document.createElement(e.t === 'if' ? 'iframe' : 'video'); el.src = e.src; if (e.t === 'if') { el.allow = 'autoplay; fullscreen; encrypted-media'; el.allowFullscreen = true; } else { el.controls = true; el.preload = 'metadata'; } box.appendChild(el); box.classList.add('has'); }
      /* solo en esta PC: el video no va a la nube; para otra PC se usa «⬇ Descargar» (el video va dentro del archivo) */
      if (box.classList.contains('has')) { const ch = document.createElement('button'); ch.className = 'vs-x vs-ch'; ch.setAttribute('data-noedit', ''); ch.dataset.v = 'file'; ch.textContent = '🔄 Cambiar video'; ch.title = 'Elegir otro video de esta PC (no se sube a la nube)'; box.appendChild(ch);
        const x = document.createElement('button'); x.className = 'vs-x'; x.setAttribute('data-noedit', ''); x.textContent = '✕ Quitar video'; x.onclick = async ev => { ev.stopPropagation(); if (!confirm('¿Quitar el video?')) return; setMeta(null); await vPut(key, null); msg(''); draw(); }; box.appendChild(x); }
      else box.insertAdjacentHTML('beforeend', ui); };
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'video/*'; inp.hidden = true; document.body.appendChild(inp);
    // el video se guarda en este equipo (para presentar sin internet) y se sube a la nube (para verlo desde cualquier equipo)
    const putFile = async f => { if (f.size > MAXMB * 1048576) { toast(`El video pesa ${(f.size / 1048576).toFixed(0)} MB; el máximo es ${MAXMB} MB`, 6000); return; }
      setMeta(null); msg('Guardando el video en esta PC…'); await vPut(key, f); msg(''); await draw(); toast('🎬 Video guardado en esta PC (no se sube a la nube). Va dentro del archivo «⬇ Descargar».', 5000); if (pickCb) { const c = pickCb; pickCb = null; c(); } };
    let pickCb = null; box._pick = cb => { pickCb = cb || null; inp.click(); }; box._quitar = async () => { setMeta(null); await vPut(key, null); msg(''); await draw(); };
    inp.onchange = async () => { const f = inp.files[0]; inp.value = ''; if (f) putFile(f); };
    box.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; e.stopPropagation();
      if (b.dataset.v === 'file') inp.click();
      else if (b.dataset.v === 'link2') { const u = prompt('Pegue el enlace del video (YouTube, Google Drive u OneDrive). El video de este equipo se sigue usando aquí; las demás PC verán el enlace:'); if (!u || !/^https?:\/\//.test(u.trim())) return; setMeta(u.trim()); msg(''); draw(); }
      else { const u = prompt('Pegue el enlace del video (YouTube, Google Drive o un .mp4):'); if (!u || !/^https?:\/\//.test(u.trim())) return; const m = store.meta.videos = Object.assign({}, store.meta.videos || {}); m[k] = u.trim(); persist(); draw(); } });
    box.addEventListener('dragover', e => { if (D.editing()) e.preventDefault(); });
    box.addEventListener('drop', e => { const f = [...(e.dataTransfer.files || [])].find(x => x.type.startsWith('video/')); if (!f) return; e.preventDefault(); putFile(f); });
    draw();
  }
  $$('.vslot').forEach(initVSlot);

  /* ---------- exportar / importar cambios ---------- */
  function exportEdits() {
    if (D.editing()) commitEdits();
    const all = Object.assign({}, window.DECK_EDITS || {}); all[deckId] = store;
    const txt = '/* Cambios de las presentaciones. Generado ' + new Date().toLocaleString('es-PE') + ' */\nwindow.DECK_EDITS = ' + JSON.stringify(all) + ';\n';
    const fname = (body.dataset.editsFile || (deckId + '-cambios.js'));
    const a = document.createElement('a'); a.download = fname; a.href = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' })); document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 200);
    toast(`Se descargó «${fname}». Cópielo en la carpeta «data» de la presentación (reemplazando el anterior) y pase la carpeta por USB.`, 7000);
  }
  fileIn.onchange = () => { const f = fileIn.files[0]; if (!f) return; f.text().then(t => { try { const j = t.trim().startsWith('{') ? JSON.parse(t) : JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); const d = j[deckId] || j; localStorage.setItem(LSK, JSON.stringify(merge(d, null))); location.reload(); } catch (e) { toast('Archivo no válido'); } }); fileIn.value = ''; };
  D.reset = () => { localStorage.removeItem(LSK); location.reload(); };

  /* ---------- PDF ---------- */
  function printDeck(noReload) {
    if (D.editing()) toggleEdit();
    body.classList.add('printing');
    slides.forEach(s => showAll(s));
    setTimeout(() => {
      slides.forEach(s => D.fire(s, 'print'));
      // videos: en el PDF va una imagen del video con un enlace para verlo (un PDF no reproduce videos)
      $$('.vslot').forEach(box => { box.querySelectorAll('.vs-print').forEach(x => x.remove()); const v = $('video', box), f = $('iframe', box), link = (store.meta.videos || {})[box.dataset.vslot];
        const href = typeof link === 'string' ? link : location.href, pr = document.createElement('a'); pr.className = 'vs-print'; pr.href = href; pr.target = '_blank';
        let img = '';
        if (v && v.videoWidth) { try { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); img = c.toDataURL('image/jpeg', .85); } catch (e) { } }
        const y = typeof link === 'string' && link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/); if (!img && y) img = `https://i.ytimg.com/vi/${y[1]}/hqdefault.jpg`;
        pr.innerHTML = `${img ? `<img src="${img}" alt="">` : ''}<span class="vs-play">▶</span><span class="vs-cap">${v || f || link ? 'Video · clic aquí para verlo' : 'Espacio para video'}</span>`;
        box.appendChild(pr); });
      $$('.miner').forEach(m => { if (m._miner && m._miner.snap) { const fb = $('.fallback', m); try { fb.style.backgroundImage = `url(${m._miner.snap()})`; fb.style.backgroundSize = '100% 100%'; } catch (e) { } } });
      setTimeout(() => { if (noReload === true) return; window.print(); setTimeout(() => location.reload(), 400); }, 600);
    }, 250);
  }
  D.print = printDeck;
  // descargas de respaldo (paquete sin internet y PowerPoint): el módulo se carga solo cuando se usa
  const BASE = (document.currentScript && document.currentScript.src || '').replace(/assets\/js\/deck\.js.*$/, '') || '';
  D.root = BASE; D.vBlob = k => vGet((body.dataset.deck || '') + ':' + (new URLSearchParams(location.search).get('d') || '') + ':' + k).catch(() => null);
  D.loadScript = src => new Promise((ok, ko) => { if (document.querySelector(`script[data-lz="${src}"]`)) return ok(); const sc = document.createElement('script'); sc.src = BASE + src; sc.dataset.lz = src; sc.onload = ok; sc.onerror = () => ko(new Error('No se pudo cargar ' + src)); document.head.appendChild(sc); });
  const openDownloads = () => D.loadScript('assets/js/export.js?v=4').then(() => D.exportMenu()).catch(e => toast('No se pudo abrir las descargas: ' + e.message, 5000));

  /* ---------- arranque ---------- */
  /* ---------- comentarios oscuros (.insight): ocultar / mostrar en modo edición ---------- */
  function initBoxes() {
    slides.forEach(sl => $$('.insight', sl).forEach((bx, i) => {
      const k = 'box:' + sl.id + ':' + i, b = document.createElement('button');
      b.className = 'box-tg'; b.setAttribute('contenteditable', 'false'); b.setAttribute('data-noedit', '');
      const paint = () => { const off = !!store.hidden[k]; bx.classList.toggle('box-off', off); b.textContent = off ? '👁 Mostrar comentario' : '🚫 Ocultar comentario'; };
      b.onclick = e => { e.stopPropagation(); e.preventDefault(); store.hidden[k] = !store.hidden[k]; persist(); paint(); toast(store.hidden[k] ? 'Comentario oculto (no sale al presentar)' : 'Comentario visible'); };
      bx.appendChild(b); paint();
    }));
    // cuadros opcionales de la plantilla (data-opc): se pueden quitar y volver a poner
    slides.forEach(sl => $$('[data-opc]', sl).forEach(bx => {
      const k = 'opc:' + sl.id + ':' + bx.dataset.opc, b = document.createElement('button');
      b.className = 'box-tg'; b.setAttribute('contenteditable', 'false'); b.setAttribute('data-noedit', '');
      const paint = () => { const off = !!store.hidden[k]; bx.classList.toggle('box-off', off); b.textContent = off ? '↺ Mostrar cuadro' : '✕ Quitar cuadro'; };
      b.onclick = e => { e.stopPropagation(); e.preventDefault(); store.hidden[k] = !store.hidden[k]; persist(); paint(); toast(store.hidden[k] ? 'Cuadro quitado (no sale al presentar)' : 'Cuadro visible'); };
      bx.appendChild(b); paint();
    }));
  }
  /* ---------- mover y cambiar tamaño (como Canva) ---------- */
  const MOVE_SEL = '.free,.card,.insight,.chartbox,.slot,.sh,.gauge,.mo,.ac,.ag,.ag-hub,.photos,.lab,.hx,.slogan,.ttl,.logo,.lg,.q,.donut,.kv,.months,.units,.unit,.mark,.tags,.hht,.big,.date,.kick,h1,h2,h3,dl,ul,table,.pill,.evd>*,.ins>*,.passo>*';
  const movables = sl => $$(MOVE_SEL, sl).filter(el => (!el.closest('.chartbox') || el.classList.contains('chartbox')) && !el.closest('.free-layer'));
  // bloques extra que también se pueden mover (textos, tablas, títulos); llevan su propia numeración para no mover las posiciones ya guardadas
  const MOVE_X = '.rich,.ev-art,.dh-tbl,.dm-tbl,.dm-next,.dm-ttl,.de-sub,.bubble-dl,.dl-tag,[data-movex]';
  const movX = sl => $$(MOVE_X, sl).filter(el => !el.matches(MOVE_SEL) && !el.closest('.free-layer') && !el.closest('.chartbox'));
  // marcos de foto de la plantilla (p. ej. el círculo de la dinámica): se mueve el marco completo, no la foto dentro del marco
  const wrapOf = slot => { const p = slot.parentElement, sl = slot.closest('.slide'); return p && p !== sl && !p.matches(MOVE_SEL + ',' + MOVE_X) && !p.closest('.free,.free-layer,.cover-bg') && p.querySelectorAll('.slot').length === 1 && getComputedStyle(p).position === 'absolute' ? p : null; };
  const movY = sl => [...new Set($$('.slot', sl).map(wrapOf).filter(Boolean))];
  /* cualquier otra pieza de la lámina (íconos, figuras, círculos, flechas, logos, textos sueltos, portada): se ubica por su camino dentro de la lámina */
  const UI_SKIP = '[data-noedit],.sel-box,.free-layer,.box-tg,.vacia-hint,.vs-ui,.vs-x,.vs-msg';
  const kids = e => [...e.children].filter(c => !c.matches(UI_SKIP));
  const pathOf = (el, sl) => { const p = []; for (let e = el; e && e !== sl; e = e.parentElement) { if (!e.parentElement) return null; p.unshift(kids(e.parentElement).indexOf(e)); } return p.join('.'); };
  const byPath = (sl, pk) => { let e = sl; for (const n of String(pk).split('.')) { e = e && kids(e)[+n]; if (!e) return null; } return e === sl ? null : e; };
  const mkey = (sl, el) => { if (el.dataset.fid) return 'free:' + el.dataset.fid; const i = movables(sl).indexOf(el); if (i >= 0) return sl.id + ':' + i; const j = movX(sl).indexOf(el); if (j >= 0) return sl.id + ':x' + j; const y = movY(sl).indexOf(el); return y >= 0 ? sl.id + ':y' + y : sl.id + ':p' + pathOf(el, sl); };
  const genEach = (sl, obj, fn) => { const pre = sl.id + ':p', pre2 = 'el:' + pre; Object.keys(obj).forEach(k => { const pk = k.startsWith(pre) ? k.slice(pre.length) : k.startsWith(pre2) ? k.slice(pre2.length) : null; if (pk == null || !/^[\d.]+$/.test(pk)) return; const el = byPath(sl, pk); if (el) fn(el, obj[k]); }); };
  function applyLayout(el, L) {
    const x = (L && L.x) || 0, y = (L && L.y) || 0;
    if (window.gsap && el.matches(ANIM_SEL)) { el._lay = { x, y }; el.style.translate = ''; gsap.set(el, { x, y }); }
    else el.style.translate = x || y ? `${x}px ${y}px` : ''; el.style.width = L && L.w ? L.w + 'px' : ''; { const txt = !el.matches('img,.slot,.chartbox,.free,.photos') && !el.querySelector('img,canvas,video,iframe,.slot,svg'); /* textos: el alto es mínimo y el texto se acomoda solo (no se corta) */ el.style.height = L && L.h && !txt ? L.h + 'px' : ''; el.style.minHeight = L && L.h && txt ? L.h + 'px' : ''; } if (L && (L.w || L.h)) el.style.maxWidth = 'none'; el.style.zIndex = L && L.z ? L.z : ''; if (L && L.z && getComputedStyle(el).position === 'static') el.style.position = 'relative'; lookOf(el, L); }
  /* color, fondo, tamaño de letra y giro de cualquier pieza (se guardan con su posición); si se quitan vuelve lo de la plantilla */
  const ovr = (el, prop, val, unit) => { const tag = 'ov' + prop.replace(/-/g, ''); if (val != null && val !== '') { if (!(tag in el.dataset)) el.dataset[tag] = el.style.getPropertyValue(prop) || ''; el.style.setProperty(prop, val + (unit || '')); }
    else if (tag in el.dataset) { const o = el.dataset[tag]; o ? el.style.setProperty(prop, o) : el.style.removeProperty(prop); delete el.dataset[tag]; } };
  function lookOf(el, L) { L = L || {}; ovr(el, 'color', L.c); ovr(el, '--lc', L.c); el.toggleAttribute('data-lc', !!L.c); ovr(el, 'background', L.bg); ovr(el, 'font-size', L.fs, 'px'); ovr(el, 'rotate', L.r, 'deg'); ovr(el, 'scale', L.sc); ovr(el, 'opacity', L.op);
    const inl = (L.x || L.y || L.w || L.h || L.r || L.sc) && getComputedStyle(el).display === 'inline'; ovr(el, 'display', inl ? 'inline-block' : null); }
  function loadLayout() { try { aplicarOcultos(); } catch (e) { } slides.forEach(sl => { movables(sl).forEach((el, i) => { const L = store.layout[sl.id + ':' + i]; if (L) applyLayout(el, L); }); movX(sl).forEach((el, i) => { const L = store.layout[sl.id + ':x' + i]; if (L) applyLayout(el, L); }); movY(sl).forEach((el, i) => { const L = store.layout[sl.id + ':y' + i]; if (L) applyLayout(el, L); }); genEach(sl, store.layout, (el, L) => applyLayout(el, L)); }); }
  D.relayout = sl => { genEach(sl, store.layout, (el, L) => applyLayout(el, L)); genEach(sl, store.hidden, (el, v) => el.classList.toggle('el-off', !!v)); };
  let selEl = null, editSel = false; const selBox = document.createElement('div'); selBox.className = 'sel-box'; selBox.innerHTML = '<i class="mve t" title="Arrastre el borde para mover"></i><i class="mve b" title="Arrastre el borde para mover"></i><i class="mve l" title="Arrastre el borde para mover"></i><i class="mve r" title="Arrastre el borde para mover"></i><i class="mvh" title="Arrastre para mover el cuadro">✥</i><i class="rz" title="Arrastre para cambiar el tamaño"></i><div class="sel-bar"><button data-mv="up" title="Traer al frente">⬆ Frente</button><button data-mv="reset" title="Volver a la posición y tamaño originales">↺ Original</button><button data-mv="hide" title="Ocultar este elemento de la plantilla (no sale al presentar; se puede volver a mostrar)">👁 Ocultar</button><button data-mv="del" class="mv-del" title="Eliminar este elemento">🗑 Eliminar</button><span class="mv-look"><label title="Color de la letra, ícono o figura">🎨<input type="color" data-mvc="c"></label><label title="Color de fondo">▧<input type="color" data-mvc="bg"></label><button data-mv="fs-" title="Letra o ícono más chico">A−</button><button data-mv="fs+" title="Letra o ícono más grande">A+</button><button data-mv="rot" title="Girar 15° (Mayús: al revés)">⟳</button><button data-mv="in" title="Elegir la pieza de adentro (ícono, figura, número…)">⤓ Pieza</button><button data-mv="out" title="Elegir el cuadro que lo contiene">⤒ Cuadro</button></span></div>';
  D.moving = () => body.classList.contains('moving');
  const paintHideBtn = () => { const hb = selBox.querySelector('[data-mv=hide]'); if (!hb || !selEl || selEl.dataset.fid) return; const sl = selEl.closest('.slide'); hb.textContent = store.hidden['el:' + mkey(sl, selEl)] ? '👁 Mostrar' : '🚫 Ocultar'; };
  function aplicarOcultos() { slides.forEach(sl => { const m = movables(sl), x = movX(sl); m.forEach((el, i) => el.classList.toggle('el-off', !!store.hidden['el:' + sl.id + ':' + i])); x.forEach((el, i) => el.classList.toggle('el-off', !!store.hidden['el:' + sl.id + ':x' + i])); movY(sl).forEach((el, i) => el.classList.toggle('el-off', !!store.hidden['el:' + sl.id + ':y' + i])); genEach(sl, store.hidden, (el, v) => el.classList.toggle('el-off', !!v)); }); }
  D.aplicarOcultos = aplicarOcultos;
  const hex = c => { const k = rgbOf(c); return k ? '#' + [k.r, k.g, k.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : '#000000'; };
  const paintLook = () => { if (!selEl) return; const cs = getComputedStyle(selEl), ci = selBox.querySelector('[data-mvc=c]'), bi = selBox.querySelector('[data-mvc=bg]'); if (ci && document.activeElement !== ci) ci.value = hex(cs.color); if (bi && document.activeElement !== bi) bi.value = hex(cs.backgroundColor); };
  function drawSel() { paintHideBtn(); paintLook(); selBox.classList.toggle('is-txt', !!(selEl && editSel && !D.moving() && !selEl.dataset.fid)); if (!selEl || !(D.moving() || (editSel && D.editing()))) { selBox.remove(); return; } selBox.classList.toggle('is-free', !!selEl.dataset.fid); const sl = selEl.closest('.slide'); if (selBox.parentNode !== sl) sl.appendChild(selBox); const a = sl.getBoundingClientRect(), r = selEl.getBoundingClientRect(), k = D.scale;
    Object.assign(selBox.style, { left: (r.left - a.left) / k + 'px', top: (r.top - a.top) / k + 'px', width: r.width / k + 'px', height: r.height / k + 'px' }); selBox.classList.toggle('bar-bajo', (r.top - a.top) / k < 90); }
  const lay = el => { const sl = el.closest('.slide'), k = mkey(sl, el); return [k, store.layout[k] || (store.layout[k] = {})]; };
  selBox.addEventListener('input', e => { const i = e.target.closest('[data-mvc]'); if (!i || !selEl) return; const [, L] = lay(selEl); L[i.dataset.mvc] = i.value; applyLayout(selEl, L); persist(); });
  selBox.addEventListener('pointerdown', e => { if (e.target.closest('.sel-bar')) e.stopPropagation(); });
  function toggleMove() {
    if (SOLO_VER && !D.moving()) return;
    const on = !D.moving(); if (on && !D.editing()) toggleEdit();
    body.classList.toggle('moving', on); $('[data-k=move]', ui).classList.toggle('on', on);
    slides.forEach(sl => editablesIn(sl).forEach(el => el.contentEditable = on ? 'false' : 'true'));
    badge.innerHTML = on ? 'MODO MOVER · arrastre un elemento para moverlo · esquina dorada = tamaño · flechas para ajustar · Alt+clic elige el bloque mayor · M para terminar' : 'MODO EDICIÓN · clic en un texto o cifra para cambiarlo · «✎ Datos» en los gráficos · E para salir';
    if (!on) { selEl = null; drawSel(); persist(); toast('Posiciones guardadas'); }
  }
  const ev0Shift = e => !!e.shiftKey;
  // En modo edición las imágenes de la plantilla (fotos, logos) se arrastran desde cualquier punto; un clic solo las selecciona
  const IMG_SEL = '.slot,.mark,.logo,img.lg';
  const imgTarget = e => { if (!D.editing() || D.moving() || e.button || SOLO_VER) return null; if (e.target.closest('[data-s],.sel-bar,.free,.free-layer,.cover-bg,.bg-ui,input,button')) return null;
    let el = e.target.closest(IMG_SEL); if (!el || !slides[D.i].contains(el)) return null; if (el.matches('.slot')) { if (el.classList.contains('slot-off')) return null; el = wrapOf(el) || el; } return el; };
  let tapImg = null;
  // en modo edición, cualquier bloque de la plantilla (títulos, textos, tablas, cuadros, etiquetas) se selecciona con un clic: se mueve con ✥ o el borde y cambia de tamaño con la esquina
  const blockTarget = e => { if (!D.editing() || D.moving() || SOLO_VER || e.button) return null; const t = e.target, sl = slides[D.i];
    if (!sl || !sl.contains(t) || t.closest('.sel-box,.free,.free-layer,.cover-bg,.lv,button,input,select,textarea,.tbl-tool,.slot-ui,.box-tg,.data-btn,.slot-btns,.vs-ui')) return null;
    const ok = new Set([...movables(sl), ...movX(sl)]); let best = null;
    for (let el = t; el && el !== sl; el = el.parentElement) if (ok.has(el) && !el.matches('.slot,.photos,.cover-bg')) best = el;
    if (e.altKey) { const g = genTarget(t, sl); if (g && g !== best) return g; if (best) { for (let el = t; el && el !== sl; el = el.parentElement) if (ok.has(el) && el !== best) return el; } }
    return best || genTarget(t, sl); };
  // pieza suelta bajo el mouse: el dibujo completo (svg), la imagen o el elemento; nunca la lámina entera ni los fondos
  const ownText = e => [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim());
  const pinta = e => { if (e instanceof SVGElement || e.matches('img,canvas,video') || ownText(e)) return true; const cs = getComputedStyle(e), bg = rgbOf(cs.backgroundColor);
    return (bg && bg.a > .05) || (cs.backgroundImage && cs.backgroundImage !== 'none') || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0 || cs.boxShadow !== 'none'; };
  function genTarget(t, sl) { if (!t || t === sl || !sl.contains(t)) return null;
    // si lo de arriba es solo un contenedor transparente, se elige lo que se ve debajo del mouse (el círculo, el ícono, la figura)
    if (!pinta(t) && lastPt) { const u = document.elementsFromPoint(lastPt[0], lastPt[1]).find(x => x !== sl && sl.contains(x) && !x.closest(UI_SKIP) && pinta(x)); if (u) t = u; }
    let el = t; const sv = t.closest('svg');
    if (sv && sl.contains(sv)) { el = sv; let up; while ((up = el.parentElement && el.parentElement.closest('svg')) && sl.contains(up)) el = up; }
    if (el.closest(UI_SKIP + ',.cover-bg,.lv,button,input,select,textarea')) return null;
    const r = el.getBoundingClientRect(), a = sl.getBoundingClientRect(); if (!r.width || !r.height || r.width * r.height > a.width * a.height * .8) return null; return el; }
  let lastPt = null; stage.addEventListener('pointerdown', e => { if (!e.target.closest('.sel-box')) lastPt = [e.clientX, e.clientY]; }, true);
  stage.addEventListener('pointerdown', e => {
    const imgEl = !D.moving() && (imgTarget(e) || (editSel && e.target.closest('.sel-box .rz,.sel-box .mvh,.sel-box .mve') ? selEl : null));
    if (!D.moving() && !imgEl) { if (e.target.closest('.sel-bar')) return; const blk = blockTarget(e);
      if (blk) { if (blk !== selEl || !editSel) { selEl = blk; editSel = true; drawSel(); } return; } // como Canva: clic en cualquier texto, título, tabla o cuadro → marco para moverlo y cambiar su tamaño
      if (editSel && !(selEl && selEl.contains(e.target))) { editSel = false; selEl = null; drawSel(); } return; }
    if (e.target.closest('.sel-bar')) return; e.preventDefault(); e.stopPropagation();
    const sl = slides[D.i]; const rz = e.target.closest('.rz');
    if (imgEl && !rz) { const sh = imgEl.querySelector && imgEl.matches('.slot') ? imgEl : imgEl.querySelector('.slot'); tapImg = { el: imgEl, slot: sh || imgEl.closest('.slot'), moved: false }; selEl = imgEl; editSel = true; drawSel(); }
    if (!rz && !imgEl) { let el = e.target.closest(MOVE_SEL + ',' + MOVE_X); if (el && el.matches('.slot')) el = wrapOf(el) || el; if (el && !el.matches(MOVE_SEL) && el.closest('.chartbox')) el = el.closest(MOVE_SEL); if (el && el.closest('.chartbox') && !el.classList.contains('chartbox')) el = el.closest('.chartbox'); { const rc = el && !el.matches('.rich') && el.closest('.rich'); if (rc && !e.altKey && !rc.closest('.free,.free-layer')) el = rc; } if (e.altKey && el) el = el.parentElement.closest(MOVE_SEL) || el; const fr = e.target.closest('.free'); if (fr) el = fr;
      if (!el || !sl.contains(el)) { selEl = null; drawSel(); return; } selEl = el; drawSel(); }
    if (!selEl) return; const [k, L] = lay(selEl), x0 = e.clientX, y0 = e.clientY, sx = L.x || 0, sy = L.y || 0, w0 = selEl.offsetWidth, h0 = selEl.offsetHeight, sc = D.scale;
    const ratio = !!(rz && !ev0Shift(e) && (selEl.classList.contains('fimg') || selEl.matches('img,.slot,svg') || (selEl.querySelector('.slot,img') && !selEl.querySelector('canvas,[data-tbl],.ftx'))));
    const mv = ev => { const dx = (ev.clientX - x0) / sc, dy = (ev.clientY - y0) / sc; if (rz && ratio) { const q = Math.max((w0 + dx) / w0, (h0 + dy) / h0, 40 / w0); L.w = Math.round(w0 * q); L.h = Math.round(h0 * q); } else if (rz) { L.w = Math.max(40, Math.round(w0 + dx)); L.h = Math.max(30, Math.round(h0 + dy)); } else { if (tapImg && !tapImg.moved && Math.abs(dx) + Math.abs(dy) < 4) return; if (tapImg) tapImg.moved = true; L.x = Math.round(sx + dx); L.y = Math.round(sy + dy); } applyLayout(selEl, L); drawSel(); };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); persist(); const s2 = selEl && selEl.closest('.slide'); if (rz && s2) D.fire(s2, 'edited'); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  }, true);
  stage.addEventListener('click', e => { if (D.moving() && !e.target.closest('.sel-bar')) { e.preventDefault(); e.stopPropagation(); return; }
    // tras arrastrar, o con la foto ya puesta, el clic no abre el selector de archivos (para cambiarla: botón «Elegir imagen»)
    if (tapImg && !e.target.closest('[data-s],.sel-bar')) { const t = tapImg; tapImg = null; if (t.moved || !t.slot || t.slot.classList.contains('has') || !t.slot.matches('.slot')) { e.preventDefault(); e.stopPropagation(); if (!t.moved && t.slot && t.slot.classList.contains('has') && !D._tipImg) { D._tipImg = 1; toast('Imagen seleccionada · arrástrela para moverla · esquina dorada = tamaño · para cambiarla use «Elegir imagen»', 4200); } } } }, true);
  selBox.addEventListener('click', e => { const b = e.target.closest('[data-mv]'); if (!b || !selEl) return; e.stopPropagation(); const [k, L] = lay(selEl);
    if (b.dataset.mv === 'hide') { const hk = 'el:' + k; if (store.hidden[hk]) delete store.hidden[hk]; else store.hidden[hk] = 1; selEl.classList.toggle('el-off', !!store.hidden[hk]); persist(); paintHideBtn(); toast(store.hidden[hk] ? 'Elemento oculto: no sale al presentar (se ve tenue al editar) · «👁 Mostrar» lo devuelve' : 'Elemento visible otra vez', 3600); return; }
    if (b.dataset.mv === 'del') { const f = selEl.dataset.fid; if (f && D.onFreeDelete) { D.onFreeDelete(f); selEl = null; drawSel(); return; }
      store.hidden['el:' + k] = 1; selEl.classList.add('el-off'); persist(); selEl = null; editSel = false; drawSel(); toast('Elemento quitado · Ctrl+Z lo devuelve (o clic en él → «👁 Mostrar»)', 3200); return; }
    if (b.dataset.mv === 'fs-' || b.dataset.mv === 'fs+') { const up = b.dataset.mv === 'fs+';
      if (ownText(selEl) && !selEl.querySelector('svg,img,canvas')) { const cur = L.fs || parseFloat(getComputedStyle(selEl).fontSize) || 20; L.fs = Math.max(6, Math.round(cur * (up ? 1.12 : .89))); }
      else { L.sc = Math.round(Math.max(.2, Math.min(6, (L.sc || 1) * (up ? 1.12 : .89))) * 100) / 100; if (L.sc === 1) delete L.sc; }
      applyLayout(selEl, L); persist(); drawSel(); return; }
    if (b.dataset.mv === 'rot') { L.r = (((L.r || 0) + (e.shiftKey ? -15 : 15)) % 360 + 360) % 360 || 0; if (!L.r) delete L.r; applyLayout(selEl, L); persist(); drawSel(); return; }
    if (b.dataset.mv === 'in' || b.dataset.mv === 'out') { const sl = selEl.closest('.slide'); let n = null;
      if (b.dataset.mv === 'out') { n = selEl.parentElement; if (!n || n === sl || n.matches('.stage,.free-layer')) { toast('Ya es el cuadro más grande de la lámina', 2200); return; } }
      else { const pts = lastPt ? document.elementsFromPoint(lastPt[0], lastPt[1]) : []; n = pts.find(x => x !== selEl && selEl.contains(x) && !x.closest(UI_SKIP)) || [...selEl.children].find(x => !x.matches(UI_SKIP));
        if (n) n = genTarget(n, sl) || n; if (!n || n === selEl) { toast('Este elemento no tiene piezas adentro', 2200); return; } }
      selEl = n; editSel = true; drawSel(); return; }
    if (b.dataset.mv === 'reset') { delete store.layout[k]; applyLayout(selEl, null); } else { L.z = (L.z || 1) + 5; applyLayout(selEl, L); } persist(); drawSel(); D.fire(selEl.closest('.slide'), 'edited'); });
  // Supr con un elemento de la plantilla seleccionado (imagen, logo o bloque en «Mover»): se quita de la lámina (se puede devolver con «Mostrar»)
  document.addEventListener('keydown', e => { if (!(e.key === 'Delete' || e.key === 'Backspace') || !selEl || selEl.dataset.fid) return; if (!(D.moving() || (editSel && D.editing()))) return;
    const a = document.activeElement; if (a && (a.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return;
    e.preventDefault(); e.stopImmediatePropagation(); const [k] = lay(selEl); store.hidden['el:' + k] = 1; selEl.classList.add('el-off'); persist(); selEl = null; editSel = false; drawSel(); toast('Elemento quitado de la lámina · Deshacer (Ctrl+Z) lo devuelve', 3000); }, true);
  document.addEventListener('keydown', e => { if (!D.moving() || !selEl || !/^Arrow/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); const [k, L] = lay(selEl), d = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') L.x = (L.x || 0) - d; if (e.key === 'ArrowRight') L.x = (L.x || 0) + d; if (e.key === 'ArrowUp') L.y = (L.y || 0) - d; if (e.key === 'ArrowDown') L.y = (L.y || 0) + d; applyLayout(selEl, L); drawSel(); persist(); }, true);
  addEventListener('resize', drawSel);
  // cuadros de texto (observaciones, acciones…): al escribir en ellos aparece el marco con ✥ para moverlo y la esquina dorada para el tamaño
  const richOf = t => { const el = t && t.closest && t.closest('.rich'); return el && !el.closest('.free,.free-layer,.chartbox,[data-noedit]') && slides[D.i] && slides[D.i].contains(el) && movX(slides[D.i]).includes(el) ? el : null; };
  document.addEventListener('focusin', e => { if (!D.editing() || D.moving() || SOLO_VER) return; const el = richOf(e.target); if (!el) return; if (editSel && selEl && selEl !== el && selEl.contains(el)) return; selEl = el; editSel = true; drawSel(); });
  document.addEventListener('input', e => { if (editSel && selEl && richOf(e.target) === selEl) drawSel(); });
  // barra de edición a la izquierda: los paneles de formato (texto, elemento, foto, alinear) se juntan en una columna que no tapa la lámina
  const dock = document.createElement('div'); dock.className = 'ed-dock'; dock.setAttribute('data-noedit', ''); body.appendChild(dock);
  const DOCK_SEL = '.rt-bar,.fprops,.ep-align';
  const toDock = () => $$(DOCK_SEL).forEach(b => { if (b.parentElement !== dock && b.parentElement === body) dock.appendChild(b); });
  new MutationObserver(toDock).observe(body, { childList: true }); toDock();
  // la alineación actual del texto se ve marcada (izquierda, al medio, derecha o justificado)
  document.addEventListener('selectionchange', () => { if (!D.editing()) return; $$('.rt-bar [data-c^=justify]').forEach(b => { let on = false; try { on = document.queryCommandState(b.dataset.c); } catch (e) { } b.classList.toggle('on', on); }); });
  D.toggleMove = toggleMove; D.applyLayout = applyLayout; D.ANIM_SEL = ANIM_SEL; D.base = el => ({ x: bx(el), y: by(el) }); D.drawSel = drawSel; D.select = el => { selEl = el; drawSel(); }; D.selectedEl = () => (selEl && (D.moving() || (editSel && D.editing()))) ? selEl : null; D.editablesIn = editablesIn; D.commitEdits = commitEdits; D.setSlot = setSlot; D.textKey = el => { const sl = el.closest('.slide'), list = editablesIn(sl); return keyOf(sl, el, list); };

  /* ---------- seguro para proyector (HDMI) ---------- */
  // pantalla negra / blanca: B o . (control remoto) · W o ,
  const curtain = document.createElement('div'); curtain.className = 'curtain'; document.body.appendChild(curtain);
  curtain.onclick = () => curtain.className = 'curtain';
  addEventListener('keydown', e => {
    if (e.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'F5' || (e.shiftKey && e.key === 'F5')) { e.preventDefault(); toggleFs(); return; } // F5 de los controles remotos: no recargar
    if (curtain.className !== 'curtain' && !['b', 'B', '.', 'w', 'W', ','].includes(e.key)) { curtain.className = 'curtain'; e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (['b', 'B', '.'].includes(e.key)) { curtain.className = curtain.classList.contains('black') ? 'curtain' : 'curtain on black'; }
    else if (['w', 'W', ','].includes(e.key)) { curtain.className = curtain.classList.contains('white') ? 'curtain' : 'curtain on white'; }
  }, true);
  // que la pantalla no se apague ni entre el protector mientras se presenta
  let lock = null; const keepAwake = async () => { try { if ('wakeLock' in navigator && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); } catch (e) { } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
  addEventListener('pointerdown', () => { if (!lock || lock.released) keepAwake(); }, { once: false, passive: true }); addEventListener('keydown', () => { if (!lock || lock.released) keepAwake(); }, { passive: true }); keepAwake();
  // al conectar el proyector o cambiar a pantalla completa, reajustar escala y gráficos
  const refit = () => { fit(); setTimeout(() => { fit(); if (window.HC) Object.values(HC.charts).forEach(c => { try { c.resize(); } catch (e) { } }); }, 120); };
  document.addEventListener('fullscreenchange', refit); if (window.matchMedia) { try { matchMedia('(resolution: ' + devicePixelRatio + 'dppx)').addEventListener('change', refit); } catch (e) { } }
  if (screen.orientation) screen.orientation.addEventListener && screen.orientation.addEventListener('change', refit);

  /* ---------- sin letras plomas: en el proyector no se leen. Lo gris pasa a negro (lámina clara) o a blanco (fondo oscuro) ---------- */
  const rgbOf = c => { const m = String(c || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : +m[4] } : null; };
  const esGris = c => { const k = rgbOf(c); if (!k) return false; const mx = Math.max(k.r, k.g, k.b), mn = Math.min(k.r, k.g, k.b), l = (k.r + k.g + k.b) / 3;
    if (mx - mn > 34) return false; if (k.a < .85 && k.a > 0) return true; return l >= 60 && l <= 205; };
  const fondoOscuro = (el, sl) => { for (let e = el; e && e !== sl.parentElement; e = e.parentElement) { const cs = getComputedStyle(e), bg = rgbOf(cs.backgroundColor);
      let k = bg && bg.a > .4 ? bg : null; if (!k && cs.backgroundImage && cs.backgroundImage !== 'none') k = rgbOf(cs.backgroundImage);
      if (k) return (k.r * .299 + k.g * .587 + k.b * .114) < 110; if (e === sl) break; } return sl.classList.contains('dark'); };
  function sinGris(sl) { if (!sl || body.classList.contains('printing-x')) return;
    const NG = ['ng-k', 'ng-w', 'ng-fk', 'ng-fw']; $$('.ng-k,.ng-w,.ng-fk,.ng-fw', sl).forEach(e => e.classList.remove(...NG));
    const cand = []; const tw = document.createTreeWalker(sl, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const vis = new Set(); for (let n = tw.nextNode(); n; n = tw.nextNode()) { const e = n.parentElement; if (!e || vis.has(e)) continue; vis.add(e); if (e.closest('[data-noedit],.sel-box,.vs-ui,.vacia-hint,button,select,option,.tbl-tool,.slot-ui,.data-btn')) continue; cand.push(e); }
    const out = cand.map(e => { const svg = e instanceof SVGElement, cs = getComputedStyle(e), c = svg ? cs.fill : cs.color; return esGris(c) ? [e, svg] : null; }).filter(Boolean);
    out.forEach(([e, svg]) => { const dk = fondoOscuro(e, sl); e.classList.add(svg ? (dk ? 'ng-fw' : 'ng-fk') : (dk ? 'ng-w' : 'ng-k')); }); }
  D.sinGris = sinGris;
  { const css = document.createElement('style'); css.textContent = '.slide .ng-k{color:#111!important;-webkit-text-fill-color:#111!important}.slide .ng-w{color:#fff!important;-webkit-text-fill-color:#fff!important}.slide .ng-fk{fill:#111!important}.slide .ng-fw{fill:#fff!important}'; document.head.appendChild(css);
    const pend = new Set(); let tmr = 0; const run = () => { tmr = 0; pend.forEach(sinGris); pend.clear(); };
    const mo = new MutationObserver(ms => { ms.forEach(m => { if (m.type === 'attributes' && !(D.editing && D.editing())) return; if (m.type === 'characterData' && !(D.editing && D.editing()) && /^[\d.,\s%]*$/.test(m.target.nodeValue || '')) return; const t = m.target.nodeType === 1 ? m.target : m.target.parentElement; const sl = t && t.closest && t.closest('.slide'); if (sl) pend.add(sl); }); if (!tmr) tmr = setTimeout(run, 250); });
    const go = () => { slides.forEach(sinGris); mo.observe(stage, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'color'] }); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 400)); }
  loadEdits(); loadLayout(); applyHidden(); initSlots(); initBoxes();
  slides.forEach(s => resetSlide(s));
  let start = Math.min(slides.length - 1, Math.max(0, (parseInt(location.hash.slice(1)) || 1) - 1));
  if (isHidden(slides[start])) start = visibleIdx()[0] || 0;
  D.i = start; slides[start].classList.add('active'); update();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => enterSlide(slides[start], .2));
  wake();
  lastSnap = JSON.stringify(store); D.undo = undo; D.redo = redo;
  try { setProy(localStorage.getItem('deck-proyector') === '1'); } catch (e) { setProy(false); }
  // si la lámina activa quedó en negro (animación cortada al cargar o al volver a la pestaña), se vuelve a mostrar
  D.reenter = () => { const sl = slides[D.i]; if (!sl || D.editing()) return; resetSlide(sl); enterSlide(sl, .05); };
  const fixBlank = () => { const sl = slides[D.i]; if (!sl || D.editing() || document.hidden) return; const t = animTargets(sl); if (t.length && t.every(el => parseFloat(getComputedStyle(el).opacity) < .05)) showAll(sl); };
  setTimeout(fixBlank, 4500); document.addEventListener('visibilitychange', () => setTimeout(fixBlank, 1800)); addEventListener('pageshow', () => setTimeout(fixBlank, 1800));
  try { const re = JSON.parse(sessionStorage.getItem('deck-reedit') || 'null'); if (re) { sessionStorage.removeItem('deck-reedit'); setTimeout(() => { if (!D.editing()) toggleEdit(); if (re.mv && !D.moving()) toggleMove(); toast(re.msg + ' · Ctrl+Z deshace · Ctrl+Y rehace', 1800); }, 350); } } catch (e) { }
})();
