/* ==========================================================
   «⬇ Descargar»: elegir PowerPoint (.pptx) o página web (.html).

   PowerPoint: se arma TODO en este navegador (no se sube nada a la nube):
   - cada lámina se fotografía por capas (fondo + cada elemento animado) a 1920×1080;
   - cada capa entra con su animación nativa de PowerPoint (subir, desde la izquierda, zoom,
     rueda en los anillos…) en el mismo orden y con los mismos tiempos que en el sistema;
   - transición «Empujar» entre láminas;
   - el video del equipo va DENTRO del archivo y arranca solo al llegar a su lámina.
     Si pesa mucho se optimiza antes (720p, H.264) para que el archivo se pueda enviar.
   El archivo se abre con doble clic en cualquier PC con PowerPoint, sin internet.
   ========================================================== */
(function () {
  'use strict';
  const D = window.DECK; if (!D || D.descargas) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const B = D.root || '';
  const W = 1920, H = 1080, EMU = 6350; // 1 px de la lámina = 6350 EMU (13,333 × 7,5 pulgadas)
  const OPT_MB = 25; // los videos de más de 25 MB se optimizan para enviar
  const AUTO = '[data-tbl] tbody tr, .rich li, ul.cmb li, .rings .r, .gpct, .cm, .side-txt, .fl'; // mismas animaciones automáticas que tpl.js
  // botones y marcas del editor: no salen en el PowerPoint
  const SKIP = '.slot-ui,.sel-box,.box-tg,.vs-ui,.vs-x,.vs-msg,.vs-print,.mn-tg,.fgrip,.frz,.frot,.fm-say,.mn-say,.vacia-hint,.ui,.toast,.filmstrip,.btn-presentar,.navtop';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const slug = s => String(s || 'presentacion').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').slice(0, 70) || 'presentacion';
  const deckTitle = () => (document.title || 'Presentación').replace(/\s+/g, ' ').trim();
  const deckDate = () => { const el = $('[data-fecha]'); return el ? el.textContent.trim().replace(/\//g, '-') : ''; };
  const fileBase = () => slug(deckTitle() + (deckDate() ? '_' + deckDate() : ''));
  const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 15000); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  /* ---------- ventana: elegir formato ---------- */
  const css = document.createElement('style'); css.textContent = `
.xq-ov,.xp-ov{position:fixed;inset:0;z-index:10000;background:rgba(14,13,11,.62);display:grid;place-items:center;font-family:Montserrat,sans-serif}
.xq-box,.xp-box{position:relative;width:min(560px,92vw);background:#fffdf8;border-radius:22px;padding:26px 28px;box-shadow:0 30px 80px -30px rgba(0,0,0,.7);display:flex;flex-direction:column;gap:12px;color:#1a1917}
.xq-box h3{margin:0 0 2px;font-size:21px}.xq-box p{margin:0;color:#6d675b;font-size:13.5px;line-height:1.45}
.xq-op{display:flex;gap:14px;align-items:flex-start;text-align:left;border:2px solid #eadfc6;background:#fff;border-radius:16px;padding:14px 16px;cursor:pointer;font:inherit;color:inherit;transition:border-color .15s,transform .15s}
.xq-op:hover{border-color:#c39531;transform:translateY(-1px)}.xq-op.main{border-color:#c39531;background:linear-gradient(160deg,#fffaf0,#fbf0d8)}
.xq-op i{font-style:normal;font-size:30px;line-height:1}.xq-op b{display:block;font-size:16px;margin-bottom:3px}.xq-op small{color:#6d675b;font-size:12.5px;line-height:1.4;display:block}
.xq-chk{display:flex;gap:8px;align-items:center;font-size:13px;color:#4b463d;margin:2px 2px 0}.xq-x{position:absolute;right:14px;top:12px;border:0;background:none;font-size:20px;cursor:pointer;color:#8a8375}
.xp-box>b{font-size:19px}.xp-box small{color:#7d776b;font-size:12.5px;line-height:1.45}
.xp-bar{height:12px;border-radius:99px;background:#efe6d2;overflow:hidden}.xp-bar i{display:block;height:100%;width:2%;background:linear-gradient(90deg,#e2be6a,#c39531);transition:width .3s}
.xp-cancel{align-self:flex-end;border:0;background:#efe6d2;border-radius:10px;padding:7px 14px;font:600 13px Montserrat,sans-serif;cursor:pointer}
/* capas para el PowerPoint: fondo sin los elementos animados / un elemento solo */
.xp-bg .xp-p,.xp-bg .xp-p *{visibility:hidden!important}
.xp-solo,.xp-solo *{visibility:hidden!important}
.xp-solo .xp-on,.xp-solo .xp-on *{visibility:visible!important}
.xp-solo .xp-on .xp-p,.xp-solo .xp-on .xp-p *{visibility:hidden!important}
.xp-solo{background:none!important;box-shadow:none!important}
.xp-nw{white-space:nowrap!important}`;
  document.head.appendChild(css);

  D.descargas = () => {
    if (document.querySelector('.xq-ov')) return;
    const hayVideo = $$('.vslot.has').length > 0;
    const ov = document.createElement('div'); ov.className = 'xq-ov'; ov.setAttribute('data-noedit', '');
    ov.innerHTML = `<div class="xq-box"><button class="xq-x" title="Cerrar">✕</button><h3>⬇ Descargar la presentación</h3>
      <p>Se arma en esta PC: nada se sube a la nube. Quien lo reciba lo abre sin internet.</p>
      <button class="xq-op main" data-f="pptx"><i>📊</i><span><b>PowerPoint (.pptx) · para enviar</b><small>Se abre con doble clic en PowerPoint. Lleva las animaciones de entrada, la transición entre láminas${hayVideo ? ' y el video adentro (arranca solo en su lámina)' : ''}. Los textos se cambian aquí, en el sistema.</small></span></button>
      <button class="xq-op" data-f="html"><i>🌐</i><span><b>Página web (.html)</b><small>Un solo archivo que se abre en el navegador, idéntico al sistema (Lucho, cifras que cuentan, gráficos animados).</small></span></button>
      ${hayVideo ? '<label class="xq-chk"><input type="checkbox" checked data-opt> Optimizar el video para enviar (720p, mucho más liviano)</label>' : ''}</div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.xq-x')) return close(); const b = e.target.closest('[data-f]'); if (!b) return;
      const opt = !!(ov.querySelector('[data-opt]') || {}).checked; close();
      if (b.dataset.f === 'html') D.loadScript('assets/js/export.js?v=4').then(() => D.exportMenu()).catch(err => D.toast('No se pudo preparar la descarga: ' + err.message, 6000));
      else D.exportPptx({ optimizar: opt }); });
  };

  /* ---------- progreso ---------- */
  let ov = null, cancelado = false;
  const prog = (t, pct) => { if (!ov) { ov = document.createElement('div'); ov.className = 'xp-ov'; ov.setAttribute('data-noedit', ''); ov.innerHTML = '<div class="xp-box"><b class="xp-t"></b><div class="xp-bar"><i></i></div><small class="xp-s">Armando el PowerPoint en esta PC (no se sube nada). No cierre esta pestaña.</small><button class="xp-cancel">Cancelar</button></div>'; document.body.appendChild(ov); $('.xp-cancel', ov).onclick = () => { cancelado = true; $('.xp-t', ov).textContent = 'Cancelando…'; }; }
    $('.xp-t', ov).textContent = t; if (pct != null) $('.xp-bar i', ov).style.width = Math.max(2, Math.min(100, pct)) + '%'; };
  const sub = t => { if (ov) $('.xp-s', ov).textContent = t; };
  const done = () => { ov && ov.remove(); ov = null; };
  const check = () => { if (cancelado) throw new Error('cancelado'); };

  D.exportPptx = opts => run(opts || {}).catch(err => { console.error(err); done(); restaurar(); if (err && err.message === 'cancelado') D.toast('Descarga cancelada'); else D.toast('No se pudo armar el PowerPoint: ' + (err && err.message || err), 8000); });

  /* ---------- preparar cada lámina en su estado final (como en el PDF) ---------- */
  let estado = null;
  function guardarEstado() { estado = { i: D.i, act: D.slides.filter(s => s.classList.contains('active')) }; if (D.moving && D.moving()) D.toggleMove(); if (D.editing()) $('.ui [data-k=edit]') && $('.ui [data-k=edit]').click(); document.body.classList.add('xp-armando'); }
  function restaurar() { if (!estado) return; document.body.classList.remove('xp-armando'); D.slides.forEach(s => { s.classList.remove('xp-bg', 'xp-solo', 'xp-on'); s.classList.toggle('active', estado.act.includes(s)); });
    $$('.xp-p,.xp-on,.xp-nw').forEach(e => e.classList.remove('xp-p', 'xp-on', 'xp-nw')); const sl = D.slides[estado.i]; estado = null; if (sl) { D.resetSlide(sl); D.enterSlide(sl, .1); } }
  async function preparar(sl) {
    D.slides.forEach(s => { s.classList.toggle('active', s === sl); s.classList.remove('leaving'); if (window.gsap) gsap.set(s, { clearProps: 'transform,opacity,xPercent,yPercent,rotationX,rotationY,scale' }); });
    if (window.gsap) { [sl, ...sl.querySelectorAll('*')].forEach(e => { if (e._gsap) gsap.killTweensOf(e); }); if (sl._ftl) { sl._ftl.kill(); sl._ftl = null; } }
    D.showAll(sl); D.fire(sl, 'print');
    if (window.gsap) { $$(AUTO, sl).forEach(e => gsap.set(e, { opacity: 1, x: D.base(e).x, y: D.base(e).y })); $$('.g-kb', sl).forEach(e => gsap.set(e, { scale: 1.04, x: 0 })); }
    // los textos de una sola línea no se parten en la foto (la foto mide las letras apenas distinto)
    const rg = document.createRange();
    $$('*', sl).forEach(el => { const tx = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()); if (!tx.length) return; let top = null, una = true;
      for (const n of tx) { rg.selectNodeContents(n); for (const r of rg.getClientRects()) { if (!r.width) continue; if (top == null) top = r.top; else if (Math.abs(r.top - top) > 3) { una = false; break; } } if (!una) break; }
      if (una && top != null) el.classList.add('xp-nw'); });
    await frame(); await wait(120);
  }

  /* ---------- qué se anima en cada lámina (mismo orden y tiempos que en el sistema) ---------- */
  const visible = el => { if (el.closest('.el-off,.slot-off,.box-off,.mn-off')) return false; const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false; const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0; };
  function piezas(sl) {
    const out = []; let t = 0;
    $$('[data-a]', sl).filter(el => !el.closest('[data-frag]')).forEach(el => { const at = el.dataset.at != null ? parseFloat(el.dataset.at) : t + parseFloat(el.dataset.d || 0); t = at + parseFloat(el.dataset.gap || .09);
      out.push({ el, k: el.dataset.a || 'up', at, dur: parseFloat(el.dataset.dur || .8) }); });
    const autos = $$(AUTO, sl).filter(e => !e.closest('.free,[data-frag]')), st = Math.min(.09, 1.2 / (autos.length || 1));
    autos.forEach((el, i) => out.push({ el, k: 'auto', at: i * st, dur: .55 }));
    // elementos agregados con el editor (cuadros, textos, fotos, tablas)
    const L = e => (D.store.layout['free:' + e.dataset.fid] || {});
    $$('.free', sl).filter(e => !e.classList.contains('el-off')).sort((a, b) => Math.round((L(a).y || 0) / 80) - Math.round((L(b).y || 0) / 80) || (L(a).x || 0) - (L(b).x || 0))
      .forEach((e, i) => { const t0 = .07 + Math.min(i * .13, 1.6); out.push({ el: e, k: e.classList.contains('fimg') ? 'blur' : 'freeUp', at: t0, dur: e.classList.contains('fimg') ? 1 : .8 });
        $$('tbody tr', e).forEach((r, j) => out.push({ el: r, k: 'auto', at: t0 + .22 + j * .07, dur: .5 })); });
    // anillos y barras: se dibujan como en el sistema (rueda / barrido)
    $$('.uring .arc,.g-arc', sl).forEach(el => out.push({ el, k: 'wheel', at: .45, dur: 1.5, box: el.closest('svg') }));
    $$('.uc-bar .fill', sl).forEach(el => out.push({ el, k: 'wipe', at: .9, dur: 1.2 }));
    // puntos que aparecen con un clic
    $$('[data-frag]', sl).sort((a, b) => (+a.dataset.frag || 0) - (+b.dataset.frag || 0)).forEach((el, i) => out.push({ el, k: 'frag', at: 0, dur: .55, clic: i + 1 }));
    const seen = new Set(), ps = out.filter(p => { if (seen.has(p.el) || !visible(p.el)) return false; seen.add(p.el); return true; });
    // nada entra antes que el cuadro que lo contiene; las viñetas y filas entran en cascada después de su cuadro
    const cuenta = new Map();
    ps.forEach(p => { let anc = null; ps.forEach(q => { if (q !== p && q.el.contains(p.el) && q.k !== 'auto' && (!anc || anc.el.contains(q.el))) anc = q; });
      ps.forEach(q => { if (q !== p && q.el.contains(p.el) && q.clic) p.clic = q.clic; });
      if (!anc) return;
      if (p.k === 'auto') { const j = cuenta.get(anc) || 0; cuenta.set(anc, j + 1); p.at = Math.max(p.at, anc.at + .15 + j * .09); }
      else p.at = Math.max(p.at, anc.at + (p.k === 'wheel' || p.k === 'wipe' ? .3 : 0)); });
    ps.sort((a, b) => a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    return ps;
  }

  /* ---------- fotografía de una capa ---------- */
  const keep = n => !(n.nodeType === 1 && (n.tagName === 'VIDEO' || n.tagName === 'IFRAME' || (n.matches && n.matches(SKIP))));
  async function foto(sl) { const MS = window.modernScreenshot;
    return MS.domToCanvas(sl, { width: W, height: H, scale: 1, backgroundColor: null, filter: keep, timeout: 30000, font: { preferredFormat: 'woff2' }, fetch: { requestInit: { cache: 'force-cache' } } }); }
  function recorte(c, fijo) {
    if (fijo) return fijo;
    const x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height).data, w = c.width; let x0 = w, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) { const row = y * w * 4; let any = false; for (let i = 0; i < w; i++) if (d[row + i * 4 + 3] > 3) { any = true; if (i < x0) x0 = i; if (i > x1) x1 = i; } if (any) { if (y < y0) y0 = y; y1 = y; } }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  const toBlob = (c, type, q) => new Promise(ok => c.toBlob(ok, type, q));
  async function cortar(c, r, type, q) { const o = document.createElement('canvas'); o.width = r.w; o.height = r.h; o.getContext('2d').drawImage(c, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); return toBlob(o, type, q); }
  const rectEn = (sl, el) => { const a = sl.getBoundingClientRect(), b = el.getBoundingClientRect(), k = a.width / W || 1; const x = Math.max(0, Math.floor((b.left - a.left) / k)), y = Math.max(0, Math.floor((b.top - a.top) / k)); return { x, y, w: Math.min(W - x, Math.ceil(b.width / k)), h: Math.min(H - y, Math.ceil(b.height / k)) }; };

  /* ---------- video: optimizar (720p H.264) y portada ---------- */
  async function optimizar(blob, k) {
    const cacheKey = 'opt:' + k, firma = blob.size + ':' + (blob.lastModified || '');
    try { const c = await D.vCache(cacheKey); if (c && c.firma === firma && c.blob) return c.blob; } catch (e) { }
    if (!window.VideoEncoder) throw new Error('este navegador no puede optimizar videos');
    const MB = await import(new URL('assets/lib/mediabunny.min.mjs', B || location.href).href);
    const input = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS });
    const vt = await input.getPrimaryVideoTrack(); if (!vt) throw new Error('sin pista de video');
    const w0 = vt.displayWidth || 1920, h0 = vt.displayHeight || 1080, f = w0 >= h0 ? Math.min(1, 1280 / w0, 720 / h0) : Math.min(1, 720 / w0, 1280 / h0);
    const w = Math.round(w0 * f / 2) * 2, h = Math.round(h0 * f / 2) * 2;
    if (!(await MB.canEncodeVideo('avc', { width: w, height: h, bitrate: 1.1e6 }))) throw new Error('este navegador no codifica H.264');
    const intento = async audio => { const output = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new MB.BufferTarget() });
      const conv = await MB.Conversion.init({ input, output, video: { width: w, height: h, fit: 'contain', codec: 'avc', bitrate: 1.1e6 }, audio });
      if (!conv.isValid) throw new Error('conversión no válida');
      if (conv.discardedTracks && conv.discardedTracks.some(t => t.track.type === 'audio')) throw new Error('audio');
      let last = Date.now(), p = 0; conv.onProgress = v => { p = v; last = Date.now(); prog(`Optimizando el video… ${Math.round(v * 100)} %`, 8 + v * 52); };
      const vigila = setInterval(() => { if (cancelado || Date.now() - last > 45000) conv.cancel(); }, 1000);
      try { await conv.execute(); } finally { clearInterval(vigila); } check(); if (p < .98 && Date.now() - last > 45000) throw new Error('el video se trabó');
      return new Blob([output.target.buffer], { type: 'video/mp4' }); };
    let out; try { out = await intento({ codec: 'aac', bitrate: 96e3 }); } catch (e) { if (e.message === 'cancelado') throw e; out = await intento({}); }
    if (out.size > blob.size * .9 && /mp4/.test(blob.type)) out = blob; // no valió la pena
    try { await D.vCache(cacheKey, { firma, blob: out }); } catch (e) { }
    return out;
  }
  async function portada(blob) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; const url = URL.createObjectURL(blob); v.src = url;
    const ev = (n, ms) => new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('tiempo')), ms); v.addEventListener(n, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); ko(new Error('video')); }, { once: true }); });
    let info = { w: 1920, h: 1080, dur: 0, img: null };
    try { await ev('loadedmetadata', 10000); info.w = v.videoWidth || 1920; info.h = v.videoHeight || 1080; info.dur = isFinite(v.duration) ? v.duration : 0;
      v.currentTime = Math.min(3, (info.dur || 8) / 4); await ev('seeked', 10000); await wait(80);
      const c = document.createElement('canvas'); c.width = Math.min(1280, info.w); c.height = Math.round(c.width * info.h / info.w); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); info.img = await toBlob(c, 'image/jpeg', .86); }
    catch (e) { console.warn('portada del video', e); }
    URL.revokeObjectURL(url);
    if (!info.img) { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, 1280, 720); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(640, 360, 70, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.moveTo(615, 320); x.lineTo(615, 400); x.lineTo(682, 360); x.fill(); info.img = await toBlob(c, 'image/jpeg', .86); }
    return info;
  }

  /* ---------- XML de PowerPoint ---------- */
  const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const RT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  const xf = r => `<a:xfrm><a:off x="${Math.round(r.x * EMU)}" y="${Math.round(r.y * EMU)}"/><a:ext cx="${Math.max(1, Math.round(r.w * EMU))}" cy="${Math.max(1, Math.round(r.h * EMU))}"/></a:xfrm>`;
  const pic = (id, name, alt, rid, r, extra = '', nv = '<p:nvPr/>', hl = '') => `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${esc(name)}" descr="${esc(alt)}">${hl}</p:cNvPr><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>${nv}</p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xf(r)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>${extra}</p:pic>`;

  // efectos de entrada: [presetID, subtipo, comportamientos]
  const MOV = { up: [0, .0556], down: [0, -.0463], left: [-.0417, 0], right: [.0417, 0], rise: [0, .13], auto: [-.0188, 0], freeUp: [0, .0444], frag: [0, .0278], flip: [0, -.03] };
  const ESC = { zoom: .82, pop: .3, rise: .96, blur: 1.06 };
  function efecto(n, spid, k, delay, dur, primero, clic) {
    const id = () => n.v++, tg = `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`, ms = Math.round(dur * 1000);
    const set = `<p:set><p:cBhvr><p:cTn id="${id()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>${tg}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>`;
    const filtro = f => `<p:animEffect transition="in" filter="${f}"><p:cBhvr><p:cTn id="${id()}" dur="${ms}"/>${tg}</p:cBhvr></p:animEffect>`;
    const anim = (attr, from, to) => `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${id()}" dur="${ms}" decel="100000" fill="hold"/>${tg}<p:attrNameLst><p:attrName>${attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="${from}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="${to}"/></p:val></p:tav></p:tavLst></p:anim>`;
    let preset = 10, subt = 0, body;
    const cTnId = id();
    if (k === 'wheel') { preset = 21; subt = 1; body = set + filtro('wheel(1)'); }
    else if (k === 'wipe' || k === 'grow') { preset = 22; subt = 8; body = set + filtro('wipe(left)'); }
    else { body = set + filtro('fade'); const m = MOV[k]; if (m) { if (m[0]) body += anim('ppt_x', `#ppt_x${m[0] > 0 ? '+' : ''}${m[0]}`, '#ppt_x'); if (m[1]) body += anim('ppt_y', `#ppt_y${m[1] > 0 ? '+' : ''}${m[1]}`, '#ppt_y'); }
      const s = ESC[k]; if (s) body += anim('ppt_w', `#ppt_w*${s}`, '#ppt_w') + anim('ppt_h', `#ppt_h*${s}`, '#ppt_h'); }
    const nodo = clic && primero ? 'clickEffect' : 'withEffect';
    return `<p:par><p:cTn id="${cTnId}" presetID="${preset}" presetClass="entr" presetSubtype="${subt}" fill="hold" grpId="0" nodeType="${nodo}"><p:stCondLst><p:cond delay="${Math.round(delay * 1000)}"/></p:stCondLst><p:childTnLst>${body}</p:childTnLst></p:cTn></p:par>`;
  }
  function grupo(n, efectos, auto) {
    const a = n.v++, b = n.v++;
    return `<p:par><p:cTn id="${a}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/>${auto ? '<p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>' : ''}</p:stCondLst><p:childTnLst><p:par><p:cTn id="${b}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${efectos(n)}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
  }
  function tiempos(capas, video) {
    // ids: 1 = raíz, 2 = secuencia principal
    const n = { v: 3 }, grupos = [];
    const auto = capas.filter(c => !c.clic), clics = [...new Set(capas.filter(c => c.clic).map(c => c.clic))].sort((a, b) => a - b);
    const playV = n2 => { const x = n2.v++, y = n2.v++; return `<p:par><p:cTn id="${x}" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="withEffect"><p:stCondLst><p:cond delay="${Math.round(video.delay * 1000)}"/></p:stCondLst><p:childTnLst><p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="${y}" dur="${video.ms}" fill="hold"/><p:tgtEl><p:spTgt spid="${video.id}"/></p:tgtEl></p:cBhvr></p:cmd></p:childTnLst></p:cTn></p:par>`; };
    if (auto.length || video) grupos.push(grupo(n, n2 => auto.map((c, i) => efecto(n2, c.id, c.k, c.at, c.dur, i === 0, false)).join('') + (video ? playV(n2) : ''), true));
    clics.forEach(cl => grupos.push(grupo(n, n2 => capas.filter(c => c.clic === cl).map((c, i) => efecto(n2, c.id, c.k, c.at, c.dur, i === 0, true)).join(''), false)));
    if (!grupos.length) return '';
    const media = video ? `<p:video><p:cMediaNode vol="80000"><p:cTn id="${n.v++}" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${video.id}"/></p:tgtEl></p:cMediaNode></p:video>` : '';
    return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${grupos.join('')}</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>${media}</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
  }

  /* ---------- armado ---------- */
  async function run(opts) {
    cancelado = false; prog('Preparando…', 2);
    await D.loadScript('assets/lib/modern-screenshot.min.js?v=4.7.0'); await D.loadScript('assets/lib/jszip.min.js?v=3.10.1'); await D.loadScript('assets/js/pptx-base.js?v=1');
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    guardarEstado(); await wait(150);
    const lams = D.slides.filter(s => !s.classList.contains('is-hidden'));
    // videos del equipo
    const vids = {}; let nv = 0; const conVideo = lams.flatMap(sl => $$('.vslot', sl)).filter(b => !b.closest('.el-off,.slot-off,.box-off'));
    for (const box of conVideo) { const k = box.dataset.vslot; let blob = await D.vBlob(k); const link = (D.store.meta.videos || {})[k];
      if (!blob && link && typeof link === 'object' && link.parts) { try { prog('Bajando el video guardado…', 6); const parts = []; for (const u of link.parts) parts.push(await (await fetch(u)).blob()); blob = new Blob(parts, { type: link.type || 'video/mp4' }); } catch (e) { } }
      if (blob) { const tipo = blob.type || ''; if (opts.optimizar !== false && (blob.size > OPT_MB * 1048576 || !/mp4/.test(tipo))) { prog('Optimizando el video…', 8); sub('Se achica a 720p para que el PowerPoint se pueda enviar. Puede tardar unos minutos.');
          try { blob = await optimizar(blob, k); } catch (e) { if (e.message === 'cancelado') throw e; console.warn('optimizar', e); D.toast('El video va sin optimizar (' + e.message + ')', 5000); } sub('Armando el PowerPoint en esta PC (no se sube nada). No cierre esta pestaña.'); }
        check(); const ext = /webm/.test(blob.type) ? 'webm' : /quicktime|mov/.test(blob.type) ? 'mov' : 'mp4'; prog('Tomando la portada del video…', 61);
        vids[k] = { blob, ext, n: ++nv, info: await portada(blob) }; }
      else if (typeof link === 'string' && /^https?:/.test(link)) vids[k] = { link }; }
    const zip = new JSZip(), put = (n, d, o) => zip.file(n, d, Object.assign({ createFolders: false }, o)), media = { file: (n, d, o) => d === undefined ? zip.file('ppt/media/' + n) : put('ppt/media/' + n, d, o) }; let img = 0; const ct = new Set(), sldXml = [];
    for (let si = 0; si < lams.length; si++) { check(); const sl = lams[si], base = 62 + 30 * si / lams.length;
      prog(`Lámina ${si + 1} de ${lams.length}: ${(sl.dataset.title || '').trim()}`, base);
      await preparar(sl); const ps = piezas(sl); ps.forEach(p => p.el.classList.add('xp-p'));
      const rels = [`<Relationship Id="rId1" Type="${RT}slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`]; let rid = 1, spid = 1; const shapes = [], capas = [];
      // fondo (todo lo que no se anima)
      sl.classList.add('xp-bg'); const fondo = await foto(sl); sl.classList.remove('xp-bg'); check();
      img++; media.file(`img${img}.jpeg`, await toBlob(fondo, 'image/jpeg', .92)); ct.add('jpeg'); rels.push(`<Relationship Id="rId${++rid}" Type="${RT}image" Target="../media/img${img}.jpeg"/>`);
      shapes.push(pic(++spid, 'Fondo', (sl.dataset.title || 'Lámina') + ' (fondo)', 'rId' + rid, { x: 0, y: 0, w: W, h: H }));
      sl.classList.add('xp-solo');
      for (let pi = 0; pi < ps.length; pi++) { check(); const p = ps[pi]; prog(`Lámina ${si + 1} de ${lams.length}: capa ${pi + 1} de ${ps.length}`, base + 30 / lams.length * (pi + 1) / (ps.length + 1));
        p.el.classList.add('xp-on'); const c = await foto(sl); p.el.classList.remove('xp-on');
        const r = recorte(c, p.box ? rectEn(sl, p.box) : null); if (!r) continue;
        img++; media.file(`img${img}.png`, await cortar(c, r, 'image/png')); ct.add('png'); rels.push(`<Relationship Id="rId${++rid}" Type="${RT}image" Target="../media/img${img}.png"/>`);
        const id = ++spid, alt = (p.el.innerText || p.el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 400);
        shapes.push(pic(id, 'Capa ' + (pi + 1), alt, 'rId' + rid, r)); capas.push({ id, k: p.k, at: p.at, dur: p.dur, clic: p.clic, el: p.el }); }
      sl.classList.remove('xp-solo'); ps.forEach(p => p.el.classList.remove('xp-p'));
      // video de la lámina
      let video = null;
      for (const box of $$('.vslot', sl).filter(b => vids[b.dataset.vslot])) { const v = vids[box.dataset.vslot], R = rectEn(sl, box); const cap = capas.find(c => c.el === box || c.el.contains(box));
        if (v.blob) { const f = Math.min(R.w / v.info.w, R.h / v.info.h), w = Math.round(v.info.w * f), h = Math.round(v.info.h * f), r = { x: R.x + Math.round((R.w - w) / 2), y: R.y + Math.round((R.h - h) / 2), w, h };
          if (!media.file(`media${v.n}.${v.ext}`)) media.file(`media${v.n}.${v.ext}`, v.blob, { binary: true, compression: 'STORE' }); ct.add(v.ext);
          img++; media.file(`img${img}.jpeg`, v.info.img); ct.add('jpeg');
          const rM = ++rid, rV = ++rid, rP = ++rid;
          rels.push(`<Relationship Id="rId${rM}" Type="http://schemas.microsoft.com/office/2007/relationships/media" Target="../media/media${v.n}.${v.ext}"/>`, `<Relationship Id="rId${rV}" Type="${RT}video" Target="../media/media${v.n}.${v.ext}"/>`, `<Relationship Id="rId${rP}" Type="${RT}image" Target="../media/img${img}.jpeg"/>`);
          const id = ++spid;
          shapes.push(pic(id, 'Video', 'Video de la lámina', 'rId' + rP, r, '', `<p:nvPr><a:videoFile r:link="rId${rV}"/><p:extLst><p:ext uri="{DAA4B4D4-6D71-4841-9C94-3DA2D8C0AF00}"><p14:media xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" r:embed="rId${rM}"/></p:ext></p:extLst></p:nvPr>`, '<a:hlinkClick r:id="" action="ppaction://media"/>'));
          if (cap) capas.push({ id, k: cap.k, at: cap.at, dur: cap.dur, clic: cap.clic, el: box });
          video = { id, ms: Math.max(1000, Math.round((v.info.dur || 600) * 1000)), delay: ((cap ? cap.at + cap.dur : 0) + .4) }; }
        else if (v.link) { const rL = ++rid; rels.push(`<Relationship Id="rId${rL}" Type="${RT}hyperlink" Target="${esc(v.link)}" TargetMode="External"/>`);
          const c = document.createElement('canvas'); c.width = 720; c.height = 140; const x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.72)'; x.beginPath(); x.roundRect(0, 0, 720, 140, 70); x.fill(); x.fillStyle = '#e2be6a'; x.font = '700 44px Montserrat, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('▶  Ver el video (internet)', 360, 72);
          img++; media.file(`img${img}.png`, await toBlob(c, 'image/png')); ct.add('png'); const rI = ++rid; rels.push(`<Relationship Id="rId${rI}" Type="${RT}image" Target="../media/img${img}.png"/>`);
          shapes.push(pic(++spid, 'Enlace al video', 'Abrir el video: ' + v.link, 'rId' + rI, { x: R.x + (R.w - 720) / 2, y: R.y + (R.h - 140) / 2, w: 720, h: 140 }, '', '<p:nvPr/>', `<a:hlinkClick r:id="rId${rL}"/>`)); } }
      const tr = '<p:transition spd="slow"><p:push dir="l"/></p:transition>';
      sldXml.push({ xml: `${HEAD}<p:sld ${NS}><p:cSld name="${esc((sl.dataset.title || 'Lámina ' + (si + 1)).trim())}"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>${tr}${tiempos(capas, video)}</p:sld>`,
        rels: `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>` });
      await wait(0); }
    restaurar();
    prog('Juntando el archivo…', 93);
    const P = window.PPTX_BASE, n = sldXml.length, title = deckTitle();
    sldXml.forEach((s, i) => { put(`ppt/slides/slide${i + 1}.xml`, s.xml); put(`ppt/slides/_rels/slide${i + 1}.xml.rels`, s.rels); });
    const MIME = { jpeg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
    put('[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>${[...ct].map(e => `<Default Extension="${e}" ContentType="${MIME[e]}"/>`).join('')}<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/><Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/><Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>${sldXml.map((s, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`);
    put('_rels/.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${RT}extended-properties" Target="docProps/app.xml"/></Relationships>`);
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    put('docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dc:creator>Presentaciones de Seguridad</dc:creator><cp:lastModifiedBy>Presentaciones de Seguridad</cp:lastModifiedBy><cp:revision>1</cp:revision><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`);
    put('docProps/app.xml', `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><TotalTime>0</TotalTime><Words>0</Words><Application>Microsoft Office PowerPoint</Application><PresentationFormat>Panorámica</PresentationFormat><Paragraphs>0</Paragraphs><Slides>${n}</Slides><Notes>0</Notes><HiddenSlides>0</HiddenSlides><MMClips>${nv}</MMClips><ScaleCrop>false</ScaleCrop><LinksUpToDate>false</LinksUpToDate><SharedDoc>false</SharedDoc><HyperlinksChanged>false</HyperlinksChanged><AppVersion>16.0000</AppVersion></Properties>`);
    put('ppt/presentation.xml', `${HEAD}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${sldXml.map((s, i) => `<p:sldId id="${256 + i}" r:id="rId${10 + i}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${W * EMU}" cy="${H * EMU}"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:defPPr><a:defRPr lang="es-PE"/></a:defPPr></p:defaultTextStyle></p:presentation>`);
    put('ppt/_rels/presentation.xml.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}slideMaster" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rId2" Type="${RT}presProps" Target="presProps.xml"/><Relationship Id="rId3" Type="${RT}viewProps" Target="viewProps.xml"/><Relationship Id="rId4" Type="${RT}theme" Target="theme/theme1.xml"/><Relationship Id="rId5" Type="${RT}tableStyles" Target="tableStyles.xml"/>${sldXml.map((s, i) => `<Relationship Id="rId${10 + i}" Type="${RT}slide" Target="slides/slide${i + 1}.xml"/>`).join('')}</Relationships>`);
    put('ppt/slideMasters/slideMaster1.xml', P.master); put('ppt/slideMasters/_rels/slideMaster1.xml.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="${RT}theme" Target="../theme/theme1.xml"/></Relationships>`);
    put('ppt/slideLayouts/slideLayout1.xml', P.layout); put('ppt/slideLayouts/_rels/slideLayout1.xml.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${RT}slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`);
    put('ppt/theme/theme1.xml', P.theme); put('ppt/presProps.xml', P.presProps); put('ppt/viewProps.xml', P.viewProps); put('ppt/tableStyles.xml', P.tableStyles);
    const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE', compressionOptions: { level: 6 } }, m => { prog('Juntando el archivo…', 93 + m.percent * .06); check(); });
    const name = fileBase() + '.pptx'; prog('Listo, descargando…', 100); save(blob, name); D.ultimoPptx = blob; done();
    D.toast(`✅ Descargado «${name}» (${(blob.size / 1048576).toFixed(1)} MB). Se abre con PowerPoint, sin internet${nv ? ', con el video adentro' : ''}.`, 9000);
    return blob;
  }
})();
