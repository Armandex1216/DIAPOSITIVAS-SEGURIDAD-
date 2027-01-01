/* ==========================================================
   Lucho explica el decreto con voz natural (gratis, sin cuentas; queda guardada para usarla sin internet y no gasta la nube).
   Guion por partes: cada parte = texto que Lucho lee + (opcional) una imagen que aparece mientras lo dice.
   Se guarda en store.meta.lucho = { voz, vel, esc: [{ id, t }] } y las imágenes en store.images['lucho-<id>'].
   ========================================================== */
(function () {
  'use strict';
  window.SALUDO = window.SALUDO || (() => {
    try {
      const D = window.DECK, mc = D && D.store && D.store.meta && D.store.meta.carpeta;
      if (mc) return /^sel-/i.test(String(mc)) ? 'Buenos días' : 'Buenas tardes';
      if (D && D.deckId) { const d = JSON.parse(localStorage.getItem('decks-cache') || '[]').find(x => x.id === D.deckId); if (d && d.carpeta) return /^sel-/i.test(String(d.carpeta)) ? 'Buenos días' : 'Buenas tardes'; }
    } catch (e) { }
    return 'Buenas tardes';
  });
  const ready = fn => (window.DECK ? fn() : addEventListener('load', () => window.DECK && fn()));
  ready(() => setTimeout(init, 50));

  function init() {
    const D = window.DECK, SS = window.speechSynthesis;
    const slides = [...document.querySelectorAll('#d-aprendamos,[data-base="d-aprendamos"]')];
    if (!slides.length) return;
    const store = () => D.store;
    const cfg = () => { const m = store().meta = store().meta || {}; m.lucho = m.lucho || { voz: '', vel: 1, esc: [] }; m.lucho.esc = m.lucho.esc || []; return m.lucho; };
    // saludo: para Pallancata todos los artículos empiezan con «Buenas tardes»; solo en Selene («sel-…») se mantiene «Buenos días»
    let carpetaRem = '';
    const carpetaDe = () => {
      const mc = (store().meta || {}).carpeta; if (mc) return String(mc);
      if (carpetaRem) return carpetaRem;
      try { const d = JSON.parse(localStorage.getItem('decks-cache') || '[]').find(x => x.id === D.deckId); if (d && d.carpeta) return String(d.carpeta); } catch (e) { }
      return '';
    };
    const esSelene = c => /^sel-/i.test(String(c == null ? carpetaDe() : c));
    const saludoDe = c => esSelene(c) ? 'Buenos días' : 'Buenas tardes';
    const uid = () => 'e' + Math.random().toString(36).slice(2, 9);
    const imgSrc = id => { const v = (store().images || {})['lucho-' + id]; return typeof v === 'string' && v ? v : ''; };
    const resolve = async src => src.startsWith('dbimg:') ? (D.resolveImg ? await D.resolveImg(src) : '') : src;
    const save = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => D.persist(), 350); }; })();
    const normalizarSaludo = c => {
      const l = (store().meta || {}).lucho, e0 = l && Array.isArray(l.esc) && l.esc[0];
      if (!e0 || typeof e0.t !== 'string') return;
      const want = saludoDe(c), re = /^\s*(buen[oa]s\s+(?:d[ií]as|tardes))/i, m = e0.t.match(re);
      if (m && m[1] !== want) { e0.t = e0.t.replace(re, want); if (!D.soloVer) save(); }
    };
    if (!carpetaDe() && D.sb && D.deckId && !/-plantilla$/.test(D.deckId)) {
      D.sb.from('diapo_decks').select('carpeta').eq('id', D.deckId).maybeSingle().then(r => {
        if (r && r.data && r.data.carpeta) { carpetaRem = r.data.carpeta; (store().meta = store().meta || {}).carpeta = carpetaRem; normalizarSaludo(carpetaRem); }
      }).catch(() => { });
    } else if (carpetaDe() || /-plantilla$/.test(D.deckId)) normalizarSaludo();
    if (D.nubeLista) D.nubeLista.then(() => { if (carpetaDe() || /-plantilla$/.test(D.deckId)) normalizarSaludo(); }).catch(() => { });
    window.SALUDO = () => saludoDe(); // el globo del minero dice el saludo de la unidad

    /* ---------- voces ---------- */
    // 1) Voz NATURAL (neural, la misma «Alex Perú» de Edge) generada en /api/tts: suena fluida en cualquier navegador.
    //    Se guarda en el equipo (IndexedDB) y dentro del archivo descargado: después funciona sin internet.
    // 2) Si no hay internet ni audio guardado, usa la voz del navegador / Windows.
    const NEURAL = [['es-PE-AlexNeural', 'Alex · Perú'], ['es-PE-CamilaNeural', 'Camila · Perú'], ['es-MX-JorgeNeural', 'Jorge · México'], ['es-CO-GonzaloNeural', 'Gonzalo · Colombia'], ['es-US-AlonsoNeural', 'Alonso · Latino'], ['es-ES-AlvaroNeural', 'Álvaro · España']];
    const useNeural = () => true; // siempre la voz natural; la del equipo solo si no hay internet ni audio guardado
    const nVoice = () => { const v = cfg().voz || ''; return v.startsWith('n:') ? v.slice(2) : 'es-PE-AlexNeural'; };
    let voices = [];
    const loadVoices = () => { voices = SS ? SS.getVoices().filter(v => /^es(-|_|$)/i.test(v.lang)) : []; };
    if (SS) { loadVoices(); SS.addEventListener && SS.addEventListener('voiceschanged', () => { loadVoices(); paintVoices(); }); }
    const MALE = /(raul|raúl|jorge|pablo|alvaro|álvaro|enrique|diego|tomas|tomás|gonzalo|lorenzo|mateo|alex|carlos|andr[eé]s|emilio|gerardo|francisco|liam|dario|darío|google español)/i;
    const PREF = ['es-PE', 'es-419', 'es-MX', 'es-US', 'es-CO', 'es-AR', 'es-CL', 'es-ES'];
    const score = v => (/es[-_]PE/i.test(v.lang) ? 100 : 0) + (MALE.test(v.name) ? 40 : 0) + (/natural|online|neural/i.test(v.name) ? 30 : 0) + (10 - Math.max(0, PREF.indexOf(v.lang.replace('_', '-')) < 0 ? 9 : PREF.indexOf(v.lang.replace('_', '-')))) + (v.localService ? 3 : 0);
    const pickVoice = () => { const want = cfg().voz; return voices.find(v => v.name === want) || voices.slice().sort((a, b) => score(b) - score(a))[0] || null; };

    /* ---------- audio natural: pedir, guardar y reutilizar ---------- */
    const MEM = window.LUCHO_AUDIO = window.LUCHO_AUDIO || {}; // en el archivo descargado ya viene lleno
    const API = []; if (/^https?:$/.test(location.protocol) && !/github\.io$/.test(location.hostname)) API.push((D.root || '') + 'api/tts'); API.push('https://diapositivas-seguridad.vercel.app/api/tts');
    let idb = null; const db = () => idb || (idb = new Promise(ok => { try { const r = indexedDB.open('voz-ingeniero', 1); r.onupgradeneeded = () => r.result.createObjectStore('a'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } }));
    const idbGet = async k => { const d = await db(); if (!d) return null; return new Promise(ok => { try { const q = d.transaction('a').objectStore('a').get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); } catch (e) { ok(null); } }); };
    const idbPut = async (k, v) => { const d = await db(); if (!d) return; try { d.transaction('a', 'readwrite').objectStore('a').put(v, k); } catch (e) { } };
    let downUntil = 0; const pend = {};
    // el audio debe ser de ESTE texto (antes una copia guardada equivocada hacía que repitiera otra parte)
    const nw = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim().split(' ').filter(Boolean);
    const fits = (o, t) => { if (!o || !o.a) return false; if (!o.w || !o.w.length) return true; const a = nw(o.w.slice(0, 4).map(x => x[2]).join(' ')), b = nw(t).slice(0, 6).join(' ');
      return a.slice(0, 3).every(x => b.includes(x)) && nw(o.w[o.w.length - 1][2]).every(x => nw(t).slice(-6).join(' ').includes(x)); };
    const pct = x => (x >= 0 ? '+' : '') + Math.round(x) + '%', hz = x => (x >= 0 ? '+' : '') + Math.round(x) + 'Hz';
    const nParams = c => ({ v: nVoice(), r: pct(Math.max(-30, Math.min(45, ((1 + c.nr / 100) * (+cfg().vel || 1) - 1) * 100))), p: hz(c.np), t: c.t });
    const keyOf = q => q.v + '|' + q.r + '|' + q.p + '|' + q.t;
    function getAudio(c) {
      const q = nParams(c), k = keyOf(q); if (MEM[k]) return Promise.resolve(MEM[k]); if (pend[k]) return pend[k];
      return pend[k] = (async () => {
        const hit = await idbGet(k); if (hit && fits(hit, q.t)) return MEM[k] = hit;
        if (navigator.onLine === false || Date.now() < downUntil) throw new Error('sin internet');
        let err; for (let n = 0; n < 4; n++) { if (n) await new Promise(r => setTimeout(r, 700 * n));
          for (const base of API) { try { const ac = new AbortController(), to = setTimeout(() => ac.abort(), 30000);
            const r = await fetch(`${base}?t=${encodeURIComponent(q.t)}&v=${q.v}&r=${encodeURIComponent(q.r)}&p=${encodeURIComponent(q.p)}`, { signal: ac.signal }).finally(() => clearTimeout(to));
            if (r.status === 404) continue; if (!r.ok) throw new Error('voz ' + r.status); const j = await r.json(); if (!j.a) throw new Error('sin audio');
            const o = { a: 'data:audio/mpeg;base64,' + j.a, w: j.w || [] }; if (!fits(o, q.t)) throw new Error('audio de otro texto'); MEM[k] = o; idbPut(k, o); return o; } catch (e) { err = e; } } }
        if (navigator.onLine === false) downUntil = Date.now() + 20000; throw err || new Error('voz no disponible');
      })().finally(() => { delete pend[k]; });
    }
    // deja listo todo el guion (al entrar a la lámina, al cerrar el panel y antes de descargar)
    const allChunks = () => cfg().esc.flatMap(e => (e.t || '').trim() ? chunks(e.t, e.tono) : []);
    async function prefetch(list = allChunks()) { if (!useNeural()) return 0; let ok = 0, i = 0;
      await Promise.all([0, 1, 2].map(async () => { while (i < list.length) { const c = list[i++]; try { await getAudio(c); ok++; } catch (e) { } } })); return ok; }

    /* ---------- reproducción ---------- */
    const miner = sl => { const m = sl.querySelector('.miner'); return m && m._miner; };
    let run = null; // { sl, i, token }
    const au = new Audio(); au.preload = 'auto';
    // tonos: velocidad y tono de voz (natural: nr % / np Hz · navegador: r / p) y gesto de Lucho
    const TONOS = { normal: { n: 'Normal', nr: 8, np: 0, r: 1.06, p: .95, g: 'point' }, emocionado: { n: '🔥 Emocionado', nr: 15, np: 4, r: 1.16, p: 1.12, g: 'explain' },
      serio: { n: '⚠️ Serio / advertencia', nr: 2, np: -4, r: .98, p: .84, g: 'point' }, charla: { n: '😄 Charla', nr: 12, np: 2, r: 1.12, p: 1, g: 'explain' }, calma: { n: '🙂 Calmado', nr: 3, np: -2, r: 1, p: .92, g: 'listen' } };
    // marcas: *palabra* = énfasis · [pausa] = pausa corta · ¡…! más energía · ¿…? pregunta. Solo se corta en [pausa]: así suena de corrido.
    const chunks = (txt, tono) => { const T = TONOS[tono] || TONOS.normal, out = [];
      String(txt || '').replace(/\s+/g, ' ').split(/\[pausa\]/i).forEach((blk, bi, arr) => {
        const t = blk.replace(/\*([^*]+)\*/g, '$1').replace(/^[,;:\s]+/, '').trim(); if (!t) return;
        const ex = /[¡!]/.test(t) ? 1.04 : 1;
        const ps = (t.match(/[^.!?]+[.!?]*\s*/g) || [t]).reduce((a, x) => { if (a.length && (a[a.length - 1] + x).length < 900) a[a.length - 1] += x; else a.push(x); return a; }, []);
        ps.forEach((x, k) => out.push({ t: x.trim(), nr: T.nr, np: T.np, r: T.r * (ex > 1 ? 1.03 : 1), p: T.p * ex, pause: k === ps.length - 1 && bi < arr.length - 1 ? 220 : 0 })); });
      return out; };

    // las ilustraciones .svg se ponen DENTRO de la página: así la animación arranca justo cuando empieza esa parte
    const svgCache = {};
    async function svgText(src) {
      if (src in svgCache) return svgCache[src]; let t = '';
      try { if (/^data:image\/svg/i.test(src)) { const [h, b] = [src.slice(0, src.indexOf(',')), src.slice(src.indexOf(',') + 1)]; t = /;base64/i.test(h) ? new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0))) : decodeURIComponent(b); }
        else if (/\.svg(\?|#|$)/i.test(src)) { const r = await fetch(src); if (r.ok) t = await r.text(); } } catch (e) { }
      return svgCache[src] = /<svg[\s>]/i.test(t) ? t.replace(/<\?xml[^>]*>/, '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '') : '';
    }
    async function showScene(sl, i, restart) {
      const lv = sl.querySelector('.lv'), esc = cfg().esc[i]; if (!lv) return;
      lv.querySelector('.lv-n').textContent = cfg().esc.length ? `${i + 1} / ${cfg().esc.length}` : '';
      const stage = lv.querySelector('.lv-stage'), cur = stage.querySelector('.lv-img.on');
      const src = esc ? await resolve(imgSrc(esc.id)) : '';
      if (!src) { if (!cur) lv.classList.remove('has-img'); return; }
      if (cur && cur.dataset.src === src && !restart) return;
      const sv = await svgText(src); let el;
      if (sv) { el = document.createElement('div'); el.className = 'lv-img lv-vec'; el.innerHTML = sv; }
      else { el = new Image(); el.className = 'lv-img'; el.alt = ''; el.src = src; await (el.decode ? el.decode().catch(() => { }) : 0); }
      el.dataset.src = src; stage.insertBefore(el, stage.querySelector('.lv-empty'));
      const g = el.querySelector && el.querySelector('svg'); if (g && g.setCurrentTime) { try { g.setCurrentTime(0); g.unpauseAnimations(); } catch (e) { } }
      void el.offsetWidth; el.classList.add('on'); lv.classList.add('has-img');
      stage.querySelectorAll('.lv-img').forEach(x => { if (x !== el) { x.classList.remove('on'); setTimeout(() => x.remove(), 900); } });
    }
    function setSub(sl, html) { const s = sl.querySelector('.lv-sub'); if (s) s.innerHTML = html; }
    const esc = x => String(x).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

    function stop(keepUI) {
      if (!run) return; const { sl } = run; run = null; D.hablando = false; if (tapBtn) { tapBtn.remove(); tapBtn = null; } try { SS && SS.cancel(); } catch (e) { } try { au.pause(); au.onended && au.onended(); } catch (e) { }
      const m = miner(sl); m && m.talk && m.talk(false);
      const lv = sl.querySelector('.lv'); if (lv) { lv.classList.remove('playing', 'paused'); lv.querySelector('.lv-play').textContent = '▶ Escuchar al Ingeniero'; }
      if (!keepUI) setSub(sl, '');
    }
    const voicesReady = () => new Promise(ok => { if (!SS) return ok(); loadVoices(); if (voices.length) return ok(); let n = 0; const iv = setInterval(() => { loadVoices(); if (voices.length || ++n > 30) { clearInterval(iv); ok(); } }, 100); });
    async function play(sl, from = 0) {
      stop(true); const list = cfg().esc.filter(e => (e.t || '').trim()); if (!list.length) { D.toast && D.toast('Primero escriba el guion del Ingeniero (✎ Editar → 🎙 Escribir el guion)'); return; }
      const token = {}; run = { sl, i: from, token }; D.hablando = true;
      const lv = sl.querySelector('.lv'); lv.classList.add('playing'); lv.classList.remove('paused'); lv.querySelector('.lv-play').textContent = '⏸ Pausa';
      const m = miner(sl); m && m.talk && m.talk(true, 'point');
      const rest = cfg().esc.slice(from).flatMap(e => (e.t || '').trim() ? chunks(e.t, e.tono) : []);
      if (useNeural()) { const first = rest[0] && getAudio(rest[0]).catch(() => null); setSub(sl, '<i>El ingeniero se está preparando…</i>'); prefetch(rest); await first; }
      else await voicesReady();
      for (let i = from; i < cfg().esc.length; i++) {
        if (!run || run.token !== token) return; run.i = i;
        const e = cfg().esc[i]; if (!(e.t || '').trim()) continue;
        await showScene(sl, i, true); m && m.gesture && m.gesture((TONOS[e.tono] || TONOS.normal).g || (i % 2 ? 'explain' : 'point'));
        for (const c of chunks(e.t, e.tono)) { if (!run || run.token !== token) return; await say(sl, c, token); if (c.pause) await wait(c.pause); }
        await wait(80);
      }
      if (run && run.token === token) { stop(true); setSub(sl, '<i>Fin de la explicación · ▶ para escucharla de nuevo</i>'); }
    }
    const wait = ms => new Promise(r => { const t0 = Date.now(), tick = () => (run && run.paused) ? setTimeout(tick, 100) : Date.now() - t0 >= ms ? r() : setTimeout(tick, 30); tick(); });
    const norm = w => String(w).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '');
    async function say(sl, c, token) {
      const frase = c.t, words = frase.split(' ');
      // subtítulos por renglones (~13 palabras o fin de frase): se ve solo el renglón que Lucho está diciendo
      const grp = []; { let g = 0, n = 0; words.forEach(w => { grp.push(g); n++; if (n >= 11 || (n >= 4 && /[.!?…]$/.test(w))) { g++; n = 0; } }); }
      const paint = () => setSub(sl, words.map((w, k) => `<span data-w="${k}" class="${grp[k] ? 'off' : ''}">${esc(w)}</span>`).join(' '));
      const mark = k => { const g = grp[Math.max(0, Math.min(words.length - 1, k))]; sl.querySelectorAll('.lv-sub span').forEach((x, j) => { x.classList.toggle('dicho', j <= k); x.classList.toggle('now', j === k && k < words.length); x.classList.toggle('off', grp[j] !== g); }); };
      const m = miner(sl);
      if (useNeural()) { let o = null; try { o = await getAudio(c); } catch (e) { }
        if (o && run && run.token === token) { paint(); return sayAudio(o, words, mark, m, token); } 
        if (!o && !warned) { warned = true; D.toast && D.toast('⚠️ No se pudo cargar la voz natural (¿sin internet?). Se usa la voz de este equipo.', 6000); } }
      paint(); return sayBrowser(frase, words, mark, m, token, c);
    }
    // voz natural: un solo audio por bloque (fluido); subtítulos y boca siguen las palabras que marca el audio
    function sayAudio(o, words, mark, m, token) {
      return new Promise(done => {
        // emparejar cada palabra del audio con la palabra escrita
        const at = []; let j = 0; o.w.forEach(([t, , txt]) => { const n = norm(txt); let f = -1; for (let s = j; s < Math.min(words.length, j + 4); s++) if (n && norm(words[s]).includes(n)) { f = s; break; } if (f < 0) f = Math.min(words.length - 1, j); at.push([t, f]); j = f + 1; });
        let raf = 0, last = -1, fin = false;
        const tick = () => { if (fin) return; const ms = au.currentTime * 1000; let k = -1; for (const [t, f] of at) { if (t <= ms + 40) k = f; else break; } if (k !== last) { last = k; mark(k); m && m.word && m.word(); } raf = requestAnimationFrame(tick); };
        const end = () => { if (fin) return; fin = true; cancelAnimationFrame(raf); au.onended = au.onerror = null; mark(words.length); done(); };
        au.onended = end; au.onerror = end; au.src = o.a; au.playbackRate = 1;
        if (!run || run.token !== token) return end();
        const p = au.play(); p && p.catch(err => { if (fin) return;
          if (err && err.name === 'NotAllowedError') { askTap(() => { if (!fin && run && run.token === token) au.play().catch(end); else end(); }); }
          else end(); });
        raf = requestAnimationFrame(tick);
      });
    }
    // el navegador no deja sonar audio hasta que la persona toque la página una vez: se muestra un botón grande
    let tapBtn = null, warned = false;
    function askTap(go) {
      if (tapBtn) tapBtn.remove(); const lv = run && run.sl.querySelector('.lv'); if (!lv) return go();
      tapBtn = document.createElement('button'); tapBtn.className = 'lv-tap'; tapBtn.innerHTML = '🔊 Toque aquí para escuchar al Ingeniero';
      tapBtn.onclick = e => { e.stopPropagation(); tapBtn.remove(); tapBtn = null; go(); };
      lv.querySelector('.lv-stage').appendChild(tapBtn);
      const any = () => { removeEventListener('keydown', any, true); removeEventListener('pointerdown', any, true); if (tapBtn) { tapBtn.remove(); tapBtn = null; setTimeout(go, 30); } };
      addEventListener('keydown', any, true); addEventListener('pointerdown', any, true);
    }
    function sayBrowser(frase, words, mark, m, token, opt) {
      return new Promise(done => {
        if (!SS || !voices.length && !SS.getVoices().length) { // sin voz en este equipo: subtítulos al ritmo de lectura
          let k = 0; const iv = setInterval(() => { if (!run || run.token !== token) { clearInterval(iv); return done(); } if (run.paused) return; mark(k++); m && m.word && m.word(); if (k > words.length) { clearInterval(iv); setTimeout(done, 250); } }, 300); return;
        }
        const u = new SpeechSynthesisUtterance(frase); const v = voices.slice().sort((a, b) => score(b) - score(a))[0]; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-PE';
        u.rate = Math.max(.5, Math.min(2, (+cfg().vel || 1) * (opt.r || 1))); u.pitch = Math.max(.4, Math.min(1.8, opt.p || .92));
        let guard = setTimeout(fin, 1500 + frase.length * 120);
        const offs = []; { let c = 0; words.forEach(w => { offs.push(c); c += w.length + 1; }); }
        u.onboundary = ev => { if (ev.name && ev.name !== 'word') return; let k = 0; while (k + 1 < offs.length && offs[k + 1] <= ev.charIndex) k++; mark(k); m && m.word && m.word(); };
        u.onstart = () => { m && m.word && m.word(); };
        function fin() { clearTimeout(guard); mark(words.length); done(); }
        u.onend = fin; u.onerror = fin;
        try { SS.speak(u); } catch (e) { fin(); }
      });
    }
    function togglePause(sl) {
      if (!run) return play(sl, 0); const lv = sl.querySelector('.lv'), m = miner(sl);
      if (lv.classList.toggle('paused')) { run.paused = true; try { SS && SS.pause(); } catch (e) { } try { au.pause(); } catch (e) { } m && m.pause && m.pause(true); lv.querySelector('.lv-play').textContent = '▶ Continuar'; }
      else { run.paused = false; try { SS && SS.resume(); } catch (e) { } if (au.src && au.paused && au.onended) au.play().catch(() => { }); m && m.pause && m.pause(false); lv.querySelector('.lv-play').textContent = '⏸ Pausa'; }
    }

    /* ---------- controles en la lámina ---------- */
    slides.forEach(sl => {
      const lv = sl.querySelector('.lv'); if (!lv) return;
      if (!lv.querySelector('[data-lv=art]')) lv.insertAdjacentHTML('beforeend', '<button class="lv-art" data-lv="art" title="Elegir el artículo del reglamento (uno o dos) que explicará el Ingeniero">📖 Elegir artículo</button>');
      lv.addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (!b) return; e.stopPropagation(); e.preventDefault();
        const a = b.dataset.lv, cur = run && run.sl === sl ? run.i : -1;
        if (a === 'edit') return openPanel(sl);
        if (a === 'art') return openArts(sl);
        if (a === 'play') return run && run.sl === sl ? togglePause(sl) : play(sl, 0);
        if (a === 'next') return play(sl, Math.min(cfg().esc.length - 1, cur + 1));
        if (a === 'prev') return play(sl, Math.max(0, cur - 1)); });
      lv.addEventListener('pointerdown', e => { if (e.target.closest('[data-lv]')) e.stopPropagation(); });
      lv.addEventListener('keydown', e => e.stopPropagation());
    });
    const refresh = () => slides.forEach(sl => { const lv = sl.querySelector('.lv'); if (!lv) return; const n = cfg().esc.filter(e => (e.t || '').trim()).length;
      lv.classList.toggle('vacio', !n); if (!run || run.sl !== sl) { showScene(sl, 0); setSub(sl, n ? '<i>Presione ▶ y el ingeniero leerá el decreto</i>' : ''); } });
    refresh();
    setTimeout(() => { if (cfg().esc.some(e => (e.t || '').trim())) prefetch(); }, 2500);
    // al entrar a la lámina Lucho empieza a hablar solo; al salir se calla
    let last = -1, autoT = 0;
    setInterval(() => { const i = D.i; if (i === last) return; last = i; clearTimeout(autoT); const sl = D.slides[i];
      if (run && run.sl !== sl) stop(); if (slides.includes(sl) && cfg().esc.some(e => (e.t || '').trim())) prefetch();
      if (slides.includes(sl) && !D.editing() && cfg().esc.some(e => (e.t || '').trim())) autoT = setTimeout(() => { if (D.slides[D.i] === sl && !D.editing() && !run) play(sl, 0); }, 1600); }, 250);
    // el audio también se puede escuchar en el modo edición (solo se detiene al cambiar de lámina)
    addEventListener('beforeprint', () => stop());

    /* ---------- panel del guion (modo edición) ---------- */
    let panel = null;
    function paintVoices() { if (!panel) return; const sel = panel.querySelector('.lp-voz'), want = /^n:/.test(cfg().voz || '') ? cfg().voz : 'n:es-PE-AlexNeural';
      sel.innerHTML = `<optgroup label="🎙 Voz natural (recomendada, fluida)">${NEURAL.map(([id, n]) => `<option value="n:${id}" ${want === 'n:' + id ? 'selected' : ''}>${n} · natural</option>`).join('')}</optgroup>` +
''; }
    function openPanel(sl) {
      if (panel) panel.remove(); stop();
      panel = document.createElement('div'); panel.className = 'lp'; panel.setAttribute('data-noedit', '');
      panel.innerHTML = `<div class="lp-box"><div class="lp-hd"><b>🎙 Guion del ingeniero</b><span>Lo que el Ingeniero dirá, por partes. Cada parte ya trae su animación. Para cambiar de artículo use «📖 Elegir artículo».</span><button class="lp-x" title="Cerrar">✕</button></div>
        <div class="lp-cfg"><label>Voz <select class="lp-voz"></select></label><label>Velocidad <input class="lp-vel" type="range" min=".7" max="1.3" step=".05"><em class="lp-velv"></em></label><button class="lp-test">🔊 Probar voz</button></div>
        <div class="lp-warn"></div><div class="lp-list"></div><div class="lp-ft"><button class="lp-arts">📖 Elegir artículo</button><button class="lp-add">＋ Agregar parte</button><button class="lp-play">▶ Escuchar todo</button><button class="lp-ok">Listo</button></div>
        <p class="lp-tip">Marcas: <b>*palabra*</b> = la dice con énfasis · <b>[pausa]</b> o <b>…</b> = pausa dramática · <b>¡…!</b> = más energía. Consejo: frases cortas y claras. Escriba los números como se leen si hace falta (por ejemplo «artículo cien»). La <b>voz natural</b> se descarga una vez y queda guardada: luego el Ingeniero habla aunque no haya señal (también en el archivo descargado).</p></div>`;
      document.body.appendChild(panel);
      const C = cfg(), list = panel.querySelector('.lp-list');
      if (!C.esc.length) C.esc.push({ id: uid(), t: '' });
      const vel = panel.querySelector('.lp-vel'); vel.value = C.vel || 1; panel.querySelector('.lp-velv').textContent = (+vel.value).toFixed(2) + '×';
      vel.oninput = () => { C.vel = +vel.value; panel.querySelector('.lp-velv').textContent = C.vel.toFixed(2) + '×'; save(); };
      const warn = () => { const w = panel && panel.querySelector('.lp-warn'); if (!w) return; w.style.display = 'none'; };
      voicesReady().then(() => { paintVoices(); warn(); });
      paintVoices(); panel.querySelector('.lp-voz').onchange = e => { C.voz = e.target.value; save(); };
      panel.querySelector('.lp-test').onclick = async () => { const t = window.SALUDO() + ' con todos los presentes. Hoy vamos a ver el artículo del reglamento.';
        try { SS && SS.cancel(); au.pause(); } catch (e) { }
        if (useNeural()) { const b = panel.querySelector('.lp-test'); b.textContent = '⏳ Cargando voz…'; try { const o = await getAudio(chunks(t, 'charla')[0]); au.onended = null; au.src = o.a; au.play(); }
          catch (e) { D.toast('No se pudo cargar la voz natural (¿sin internet?). Se usará la voz del equipo.', 5000); } b.textContent = '🔊 Probar voz'; return; }
        if (!SS) return D.toast('Este navegador no tiene voz'); const u = new SpeechSynthesisUtterance(t); const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; } u.rate = (+C.vel || 1) * 1.1; u.pitch = 1; SS.speak(u); };
      const draw = () => { list.innerHTML = C.esc.map((e, i) => `<div class="lp-row" data-i="${i}"><div class="lp-num">${i + 1}</div><div class="lp-tx"><select class="lp-tono" title="Cómo lo dice el Ingeniero">${Object.entries(TONOS).map(([k, t]) => `<option value="${k}" ${(e.tono || 'normal') === k ? 'selected' : ''}>${t.n}</option>`).join('')}</select><textarea placeholder="Lo que el Ingeniero dirá en esta parte… (use *palabra* para resaltar, [pausa] para una pausa)">${esc(e.t || '')}</textarea></div>
          <div class="lp-acts"><button data-a="up" title="Subir">↑</button><button data-a="down" title="Bajar">↓</button><button data-a="play" title="Escuchar desde aquí">▶</button><button data-a="del" title="Borrar parte">✕</button></div></div>`).join(''); };
      draw();
      let focusI = 0;
      list.addEventListener('input', e => { const row = e.target.closest('.lp-row'); if (!row) return; const sc = C.esc[+row.dataset.i]; if (e.target.matches('.lp-tono')) sc.tono = e.target.value; else sc.t = e.target.value; save(); refresh(); });
      list.addEventListener('change', e => { if (!e.target.matches('.lp-tono')) return; const row = e.target.closest('.lp-row'); C.esc[+row.dataset.i].tono = e.target.value; D.persist(); });
      list.addEventListener('focusin', e => { const row = e.target.closest('.lp-row'); if (row) focusI = +row.dataset.i; });
      list.addEventListener('click', e => { const row = e.target.closest('.lp-row'); if (!row) return; const i = +row.dataset.i; focusI = i;
        const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
        if (k === 'del') { if (C.esc.length > 1 || C.esc[0].t) { delete store().images['lucho-' + C.esc[i].id]; C.esc.splice(i, 1); if (!C.esc.length) C.esc.push({ id: uid(), t: '' }); } }
        if (k === 'up' && i > 0) [C.esc[i - 1], C.esc[i]] = [C.esc[i], C.esc[i - 1]];
        if (k === 'down' && i < C.esc.length - 1) [C.esc[i + 1], C.esc[i]] = [C.esc[i], C.esc[i + 1]];
        if (k === 'play') { close(); setTimeout(() => play(sl, i), 300); return; }
        D.persist(); draw(); refresh(); });
      panel.querySelector('.lp-add').onclick = () => { C.esc.push({ id: uid(), t: '' }); D.persist(); draw(); const ta = list.querySelectorAll('textarea'); ta[ta.length - 1].focus(); };
      const close = () => { D.persist(); refresh(); panel.remove(); panel = null; prefetch(); };
      panel.querySelector('.lp-arts').onclick = () => { close(); openArts(sl); };
      panel.querySelector('.lp-x').onclick = close; panel.querySelector('.lp-ok').onclick = close;
      panel.querySelector('.lp-play').onclick = () => { close(); setTimeout(() => play(sl, 0), 300); };
      panel.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }, true);
      panel.addEventListener('pointerdown', e => e.stopPropagation());
      setTimeout(() => { const ta = list.querySelector('textarea'); ta && ta.focus(); }, 50);
    }
    /* ---------- elegir el artículo (uno o dos) del reglamento ---------- */
    // Catálogo: data/articulos.js (Art. 1 al 423, texto literal, resumen corto y una animación por parte). Se carga solo cuando se usa.
    const loadArts = () => window.ARTICULOS ? Promise.resolve(window.ARTICULOS) : (D.loadScript ? D.loadScript('data/articulos.js?v=20261217a') : Promise.reject()).then(() => window.ARTICULOS);
    const artsDe = () => { const C = cfg(); if (Array.isArray(C.arts) && C.arts.length) return C.arts.map(Number);
      const h = (slides[0].querySelector('.bd-art') || {}).textContent || ''; const m = h.match(/ART[ÍI]CULOS?\s*(?:N\.?\s*°?\s*)?(\d+)(?:\s*y\s*(\d+))?/i); if (m) return [+m[1], m[2] ? +m[2] : 0].filter(Boolean);
      const e = C.esc.find(x => /^a\d+p/.test(x.id || '')); return e ? [+e.id.match(/^a(\d+)/)[1]] : []; };
    const cabecera = (A, nums) => { const a = A[nums[0]]; if (!a) return '';
      const sub = a.s ? ` <i>›</i> Subcapítulo ${esc(a.s)}` : ''; return `<b>${nums.length > 1 ? 'ARTÍCULOS ' + nums.join(' y ') : 'ARTÍCULO ' + nums[0]}</b> Capítulo ${esc(a.c)}${nums.length > 1 && A[nums[1]] && A[nums[1]].c !== a.c ? ' · ' + esc(A[nums[1]].c) : sub}`; };
    const saludo = (nums, hola) => `${hola} con todos los presentes. [pausa] Hoy vamos a ver ${nums.length > 1 ? `los artículos ${nums[0]} y ${nums[1]}` : `el artículo ${nums[0]}`} del Reglamento de Seguridad y Salud Ocupacional en Minería. [pausa] `;
    // arma el guion y las animaciones de los artículos elegidos sobre un «store» (el de esta presentación u otra)
    function armar(A, nums, st, keys, carp) {
      st.meta = st.meta || {}; if (carp) st.meta.carpeta = carp;
      const old = st.meta.lucho || {}, hola = saludoDe(carp != null ? carp : st.meta.carpeta); st.images = st.images || {}; st.text = st.text || {};
      Object.keys(st.images).forEach(k => { if (k.startsWith('lucho-')) delete st.images[k]; });
      const out = []; nums.forEach((n, j) => (A[n].p || []).forEach(([t, svg], i) => { const id = `a${n}p${i + 1}`; out.push({ id, t: (i === 0 ? (j === 0 ? saludo(nums, hola) : '[pausa] ') : '') + t, tono: 'normal' }); if (svg) st.images['lucho-' + id] = svg; }));
      st.meta.lucho = { voz: old.voz || '', vel: old.vel || 1, esc: out, arts: nums, modo: 'literal-ds-pdf' };
      const h = cabecera(A, nums); keys.forEach(k => { st.text[k] = h; }); return h; }
    let artBox = null;
    async function openArts(sl) {
      if (artBox) artBox.remove(); stop();
      artBox = document.createElement('div'); artBox.className = 'lp lp-arts'; artBox.setAttribute('data-noedit', '');
      artBox.innerHTML = `<div class="lp-box"><div class="lp-hd"><b>📖 Elegir el artículo del día</b><span>Busque por número o por palabra (Art. 1 al 423). Cada artículo trae un resumen corto para saber de qué trata. Si un día no se expuso, elija de nuevo ese artículo. Puede marcar «Dos artículos» para que el Ingeniero los explique en la misma lámina.</span><button class="lp-x" title="Cerrar">✕</button></div>
        <div class="la-top"><input class="la-q" type="search" placeholder="Ej.: 26 · 150 · ventilación · explosivos · comité · trabajos en altura"><label class="la-dos"><input type="checkbox"> Dos artículos en esta lámina</label></div>
        <div class="la-sel"></div><div class="la-list"><p class="la-load">Cargando los artículos…</p></div>
        <div class="lp-ft"><label class="la-run" title="Los reportes de los días siguientes que ya están creados toman los artículos que siguen, en orden"><input type="checkbox"> Correr también los días siguientes (ya creados) en orden</label><span style="flex:1"></span><button class="lp-cancel">Cancelar</button><button class="lp-ok">✔ Usar</button></div></div>`;
      document.body.appendChild(artBox);
      const box = artBox, close = () => { box.remove(); if (artBox === box) artBox = null; };
      box.querySelector('.lp-x').onclick = close; box.querySelector('.lp-cancel').onclick = close;
      box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }, true); box.addEventListener('pointerdown', e => e.stopPropagation());
      box.onclick = e => { if (e.target === box) close(); };
      let A; try { A = await loadArts(); } catch (e) { box.querySelector('.la-list').innerHTML = '<p class="la-load">No se pudo cargar la lista de artículos (¿sin internet?).</p>'; return; }
      if (!A) return;
      const ahora = artsDe(), dos = box.querySelector('.la-dos input'), q = box.querySelector('.la-q'), list = box.querySelector('.la-list'), selBox = box.querySelector('.la-sel');
      let pick = ahora.length ? ahora.slice() : []; dos.checked = pick.length > 1;
      const nums = Object.keys(A).map(Number).sort((a, b) => a - b), sig = ahora.length ? Math.max(...ahora) + 1 : 0;
      const norm = x => String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const paintSel = () => { selBox.innerHTML = pick.length ? `Elegido: ${pick.map(n => `<b>Art. ${n}</b> · ${esc(A[n].t)}${A[n].r ? ` — <span>${esc(A[n].r)}</span>` : ''}`).join(' <i>+</i> ')}` : '<i>Elija un artículo de la lista</i>'; };
      const paint = () => { const t = norm(q.value.trim()); let k = 0, html = '', cap = '';
        for (const n of nums) { const a = A[n]; if (t && (/^\d+$/.test(t) ? !String(n).startsWith(t) : !norm(a.c + ' ' + a.s + ' ' + a.t + ' ' + (a.r || '') + ' ' + a.x).includes(t))) continue; if (++k > 500) break;
          if (a.c !== cap) { cap = a.c; html += `<h6>Capítulo ${esc(a.c)}</h6>`; }
          html += `<button class="la-it ${pick.includes(n) ? 'on' : ''} ${n === sig ? 'sig' : ''} ${ahora.includes(n) ? 'hoy' : ''}" data-n="${n}"><b>Art. ${n}</b><span><em>${esc(a.t)}${n === sig ? ' · <u>siguiente</u>' : ''}${ahora.includes(n) ? ' · <u>actual</u>' : ''}</em>${a.r ? `<strong class="la-r">📝 ${esc(a.r)}</strong>` : ''}<span class="la-x">${esc(a.x.slice(0, 140))}${a.x.length > 140 ? '…' : ''}</span></span><small>${a.p.length} ${a.p.length > 1 ? 'partes' : 'parte'}</small></button>`; }
        list.innerHTML = html || '<p class="la-load">No hay artículos con esa búsqueda.</p>'; paintSel(); };
      paint(); const go = list.querySelector('.la-it.sig') || list.querySelector('.la-it.hoy'); if (go) go.scrollIntoView({ block: 'center' });
      q.oninput = paint; dos.onchange = () => { if (!dos.checked) pick = pick.slice(0, 1); paint(); };
      list.onclick = e => { const b = e.target.closest('.la-it'); if (!b) return; const n = +b.dataset.n;
        if (dos.checked) { pick = pick.includes(n) ? pick.filter(x => x !== n) : pick.concat(n).slice(-2); pick.sort((a, b) => a - b); } else pick = [n]; paint(); };
      setTimeout(() => q.focus(), 60);
      box.querySelector('.lp-ok').onclick = async () => { if (!pick.length) return D.toast('Elija un artículo de la lista');
        const keys = slides.map(s => s.querySelector('.bd-art')).filter(Boolean).map(el => D.textKey(el));
        const h = armar(A, pick, store(), keys);
        slides.forEach(s => { const el = s.querySelector('.bd-art'); if (el) { el.innerHTML = h; el.dataset.orig = h; } });
        D.persist(); refresh(); prefetch(); const run2 = box.querySelector('.la-run input').checked; close();
        D.toast(`Listo: ${pick.length > 1 ? 'artículos ' + pick.join(' y ') : 'artículo ' + pick[0]} con su guion y animaciones`, 3500);
        if (run2) correrSiguientes(A, Math.max(...pick) + 1, keys); };
    }
    // los reportes de los días siguientes (ya creados en la misma carpeta) toman los artículos que siguen, uno por día
    async function correrSiguientes(A, desde, keys) {
      const sb = D.sb; if (!sb || !D.deckId) return D.toast('Sin conexión con la nube: no se pudieron correr los días siguientes', 5000);
      try { const yo = (await sb.from('diapo_decks').select('carpeta,fecha,plantilla').eq('id', D.deckId).single()).data; if (!yo || !yo.fecha) throw new Error('sin fecha');
        const sig = (await sb.from('diapo_decks').select('id,fecha').eq('carpeta', yo.carpeta).eq('plantilla', yo.plantilla).eq('borrado', false).gt('fecha', yo.fecha).order('fecha')).data || [];
        let n = desde, k = 0;
        for (const d of sig) { while (!A[n] && n < 1000) n++; if (!A[n]) break;
          const r = (await sb.from('diapo_cambios').select('data').eq('deck_id', d.id).maybeSingle()).data; const st = (r && r.data) || {};
          armar(A, [n], st, keys, yo.carpeta); const up = await sb.from('diapo_cambios').upsert({ deck_id: d.id, data: st, updated_at: new Date().toISOString(), updated_by: 'elegir-articulo' }); if (up.error) throw up.error; n++; k++; }
        D.toast(k ? `Días siguientes actualizados: ${k} reporte(s), desde el artículo ${desde}` : 'No hay reportes de días siguientes creados', 5000);
      } catch (e) { console.warn(e); D.toast('No se pudieron correr los días siguientes: ' + (e.message || e), 6000); } }
    // para la descarga: deja todo el audio del guion dentro del archivo (Lucho habla sin internet)
    async function bundle() { const list = allChunks(); await prefetch(list); const out = {}; list.forEach(c => { const k = keyOf(nParams(c)); if (MEM[k]) out[k] = MEM[k]; }); return out; }
    D.lucho = { play: () => play(slides[0], 0), stop, open: () => openPanel(slides[0]), arts: () => openArts(slides[0]), prefetch: () => prefetch(), bundle };
  }
})();
