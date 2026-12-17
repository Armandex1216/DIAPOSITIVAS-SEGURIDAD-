/* ==========================================================
   GUM · formato fijo + estadística automática desde los Excel
   - «📊 Actualizar con Excel» (gum.html): se suben el ConsultaEvento (IAH) y el OTOListaExcel (OTO)
     y se arman solas las láminas fijas de la GUM (Pallancata + Selene):
       Horas hombre sin accidente (se mantiene la del usuario) · acumulado día a día · lo que sigue abierto por zona ·
       Presa (cantidades, riesgos críticos, calidad del reporte) · avance del programa · OTO general · OTO en la Presa ·
       avance de cada responsable · videos de autocuidado (estado según la fecha) · campañas.
   - Se compara siempre el mes de la reunión (del 1 al día de corte) con los mismos días del mes anterior.
   - Los cálculos (GUMAUTO.calcular) no dependen del navegador: se prueban con node.
   ========================================================== */
(function (root) {
  'use strict';
  const G = root.GUMAUTO = root.GUMAUTO || {};
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const Cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const N = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const pad = n => String(n).padStart(2, '0');

  /* ---------- fechas como número aaaammdd (sin horas ni zonas horarias) ---------- */
  function dia(v) {
    if (v == null || v === '') return 0;
    if (v instanceof Date && !isNaN(v)) return v.getFullYear() * 10000 + (v.getMonth() + 1) * 100 + v.getDate();
    if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 864e5)); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
    const s = String(v).trim(); let m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/); if (m) return +m[3] * 10000 + +m[2] * 100 + +m[1];
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return +m[1] * 10000 + +m[2] * 100 + +m[3];
    return 0;
  }
  const Y = k => Math.floor(k / 10000), M = k => Math.floor(k / 100) % 100, D = k => k % 100;
  const mk = (y, m, d) => y * 10000 + m * 100 + d;
  const diasMes = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const toUTC = k => Date.UTC(Y(k), M(k) - 1, D(k));
  const resta = (a, b) => Math.round((toUTC(a) - toUTC(b)) / 864e5);
  const suma = (k, n) => { const d = new Date(toUTC(k) + n * 864e5); return mk(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
  const ddmm = k => pad(D(k)) + '/' + pad(M(k));
  G.dia = dia; G.ddmm = ddmm;

  /* ---------- lectura de las hojas (filas como listas) ---------- */
  const COLS_CE = { cod: 'CODIGO', uni: 'UNIDAD/DEPENDENCIA', fev: 'FECHA DEL EVENTO', por: 'REPORTADO POR', frep: 'FECHA DEL REPORTE', fcie: 'FECHA DE CIERRE', lugar: 'LUGAR DEL EVENTO', desc: 'DESCRIPCION DEL EVENTO', tipo: 'TIPO DE EVENTO', est: 'ESTADO', rc: 'RIESGO CRITICO ASOCIADO', niv: 'NIVEL DEL RIESGO', desig: 'USUARIO DESIGNADO' };
  const COLS_OTO = { cod: 'CODIGO', uni: 'UNIDAD/DEPENDENCIA', area: 'AREA OBSERVADA', f: 'FECHA OBSERVACION', por: 'OBSERVADO POR', tarea: 'TAREA OBSERVADA', bien: 'ES BIEN HECHO', obs: 'OBSERVACIONES', zona: 'SECTOR/ZONA', turno: 'TURNO OBSERVADO' };
  function tabla(aoa, cols) {
    let h = -1; for (let i = 0; i < Math.min(aoa.length, 15); i++) { const r = (aoa[i] || []).map(N); if (Object.values(cols).every(c => r.includes(c))) { h = i; break; } }
    if (h < 0) return null; const hd = aoa[h].map(N), idx = {}; for (const [k, c] of Object.entries(cols)) idx[k] = hd.indexOf(c);
    return aoa.slice(h + 1).filter(r => r && r[idx.cod]).map(r => { const o = {}; for (const k in idx) o[k] = r[idx[k]] == null ? '' : r[idx[k]]; return o; });
  }
  /* reconoce cuál es cuál: ConsultaEvento trae «FECHA DEL REPORTE», el de OTO trae «FECHA OBSERVACIÓN» */
  G.reconocer = aoa => { const ce = tabla(aoa, COLS_CE); if (ce) return { tipo: 'ce', filas: ce }; const oto = tabla(aoa, COLS_OTO); if (oto) return { tipo: 'oto', filas: oto }; return null; };

  /* ---------- zonas ---------- */
  const KW_PRESA = ['PRESA', 'RELAVE', 'ESPALDON', 'DIQUE', 'CANTERA', 'RAPIDA', 'CANAL', '4595', '4610', 'SECTOR ESTE', 'SECTOR OESTE', 'LADO ESTE', 'LADO OESTE', 'CR-3', 'CR3', 'CR 3', 'YANAORCO', 'YANAHORCO', 'PATOCOCHA', 'PATACOCHA'];
  const esSelene = u => /SELENE/.test(N(u));
  const kwPresa = t => KW_PRESA.some(k => N(t).includes(k));
  const esPresa = (u, lugar) => !esSelene(u) && kwPresa(lugar);
  const zonaDe = r => esSelene(r.uni) ? 'sel' : esPresa(r.uni, r.lugar) ? 'presa' : 'pal';
  G.esPresa = esPresa;

  /* ---------- riesgos críticos ---------- */
  const RC = [[/TRANSITO/, 'Tránsito'], [/MANIPULACION/, 'Manipulación'], [/SUSTANCIAS/, 'Sustancias peligrosas'], [/CAIDA/, 'Caída'], [/MAQUINA/, 'Máquinas'], [/ENERGIA/, 'Energía'], [/DESPRENDIMIENTO|DERRUMBE/, 'Desprendimiento'], [/TORMENTA/, 'Tormentas'], [/EXPLOSIVO/, 'Explosivos'], [/GASES|HIPOXIA/, 'Gases'], [/CONFINADO/, 'Espacios confinados'], [/IZAJE/, 'Izaje'], [/ALTURA/, 'Trabajo en altura']];
  const rcDe = t => String(t || '').split(/\n|\r/).map(x => N(x).replace(/^\d+\.\s*/, '')).filter(x => x && !/NINGUNO/.test(x)).map(x => (RC.find(([re]) => re.test(x)) || [0, Cap(x.toLowerCase())])[1]);

  /* ---------- nombres ---------- */
  const title = s => String(s || '').toLowerCase().replace(/(^|[\s\-(])([a-záéíóúñü])/g, (m, a, b) => a + b.toUpperCase());
  const persona = s => { const t = String(s || ''); const i = t.indexOf(' - '); return { n: (i > 0 ? t.slice(0, i) : t).trim(), emp: i > 0 ? t.slice(i + 3).trim() : '' }; };
  const empCorta = e => { const w = N(e).replace(/[.,]/g, ' ').split(' ').filter(x => x && !/^(S|A|C|SAC|SA|SRL|EIRL|E|I|R|L|EMPRESA|DE|LA|EL|DEL|Y)$/.test(x)); return w[0] || ''; };
  const corto = s => { const p = persona(s), w = title(p.n).split(' '); const t = w.length > 1 ? w[0][0] + '. ' + w.slice(1).join(' ') : w[0]; return p.emp ? `${t} (${empCorta(p.emp)})` : t; };
  const largo = s => title(persona(s).n);
  const lev = (a, b) => { if (Math.abs(a.length - b.length) > 1) return 9; const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
  const tokEq = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && lev(a, b) <= 1);
  /* ¿el nombre del programa («Anthony Zea») es el de quien reporta («ANTHONY ZEA PINTO»)? */
  function mismo(prog, rep) {
    const p = N(prog).split(' ').filter(Boolean), r = N(persona(rep).n).split(' ').filter(Boolean);
    if (!p.length || !r.length || !tokEq(p[0], r[0])) return false; return p.slice(1).every(t => r.slice(1).some(x => tokEq(t, x)));
  }
  /* lista del programa: una persona por línea · «Jonel Saavedra = 3» (otra meta) · «Damaris Ruiz (JAROL RUIZ)» (figura con otro nombre en el sistema) */
  G.leerPrograma = txt => String(txt || '').split(/\n/).map(l => l.trim()).filter(Boolean).map(l => {
    let meta = 6; const mm = l.match(/=\s*(\d+)\s*$/); if (mm) { meta = +mm[1]; l = l.slice(0, mm.index).trim(); }
    const al = []; l = l.replace(/\(([^)]*)\)/g, (m, a) => { a.split(/[,;\/]/).map(x => x.trim()).filter(Boolean).forEach(x => al.push(x)); return ''; }).trim();
    return { n: l, meta, al };
  }).filter(p => p.n);
  G.programaTexto = P => P.map(p => p.n + (p.al.length ? ` (${p.al.join(', ')})` : '') + (p.meta !== 6 ? ` = ${p.meta}` : '')).join('\n');
  const esDe = (p, rep) => mismo(p.n, rep) || p.al.some(a => mismo(a, rep));

  /* ---------- utilidades de gráficos ---------- */
  function escala(v) { const st = [1, 2, 4, 5, 10, 15, 20, 25, 40, 50, 100, 150, 200, 250, 500, 1000]; const top = Math.max(1, v); let s = st.find(x => top / x <= 7) || 1000; let max = Math.ceil(top * 1.04 / s) * s; if (max === top) max += s; return { max, ystep: s }; }
  const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
  const recorta = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/[\s,.;:]+\S*$/, '') + '…' : t; };
  const frase = t => { t = String(t || '').replace(/\s+/g, ' ').trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
  const lugarCorto = l => recorta(title(String(l || '').replace(/\s*-\s*UM\s+\w+$/i, '')).replace(/\bDe\b/g, 'de').replace(/\bDel\b/g, 'del').replace(/\bLa\b/g, 'la').replace(/\bY\b/g, 'y').replace(/\bN°/g, 'N.°'), 34);

  /* =================================================================
     CÁLCULO
     ce, oto: filas de G.reconocer · op = { corte: aaaammdd, programa: [...], reunion: aaaammdd }
     ================================================================= */
  G.calcular = function (ce, oto, op) {
    op = op || {}; const avisos = [], errores = [];
    ce = (ce || []).map(r => Object.assign({}, r, { kr: dia(r.frep), ke: dia(r.fev), kc: dia(r.fcie), nv: N(r.niv), ab: /ABIERT/.test(N(r.est)) })).filter(r => r.kr);
    oto = (oto || []).map(r => Object.assign({}, r, { k: dia(r.f) })).filter(r => r.k);
    if (!ce.length) errores.push('El archivo ConsultaEvento no tiene registros con fecha de reporte.');
    if (!oto.length) errores.push('El archivo de OTO no tiene registros con fecha de observación.');
    if (errores.length) return { errores, avisos };
    const maxCE = Math.max(...ce.map(r => r.kr)), maxOTO = Math.max(...oto.map(r => r.k));
    const corte = op.corte || Math.min(op.reunion || maxCE, maxCE);
    const y = Y(corte), m = M(corte), d = D(corte), ini = mk(y, m, 1), dm = diasMes(y, m);
    const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1, pdm = diasMes(py, pm), pini = mk(py, pm, 1), pd = Math.min(d, pdm), pcorte = mk(py, pm, pd), pfin = mk(py, pm, pdm);
    const mes = MES[m - 1], pmes = MES[pm - 1];
    const enR = (k, a, b) => k >= a && k <= b;
    // ¿trae las dos unidades? (lección del 15/12: el ConsultaEvento_46 solo traía Pallancata)
    const cur = ce.filter(r => enR(r.kr, ini, corte)), prv = ce.filter(r => enR(r.kr, pini, pcorte)), prvMes = ce.filter(r => enR(r.kr, pini, pfin));
    const uSel = cur.filter(r => esSelene(r.uni)).length, uPal = cur.length - uSel;
    if (!uSel) errores.push(`El ConsultaEvento no trae hallazgos de U. Selene en ${mes}. Exporte el archivo con las dos unidades (Pallancata y Selene).`);
    if (!uPal) errores.push(`El ConsultaEvento no trae hallazgos de U.O. Pallancata en ${mes}. Exporte el archivo con las dos unidades (Pallancata y Selene).`);
    if (!prvMes.length) errores.push(`El ConsultaEvento no trae ${pmes}: exporte el año completo para comparar con el mes anterior.`);
    const otoCur = oto.filter(r => enR(r.k, ini, corte)), otoPrv = oto.filter(r => enR(r.k, pini, pcorte)), otoPrvMes = oto.filter(r => enR(r.k, pini, pfin));
    if (!oto.some(r => esSelene(r.uni)) || !oto.some(r => !esSelene(r.uni))) errores.push('El archivo de OTO no trae las dos unidades (Pallancata y Selene).');
    if (maxOTO < suma(corte, -3)) avisos.push(`El archivo de OTO llega hasta el ${ddmm(maxOTO)}; los hallazgos, hasta el ${ddmm(maxCE)}. Revise que sea el último.`);
    if (op.reunion && corte < suma(op.reunion, -3)) avisos.push(`Los datos llegan hasta el ${ddmm(corte)} y la reunión es el ${ddmm(op.reunion)}: ¿es el último ConsultaEvento?`);
    if (errores.length) return { errores, avisos };
    const cerradoAl = (r, k) => !!r.kc && r.kc <= k; // cerrado en esa fecha (para comparar el mismo momento del mes)
    const niveles = rs => ({ A: rs.filter(r => r.nv === 'ALTO').length, Me: rs.filter(r => r.nv === 'MEDIO').length, B: rs.filter(r => r.nv === 'BAJO').length });
    const S = { corte, ini, d, dm, mes, pmes, pd, pdm, y, m, maxCE, maxOTO, avisos, errores };

    /* 1 · general (Pallancata + Selene) */
    const acum = (rs, a, n) => { const v = []; let s = 0; for (let i = 1; i <= n; i++) { s += rs.filter(r => r.kr === a + i - 1).length; v.push(s); } return v; };
    const nvC = niveles(cur), nvP = niveles(prv);
    S.gen = {
      cur: { total: cur.length, cerr: cur.filter(r => !r.ab).length, abi: cur.filter(r => r.ab).length, ...nvC, pal: uPal, sel: uSel },
      prv: { total: prv.length, cerr: prv.filter(r => cerradoAl(r, suma(pcorte, 1))).length, ...nvP }, prvMes: prvMes.length,
      acCur: acum(cur, ini, d), acPrv: acum(prvMes, pini, pdm)
    };
    S.gen.prv.abi = S.gen.prv.total - S.gen.prv.cerr;
    S.gen.proy = Math.round(cur.length / d * dm / 10) * 10;

    /* 2 · lo que sigue abierto por zona (mes en curso) */
    const Z = { presa: 'Presa de relaves', sel: 'Selene', pal: 'Pallancata' };
    S.zonas = ['presa', 'sel', 'pal'].map(z => { const rs = cur.filter(r => zonaDe(r) === z), nv = niveles(rs), sin = rs.length - nv.A - nv.Me - nv.B, ab = rs.filter(r => r.ab);
      const mismoDia = pct(rs.filter(r => r.ke && r.kr <= r.ke).length, rs.length);
      return { z, name: Z[z], total: rs.length, ...nv, sin, abi: ab.length, abiMA: ab.filter(r => r.nv === 'MEDIO' || r.nv === 'ALTO').length, abiM: ab.filter(r => r.nv === 'MEDIO').length, mismoDia }; });
    S.altosAbiertos = cur.filter(r => r.ab && r.nv === 'ALTO').sort((a, b) => a.kr - b.kr).map(r => ({ zona: Z[zonaDe(r)], lugar: lugarCorto(r.lugar), desc: recorta(frase(r.desc), 70), f: ddmm(r.ke || r.kr), cod: r.cod }));
    S.abiertos = { total: cur.filter(r => r.ab).length, A: cur.filter(r => r.ab && r.nv === 'ALTO').length, Me: cur.filter(r => r.ab && r.nv === 'MEDIO').length };

    /* 3 · Presa y cantera */
    const pC = cur.filter(r => zonaDe(r) === 'presa'), pP = prv.filter(r => zonaDe(r) === 'presa');
    S.presa = { cur: { total: pC.length, cerr: pC.filter(r => !r.ab).length, abi: pC.filter(r => r.ab).length, ...niveles(pC) },
      prv: { total: pP.length, cerr: pP.filter(r => cerradoAl(r, suma(pcorte, 1))).length, ...niveles(pP) } };
    S.presa.prv.abi = S.presa.prv.total - S.presa.prv.cerr;
    S.presa.altos = pC.filter(r => r.nv === 'ALTO').sort((a, b) => a.kr - b.kr).map(r => ({ lugar: lugarCorto(r.lugar), f: ddmm(r.kr), ab: r.ab }));
    // riesgos críticos
    const cuentaRC = rs => { const o = {}; rs.forEach(r => [...new Set(rcDe(r.rc))].forEach(c => o[c] = (o[c] || 0) + 1)); return o; };
    const rcC = cuentaRC(pC), rcP = cuentaRC(pP);
    const cats = [...new Set([...Object.keys(rcC), ...Object.keys(rcP)])].sort((a, b) => (rcC[b] || 0) - (rcC[a] || 0) || (rcP[b] || 0) - (rcP[a] || 0)).slice(0, 7);
    S.presa.rc = { labels: cats, cur: cats.map(c => rcC[c] || 0), prv: cats.map(c => rcP[c] || 0) };
    S.presa.rcSuben = cats.map(c => ({ c, dif: (rcC[c] || 0) - (rcP[c] || 0) })).filter(x => x.dif > 0).sort((a, b) => b.dif - a.dif);
    S.presa.rcEj = S.presa.rcSuben.slice(0, 2).map(x => { const r = pC.filter(r => rcDe(r.rc).includes(x.c)).sort((a, b) => b.kr - a.kr)[0]; return { c: x.c, n: rcC[x.c], prv: rcP[x.c] || 0, desc: r ? recorta(frase(r.desc), 95) : '' }; });
    // calidad del reporte: días entre el evento y el reporte
    const dem = r => r.ke ? Math.max(0, resta(r.kr, r.ke)) : 0;
    const buck = rs => { const b = [0, 0, 0, 0, 0]; rs.forEach(r => { const x = dem(r); b[x === 0 ? 0 : x === 1 ? 1 : x <= 3 ? 2 : x <= 7 ? 3 : 4]++; }); return b; };
    S.presa.dem = { cur: buck(pC), prv: buck(pP) };
    const porPersona = (rs, f) => { const o = {}; rs.forEach(r => { const k = r.por; (o[k] = o[k] || []).push(f(r)); }); return o; };
    const md = porPersona(pC.filter(r => dem(r) === 0), () => 1);
    S.presa.mismoDia = Object.entries(md).map(([k, v]) => ({ n: largo(k), v: v.length })).sort((a, b) => b.v - a.v || a.n.localeCompare(b.n)).slice(0, 6);
    const tarde = porPersona(pC.filter(r => dem(r) > 0), dem);
    S.presa.tarde = Object.entries(tarde).map(([k, v]) => ({ n: corto(k), v: v.length, mn: Math.min(...v), mx: Math.max(...v) })).sort((a, b) => b.v - a.v || b.mx - a.mx).slice(0, 3);

    /* 4 · programa (meta de hallazgos por responsable y 1 OTO en el mes) */
    const P = op.programa || [];
    const curP = cur; // ambas unidades
    const asigna = (rs, campo) => { const usados = new Set(); const cnt = P.map(p => { const mios = rs.filter(r => esDe(p, r[campo])); mios.forEach(r => usados.add(r)); return mios.length; }); return { cnt, usados }; };
    const h = asigna(curP, 'por'), o = asigna(otoCur, 'por');
    S.prog = P.map((p, i) => ({ n: p.n, meta: p.meta, h: h.cnt[i], oto: o.cnt[i] }));
    const totMeta = P.reduce((a, p) => a + p.meta, 0), hacia = S.prog.reduce((a, p) => a + Math.min(p.h, p.meta), 0);
    const alDia = k => { const rs = ce.filter(r => enR(r.kr, ini, k)), os = oto.filter(r => enR(r.k, ini, k)); return { sin: P.filter(p => !rs.some(r => esDe(p, r.por))).length, conOto: P.filter(p => os.some(r => esDe(p, r.por))).length }; };
    const kAnt = suma(corte, -7); // la GUM anterior (una semana antes), si fue en el mismo mes
    S.progRes = { n: P.length, totMeta, hacia, esperado: pct(d, dm), avance: pct(hacia, totMeta), cumplieron: S.prog.filter(p => p.h >= p.meta).length, sin: S.prog.filter(p => !p.h).length,
      conOto: S.prog.filter(p => p.oto > 0).length, dist: [0, 1, 2, 3, 4, 5].map(k => S.prog.filter(p => p.h === k).length).concat([S.prog.filter(p => p.h >= 6).length]),
      ant: kAnt >= ini ? Object.assign({ k: kAnt }, alDia(kAnt)) : null };
    // quienes reportan mucho y no están en la lista (para revisar nombres)
    const fuera = {}; curP.forEach(r => { if (!h.usados.has(r)) fuera[r.por] = (fuera[r.por] || 0) + 1; });
    S.fueraLista = Object.entries(fuera).filter(([k]) => !persona(k).emp).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ n: largo(k), v }));
    S.sinCoincidir = S.prog.filter(p => !p.h && !p.oto).map(p => p.n);

    /* 5 · OTO */
    const bien = r => /^S/.test(N(r.bien)), desv = r => /^N/.test(N(r.bien));
    S.oto = { cur: { total: otoCur.length, bien: otoCur.filter(bien).length, desv: otoCur.filter(desv).length, pal: otoCur.filter(r => !esSelene(r.uni)).length, sel: otoCur.filter(r => esSelene(r.uni)).length },
      prv: { total: otoPrv.length, pal: otoPrv.filter(r => !esSelene(r.uni)).length, sel: otoPrv.filter(r => esSelene(r.uni)).length } };
    S.oto.cur.sinRes = S.oto.cur.total - S.oto.cur.bien - S.oto.cur.desv;
    const noche = r => /NOCHE/.test(N(r.turno));
    S.oto.noche = otoCur.filter(noche).map(r => ({ uni: esSelene(r.uni) ? 'Selene' : 'Pallancata', zona: lugarCorto(r.zona), tarea: recorta(frase(r.tarea), 40), f: ddmm(r.k) }));
    // OTO en la Presa: por el sector (algunas de la Presa se registran en U. Selene, p. ej. «garza de agua - Presa CR-3»)
    const oC = otoCur.filter(r => kwPresa(r.zona)), oPm = otoPrvMes.filter(r => kwPresa(r.zona));
    S.otoPresa = { cur: [oC.length, oC.filter(bien).length, oC.filter(desv).length, oC.filter(noche).length], prvMes: [oPm.length, oPm.filter(bien).length, oPm.filter(desv).length, oPm.filter(noche).length],
      desv: oC.filter(desv).sort((a, b) => a.k - b.k).map(r => ({ tarea: recorta(frase(r.tarea).replace(/\s+psp\b.*$/i, ''), 42), obs: recorta(frase(String(r.obs || '').replace(/\b\d+\.[a-z]\s*[:.)-]\s*/gi, '')), 60), f: ddmm(r.k) })) };
    return S;
  };

  /* =================================================================
     LÁMINAS DEL FORMATO FIJO (elementos libres con su posición)
     ================================================================= */
  const ORDEN = ['y1', 'xe2', 'y2', 'y3', 'y4', 'y9', 'yo1', 'y7', 'y10'];
  // láminas de datos de GUM anteriores que el formato fijo reemplaza (no se repiten)
  const DATOS_VIEJOS = /^(y\d+|yo\d+|xe\d+|xd7|xd8|xr\d+)$/;
  G.ORDEN = ORDEN;
  const L = (x, y, w, h, z) => ({ x, y, w, h, z });
  const T = (s, html, fs) => ({ s, t: 'text', st: { fs: fs || 22, color: '#111' }, html });
  const BOX = (s, html, fs) => ({ s, t: 'box', bg: '#1a1917', st: { fs: fs || 20 }, html });
  const VIZ = (s, kind, def) => ({ s, t: 'viz', kind, def });
  const GRIS = '#b3ada2', DOR = '#c39531', LILA = '#7a5bd6', VERDE = '#1f9d5c', ROJO = '#d23c3c', AMB = '#e6a316';
  const signo = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

  G.armar = function (S) {
    const sl = {}, fr = {}, lay = {}, al = `al ${ddmm(S.corte)}`, rango = `del 1 al ${S.d}`, cm = Cap(S.mes), cpm = Cap(S.pmes);
    const nm = `${cpm} (1 al ${S.pd})`, nc = `${cm} (1 al ${S.d})`;
    let n = 0; const lam = (id, kick, title) => { sl[id] = { n: 1797800000000 + (n++), dark: false, kick, title }; };
    const put = (id, el, l) => { fr[id] = el; lay['free:' + id] = l; };
    const cols = (s, labels, a, b, ex) => { const e = escala(Math.max(...a, ...b, 1)); return VIZ(s, 'cols', Object.assign({ fsx: 20, max: e.max, ystep: e.ystep, bmax: 60, labels, legend: true, grouped: true, series: [{ c: GRIS, name: nm, values: a }, { c: DOR, name: nc, values: b }] }, ex || {})); };
    const g = S.gen;

    /* y1 · acumulado día a día */
    const dif = g.acCur[S.d - 1] - g.acPrv[Math.min(S.d, g.acPrv.length) - 1];
    lam('y1', 'Hallazgos · acumulado día a día', dif > 0 ? `${cm} va ${dif} reportes adelante` : dif < 0 ? `${cm} va ${-dif} reportes atrás` : `${cm} va igual que ${S.pmes}`);
    const ymax = escala(Math.max(g.acPrv[g.acPrv.length - 1] || 0, g.proy, g.acCur[S.d - 1]));
    put('y1a', VIZ('y1', 'race', { h: 755, w: 1200, hoy: S.d, days: S.dm, xlab: 'Día del mes', ymax: ymax.max, ystep: ymax.ystep, series: [{ c: '#9c978d', op: 0.8, wd: 4, mark: S.pd, name: cpm, values: g.acPrv }, { c: DOR, wd: 7, name: cm, values: g.acCur }], hoyLabel: `Hoy: ${ddmm(S.corte)}` }), L(110, 250, 1200, 755, 805));
    put('y1b', VIZ('y1', 'totals', { h: 755, w: 460, sub: 'Pallancata y Selene', note: `Proyección al ${S.dm}/${pad(S.m)}: ~${g.proy} (${S.pmes.slice(0, 3)}: ${g.prvMes})`, stLab: `Estado ${al}`, title: `1 al ${S.d} de ${S.mes}`,
      levels: [{ c: ROJO, v: g.cur.A, label: 'Alto' }, { c: AMB, v: g.cur.Me, label: 'Medio' }, { c: '#9aa7b6', v: g.cur.B, label: 'Bajo' }], status: [{ c: VERDE, v: g.cur.cerr, label: 'cerrados' }, { c: '#b8860b', v: g.cur.abi, label: 'abiertos' }] }), L(1350, 250, 460, 755, 806));

    /* xe2 · lo que sigue abierto por zona */
    lam('xe2', `IAH · ${cm} por zona`, `Lo que sigue abierto en ${S.mes}`);
    const zc = { presa: '#2f6db5', sel: '#e07b39', pal: '#1f9d8a' };
    const nota = z => { const ma = pct(z.A + z.Me, z.total); const p = [];
      if (ma >= 40) p.push(`${z.A ? z.A + ' ALTO y ' : ''}${z.Me} Medio: el ${ma} % es Medio o Alto`); else p.push(`${pct(z.B, z.total)} % es riesgo Bajo`);
      if (p[0].length < 32) p.push(`${z.mismoDia} % subido el mismo día`); return p.join(' · '); };
    put('xe2a', VIZ('xe2', 'zones', { h: 750, w: 1230, rows: S.zonas.map(z => ({ c: zc[z.z], hot: z.z !== 'pal', name: z.name, total: z.total, open: z.abi, openMA: z.abiM, note: nota(z),
      seg: [z.A && { c: ROJO, v: z.A, label: 'Alto' }, z.Me && { c: AMB, v: z.Me, dark: true, label: 'Medio' }, z.B && { c: '#8d9db0', v: z.B, label: 'Bajo' }, z.sin && { c: '#cfc8bb', v: z.sin, dark: true, label: 'sin nivel' }].filter(Boolean) })) }), L(110, 255, 1230, 750, 105));
    const aa = S.altosAbiertos;
    put('xe2b', BOX('xe2', `<div><b style="color:${aa.length ? '#ff9b8f' : '#7fd6a4'};display:block;margin-bottom:12px;font-size:26px">${aa.length ? aa.length + ' ALTO abierto' + (aa.length > 1 ? 's' : '') : '✓ Ningún ALTO abierto'}</b><div style="font-size:20px;display:grid;gap:16px">${aa.slice(0, 4).map(a => `<div><b style="color:#fff">${esc(a.zona)} · ${esc(a.lugar)}</b><br><span style="color:#d8d1c2">${esc(a.desc)} · ${a.f}</span></div>`).join('')}${aa.length > 4 ? `<div style="color:#d8d1c2">y ${aa.length - 4} más</div>` : ''}</div><div style="margin-top:26px;padding-top:18px;border-top:1px solid rgba(255,255,255,.18);font-size:21px"><b style="color:#fff;font-size:44px;display:block;line-height:1">${S.abiertos.total}</b><span style="color:#d8d1c2">de ${g.cur.total} siguen abiertos (${pct(S.abiertos.total, g.cur.total)} %): ${S.abiertos.A} ALTO y ${S.abiertos.Me} Medio</span></div></div>`), L(1390, 255, 420, 750, 106));

    /* y2 · Presa cantidades */
    const p = S.presa;
    lam('y2', 'Hallazgos · Presa de relaves y cantera', `Presa: ${p.cur.total} hallazgos (${S.pmes}: ${p.prv.total})`);
    put('y2a', T('y2', `<b>Presa y cantera · hallazgos ${rango} de cada mes</b>`), L(110, 250, 1230, 40, 807));
    put('y2b', cols('y2', ['Total', 'Cerrados', 'Abiertos', 'Alto', 'Medio', 'Bajo'], [p.prv.total, p.prv.cerr, p.prv.abi, p.prv.A, p.prv.Me, p.prv.B], [p.cur.total, p.cur.cerr, p.cur.abi, p.cur.A, p.cur.Me, p.cur.B]), L(110, 295, 1230, 710, 808));
    const altAb = p.altos.filter(a => a.ab).length, chip = ab => `<span style="background:${ab ? ROJO : VERDE};color:#fff;border-radius:12px;padding:2px 10px;font-size:15px;font-weight:800;margin-left:8px">${ab ? 'ABIERTO' : 'CERRADO'}</span>`;
    put('y2d', BOX('y2', p.altos.length ? `<div><b style="display:block;font-size:25px;color:#ff9b8f;margin-bottom:6px">${p.altos.length} hallazgo${p.altos.length > 1 ? 's' : ''} ALTO</b><div style="background:${altAb ? ROJO : VERDE};border-radius:12px;padding:10px 14px;font-size:20px;font-weight:800;color:#fff;margin-bottom:18px">${altAb ? `✘ ${altAb} sigue${altAb > 1 ? 'n' : ''} abierto${altAb > 1 ? 's' : ''}` : p.altos.length > 1 ? `✓ Los ${p.altos.length} ya están cerrados` : '✓ Ya está cerrado'}</div><div style="display:grid;gap:14px;font-size:19px;color:#fff">${p.altos.slice(0, 6).map(a => `<div>${esc(a.lugar)}${chip(a.ab)}<br><span style="color:#d8d1c2;font-size:16px">${a.f}</span></div>`).join('')}</div></div>`
      : `<div><b style="display:block;font-size:25px;color:#7fd6a4;margin-bottom:12px">✓ Sin hallazgos ALTO</b><span style="font-size:20px;color:#fff">en la Presa y cantera ${rango} de ${S.mes}</span></div>`), L(1390, 250, 420, 755, 809));

    /* y3 · Presa riesgos críticos */
    const sub = p.rcSuben.slice(0, 2).map(x => x.c.split(' ')[0].toLowerCase());
    lam('y3', 'Hallazgos · Presa · riesgos críticos', sub.length === 2 ? `Presa: ${sub[0]} y ${sub[1]} suben` : sub.length ? `Presa: ${sub[0]} sube` : 'Presa: los riesgos críticos no suben');
    put('y3a', T('y3', `<b>Presa y cantera · hallazgos por riesgo crítico, ${rango} de cada mes</b>`), L(110, 250, 1700, 40, 810));
    put('y3b', cols('y3', p.rc.labels.length ? p.rc.labels : ['Sin riesgo crítico'], p.rc.labels.length ? p.rc.prv : [0], p.rc.labels.length ? p.rc.cur : [0], { bmax: 70 }), L(110, 295, 1700, 600, 811));
    const ic = { 'Tránsito': '🚦', 'Sustancias peligrosas': '🛢', 'Manipulación': '📦', 'Caída': '⚠', 'Máquinas': '⚙', 'Energía': '⚡' };
    put('y3c', BOX('y3', `<div style="display:grid;grid-template-columns:${p.rcEj.length > 1 ? '1fr 1fr' : '1fr'};gap:40px;width:100%;font-size:19px">${p.rcEj.length ? p.rcEj.map((x, i) => `<div><b style="color:${i ? '#ff9b8f' : '#e8c97f'}">${ic[x.c] || '▲'} ${esc(x.c)} (${x.prv} → ${x.n}):</b> ${esc(x.desc)}</div>`).join('') : '<div>Ningún riesgo crítico subió frente al mes anterior.</div>'}</div>`), L(110, 910, 1700, 95, 812));

    /* y4 · Presa calidad del reporte */
    lam('y4', 'Hallazgos · Presa · calidad del reporte', `Presa: ${p.dem.cur[0]} de ${p.cur.total} reportados el mismo día`);
    put('y4a', T('y4', '<b>Presa · número de reportes según días de demora</b>'), L(110, 250, 900, 40, 813));
    put('y4b', cols('y4', ['Mismo día', '1 día', '2 a 3 días', '4 a 7 días', 'Más de 7'], p.dem.prv, p.dem.cur, { fsx: 19 }), L(110, 295, 900, 600, 814));
    put('y4c', T('y4', '<b>✔ Reportaron el mismo día</b>'), L(1050, 250, 760, 40, 815));
    const md = p.mismoDia.length ? p.mismoDia : [{ n: '—', v: 0 }];
    put('y4d', VIZ('y4', 'hbars', { h: 330, w: 760, bh: 30, fs: 18, lw: 230, rw: 60, fsv: 21, labels: md.map(x => x.n), series: [{ c: VERDE, name: 'Mismo día', values: md.map(x => x.v) }] }), L(1050, 292, 760, 330, 816));
    put('y4e', T('y4', '<b>✘ Reportaron días después (reportes y días de retraso)</b>'), L(1050, 650, 760, 40, 817));
    const td = p.tarde.length ? p.tarde : [{ n: 'Nadie: todos el mismo día', v: 0, mn: 0, mx: 0 }];
    put('y4f', VIZ('y4', 'hbars', { h: 200, w: 760, bh: 30, fs: 18, lw: 330, rw: 60, fsv: 21, labels: td.map(x => x.v ? `${x.n}: ${x.mn === x.mx ? x.mn + (x.mn === 1 ? ' día' : ' días') : x.mn + ' a ' + x.mx + ' días'}` : x.n), series: [{ c: ROJO, name: 'Con retraso', values: td.map(x => x.v) }] }), L(1050, 690, 760, 200, 818));
    put('y4h', BOX('y4', '<div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;width:100%;font-size:20px"><div><b style="color:#7fd6a4">✔ Bien:</b> subir varios el mismo día que se ven.</div><div><b style="color:#ff9b8f">✘ Mal:</b> guardar los de la semana para el fin de semana.</div></div>'), L(110, 910, 1700, 95, 819));

    /* y9 · avance del programa */
    const R = S.progRes, tag = R.avance >= R.esperado - 1 ? ['en ritmo', '#14603a', '#dff3e7'] : R.avance >= R.esperado - 8 ? ['casi en ritmo', '#9a6a00', '#fdf3dc'] : ['atrasado', '#9e1f1f', '#fbe1e1'];
    lam('y9', `Hallazgos · programa de ${S.mes}`, `Avance de hallazgos: ${R.hacia} de ${R.totMeta}`);
    const difSin = R.ant ? R.sin - R.ant.sin : 0;
    put('y9a', VIZ('y9', 'kpis', { h: 256, w: 1700, items: [
      { c: R.avance >= R.esperado - 1 ? VERDE : ROJO, v: R.hacia, bar: R.avance, sub: `${R.avance} % · lo esperado al día ${S.d} es ${R.esperado} %`, suf: ` de ${R.totMeta}`, tag: tag[0], tagC: tag[1], label: 'hallazgos hacia la meta', tagBg: tag[2] },
      { c: VERDE, v: R.cumplieron, bar: pct(R.cumplieron, R.n), sub: 'meta del mes cumplida', suf: ` de ${R.n}`, label: 'ya llegaron a su meta' },
      Object.assign({ c: ROJO, v: R.sin, bar: pct(R.sin, R.n), sub: R.ant ? `al ${ddmm(R.ant.k)} eran ${R.ant.sin}` : 'todavía sin reportar en el mes', suf: ` de ${R.n}`, label: 'sin ningún hallazgo' }, R.ant && difSin ? { tag: signo(difSin), tagC: difSin < 0 ? '#14603a' : '#9e1f1f', tagBg: difSin < 0 ? '#dff3e7' : '#fbe1e1' } : {})] }), L(110, 250, 1700, 256, 823));
    put('y9b', T('y9', '<b>¿Cuántos hallazgos lleva cada responsable? (número de personas)</b>'), L(110, 545, 1700, 40, 824));
    const e9 = escala(Math.max(...R.dist, 1));
    put('y9c', VIZ('y9', 'cols', { h: 420, w: 1700, fsx: 20, max: e9.max, xlab: `Hallazgos ${rango} de ${S.mes}`, ystep: e9.ystep, labels: ['0', '1', '2', '3', '4', '5', '6 o más'], series: [{ c: DOR, name: 'Personas', colors: [ROJO, AMB, AMB, '#9fb83a', '#9fb83a', '#9fb83a', VERDE], values: R.dist }] }), L(110, 585, 1700, 420, 825));

    /* yo1 · OTO general */
    const o = S.oto;
    lam('yo1', 'OTO · estadística general', `OTO: ${o.cur.total} ${al} (${S.pmes}: ${o.prv.total})`);
    put('yo1a', VIZ('yo1', 'donut', { h: 440, w: 760, items: [{ c: VERDE, v: o.cur.bien, label: 'Bien hechas' }, { c: ROJO, v: o.cur.desv, label: 'Con desviación' }, { c: GRIS, v: o.cur.sinRes, label: 'Sin resultado' }].filter(x => x.v || x.label !== 'Sin resultado'), center: o.cur.total, centerSub: 'OTO' }), L(110, 260, 760, 440, 826));
    put('yo1b', T('yo1', `<b>OTO ${rango} de cada mes</b>`), L(920, 250, 890, 40, 827));
    const eo = escala(Math.max(o.cur.total, o.prv.total, 1));
    put('yo1c', VIZ('yo1', 'cols', { h: 410, w: 890, fsx: 20, max: eo.max, bmax: 70, ystep: eo.ystep, labels: ['Total', 'Pallancata', 'Selene'], legend: true, grouped: true, series: [{ c: GRIS, name: cpm, values: [o.prv.total, o.prv.pal, o.prv.sel] }, { c: LILA, name: cm, values: [o.cur.total, o.cur.pal, o.cur.sel] }] }), L(920, 295, 890, 410, 828));
    const nch = o.noche;
    put('yo1d', VIZ('yo1', 'kpis', { h: 256, w: 1700, items: [
      { c: AMB, v: R.conOto, bar: pct(R.conOto, R.n), sub: R.ant ? `al ${ddmm(R.ant.k)} eran ${R.ant.conOto}` : '1 OTO por responsable en el mes', suf: ` de ${R.n}`, label: 'responsables ya hicieron su OTO' },
      { c: ROJO, v: R.n - R.conOto, sub: '1 OTO por responsable en el mes', suf: ` de ${R.n}`, label: 'todavía sin OTO' },
      { c: nch.length ? VERDE : ROJO, v: nch.length, sub: nch.length ? nch.slice(0, 2).map(x => `${x.uni} · ${x.zona}, ${x.tarea.toLowerCase()} (${x.f})`).join(' · ') : 'Falta: OTO en el turno noche', label: nch.length === 1 ? 'OTO de noche' : 'OTO de noche' }] }), L(110, 750, 1700, 256, 829));

    /* y7 · OTO en la Presa */
    const op_ = S.otoPresa;
    lam('y7', 'OTO · Presa de relaves y cantera', `Presa: ${op_.cur[0]} OTO (todo ${S.pmes}: ${op_.prvMes[0]})`);
    put('y7a', T('y7', `<b>OTO en la Presa y cantera · ${S.pmes} completo frente a ${S.mes} ${al}</b>`), L(110, 250, 1150, 40, 830));
    const e7 = escala(Math.max(...op_.cur, ...op_.prvMes, 1));
    put('y7b', VIZ('y7', 'cols', { h: 710, w: 1150, fsx: 20, max: e7.max, bmax: 70, ystep: e7.ystep, labels: ['OTO', 'Bien hechas', 'Con desviación', 'Turno noche'], legend: true, grouped: true, series: [{ c: GRIS, name: `${cpm} (mes)`, values: op_.prvMes }, { c: LILA, name: `${cm} (${al})`, values: op_.cur }] }), L(110, 295, 1150, 710, 831));
    put('y7c', BOX('y7', `<div><b style="display:block;font-size:25px;color:${op_.desv.length ? '#ff9b8f' : '#7fd6a4'};margin-bottom:16px">${op_.desv.length ? op_.desv.length + (op_.desv.length > 1 ? ' desviaciones' : ' desviación') : '✓ Sin desviaciones'}</b><div style="display:grid;gap:16px;font-size:19px;color:#fff">${op_.desv.slice(0, 5).map(x => `<div>${esc(x.tarea)}<br><span style="color:#d8d1c2;font-size:16px">${esc(x.obs || 'sin detalle')} · ${x.f}</span></div>`).join('')}</div>${op_.cur[3] ? '' : '<div style="margin-top:22px;padding-top:14px;border-top:1px solid rgba(255,255,255,.2);font-size:19px;color:#e8c97f">Falta: OTO de noche en la Presa</div>'}</div>`), L(1310, 250, 500, 755, 730));

    /* y10 · avance de cada responsable */
    lam('y10', 'Programa · avance por responsable', `Avance de cada responsable ${al}`);
    put('y10a', T('y10', `<b>Hallazgos ${rango}/${pad(S.m)} frente a la meta · verde: cumplió · amarillo: avanzando · rojo: sin reportes · ✓ hizo su OTO</b>`, 19), L(110, 232, 1700, 40, 832));
    const grp = x => x.h >= x.meta ? 0 : x.h > 0 ? 1 : 2;
    const lista = [...S.prog].sort((a, b) => grp(a) - grp(b) || (grp(a) === 1 ? b.h - a.h : 0) || (b.oto > 0) - (a.oto > 0) || a.n.localeCompare(b.n, 'es'));
    const filas = Math.ceil(lista.length / 3), fs = lista.length > 72 ? 14 : 16, td_ = `style="padding:2px 8px; font-size:${fs}px;"`;
    let tb = ''; for (let i = 0; i < filas; i++) { tb += '<tr>'; for (let c = 0; c < 3; c++) { const x = lista[c * filas + i]; tb += x ? `<td ${td_}>${esc(x.n)}</td><td class="${['f-ok', 'f-warn', 'f-bad'][grp(x)]}" ${td_}>${x.h}/${x.meta}</td><td ${td_}>${x.oto ? '✓' : '–'}</td>` : `<td ${td_}></td><td ${td_}></td><td ${td_}></td>`; } tb += '</tr>'; }
    const th = 'style="padding:5px 8px; font-size:15px;"';
    put('y10b', { s: 'y10', t: 'table', st: { fs }, html: `<thead><tr>${'<th ' + th + '>Responsable</th><th ' + th + '>Hallazgos</th><th ' + th + '>OTO</th>'}${'<th ' + th + '>Responsable</th><th ' + th + '>Hallazgos</th><th ' + th + '>OTO</th>'}${'<th ' + th + '>Responsable</th><th ' + th + '>Hallazgos</th><th ' + th + '>OTO</th>'}</tr></thead><tbody>${tb}</tbody>` }, L(110, 275, 1700, 700, 833));
    put('y10c', T('y10', `Incluye Pallancata y Selene · ${esc(S.fuente || 'ConsultaEvento')} (datos hasta el ${ddmm(S.corte)}).`, 16), L(110, 985, 1700, 30, 834));
    return { slides: sl, free: fr, layout: lay };
  };

  /* videos de autocuidado (u otra lámina con semanas «1 al 6 de diciembre»): estado según la fecha de la reunión */
  G.estadoSemanas = function (free, reunion) {
    const re = /(\d{1,2})\s+al\s+(\d{1,2})\s+de\s+([a-záéíóú]+)/i; let n = 0;
    const estado = (txt, y) => { const m = String(txt).match(re); if (!m) return null; const mi = MES.indexOf(N(m[3]).toLowerCase()); if (mi < 0) return null; const a = mk(y, mi + 1, +m[1]), b = mk(y, mi + 1, +m[2]); return reunion > b ? 'Ejecutado' : reunion >= a ? 'En curso' : 'Pendiente'; };
    Object.values(free || {}).forEach(f => {
      if (f.t === 'viz' && f.kind === 'kpis' && f.def && Array.isArray(f.def.items)) f.def.items.forEach(it => { const e = estado(it.sub, Y(reunion)); if (!e || !/^(Ejecutado|En curso|Esta semana|Pendiente)$/.test(it.tag || '')) return;
        const v = e === 'En curso' ? 'Esta semana' : e; if (it.tag !== v) n++; it.tag = v; it.bar = e === 'Ejecutado' ? 100 : 0; it.c = e === 'Ejecutado' ? VERDE : e === 'En curso' ? DOR : '#1a1917';
        it.tagC = e === 'Ejecutado' ? '#14603a' : e === 'En curso' ? '#fff' : '#9a6a00'; it.tagBg = e === 'Ejecutado' ? '#dff3e7' : e === 'En curso' ? '#1a1917' : '#fdf3dc'; });
      if (f.t === 'table' && /Ejecutado|En curso|Pendiente/.test(f.html || '')) f.html = f.html.replace(/<tr>([\s\S]*?)<\/tr>/g, (row, inner) => { const e = estado(inner.replace(/<[^>]+>/g, ' '), Y(reunion)); if (!e) return row;
        return '<tr>' + inner.replace(/<td([^>]*)>\s*(Ejecutado|En curso|Pendiente)\s*<\/td>\s*$/, (m0, at) => { n++; return `<td class="${e === 'Ejecutado' ? 'f-ok' : 'f-warn'}"${at.replace(/\s*class="[^"]*"/, '')}>${e}</td>`; }) + '</tr>'; });
    });
    return n;
  };

  /* aplica el formato fijo sobre el almacén de la presentación (mutándolo) */
  G.aplicar = function (store, A, op) {
    op = op || {};
    // 1 · se quitan las láminas de datos anteriores (las de las GUM pasadas y las de una carga anterior)
    Object.keys(store.slides || {}).forEach(id => { if (DATOS_VIEJOS.test(id)) delete store.slides[id]; });
    Object.keys(store.free || {}).forEach(id => { const f = store.free[id]; if (f && DATOS_VIEJOS.test(f.s || '')) { delete store.free[id]; delete store.layout['free:' + id]; delete store.images['free-' + id]; } });
    Object.keys(store.hidden || {}).forEach(k => { if (DATOS_VIEJOS.test(k)) delete store.hidden[k]; });
    // 2 · las láminas fijas, una detrás de otra después de «Horas hombre sin accidente»
    let prev = 'g-estad'; ORDEN.forEach(id => { store.slides[id] = Object.assign({}, A.slides[id], { after: prev }); prev = id; store.hidden[id] = false; });
    Object.assign(store.free, A.free); Object.assign(store.layout, A.layout);
    store.hidden['g-estad'] = false;
    // 3 · orden completo: portada · momento ambiental · horas hombre · láminas fijas · láminas agregadas (videos, campañas…) · plantilla · cierre
    const act = (op.ordenActual || (Array.isArray(store.meta.orden) ? store.meta.orden : null) || []).filter(id => !DATOS_VIEJOS.test(id) && !ORDEN.includes(id));
    if (act.length) { const cab = ['g-portada', 'g-ambiental', 'g-estad'], fin = ['g-cierre'];
      const extra = act.filter(id => !/^g-/.test(id) && !cab.includes(id)).sort((a, b) => (b === 'xd9') - (a === 'xd9')), tpl = act.filter(id => /^g-/.test(id) && !cab.includes(id) && !fin.includes(id));
      store.meta.orden = [...cab.filter(id => act.includes(id)), ...ORDEN, ...extra, ...tpl, ...fin.filter(id => act.includes(id))];
      let ant = ORDEN[ORDEN.length - 1]; extra.forEach(id => { if (store.slides[id]) { store.slides[id].after = ant; ant = id; } }); }
    // 4 · videos de autocuidado: estado según la fecha de la reunión
    if (op.reunion) G.estadoSemanas(store.free, op.reunion);
    store.meta.gumAuto = { corte: A.corte, fuente: A.fuente || '', cargado: op.ahora || '', version: 1 };
    return store;
  };

  /* ---------- lista del programa de diciembre (67 responsables; sin el nombre que se borró en la GUM del 15/12) ---------- */
  G.PROGRAMA = `Anthony Zea
Carlos Bustamante
Christian Calsino
Damaris Ruiz (JAROL RUIZ)
Fidel Aguilar
Giovanna Mendoza
Ismael Villalobos
Jenny Urtecho
Jose Postigo
José Jiménez
Junior Acuña
Manuel Quispe
Marco Cuadros
Marco Flores
Sonia Gonzales
Victor Guillen
Yorzon Alvarez
Carlos Quito
Julio Samaniego
Jose Flores
Renzo Puertas
Soraida Peve
Jose Arango
Juan Ruiz
Victor Quiroz
Diego Luna
Gelver Roca
Nicolle Gutierrez
Percy Espilco
Rene Barreto
Ever Paqui
Jonel Saavedra = 3
Bruno Pardo
David Bermudez
Eliezer Atencio
Jessica Chama
Jorge Barreda
Wendy Gutierrez
Wilder Bedoya
Jimmy Quilla
Eleazar Galloza
Meritza Panuera
Wilfredo Cuyo
Fredy Farfan
Gonzalo Condo
Abel Marcelo
Aldo Ancasi
Edwin Quispe
Elvis Cordova
Frank Espinoza
Guido Gomez
Henrry Meza
Jean Nuñez
Jhon Humalla
Jhonny Chacon
Jim Jove
Jorge Claverias
Jose Quiroz
Joshelyn Estrada
Juan Pinto
Lizeth Quispe
Luis Benegas
Maria Enriquez
Mydori Atencio
Peter Iturrino
Yorka Freundt`;
})(typeof window !== 'undefined' ? window : globalThis);

