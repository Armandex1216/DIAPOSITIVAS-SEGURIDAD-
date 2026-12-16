/* ==========================================================
   Guardado en la nube (Supabase)
   - Cualquiera que abra la presentación ve la última versión guardada.
   - Edición libre: cualquier cambio se guarda en la nube para todos (sin iniciar sesión).
   - Historial: cada guardado deja la versión anterior en diapo_historial (botón ☁ → Versiones).
   - Sin internet sigue funcionando con lo guardado en el equipo.
   Configuración: data/nube.js  →  window.NUBE = { url, key }
   Tabla: public.diapo_cambios (deck_id, data, updated_at, updated_by)
   Imágenes: tabla public.diapo_imagenes
   ========================================================== */
(function () {
  'use strict';
  const D = window.DECK, cfg = window.NUBE || {};
  if (!D || !cfg.url || !cfg.key || !window.supabase) { document.documentElement.classList.remove('nube-cargando'); return; }
  const sb = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: false } }); D.sb = sb; // también lo usa «Elegir artículo» para correr los días siguientes
  const TABLE = 'diapo_cambios', BUCKET = 'diapositivas', id = D.deckId;
  const DIRTY = D.LSK + ':pendiente', STAMP = D.LSK + ':nube';
  const ui = document.querySelector('.ui'); const user = { email: 'libre' };

  /* ---------- botón de sesión ---------- */
  const btn = document.createElement('button'); btn.dataset.k = 'nube'; btn.title = 'Los cambios se guardan en la nube para todos · versiones anteriores';
  ui && ui.insertBefore(btn, ui.querySelector('[data-k=save]'));
  // nunca se recarga la página sola (ni al presentar ni al editar): si hay una versión más nueva en la nube, solo se avisa en este botón
  let nueva = false;
  const paint = st => { btn.textContent = st === 'sync' ? '☁ Guardando…' : st === 'err' ? '☁ Sin internet · guardado en el equipo' : nueva ? '☁ Guardado · ↻ ver cambios de otro equipo' : '☁ Guardado'; btn.classList.toggle('on', st !== 'err'); };
  const avisarNueva = () => { if (nueva) return; nueva = true; if (!busy) paint(); btn.title = 'Otro equipo guardó cambios. Pulse para verlos (la página se actualiza solo cuando usted lo pide).'; };
  btn.onclick = e => { e.stopPropagation(); if (nueva && !(D.editing && D.editing())) { D.guardarYa && D.guardarYa(); localStorage.removeItem(STAMP); sessionStorage.removeItem(STAMP); setTimeout(() => location.reload(), 300); return; } versions(); };

  function modal(html) { let m = document.querySelector('.modal.nube'); if (!m) { m = document.createElement('div'); m.className = 'modal nube'; document.body.appendChild(m); } m.innerHTML = `<div class="mbox" style="width:min(460px,92vw)">${html}</div>`; m.classList.add('on'); m.onclick = ev => { if (ev.target === m) m.classList.remove('on'); }; return m; }
  const fmt = t => new Date(t).toLocaleString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  async function versions() {
    const m = modal(`<h4>Guardado en la nube</h4><p>Todo lo que se edita aquí se guarda solo y lo ven todos. Si alguien borró algo por error, restaure una versión anterior.</p><div class="vers">Cargando versiones…</div><div class="macts"><button data-m="pull">Traer la última versión</button><span style="flex:1"></span><button class="ok" data-m="cancel">Listo</button></div>`);
    m.querySelector('[data-m=cancel]').onclick = () => m.classList.remove('on');
    m.querySelector('[data-m=pull]').onclick = () => { localStorage.removeItem(DIRTY); localStorage.removeItem(STAMP); sessionStorage.removeItem(STAMP); location.reload(); };
    const { data, error } = await sb.from('diapo_historial').select('id,guardado').eq('deck_id', id).order('id', { ascending: false }).limit(25);
    const box = m.querySelector('.vers');
    if (error || !data || !data.length) { box.textContent = error ? 'No se pudo cargar el historial.' : 'Aún no hay versiones anteriores.'; return; }
    box.innerHTML = data.map(v => `<div class="ver"><span>${fmt(v.guardado)}</span><button data-v="${v.id}">Restaurar</button></div>`).join('');
    box.onclick = async ev => { const b = ev.target.closest('[data-v]'); if (!b) return; b.textContent = 'Restaurando…';
      const r = await sb.from('diapo_historial').select('data').eq('id', +b.dataset.v).single();
      if (r.error) { b.textContent = 'Error'; return; }
      const now = new Date().toISOString(); const up = await sb.from(TABLE).upsert({ deck_id: id, data: r.data.data, updated_at: now, updated_by: 'restaurado' });
      if (up.error) { b.textContent = 'Error'; return; }
      localStorage.setItem(D.LSK, JSON.stringify(r.data.data)); localStorage.setItem(STAMP, now); localStorage.removeItem(DIRTY); sessionStorage.setItem(STAMP, now); location.reload(); };
  }

  /* ---------- subir: imágenes al bucket y cambios a la tabla ---------- */
  const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => (a[x] = v[x], a), {}) : v);
  // imágenes: tabla diapo_imagenes (id → data URL); en los cambios solo queda la referencia «dbimg:<id>»
  async function uploadImages() {
    const imgs = D.store.images;
    for (const k of Object.keys(imgs)) {
      const v = imgs[k]; if (v != null && typeof v !== 'string') { delete imgs[k]; continue; } // valor dañado: se descarta en vez de bloquear el guardado
      if (!v || !v.startsWith('data:')) continue;
      const iid = `${id}/${k}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      let error; for (let t = 0; t < 3; t++) { ({ error } = await sb.from('diapo_imagenes').insert({ id: iid, deck_id: id, data: v })); if (!error) break; await new Promise(z => setTimeout(z, 1500)); }
      if (error) { console.warn('imagen', k, error); throw error; }
      cache.set('dbimg:' + iid, Promise.resolve(v));
      if (imgs[k] === v) imgs[k] = 'dbimg:' + iid;
    }
  }
  // videos de hasta 500 MB: se suben en partes de 45 MB (el plan gratuito acepta hasta 50 MB por archivo)
  D.uploadVideo = async (file, slot, onProg) => { const PART = 45 * 1048576, n = Math.max(1, Math.ceil(file.size / PART)), base = `${id}/${slot}-${Date.now().toString(36)}`, parts = [];
    for (let i = 0; i < n; i++) { const path = `${base}/parte-${String(i + 1).padStart(2, '0')}.bin`, blob = file.slice(i * PART, Math.min(file.size, (i + 1) * PART), 'application/octet-stream');
      let err; for (let t = 0; t < 3; t++) { const r = await sb.storage.from('diapo-videos').upload(path, blob, { contentType: 'application/octet-stream', upsert: false, cacheControl: '31536000' }); err = r.error; if (!err) break; await new Promise(z => setTimeout(z, 2000)); }
      if (err) throw err; parts.push(sb.storage.from('diapo-videos').getPublicUrl(path).data.publicUrl); onProg && onProg(Math.round((i + 1) / n * 100)); }
    return { parts, size: file.size, type: file.type || 'video/mp4', name: file.name || 'video' }; };
  const cache = new Map();
  // las imágenes de la nube se guardan en el equipo (IndexedDB): se descargan una sola vez (menos consumo del plan gratis y funciona sin internet)
  const IDB = () => new Promise((ok, ko) => { const r = indexedDB.open('diapo-imgs', 1); r.onupgradeneeded = () => r.result.createObjectStore('i'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const iGet = k => IDB().then(db => new Promise(ok => { const q = db.transaction('i').objectStore('i').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); })).catch(() => null);
  const iPut = (k, v) => IDB().then(db => { db.transaction('i', 'readwrite').objectStore('i').put(v, k); }).catch(() => { });
  D.resolveImg = ref => { if (!cache.has(ref)) cache.set(ref, iGet(ref).then(loc => loc || sb.from('diapo_imagenes').select('data').eq('id', ref.slice(6)).maybeSingle().then(r => { const u = r.data ? r.data.data : null; if (u) iPut(ref, u); return u; }, () => null))); return cache.get(ref); };
  document.querySelectorAll('.slot[data-ref]').forEach(slot => { const ref = slot.dataset.ref, im = slot.querySelector('img'); D.resolveImg(ref).then(u => { if (u && slot.dataset.ref === ref) im.src = u; }); });

  const clone = o => JSON.parse(JSON.stringify(o || {}));
  // copia de UN valor: false, 0 y '' se copian tal cual (antes se volvían {} y una lámina «mostrada» quedaba oculta al juntar con otro equipo)
  const cloneV = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const BASE = D.LSK + ':base'; let base = null; try { base = JSON.parse(localStorage.getItem(BASE) || 'null'); } catch (e) { }
  const setBase = o => { base = clone(o); try { localStorage.setItem(BASE, JSON.stringify(base)); } catch (e) { } }; // versión de la nube sobre la que se edita
  function merge3(b, mine, theirs) {
    const out = clone(theirs);
    for (const sec of new Set([...Object.keys(mine || {}), ...Object.keys(b || {})])) {
      const M = (mine || {})[sec] || {}, B = (b || {})[sec] || {}, O = out[sec] = Object.assign({}, out[sec] || {});
      for (const k of new Set([...Object.keys(M), ...Object.keys(B)])) { if (canon(M[k]) === canon(B[k])) continue; if (M[k] === undefined) delete O[k]; else O[k] = cloneV(M[k]); }
    }
    return out;
  }
  let t = null, busy = false, again = false;
  async function push() {
    if (!user || document.body.classList.contains('solo-ver')) return; if (busy) { again = true; return; } busy = true; paint('sync');
    try {
      await uploadImages();
      // si otro equipo (u otra pestaña) guardó mientras tanto, se juntan los cambios: lo editado aquí gana y lo demás se toma de la nube
      let out = D.store, merged = false;
      // primero solo la fecha (unos bytes); la presentación completa se baja únicamente si otro equipo guardó algo
      const stamp = await sb.from(TABLE).select('updated_at').eq('deck_id', id).maybeSingle();
      if (!stamp.error && stamp.data && stamp.data.updated_at !== localStorage.getItem(STAMP) && base) { const cur = await sb.from(TABLE).select('data,updated_at').eq('deck_id', id).maybeSingle();
        if (!cur.error && cur.data) { out = merge3(base, D.store, cur.data.data || {}); merged = canon(out) !== canon(D.store); } }
      if (!merged && base && canon(out) === canon(base)) { localStorage.removeItem(DIRTY); paint(); busy = false; if (again) { again = false; push(); } return; } // nada cambió: no se escribe
      localStorage.setItem(D.LSK, JSON.stringify(out));
      const now = new Date().toISOString();
      const { error } = await sb.from(TABLE).upsert({ deck_id: id, data: out, updated_at: now, updated_by: 'web' });
      if (error) throw error;
      localStorage.removeItem(DIRTY); localStorage.setItem(STAMP, now); sessionStorage.setItem(STAMP, now); setBase(out); paint();
      if (merged) { // se toma lo juntado sin recargar; los cambios del otro equipo se ven al pulsar ☁ o al abrir de nuevo
        Object.keys(D.store).forEach(k => { if (!(k in out)) delete D.store[k]; }); Object.assign(D.store, clone(out)); try { localStorage.setItem(D.LSK, JSON.stringify(out)); } catch (e) { }
        if (!nueva) D.toast('Otro equipo también editó: todo quedó guardado junto. Pulse ☁ cuando quiera ver sus cambios', 4500); avisarNueva(); }
    } catch (e) { console.warn(e); paint('err'); if (navigator.onLine) { D.toast('No se pudo guardar en la nube (' + String((e && (e.message || e.code)) || e).slice(0, 80) + '); queda guardado en este equipo y se reintentará', 5000); setTimeout(push, 15000); } else D.toast('Sin internet: los cambios quedan en este equipo y se suben solos al volver la conexión', 4000); }
    busy = false; if (again) { again = false; push(); }
  }
  D.guardarYa = () => { clearTimeout(t); return push(); }; // para «← Presentaciones»: sube los cambios antes de salir
  D.onPersist = () => { localStorage.setItem(DIRTY, '1'); if (!user) return; clearTimeout(t); t = setTimeout(push, 2500); }; // se juntan los cambios seguidos en un solo guardado
  addEventListener('online', () => { paint(); if (user && localStorage.getItem(DIRTY)) push(); });
  addEventListener('offline', () => paint('err')); if (!navigator.onLine) setTimeout(() => paint('err'), 0);

  // al volver a esta pestaña: si en la nube hay una versión más nueva y aquí no hay cambios pendientes, se actualiza
  document.addEventListener('visibilitychange', async () => { if (document.hidden || nueva || localStorage.getItem(DIRTY) || busy) return;
    const r = await sb.from(TABLE).select('updated_at').eq('deck_id', id).maybeSingle();
    if (!r.error && r.data && r.data.updated_at !== localStorage.getItem(STAMP)) avisarNueva(); });

  /* ---------- bajar: al abrir, traer la última versión ---------- */
  let listo; D.nubeLista = new Promise(r => { listo = r; }); // las importaciones esperan a tener la última versión
  const done = () => { const was = document.documentElement.classList.contains('nube-cargando'); document.documentElement.classList.remove('nube-cargando'); listo && listo(); if (was && D.reenter) D.reenter(); };
  setTimeout(done, 3500);
  (async () => {
    paint();
    try {
      const { data, error } = await sb.from(TABLE).select('data,updated_at').eq('deck_id', id).maybeSingle();
      if (error) throw error;
      if (!data) { setBase(D.store); done(); if (user && localStorage.getItem(DIRTY)) push(); return; }
      const mine = localStorage.getItem(STAMP);
      // primera vez en este equipo (sin marca de la nube): manda la versión de la nube, aunque la página ya haya guardado algo (p. ej. la fecha)
      // con cambios pendientes: se suben juntándolos con la nube (si se conoce la versión de partida)
      if (localStorage.getItem(DIRTY) && user && mine && (mine >= data.updated_at || base)) { done(); push(); return; }
      if (mine === data.updated_at && !localStorage.getItem(DIRTY)) { if (!base) setBase(D.store); done(); return; }
      const remote = JSON.stringify(data.data);
      if (canon(data.data) !== canon(D.store) && sessionStorage.getItem(STAMP) !== data.updated_at) {
        localStorage.setItem(D.LSK, remote); localStorage.setItem(STAMP, data.updated_at); localStorage.removeItem(DIRTY); setBase(data.data);
        try { sessionStorage.removeItem('deck-undo:' + D.LSK); } catch (e) { } // Ctrl+Z no debe devolver un estado anterior a esta versión (p. ej. láminas que estaban ocultas)
        sessionStorage.setItem(STAMP, data.updated_at); location.reload(); return;
      }
      localStorage.setItem(STAMP, data.updated_at); setBase(D.store); done();
    } catch (e) { console.warn('Nube no disponible, se usa lo guardado en el equipo', e); done(); }
  })();
})();
