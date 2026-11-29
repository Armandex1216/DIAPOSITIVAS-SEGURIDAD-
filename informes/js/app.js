/* Panel de Informes de Seguridad · lógica de la interfaz */
(function () {
const E = window.HOCEngine;
const CFG = { url: "https://sivlsmvdmvrdmldfvqle.supabase.co", key: "sb_publishable_PSNPWJlTzF7kDVbE34tnyw_bY059IwG" };
const $ = s => document.querySelector(s);
const escH = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = n => Number(n).toLocaleString("es-PE");
const ARTIFACT = !!(window.claude && window.claude.use);   // vista dentro de Claude: sin Supabase, descarga por la plataforma
const MSG = { PIN_INCORRECTO: "Tu sesión expiró. Vuelve a ingresar.", CREDENCIALES_INCORRECTAS: "Correo o contraseña incorrectos." };

async function rpc(fn, args = {}) {
  let r;
  try { r = await fetch(`${CFG.url}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: CFG.key, "Content-Type": "application/json" }, body: JSON.stringify(args) }); }
  catch (e) { throw new Error("Sin conexión con Supabase."); }
  const txt = await r.text(); const data = txt ? JSON.parse(txt) : null;
  if (!r.ok) { const m = (data && (data.message || data.hint)) || "Error " + r.status; const code = Object.keys(MSG).find(k => m.includes(k)); const err = new Error(code ? MSG[code] : m); err.code = code; throw err; }
  return data;
}
function toast(t, k) { const d = document.createElement("div"); d.className = "toast " + (k || ""); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3600); }

/* ---------- sesión (misma cuenta del panel de evaluaciones) ---------- */
let SES = null;
try { const g = JSON.parse(localStorage.getItem("evses") || "null"); if (g && new Date(g.expira) > new Date()) SES = g; } catch (e) {}
const A = async (fn, args = {}) => { try { return await rpc(fn, { p_pin: SES.token, ...args }); } catch (e) { if (e.code === "PIN_INCORRECTO") salir(); throw e; } };
function salir() { try { localStorage.removeItem("evses"); } catch (e) {} SES = null; drawAcct(); }
function drawAcct() {
  const el = $("#acct");
  if (ARTIFACT) { el.innerHTML = '<span class="vivo"><i></i>Modo local</span><span>Configuración guardada en este navegador. El historial en Supabase está en la versión web.</span>'; return; }
  el.innerHTML = SES ? '<span class="vivo on"><i></i>Conectado a Supabase</span><b>' + escH(SES.email) + '</b><button class="btn btn-line" id="bOut">Cerrar sesión</button>'
    : '<span class="vivo"><i></i>Sin sesión</span><span>Inicia sesión para guardar historial y configuración compartida.</span><button class="btn btn-gold" id="bIn">Iniciar sesión</button>';
  const o = $("#bOut"), i = $("#bIn");
  if (o) o.onclick = async () => { try { await rpc("eval_admin_salir", { p_pin: SES.token }); } catch (e) {} salir(); toast("Sesión cerrada"); };
  if (i) i.onclick = () => { $("#mLogin").classList.remove("hide"); $("#mail").focus(); };
  $("#cfgDonde").textContent = SES ? "Los cambios se guardan en Supabase y valen para cualquier computadora." : "Sin sesión: los cambios se guardan solo en este navegador.";
}
$("#bCancel").onclick = () => $("#mLogin").classList.add("hide");
$("#fLogin").onsubmit = async e => {
  e.preventDefault(); const b = $("#bLogin"); b.disabled = true; b.textContent = "Ingresando…";
  try { SES = await rpc("eval_admin_login", { p_email: $("#mail").value.trim(), p_password: $("#pin").value }); try { localStorage.setItem("evses", JSON.stringify(SES)); } catch (x) {}
    $("#pin").value = ""; $("#mLogin").classList.add("hide"); drawAcct(); toast("Sesión iniciada", "ok"); await cargarCfgRemota(); }
  catch (x) { toast(x.message, "err"); }
  b.disabled = false; b.textContent = "Ingresar";
};

/* ---------- configuración ---------- */
const LS = "hoc-informe-cfg-v1";
let cfg; try { cfg = JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { cfg = null; }
if (!cfg || cfg.version !== E.DEFAULT_CONFIG.version) cfg = JSON.parse(JSON.stringify(E.DEFAULT_CONFIG));
const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {} };
let tSave = {};
function guardar(k) {
  saveLocal();
  if (!SES || ARTIFACT) return;
  clearTimeout(tSave[k]); tSave[k] = setTimeout(() => A("inf_config_set", { p_k: k, p_v: cfg[k] }).catch(e => toast("No se guardó en Supabase: " + e.message, "err")), 600);
}
async function cargarCfgRemota() {
  if (!SES || ARTIFACT) return;
  try { const r = await A("inf_config_get");
    let n = 0; ["personasArea", "empresaAlias", "areaAlias", "plazos"].forEach(k => { if (r && r[k]) { cfg[k] = r[k]; n++; } else A("inf_config_set", { p_k: k, p_v: cfg[k] }).catch(() => {}); });
    saveLocal(); renderCfg(); refresh(); if (n) toast("Configuración cargada desde Supabase", "ok");
  } catch (e) { toast("Supabase: " + e.message, "err"); }
}
const AREAS = () => [...new Set(cfg.personasArea.map(p => p[1]))].sort((a, b) => a.localeCompare(b, "es"));
function renderCfg() {
  $("#plz").innerHTML = ["ALTO", "MEDIO", "BAJO"].map(l => '<div><label class="small" for="pz' + l + '">Riesgo ' + l.toLowerCase() + '</label><input type="number" min="0" class="inp sm" id="pz' + l + '" value="' + cfg.plazos[l] + '"></div>').join("");
  ["ALTO", "MEDIO", "BAJO"].forEach(l => $("#pz" + l).onchange = e => { cfg.plazos[l] = Math.max(0, +e.target.value || 0); guardar("plazos"); refresh(); });
  const q = E.key($("#q").value);
  $("#pInfo").textContent = cfg.personasArea.length + " personas · " + AREAS().length + " áreas";
  $("#pTb").innerHTML = cfg.personasArea.map((p, i) => (!q || E.key(p[0] + " " + p[1]).includes(q)) ? '<tr><td><input data-i="' + i + '" data-c="0" value="' + escH(p[0]) + '" aria-label="Nombre"></td><td><input data-i="' + i + '" data-c="1" value="' + escH(p[1]) + '" aria-label="Área" list="dlAreas"></td><td><button class="xbtn" data-del="' + i + '" aria-label="Quitar">✕</button></td></tr>' : "").join("") +
    '<datalist id="dlAreas">' + AREAS().map(a => "<option>" + escH(a) + "</option>").join("") + "</datalist>";
  $("#eTb").innerHTML = Object.entries(cfg.empresaAlias).map(([k, v]) => '<tr><td><input data-ek="' + escH(k) + '" data-c="k" value="' + escH(k) + '" aria-label="Como viene"></td><td><input data-ek="' + escH(k) + '" data-c="v" value="' + escH(v) + '" aria-label="Como sale"></td><td><button class="xbtn" data-edel="' + escH(k) + '" aria-label="Quitar">✕</button></td></tr>').join("");
}
$("#pTb").addEventListener("change", e => { const t = e.target; if (t.dataset.i == null) return; cfg.personasArea[+t.dataset.i][+t.dataset.c] = t.value.toUpperCase().trim(); guardar("personasArea"); refresh(); });
$("#pTb").addEventListener("click", e => { const d = e.target.dataset.del; if (d == null) return; cfg.personasArea.splice(+d, 1); guardar("personasArea"); renderCfg(); refresh(); });
$("#eTb").addEventListener("change", e => { const t = e.target, k = t.dataset.ek; if (k == null) return; const v = cfg.empresaAlias[k]; delete cfg.empresaAlias[k];
  if (t.dataset.c === "k") cfg.empresaAlias[t.value.toUpperCase().trim()] = v; else cfg.empresaAlias[k] = t.value.toUpperCase().trim(); guardar("empresaAlias"); renderCfg(); refresh(); });
$("#eTb").addEventListener("click", e => { const k = e.target.dataset.edel; if (k == null) return; delete cfg.empresaAlias[k]; guardar("empresaAlias"); renderCfg(); refresh(); });
$("#addP").onclick = () => { cfg.personasArea.unshift(["NUEVA PERSONA", AREAS()[0] || ""]); $("#q").value = ""; guardar("personasArea"); renderCfg(); };
$("#addE").onclick = () => { cfg.empresaAlias["NOMBRE EN HOC " + (Object.keys(cfg.empresaAlias).length + 1)] = "NOMBRE UNIFICADO"; guardar("empresaAlias"); renderCfg(); };
$("#rst").onclick = () => { const d = JSON.parse(JSON.stringify(E.DEFAULT_CONFIG)); ["personasArea", "empresaAlias", "areaAlias", "plazos"].forEach(k => { cfg[k] = d[k]; guardar(k); }); renderCfg(); refresh(); toast("Valores del v21 restaurados"); };
$("#q").addEventListener("input", renderCfg);

/* ---------- pestañas ---------- */
const TIT = { semanal: ['Informe <span>semanal</span> de seguridad', "Carga las 4 exportaciones de Safety HOC y descarga el Resumen de Reportes Consolidado con todas sus hojas actualizadas."],
  historial: ['Historial de <span>informes</span>', "Cada informe generado con sesión iniciada queda guardado aquí. Servirá de base para el informe mensual."],
  config: ['<span>Configuración</span> del informe', "Áreas del personal de compañía, nombres de empresas y plazos de atención por nivel de riesgo."] };
document.querySelectorAll(".side nav button[data-t]").forEach(b => b.onclick = () => tab(b.dataset.t));
function tab(t) {
  document.querySelectorAll(".side nav button[data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === t));
  document.querySelectorAll(".tab").forEach(x => x.classList.toggle("hide", x.id !== "t-" + t));
  $("#hTit").innerHTML = TIT[t][0]; $("#hSub").textContent = TIT[t][1];
  if (t === "historial") historial();
}

/* ---------- carga de archivos ---------- */
const SLOTS = [["CE", "ConsultaEvento", "Hallazgos de acto/condición · obligatorio"], ["IGE", "IGEListaExcel", "Inspecciones generales"], ["OPT", "OPTListaExcel", "Observaciones planeadas"], ["OTO", "OTOListaExcel", "Observaciones de trabajo"]];
const inputs = {}, names = {}; let model = null, dl = null;
function renderSlots() {
  $("#slots").innerHTML = SLOTS.map(([k, n, d]) => { const t = inputs[k];
    return '<div class="slot' + (t ? " ok" : "") + '"><span class="av">' + (t ? "✓" : k) + '</span><div><b>' + n + (k !== "CE" && !t ? ' <span class="tag tag-n">opcional</span>' : "") + '</b><small>' + (t ? escH(names[k]) + " · " + nf(t.rows.length) + " registros" : d) + "</small></div></div>"; }).join("");
}
async function addFiles(list) {
  const msg = $("#msg"); msg.style.color = ""; msg.innerHTML = '<span class="spin"></span> Leyendo archivos…';
  const bad = [];
  for (const f of list) {
    try { const t = E.readTable(XLSX, new Uint8Array(await f.arrayBuffer())); const ty = E.detectType(t.head); if (!ty) { bad.push(f.name); continue; } inputs[ty] = t; names[ty] = f.name; }
    catch (e) { bad.push(f.name); }
  }
  renderSlots();
  msg.style.color = bad.length ? "var(--bad)" : ""; msg.textContent = bad.length ? "No se reconoció: " + bad.join(", ") + ". Usa las exportaciones originales de Safety HOC." : "";
  if (inputs.CE && !$("#corte").value) { const ds = inputs.CE.rows.map(r => E.parseD(r["FECHA DEL REPORTE"])).filter(Boolean); $("#corte").value = new Date(Math.max(...ds)).toISOString().slice(0, 10); }
  refresh();
}
const stem = n => n.replace(/\.[^.]+$/, "").replace(/\s*\((\d+)\)\s*$/, "__$1_");
function opts() { const o = { extras: $("#extras").checked }; if ($("#corte").value) { const [y, m, d] = $("#corte").value.split("-"); o.corte = d + "/" + m + "/" + y; }
  for (const k in names) o[k === "CE" ? "fuenteCE" : "fuente" + k] = stem(names[k]); return o; }
function refresh() {
  $("#go").disabled = !inputs.CE;
  if (!inputs.CE) { $("#prev").classList.add("hide"); $("#empty").classList.remove("hide"); return; }
  try { model = E.buildModel(inputs, cfg, opts()); } catch (e) { $("#msg").style.color = "var(--bad)"; $("#msg").textContent = "Error al procesar: " + e.message; return; }
  $("#prev").classList.remove("hide"); $("#empty").classList.add("hide"); draw();
}
const delta = (a, b) => { if (a == null || b == null) return ""; const d = a - b; return '<em class="' + (d > 0 ? "up" : d < 0 ? "dn" : "") + '">' + (d > 0 ? "▲ +" : d < 0 ? "▼ " : "= ") + d + " vs semana anterior</em>"; };
function draw() {
  const M = model, W = M.semana, a = W.act, p = W.prev, fp = M.niveles.reduce((x, n) => x + (n.fuera || 0), 0);
  $("#wkL").textContent = "Semana " + W.num; $("#wkW").textContent = W.inicio.slice(0, 5) + " – " + W.fin; $("#wkR").textContent = nf(M.data.length) + " hallazgos en el año";
  const K = [["Hallazgos de la semana", a.hall, delta(a.hall, p.hall), "dk"], ["Compañía · Contratistas", a.comp + " · " + a.cont, "<em>" + a.alto + " de riesgo alto</em>"],
    ["Abiertos hoy", M.abiertosTot, '<em class="dn">' + fp + " fuera de plazo</em>"], ["IGE · OPT · OTO", [a.IGE, a.OPT, a.OTO].map(v => v == null ? "–" : v).join(" · "), a.otoBien == null ? "" : "<em>OTO bien hecho " + Math.round(a.otoBien * 100) + "%</em>"]];
  $("#kpis").innerHTML = K.map(([l, v, s, c]) => '<div class="kpi ' + (c || "") + '"><small>' + l + "</small><b>" + escH(v) + "</b>" + s + "</div>").join("");
  const col = { ALTO: "#b02a2a", MEDIO: "#d98a1c", BAJO: "#2f8a57", "SIN NIVEL": "#b8b2a6" };
  $("#risk").innerHTML = '<thead><tr><th>Nivel</th><th class="n">Plazo</th><th class="n">Abiertos</th><th class="n">Fuera de plazo</th></tr></thead><tbody>' + M.niveles.map(n => '<tr><td><span class="dot" style="background:' + col[n.nivel] + '"></span><b>' + escH(n.nivel) + '</b></td><td class="n">' + (n.plazo == null ? "N/A" : n.plazo + " d") + '</td><td class="n">' + n.total + '</td><td class="n">' + (n.fuera == null ? "N/A" : n.fuera + (n.total ? " (" + Math.round(n.fuera / n.total * 100) + "%)" : "")) + "</td></tr>").join("") + "</tbody>";
  $("#riskN").textContent = (M.abiertosTot / M.data.length * 100).toFixed(1) + "% abiertos";
  const bars = (arr, lab, cls) => { const mx = Math.max(1, ...arr.map(x => x.n)); return arr.map(x => '<div class="hb ' + cls + '"><span title="' + escH(x[lab]) + '">' + escH(x[lab]) + '</span><div class="t"><i style="width:' + (x.n / mx * 100).toFixed(1) + '%"></i></div><b>' + nf(x.n) + "</b></div>").join(""); };
  $("#emp").innerHTML = bars(M.empresas, "empresa", "k"); $("#area").innerHTML = bars(M.areas, "area", "");
  const base = ["Compañía vs Contratistas", "Por Área", "Por Empresa", "Abiertos por Riesgo", "Personas Compañía", "Personas Contratistas", "Data"];
  $("#sheets").innerHTML = E.buildSheets(M, opts()).map(s => '<span class="tag ' + (base.includes(s.name) ? "tag-n" : "tag-g") + '">' + escH(s.name) + "</span>").join("");
  let w = "";
  if (M.sinArea.length) w += '<div class="card warnc"><h4>' + M.sinArea.length + ' persona(s) de compañía sin área</h4><div class="small">Asígnales un área; se guardará para las próximas semanas.</div>' +
    M.sinArea.map((n, i) => '<div class="r"><span>' + escH(n) + '</span><select data-n="' + i + '" class="inp sm asg" aria-label="Área"><option value="">Elegir área…</option>' + AREAS().map(x => "<option>" + escH(x) + "</option>").join("") + "</select></div>").join("") + "</div>";
  const known = new Set(Object.values(cfg.empresaAlias).concat(["COMIN S.A.C.", "CONSTRUCTORA GALAXIA S.A.C.", "CONTRATISTAS GENERALES HOUMAX", "CONTRATISTAS MINEROS DEL SUR S.A.C.", "ESFAMIN EIRL"]).map(E.key));
  const nuevas = M.empresas.filter(e => !known.has(E.key(e.empresa))).map(e => e.empresa);
  if (nuevas.length) w += '<div class="card warnc"><h4>Empresas nuevas en esta carga</h4><div class="small">' + nuevas.map(escH).join(", ") + ". Si alguna está escrita distinto a lo habitual, unifícala en Configuración.</div></div>";
  if (M.similares.length) w += '<div class="card warnc"><h4>Nombres parecidos</h4><div class="small">' + M.similares.map(s => escH(s[0]) + " / " + escH(s[1])).join("; ") + " figuran por separado, tal como vienen de HOC.</div></div>";
  $("#warns").innerHTML = w;
  document.querySelectorAll(".asg").forEach(s => s.onchange = () => { if (!s.value) return; cfg.personasArea.push([M.sinArea[+s.dataset.n], s.value]); guardar("personasArea"); renderCfg(); refresh(); });
}

/* ---------- generar, descargar y guardar ---------- */
function resumenSupabase(M) {
  const W = M.semana, iso = s => { const [d, m, y] = s.split("/"); return y + "-" + m + "-" + d; };
  return { tipo: "semanal", anio: +W.fin.slice(6), periodo: W.num, inicio: iso(W.inicio), fin: iso(W.fin), corte: iso(M.meta.fin),
    archivos: Object.fromEntries(Object.entries(names).map(([k, v]) => [k, { nombre: v, registros: inputs[k].rows.length }])),
    kpis: { semana: W.act, anterior: W.prev, acumulado: { hallazgos: M.data.length, abiertos: M.abiertosTot, cerrados: M.cerrados, fueraPlazo: M.niveles.reduce((x, n) => x + (n.fuera || 0), 0) } },
    resumen: { niveles: M.niveles, areas: M.areas, empresas: M.empresas, top: W.top, unidades: W.unidades, matriz: W.matriz,
      herramientas: Object.fromEntries(Object.entries(M.tools).map(([k, t]) => [k, { registros: t.rows.length, inicio: t.inicio, fin: t.fin }])) } };
}
async function descargar(bytes, fn) {
  if (ARTIFACT) { if (!dl) throw new Error("Esta vista no permite descargas."); await dl.save({ filename: fn, data: new Blob([bytes]) }); return; }
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a"); a.href = url; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
$("#go").onclick = async () => {
  const b = $("#go"), msg = $("#msg"); b.disabled = true; msg.style.color = ""; msg.innerHTML = '<span class="spin"></span> Generando Excel…';
  try {
    const r = await E.generate({ JSZip }, inputs, cfg, opts()); const W = r.model.semana, fn = "Resumen_Reportes_Consolidado_S" + W.num + "_" + W.fin.slice(6) + ".xlsx";
    await descargar(r.bytes, fn);
    let extra = "";
    if (SES && !ARTIFACT) { try { await A("inf_guardar", { p_inf: resumenSupabase(r.model) }); extra = " Guardado en el historial."; } catch (e) { extra = " (No se guardó en el historial: " + e.message + ")"; } }
    msg.style.color = "var(--ok)"; msg.textContent = "Listo: " + fn + " · " + r.sheets.length + " hojas." + extra;
  } catch (e) {
    const c = e && e.code; msg.style.color = c === "declined" ? "" : "var(--bad)";
    msg.textContent = c === "declined" ? "Descarga cancelada." : c === "rate_limited" ? "Ya hay una descarga pendiente; inténtalo en unos segundos." : "No se pudo generar: " + (e && e.message || c);
  } finally { b.disabled = !inputs.CE; }
};

/* ---------- historial ---------- */
async function historial() {
  const h = $("#hist");
  if (ARTIFACT) { h.innerHTML = '<p class="muted">El historial vive en Supabase y se ve en la versión web del panel.</p>'; return; }
  if (!SES) { h.innerHTML = '<p class="muted">Inicia sesión para ver los informes guardados.</p>'; return; }
  h.innerHTML = '<span class="spin"></span>';
  try {
    const L = await A("inf_listar", { p_tipo: "semanal" }); $("#hInfo").textContent = L.length + " informe(s)";
    if (!L.length) { h.innerHTML = '<p class="muted">Aún no hay informes guardados. Genera el primero en «Informe semanal».</p>'; return; }
    const f = s => s ? s.split("-").reverse().join("/") : "";
    h.innerHTML = '<div style="overflow:auto"><table class="tbl"><thead><tr><th>Semana</th><th>Periodo</th><th class="n">Hallazgos</th><th class="n">Alto</th><th class="n">Abiertos</th><th class="n">Fuera plazo</th><th class="n">IGE · OPT · OTO</th><th>Generado</th><th></th></tr></thead><tbody>' +
      L.map(x => { const s = (x.kpis && x.kpis.semana) || {}, ac = (x.kpis && x.kpis.acumulado) || {};
        return "<tr><td><b class=\"osw\">S" + x.periodo + " · " + x.anio + "</b></td><td>" + f(x.inicio) + " – " + f(x.fin) + '</td><td class="n">' + (s.hall ?? "") + '</td><td class="n">' + (s.alto ?? "") + '</td><td class="n">' + (ac.abiertos ?? "") + '</td><td class="n">' + (ac.fueraPlazo ?? "") + '</td><td class="n">' + [s.IGE, s.OPT, s.OTO].map(v => v == null ? "–" : v).join(" · ") + "</td><td>" + new Date(x.actualizado).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" }) + '</td><td><button class="xbtn" data-hdel="' + escH(x.id) + '">Eliminar</button></td></tr>'; }).join("") + "</tbody></table></div>";
    h.querySelectorAll("[data-hdel]").forEach(b => b.onclick = async () => { if (b.dataset.ok !== "1") { b.dataset.ok = "1"; b.textContent = "¿Seguro?"; return; } try { await A("inf_borrar", { p_id: b.dataset.hdel }); historial(); } catch (e) { toast(e.message, "err"); } });
  } catch (e) { h.innerHTML = '<p style="color:var(--bad)">' + escH(e.message) + "</p>"; }
}

/* ---------- arranque ---------- */
const file = $("#file"), drop = $("#drop");
file.onchange = () => { addFiles([...file.files]); file.value = ""; };
["dragenter", "dragover"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => addFiles([...e.dataTransfer.files]));
$("#corte").onchange = refresh; $("#extras").onchange = refresh;
renderSlots(); renderCfg(); drawAcct(); cargarCfgRemota();
if (!window.XLSX || !window.JSZip) { $("#msg").style.color = "var(--bad)"; $("#msg").textContent = "No se cargaron las librerías de Excel. Revisa tu conexión y recarga."; }
if (ARTIFACT) window.claude.use("downloads").then(d => { dl = d; }).catch(() => {});
})();