/* ==========================================================
   Pantalla «📊 Excel» dentro de la GUM
   ========================================================== */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  const G = window.GUMAUTO, D = window.DECK; if (!G || !D || D.gumAuto) return; D.gumAuto = true;
  if (document.body.dataset.deck !== 'gum-plantilla') return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const qs = new URLSearchParams(location.search);
  const st = document.createElement('style');
  st.textContent = `.ga-ov{position:fixed;inset:0;z-index:100000;background:rgba(20,18,15,.62);display:flex;align-items:center;justify-content:center;font-family:Montserrat,system-ui,sans-serif}
.ga-box{background:#fff;color:#1a1917;width:min(760px,94vw);max-height:92vh;overflow:auto;border-radius:18px;padding:26px 30px;box-shadow:0 30px 80px rgba(0,0,0,.4)}
.ga-box h3{margin:0 0 4px;font-size:22px}.ga-box .ga-sub{margin:0 0 16px;color:#111;font-size:14px}
.ga-drop{border:2.5px dashed #c39531;border-radius:14px;padding:22px;text-align:center;cursor:pointer;background:#fdf8ec;font-size:15px}
.ga-drop.on{background:#f6e9c6}.ga-drop b{display:block;font-size:17px;margin-bottom:4px}
.ga-f{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}.ga-c{border-radius:12px;padding:12px 14px;background:#f4f2ee;font-size:14px;line-height:1.35}
.ga-c.ok{background:#e4f5ea}.ga-c.bad{background:#fbe3e1}.ga-c b{display:block;font-size:15px}
.ga-row{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:10px 0;font-size:14px}.ga-row input[type=date]{font:inherit;padding:6px 8px;border:1px solid #bbb;border-radius:8px}
.ga-box details{margin:10px 0;font-size:14px}.ga-box summary{cursor:pointer;font-weight:700}.ga-box textarea{width:100%;height:220px;font:13px/1.4 ui-monospace,Consolas,monospace;border:1px solid #bbb;border-radius:8px;padding:8px;box-sizing:border-box;margin-top:8px}
.ga-msg{font-size:14px;margin:10px 0;line-height:1.45}.ga-msg .e{color:#b3261e;font-weight:700}.ga-msg .a{color:#8a5a00;font-weight:600}
.ga-prev{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0}.ga-prev div{background:#1a1917;color:#fff;border-radius:12px;padding:10px 12px;font-size:13px}.ga-prev b{display:block;font-size:24px;color:#e8c97f}
.ga-acts{display:flex;gap:10px;justify-content:flex-end;margin-top:16px}.ga-acts button{font:700 15px Montserrat,sans-serif;border:0;border-radius:10px;padding:11px 18px;cursor:pointer;background:#eee;color:#111}
.ga-acts .ok{background:#c39531;color:#fff}.ga-acts .ok:disabled{background:#cfc8bb;cursor:not-allowed}`;
  document.head.appendChild(st);

  const reunion = () => G.dia((D.store.meta && D.store.meta.fechaPuesta) || qs.get('fecha') || (($('[data-fecha]') || {}).textContent || '').trim()) || G.dia(new Date());
  const leerArchivo = f => f.arrayBuffer().then(buf => { const wb = XLSX.read(buf, { type: 'array', cellDates: true }); for (const n of wb.SheetNames) { const r = G.reconocer(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' })); if (r) return Object.assign(r, { nombre: f.name }); } return { tipo: null, nombre: f.name }; });

  function abrir() {
    const ov = document.createElement('div'); ov.className = 'ga-ov';
    const prog0 = (D.store.meta && D.store.meta.programa) || G.PROGRAMA;
    ov.innerHTML = `<div class="ga-box"><h3>📊 Actualizar la GUM con los Excel</h3><p class="ga-sub">Suba el <b>ConsultaEvento</b> (hallazgos) y el <b>OTOListaExcel</b> (OTO) del año completo, con <b>Pallancata y Selene</b>. Las láminas fijas se arman solas; las demás (portada, momento ambiental, horas hombre, videos, campañas) no se tocan.</p>
      <div class="ga-drop" tabindex="0"><b>Arrastre aquí los dos archivos</b>o haga clic para elegirlos (.xlsx / .xls)<input type="file" accept=".xls,.xlsx" multiple hidden></div>
      <div class="ga-f"><div class="ga-c" data-c="ce"><b>ConsultaEvento</b>Falta subirlo</div><div class="ga-c" data-c="oto"><b>OTOListaExcel</b>Falta subirlo</div></div>
      <div class="ga-row"><label>Datos hasta el <input type="date" name="corte"></label><span style="color:#111">Se compara del 1 a ese día con los mismos días del mes anterior.</span></div>
      <details><summary>Lista del programa (<span data-np></span> responsables) · meta de hallazgos y OTO</summary><div style="color:#111;margin-top:6px">Una persona por línea. Otra meta: <code>Jonel Saavedra = 3</code>. Si en el sistema figura con otro nombre: <code>Damaris Ruiz (JAROL RUIZ)</code>.</div><textarea spellcheck="false">${esc(prog0)}</textarea></details>
      <div class="ga-msg"></div><div class="ga-prev"></div>
      <div class="ga-acts"><button data-x>Cancelar</button><button class="ok" data-ok disabled>✓ Actualizar la presentación</button></div></div>`;
    document.body.appendChild(ov);
    const F = {}, drop = $('.ga-drop', ov), inp = $('input[type=file]', ov), ta = $('textarea', ov), cort = $('[name=corte]', ov), msg = $('.ga-msg', ov), prev = $('.ga-prev', ov), ok = $('[data-ok]', ov);
    let S = null, cortePuesto = false;
    const np = () => { $('[data-np]', ov).textContent = G.leerPrograma(ta.value).length; }; np();
    const isoDe = k => `${Math.floor(k / 10000)}-${String(Math.floor(k / 100) % 100).padStart(2, '0')}-${String(k % 100).padStart(2, '0')}`;
    function calc() {
      ok.disabled = true; prev.innerHTML = ''; if (!F.ce || !F.oto) { msg.innerHTML = ''; return; }
      const R = reunion(); const corte = cortePuesto && cort.value ? G.dia(cort.value) : 0;
      S = G.calcular(F.ce.filas, F.oto.filas, { corte, reunion: R, programa: G.leerPrograma(ta.value) });
      if (!cortePuesto && S.corte) cort.value = isoDe(S.corte);
      const e = (S.errores || []).map(x => `<div class="e">✘ ${esc(x)}</div>`).join(''), a = (S.avisos || []).map(x => `<div class="a">⚠ ${esc(x)}</div>`).join('');
      if (S.errores && S.errores.length) { msg.innerHTML = e + a; return; }
      const fuera = S.fueraLista.filter(x => x.v >= 3);
      msg.innerHTML = e + a + (fuera.length ? `<div class="a">⚠ Reportan y no están en la lista del programa: ${fuera.map(x => esc(x.n) + ' (' + x.v + ')').join(', ')}. Si es alguien de la lista con otro nombre, agréguelo entre paréntesis.</div>` : '');
      const g = S.gen; prev.innerHTML = `<div><b>${g.cur.total}</b>hallazgos del 1 al ${S.d} (${S.pmes}: ${g.prv.total})</div><div><b>${g.cur.pal} · ${g.cur.sel}</b>Pallancata · Selene</div><div><b>${S.presa.cur.total}</b>en la Presa (${S.pmes}: ${S.presa.prv.total})</div><div><b>${S.oto.cur.total}</b>OTO (${S.pmes}: ${S.oto.prv.total})</div><div><b>${S.progRes.hacia}/${S.progRes.totMeta}</b>avance del programa</div><div><b>${S.abiertos.total}</b>abiertos · ${S.abiertos.A} ALTO</div>`;
      ok.disabled = false;
    }
    async function cargar(files) {
      msg.innerHTML = 'Leyendo…';
      try { await D.loadScript('assets/lib/xlsx.full.min.js?v=0.18.5'); } catch (e) { msg.innerHTML = '<div class="e">✘ No se pudo cargar el lector de Excel (revise la conexión).</div>'; return; }
      for (const f of files) { let r; try { r = await leerArchivo(f); } catch (e) { r = { tipo: null, nombre: f.name }; }
        if (!r.tipo) { msg.innerHTML = `<div class="e">✘ «${esc(f.name)}» no es un ConsultaEvento ni un OTOListaExcel (no se encontraron sus columnas).</div>`; continue; }
        F[r.tipo] = r; const c = $(`[data-c=${r.tipo}]`, ov), ks = r.filas.map(x => G.dia(r.tipo === 'ce' ? x.frep : x.f)).filter(Boolean), sel = r.filas.filter(x => /SELENE/i.test(x.uni)).length;
        c.className = 'ga-c ok'; c.innerHTML = `<b>✓ ${esc(r.nombre)}</b>${r.filas.length} registros · hasta el ${G.ddmm(Math.max(...ks))}<br>Pallancata ${r.filas.length - sel} · Selene ${sel}`; }
      calc();
    }
    drop.onclick = () => inp.click(); inp.onchange = () => cargar([...inp.files]);
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('on'); }; drop.ondragleave = () => drop.classList.remove('on');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('on'); cargar([...e.dataTransfer.files]); };
    cort.onchange = () => { cortePuesto = true; calc(); }; ta.oninput = () => { np(); clearTimeout(ta._t); ta._t = setTimeout(calc, 400); };
    $('[data-x]', ov).onclick = () => ov.remove();
    ok.onclick = async () => {
      if (!S || (S.errores && S.errores.length)) return; ok.disabled = true; ok.textContent = 'Armando las láminas…';
      try {
        S.fuente = `${F.ce.nombre.replace(/\.\w+$/, '')} y ${F.oto.nombre.replace(/\.\w+$/, '')}`;
        const A = G.armar(S); A.corte = S.corte; A.fuente = S.fuente;
        if (D.editing && D.editing()) $('.ui [data-k=edit]') && $('.ui [data-k=edit]').click();
        D.store.meta.programa = ta.value.trim();
        G.aplicar(D.store, A, { reunion: reunion(), ordenActual: $$('.stage > .slide').map(s => s.id), ahora: new Date().toISOString() });
        D.persist(); if (D.guardarYa) { try { await Promise.race([D.guardarYa(), new Promise(r => setTimeout(r, 10000))]); } catch (e) { console.warn('nube', e); } } // sin internet queda en este equipo y se sube después
        D.toast && D.toast('✓ GUM actualizada con los Excel');
        const u = new URL(location.href); u.searchParams.delete('excel'); u.hash = '4'; if (u.search !== location.search) location.replace(u.toString()); else { location.hash = '4'; location.reload(); }
      } catch (e) { console.error(e); msg.innerHTML = `<div class="e">✘ No se pudo actualizar: ${esc(e.message)}</div>`; ok.disabled = false; ok.textContent = '✓ Actualizar la presentación'; }
    };
  }
  G.abrir = abrir;
  // botón en la barra de la presentación
  const pon = () => { const ui = $('.ui'); if (!ui || $('[data-k=gumxl]', ui)) return; const b = document.createElement('button'); b.dataset.k = 'gumxl'; b.textContent = '📊 Excel'; b.title = 'Actualizar las láminas fijas con el ConsultaEvento y el OTOListaExcel (Pallancata y Selene)';
    b.onclick = e => { e.stopPropagation(); abrir(); }; const ed = $('[data-k=edit]', ui); ui.insertBefore(b, ed || null); };
  pon(); setTimeout(pon, 800);
  // presentación nueva con «formato fijo»: pide los Excel al abrir
  if (qs.get('excel') === '1') (D.nubeLista || Promise.resolve()).then(() => setTimeout(abrir, 600));
})();
