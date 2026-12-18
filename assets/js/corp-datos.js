/* ==========================================================
   Riesgos críticos corporativo · «📝 Datos de la reunión»
   Un formulario con todos los datos de la plantilla fija: nombres de las unidades, control de fatiga,
   indicadores OPT, cada lámina de OPT del mes (riesgo crítico, PETS, área, supervisor, nivel,
   fortalezas y oportunidades de mejora) y el video.
   Lo que se escribe aquí queda en las láminas (y en la nube, como cualquier texto editado).
   El video NO se sube a la nube: queda en este equipo y viaja dentro del archivo «⬇ Descargar».
   ========================================================== */
(function () {
  'use strict';
  const D = window.DECK; if (!D || D.corpDatos) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const txt = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  const slides = () => D.slides || $$('.slide');
  const fatSl = () => slides().filter(s => $('.ucard[data-u=fat]', s));
  const optSl = () => slides().filter(s => $('.ucard[data-u=opt]', s));
  const detSl = () => slides().filter(s => $('.optd', s));
  const vidBoxes = () => $$('.vslot');

  // guarda un texto de la plantilla igual que si se hubiera escrito en la lámina
  const saveTxt = (el, html) => { if (!el) return; const h = el.closest('.rich') || el; if (h !== el) el.innerHTML = html; else h.innerHTML = html;
    try { D.store.text[D.textKey(h)] = h.innerHTML; } catch (e) { } if (h.dataset.orig != null) h.dataset.orig = h.innerHTML; };
  const saveTbl = t => { const sl = t.closest('.slide'), i = $$('[data-tbl]', sl).filter(x => !x.closest('.free')).indexOf(t); if (i < 0) return; const c = t.cloneNode(true); c.querySelectorAll('[style]').forEach(x => x.removeAttribute('style')); D.store.tables[sl.id + ':' + i] = (D.cleanHTML || (h => h))(c.innerHTML.replace(/ contenteditable="(true|false)"/g, '')); };
  const lines = s => String(s || '').split('\n').map(x => x.replace(/^\s*[-•·*]\s*/, '').trim()).filter(Boolean);

  /* ---------- leer lo que hay hoy en las láminas ---------- */
  function leer() {
    const f0 = fatSl()[0], o0 = optSl()[0];
    const uni = $$('.ucard', f0 || o0 || document).map(c => txt($('.uc-h', c)));
    const cards = (sl, keys) => $$('.ucard', sl).map(c => Object.fromEntries(keys.map(k => [k, txt($(`[data-k="${k}"]`, c))])));
    return {
      uni,
      fat: f0 ? cards(f0, ['ap', 'na', 'sl', 'bd']) : [],
      opt: o0 ? cards(o0, ['ej', 'pr', 'pets']) : [],
      det: detSl().map(sl => { const th = $('.od-head th', sl), tds = $$('.od-head tbody tr:nth-child(2) td', sl);
        return { id: sl.id, rc: txt($('.od-rc .edit', sl)), pets: txt(th).replace(/^PETS:\s*/i, ''), area: txt(tds[0]), sup: txt(tds[1]), nivel: txt(tds[2]).toUpperCase(),
          fort: $$('.od-box.ok li', sl).map(txt).join('\n'), mej: $$('.od-box.mej li', sl).map(txt).join('\n') }; })
    };
  }

  /* ---------- escribir en las láminas ---------- */
  function escribir(v) {
    // nombres de las unidades: en todas las láminas con tarjetas (fatiga e indicadores OPT)
    slides().forEach(sl => $$('.ucard', sl).forEach((c, i) => { const h = $('.uc-h', c); if (h && v.uni[i] != null && txt(h) !== v.uni[i]) saveTxt(h, esc(v.uni[i])); }));
    fatSl().forEach(sl => $$('.ucard', sl).forEach((c, i) => { const d = v.fat[i]; if (d) Object.entries(d).forEach(([k, x]) => { const el = $(`[data-k="${k}"]`, c); if (el && txt(el) !== x) saveTxt(el, esc(x)); }); }));
    optSl().forEach(sl => $$('.ucard', sl).forEach((c, i) => { const d = v.opt[i]; if (d) Object.entries(d).forEach(([k, x]) => { const el = $(`[data-k="${k}"]`, c); if (el && txt(el) !== x) saveTxt(el, esc(x)); }); }));
    v.det.forEach(d => { const sl = document.getElementById(d.id); if (!sl) return;
      const rc = $('.od-rc .edit', sl); if (rc) saveTxt(rc, esc(d.rc));
      const t = $('.od-head', sl); if (t) { const th = $('th', t); if (th) th.innerHTML = 'PETS: ' + esc(d.pets); const tds = $$('tbody tr:nth-child(2) td', t);
        if (tds[0]) tds[0].innerHTML = esc(d.area); if (tds[1]) tds[1].innerHTML = esc(d.sup);
        if (tds[2]) { const n = (d.nivel || '').toUpperCase(); tds[2].innerHTML = esc(n); tds[2].className = 'rk ' + (/^A/.test(n) ? 'a' : /^B/.test(n) ? 'b' : 'm'); }
        saveTbl(t); }
      const box = (cls, head, val) => { const b = $('.od-box.' + cls, sl); if (!b) return; const h5 = $('h5', b); const li = lines(val);
        saveTxt(b, (h5 ? h5.outerHTML : head) + '<ul>' + (li.length ? li.map(x => '<li>' + esc(x) + '</li>').join('') : '<li>&nbsp;</li>') + '</ul>'); };
      box('ok', '<h5>✔ FORTALEZAS</h5>', d.fort); box('mej', '<h5>⚠ OPORTUNIDADES DE MEJORA</h5>', d.mej); });
    D.persist && D.persist();
    slides().forEach(sl => { sl.dispatchEvent(new Event('input', { bubbles: true })); D.fire && D.fire(sl, 'edited'); });
  }

  /* ---------- ventana ---------- */
  let W = null;
  const CSS = `.cd-ov{position:fixed;inset:0;z-index:9000;background:rgba(14,13,11,.62);display:grid;place-items:center;font-family:Montserrat,sans-serif}
.cd-w{width:min(1060px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#fffdf8;border-radius:22px;box-shadow:0 40px 100px -30px rgba(0,0,0,.75);overflow:hidden;color:#111}
.cd-h{display:flex;align-items:center;gap:14px;padding:18px 24px;background:#1a1917;color:#fff}.cd-h h3{margin:0;font-size:21px}.cd-h p{margin:2px 0 0;font-size:13px;color:#e8c97f}
.cd-h .x{margin-left:auto;border:0;background:#33312c;color:#fff;width:38px;height:38px;border-radius:50%;font-size:18px;cursor:pointer}
.cd-b{overflow:auto;padding:18px 24px 8px}.cd-s{margin:0 0 18px;padding:16px 18px;border:2px solid #efe6d2;border-radius:16px;background:#fff}
.cd-s>h4{margin:0 0 12px;font-size:16px;letter-spacing:.06em;text-transform:uppercase;color:#7a5a12}
.cd-g{display:grid;gap:10px}.cd-g.c3{grid-template-columns:repeat(3,1fr)}.cd-g.c2{grid-template-columns:1fr 1fr}.cd-g.c4{grid-template-columns:repeat(4,1fr)}
.cd-u{border:1px solid #efe6d2;border-radius:12px;padding:10px 12px;background:#fcf9f2}.cd-u>b{display:block;margin-bottom:8px;font-size:14px;color:#111}
.cd label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:#111}
.cd input,.cd textarea,.cd select{font:600 15px Montserrat,sans-serif;color:#111;border:2px solid #e3d8c2;border-radius:10px;padding:8px 10px;background:#fff;width:100%;box-sizing:border-box}
.cd textarea{min-height:120px;resize:vertical;line-height:1.4}.cd input:focus,.cd textarea:focus,.cd select:focus{outline:none;border-color:#c39531}
.cd small{font-weight:600;color:#111}
.cd-f{display:flex;gap:10px;align-items:center;padding:14px 24px;border-top:2px solid #efe6d2;background:#fbf7ee}
.cd-f button,.cd-s button{font:800 15px Montserrat,sans-serif;border:0;border-radius:12px;padding:11px 18px;cursor:pointer;background:#ece3d0;color:#111}
.cd-f .ok{background:linear-gradient(135deg,#e2be6a,#c39531);color:#111}.cd-v{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.cd-v .st{flex:1 1 100%;font-size:14px;font-weight:700;color:#111}
.corp-btn{position:fixed;left:16px;bottom:170px;z-index:60;font:800 15px Montserrat,sans-serif;border:0;border-radius:14px;padding:12px 18px;background:linear-gradient(135deg,#e2be6a,#c39531);color:#111;cursor:pointer;box-shadow:0 10px 26px -10px rgba(0,0,0,.6);display:none}
.corp-dl{position:fixed;right:24px;top:18px;z-index:70;display:flex;align-items:center;gap:14px;font:900 22px/1.1 Montserrat,sans-serif;letter-spacing:.02em;border:3px solid #fff;border-radius:18px;padding:16px 26px 16px 20px;background:linear-gradient(135deg,#f0cf78,#c39531);color:#111;cursor:pointer;box-shadow:0 16px 40px -12px rgba(0,0,0,.75);text-align:left}
.corp-dl:hover{filter:brightness(1.07);transform:translateY(-1px)}.corp-dl i{font-style:normal;font-size:38px;line-height:1}.corp-dl small{display:block;font:700 13px Montserrat,sans-serif;margin-top:4px;color:#111}
body.editing .corp-dl{top:auto;bottom:250px;right:auto;left:16px;width:268px;font-size:18px;padding:14px 16px;gap:10px}body.editing .corp-dl i{font-size:30px}body.editing .corp-dl small{font-size:11px}.corp-fs .corp-dl,.printing .corp-dl,.offline-pkg .corp-dl{display:none!important}
body.editing .corp-btn{display:block}.printing .corp-btn,.offline-pkg .corp-btn,.solo-ver .corp-btn{display:none!important}`;

  function abrir() {
    if (!D.editing || !D.editing()) { const b = $('.ui [data-k=edit]'); b && b.click(); }
    if (!$('#cd-css')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'cd-css', textContent: CSS }));
    const v = leer(); W && W.remove(); W = document.createElement('div'); W.className = 'cd-ov cd'; W.setAttribute('data-noedit', '');
    const U = i => esc(v.uni[i] || 'Unidad ' + (i + 1));
    W.innerHTML = `<div class="cd-w"><div class="cd-h"><div style="font-size:30px">📝</div><div><h3>Datos de la reunión · Riesgos críticos corporativo</h3><p>Todo lo que cambie aquí se ve al instante en las láminas</p></div><button class="x" title="Cerrar">✕</button></div>
      <div class="cd-b">
        <div class="cd-s"><h4>Unidades</h4><div class="cd-g c3">${v.uni.map((u, i) => `<label>Unidad ${i + 1}<input data-u="${i}" value="${esc(u)}"></label>`).join('')}</div></div>
        ${v.fat.length ? `<div class="cd-s"><h4>🌙 Control de fatiga</h4><div class="cd-g c3">${v.fat.map((f, i) => `<div class="cd-u"><b class="cd-un" data-i="${i}">${U(i)}</b><div class="cd-g c2">
          <label>Aptos<input data-f="${i}:ap" value="${esc(f.ap)}" inputmode="numeric"></label><label>No aptos<input data-f="${i}:na" value="${esc(f.na)}" inputmode="numeric"></label>
          <label>Sueño promedio (h:mm)<input data-f="${i}:sl" value="${esc(f.sl)}" placeholder="7:24"></label><label>Bandas activas<input data-f="${i}:bd" value="${esc(f.bd)}" inputmode="numeric"></label></div></div>`).join('')}</div>
          <small>El % de aptos, el anillo y la barra de sueño se calculan solos.</small></div>` : ''}
        ${v.opt.length ? `<div class="cd-s"><h4>📋 Indicadores OPT</h4><div class="cd-g c3">${v.opt.map((o, i) => `<div class="cd-u"><b class="cd-un" data-i="${i}">${U(i)}</b><div class="cd-g c3">
          <label>Ejecutadas<input data-o="${i}:ej" value="${esc(o.ej)}" inputmode="numeric"></label><label>Programadas<input data-o="${i}:pr" value="${esc(o.pr)}" inputmode="numeric"></label><label>PETS a mejorar<input data-o="${i}:pets" value="${esc(o.pets)}"></label></div></div>`).join('')}</div>
          <small>El avance % y las OPT pendientes se calculan solos.</small></div>` : ''}
        ${v.det.map((d, j) => `<div class="cd-s" data-det="${j}"><h4>🔎 OPT del mes${v.det.length > 1 ? ' · lámina ' + (j + 1) : ''}</h4>
          <div class="cd-g c2"><label>Riesgo crítico<input data-d="rc" value="${esc(d.rc)}"></label><label>PETS (código y nombre)<input data-d="pets" value="${esc(d.pets)}"></label></div>
          <div class="cd-g c3" style="margin-top:10px"><label>Área / E.C.<input data-d="area" value="${esc(d.area)}"></label><label>Supervisor<input data-d="sup" value="${esc(d.sup)}"></label>
            <label>Nivel de riesgo<select data-d="nivel">${['BAJO', 'MEDIO', 'ALTO'].map(n => `<option ${n === d.nivel ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
          <div class="cd-g c2" style="margin-top:10px"><label>✔ Fortalezas (una por línea)<textarea data-d="fort">${esc(d.fort)}</textarea></label><label>⚠ Oportunidades de mejora (una por línea)<textarea data-d="mej">${esc(d.mej)}</textarea></label></div></div>`).join('')}
        ${v.det.length ? '<div class="cd-s"><button data-add>＋ Agregar otra OPT (copia la última lámina de OPT)</button></div>' : ''}
        ${vidBoxes().length ? `<div class="cd-s"><h4>🎬 Video</h4><div class="cd-v"><span class="st"></span><button data-vid="pick">📁 Elegir / cambiar video de esta PC</button><button data-vid="del">✕ Quitar video</button></div>
          <small>El video no se sube a la nube (así no se llena el plan gratis): queda guardado en esta PC y va dentro del archivo «⬇ Descargar» (.html) para enviarlo o presentarlo en otra PC.</small></div>` : ''}
      </div>
      <div class="cd-f"><button data-x>Cancelar</button><span style="flex:1"></span><button data-dl>⬇ Guardar y descargar (.html)</button><button class="ok" data-ok>✓ Guardar en las láminas</button></div></div>`;
    document.body.appendChild(W);
    const cerrar = () => { W && W.remove(); W = null; };
    $('.x', W).onclick = cerrar; $('[data-x]', W).onclick = cerrar; W.addEventListener('pointerdown', e => { if (e.target === W) cerrar(); });
    W.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') cerrar(); }); W.addEventListener('paste', e => e.stopPropagation(), true);
    $$('[data-u]', W).forEach(i => i.addEventListener('input', () => $$(`.cd-un[data-i="${i.dataset.u}"]`, W).forEach(b => { b.textContent = i.value; })));
    const valor = () => { const o = leer();
      $$('[data-u]', W).forEach(i => { o.uni[+i.dataset.u] = i.value.trim(); });
      $$('[data-f]', W).forEach(i => { const [n, k] = i.dataset.f.split(':'); o.fat[+n][k] = i.value.trim(); });
      $$('[data-o]', W).forEach(i => { const [n, k] = i.dataset.o.split(':'); o.opt[+n][k] = i.value.trim(); });
      $$('[data-det]', W).forEach(s => { const d = o.det[+s.dataset.det]; $$('[data-d]', s).forEach(i => { d[i.dataset.d] = i.value.trim(); }); });
      return o; };
    const guardar = () => { escribir(valor()); D.toast && D.toast('✅ Datos guardados en las láminas', 2600); };
    $('[data-ok]', W).onclick = () => { guardar(); cerrar(); };
    $('[data-dl]', W).onclick = () => { guardar(); cerrar(); setTimeout(() => { const b = $('.ui [data-k=dl]'); if (b) b.click(); }, 400); };
    const add = $('[data-add]', W); if (add) add.onclick = () => { guardar(); const last = detSl().pop(); const i = slides().indexOf(last); if (i < 0 || !D.editor) return; cerrar(); D.go(i); setTimeout(() => D.editor.newSlide('dup'), 700); };
    // video local
    const st = $('.cd-v .st', W), paint = async () => { if (!st) return; const box = vidBoxes()[0]; const b = box && D.vBlob ? await D.vBlob(box.dataset.vslot) : null;
      st.textContent = b ? `✔ Video guardado en esta PC (${b.size < 1048576 ? Math.max(1, Math.round(b.size / 1024)) + ' KB' : (b.size / 1048576).toFixed(0) + ' MB'})` : (box && box.classList.contains('has') ? '✔ Video puesto' : 'Sin video todavía'); };
    paint();
    $$('[data-vid]', W).forEach(b => b.onclick = async () => { const box = vidBoxes()[0]; if (!box) return;
      if (b.dataset.vid === 'pick') { if (box._pick) box._pick(() => paint()); }
      else if (box._quitar) { await box._quitar(); paint(); } });
  }
  D.corpDatos = abrir;
  // botón grande para descargar el archivo que se envía (.html con animaciones y video adentro). No se ve al presentar en pantalla completa.
  const dl = document.createElement('button'); dl.className = 'corp-dl'; dl.setAttribute('data-noedit', '');
  dl.innerHTML = '<i>⬇</i><span>DESCARGAR PRESENTACIÓN<small>Un archivo .html para enviar · con animaciones y video</small></span>';
  dl.title = 'Descarga la presentación en un solo archivo .html: se abre con doble clic, sin internet, con animaciones y el video de esta PC';
  dl.onclick = e => { e.stopPropagation(); const a = document.activeElement; if (a && a.isContentEditable) a.blur(); /* guarda lo que se estaba escribiendo */
    setTimeout(() => { const b = $('.ui [data-k=dl]'); if (b) b.click(); }, 150); };
  document.body.appendChild(dl);
  document.addEventListener('fullscreenchange', () => document.body.classList.toggle('corp-fs', !!document.fullscreenElement));
  // botón en modo edición (abajo a la izquierda) y en el menú «＋ Insertar»
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const btn = document.createElement('button'); btn.className = 'corp-btn'; btn.setAttribute('data-noedit', ''); btn.textContent = '📝 Datos de la reunión'; btn.title = 'Editar en un formulario los datos de fatiga, OPT y el video'; btn.onclick = abrir; document.body.appendChild(btn);
})();
