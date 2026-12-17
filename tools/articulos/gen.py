#!/usr/bin/env python3
"""Genera el catálogo de artículos del D.S. 024-2016-EM (data/articulos.js) y las animaciones SVG de cada parte del guion.
Uso: gen.py arts.json REPO"""
import json, re, sys, os, math, html
sys.path.insert(0, os.path.dirname(__file__))
from icons import I

arts = json.load(open(sys.argv[1], encoding='utf-8'))
REPO = sys.argv[2]
OUT = os.path.join(REPO, 'assets/img/lucho')
DESDE, HASTA = 1, 423
NUEVOS_DESDE = 145  # se generan las animaciones del 1 al 101 y del 145 en adelante; del 102 al 144 ya tienen las suyas (hechas a mano)
# resumen corto de cada artículo (lo que se ve en «📖 Elegir artículo»): resumenes.txt, una línea «N|resumen»
RES = dict((int(l.split('|', 1)[0]), l.split('|', 1)[1].strip()) for l in open(os.path.join(os.path.dirname(__file__), 'resumenes.txt'), encoding='utf-8') if '|' in l)
# nombres de subcapítulo que en el PDF quedan partidos en dos líneas
FIX_SUB = {'Autoridad Minera Competente:': 'Autoridad Minera Competente: Dirección General de Minería', 'Otras autoridades competentes Superintendencia': 'Otras Autoridades Competentes: SUNAFIL y OSINERGMIN',
  'Diseño, Instalación y Mantenimiento de': 'Diseño, Instalación y Mantenimiento de Ferrocarriles', 'Depósitos de Concentrados, Carbón Activado y': 'Depósitos de Concentrados, Carbón Activado y Refinados',
  'Plantas Hidrometalúrgicas (Lixiviación) y': 'Plantas Hidrometalúrgicas (Lixiviación) y Electrometalúrgicas (Electrólisis)', 'Edificaciones e Instalaciones en Talleres de': 'Edificaciones e Instalaciones en Talleres de Mantenimiento',
  'El Mercurio como subproducto en la': 'El Mercurio como subproducto en la Recuperación de Oro', 'Etiquetas y Hojas de Datos de Seguridad de Sustancias': 'Etiquetas y Hojas de Datos de Seguridad de Sustancias y Materiales (HDSM)', 'DRENAJE': 'Drenaje'}
for a in arts.values():
    if a['sub'] and ' · ' in a['sub']:
        r, nm = a['sub'].split(' · ', 1); a['sub'] = r + ' · ' + FIX_SUB.get(nm, nm)

# ---------- texto para la voz ----------
def voz(t):
    t = t.replace('y/o', 'y o').replace('Y/O', 'y o')
    t = re.sub(r'\bN[º°]\s*|\bNo\.\s*(?=\d)', 'número ', t)  # «Nº 12» → «número 12» (sin tocar «Norma»)
    t = re.sub(r'(\d),(\d)', r'\1 coma \2', t)
    t = re.sub(r'(\d+(?:[.,]\d+)?)\s*%', r'\1 por ciento', t)
    t = re.sub(r'(\d)\s*°\s*C\b', r'\1 grados Celsius', t)
    t = re.sub(r'mg/m3|mg/m³', 'miligramos por metro cúbico', t)
    t = re.sub(r'\bm3\b|m³', 'metros cúbicos', t)
    t = re.sub(r'(\d)\s*m/s\b', r'\1 metros por segundo', t)
    t = re.sub(r'(\d)\s*m\b', r'\1 metros', t)
    t = re.sub(r'(\d)\s*km/h\b', r'\1 kilómetros por hora', t)
    t = re.sub(r'(\d)\s*cm\b', r'\1 centímetros', t)
    t = re.sub(r'(\d)\s*mm\b', r'\1 milímetros', t)
    t = re.sub(r'(\d)\s*kg\b', r'\1 kilogramos', t)
    t = re.sub(r'(\d)\s*kV\b', r'\1 kilovoltios', t)
    t = re.sub(r'(\d)\s*V\b', r'\1 voltios', t)
    t = re.sub(r'\bppm\b', 'partes por millón', t)
    t = re.sub(r'\s+', ' ', t).strip()
    return t

# ---------- dividir en partes ----------
def frases(t):
    # cortes posibles: fin de oración, punto y coma, o antes de un ítem «a)» / «1.»
    t = re.sub(r'(?<=[.;:])\s+(?=(?:[a-zñ]|\d{1,2})\)\s)', '\n', t)
    t = re.sub(r'(?<=[.;:])\s+(?=\d{1,2}\.\s+[A-ZÁÉÍÓÚ])', '\n', t)
    t = re.sub(r'(?<=[^\d][.;])\s+(?=[A-ZÁÉÍÓÚ¿¡“"])', '\n', t)
    return [x.strip() for x in t.split('\n') if x.strip()]

def partes(t, n=None, maxc=520):
    fs = frases(t)
    if n:  # n partes parejas
        n = max(1, min(n, len(fs))); tot = sum(len(f) for f in fs); out = []; cur = ''; acc = 0
        for i, f in enumerate(fs):
            cur = (cur + ' ' + f).strip(); acc += len(f)
            rest = len(fs) - i - 1
            if len(out) < n - 1 and (acc >= tot * (len(out) + 1) / n or rest == (n - 1 - len(out))) and rest >= (n - 1 - len(out)):
                out.append(cur); cur = ''
        if cur: out.append(cur)
        return out
    out = []; cur = ''
    for f in fs:
        if cur and len(cur) + len(f) > maxc: out.append(cur); cur = f
        else: cur = (cur + ' ' + f).strip()
    if cur:
        if out and len(cur) < 90: out[-1] += ' ' + cur
        else: out.append(cur)
    return out

# ---------- conceptos → ícono ----------
KW = [
 (r'polvor[ií]n', 'polvorin', 'Polvorín'), (r'explosiv|voladura|disparo|detonador|mecha|dinamita|emulsi[oó]n|anfo', 'explosivo', 'Explosivos'),
 (r'incendio|extintor|fuego|inflamable|combusti', 'extintor', 'Contra incendios'), (r'trabajos? en caliente|soldadura|oxicorte', 'fuego', 'Trabajo en caliente'),
 (r'emergencia|brigada|rescate|salvamento', 'camilla', 'Emergencias'), (r'primeros auxilios|botiqu[ií]n', 'botiquin', 'Primeros auxilios'),
 (r'refugio', 'refugio', 'Estación de refugio'), (r'alarma|sirena', 'alarma', 'Alarma'), (r'simulacro', 'reloj', 'Simulacros'),
 (r'ventilaci[oó]n|ventilador|caudal de aire', 'ventilador', 'Ventilación'), (r'\baire\b|ox[ií]geno|corriente de aire', 'aire', 'Aire'),
 (r'\bgas(es)?\b|mon[oó]xido|di[oó]xido|metano|nitroso|humo', 'gas', 'Gases'), (r'polvo|s[ií]lice', 'polvo', 'Polvo'),
 (r'respirador|m[aá]scara|autorrescatador', 'mascara', 'Protección respiratoria'),
 (r'el[eé]ctric|tensi[oó]n|energ[ií]a|voltaje|corriente el', 'electricidad', 'Electricidad'), (r'tablero|subestaci[oó]n|transformador|interruptor', 'tablero', 'Tablero eléctrico'),
 (r'bloqueo|candado|tarjeta de', 'candado', 'Bloqueo y señal'),
 (r'pique|jaula|castillo|winche|tambor', 'pique', 'Pique y jaula'), (r'izaje|gr[uú]a|carga suspendida|eslinga', 'izaje', 'Izaje'),
 (r'cable', 'cable', 'Cables'), (r'escalera|camino[s]? de acceso|andamio', 'escalera', 'Escaleras'),
 (r'altura|ca[ií]da|arn[eé]s|l[ií]nea de vida', 'arnes', 'Protección contra caídas'),
 (r'sostenimiento|shotcrete|pernos?|cimbra|malla|cuadros? de madera|desatado|roca suelta', 'sostenimiento', 'Sostenimiento'),
 (r'macizo rocoso|geomec[aá]nic|talud|estabilidad|banco', 'roca', 'Terreno y rocas'),
 (r'perforaci[oó]n|perforadora|jumbo|taladro', 'perforadora', 'Perforación'), (r'tajo abierto|cielo abierto|superficie', 'tajo', 'Tajo abierto'),
 (r'subterr[aá]ne|labor(es)? minera|galer[ií]a|chimenea|tajeo|socav[oó]n|bocamina|mina', 'mina', 'Mina subterránea'),
 (r'locomotora|\btren\b|\btrenes\b|carro minero|riel|v[ií]a f[eé]rrea|carros', 'tren', 'Transporte sobre rieles'),
 (r'transporte de personal|\bbus(es)?\b|[oó]mnibus|pasajeros', 'bus', 'Transporte de personal'),
 (r'cami[oó]n|volquete|acarreo|cargador|scoop|equipo pesado|equipos? m[oó]vil', 'camion', 'Equipos móviles'),
 (r'veh[ií]culo|camioneta|conductor|manejo|licencia', 'vehiculo', 'Vehículos'), (r'v[ií]as?\b|carretera|rampa|berma|velocidad', 'via', 'Vías'),
 (r'faja|transportador', 'faja', 'Faja transportadora'), (r'chancad|molino|planta|concentradora|beneficio|metal[uú]rgic', 'planta', 'Planta de beneficio'),
 (r'relave|presa|dep[oó]sito de', 'relave', 'Depósito de relaves'), (r'bomba|bombeo|drenaje|tuber[ií]a', 'bomba', 'Bombeo y drenaje'),
 (r'agua|inundaci|lluvia|aniego', 'agua', 'Agua'), (r'tanque|cisterna|almacenamiento|combustible|petr[oó]leo|diesel|lubricante', 'tanque', 'Almacenamiento'),
 (r'qu[ií]mic|reactivo|cianuro|[aá]cido|sustancia|materiales peligrosos|t[oó]xic', 'quimico', 'Sustancias peligrosas'),
 (r'm[aá]quina|maquinaria|equipo', 'maquina', 'Equipos'), (r'herramienta', 'herramienta', 'Herramientas'), (r'mantenimiento|reparaci', 'engranaje', 'Mantenimiento'),
 (r'iluminaci[oó]n|alumbrado|l[aá]mpara|luz', 'iluminacion', 'Iluminación'), (r'ruido', 'ruido', 'Ruido'), (r'temperatura|calor|t[eé]rmic', 'termometro', 'Temperatura'),
 (r'm[eé]dic|salud|examen|enfermedad', 'medico', 'Salud'), (r'epp|equipo de protecci[oó]n|protecci[oó]n personal|casco|lentes|guantes|zapatos', 'epp', 'EPP'),
 (r'petar|permiso escrito|permiso de trabajo|autorizaci[oó]n', 'permiso', 'Permiso / PETAR'), (r'\bpets\b|procedimiento|est[aá]ndar', 'estandar', 'Estándares y PETS'),
 (r'auditor', 'auditoria', 'Auditorías'), (r'sindica|representantes de los trabajadores', 'comite', 'Representantes'),
 (r'plan de|programa', 'plan', 'Plan / Programa'), (r'iperc|riesgo|peligro', 'alerta', 'Peligros y riesgos'), (r'se[nñ]al|letrero|aviso|c[oó]digo de colores', 'letrero', 'Señalización'),
 (r'inspecci[oó]n|verific|revisi[oó]n|control', 'lupa', 'Inspección'), (r'registro|libro|bit[aá]cora', 'libro', 'Registro'),
 (r'capacita|entrenamiento|instrucci[oó]n|inducci[oó]n|curso', 'capacitacion', 'Capacitación'), (r'comit[eé]', 'comite', 'Comité de SSO'),
 (r'supervisor', 'supervisor', 'Supervisor'), (r'gerente|alta gerencia|titular de actividad minera', 'gerente', 'Titular / Gerencia'),
 (r'contratista|empresa contratista', 'contratista', 'Contratistas'), (r'trabajador', 'trabajador', 'Trabajadores'), (r'personal|personas', 'grupo', 'Personal'),
 (r'autoridad|fiscaliz|sunafil|osinergmin|ministerio|direcci[oó]n regional|gobierno regional', 'autoridad', 'Autoridad'),
 (r'plano|mapa|planos', 'plano', 'Planos'), (r'estad[ií]stic|indicador|[ií]ndice|informe|reporte', 'grafico', 'Informes'),
 (r'diari|mensual|anual|semanal|plazo|d[ií]as|horas|turno|frecuencia', 'calendario', 'Plazos'), (r'comunicaci[oó]n|radio|tel[eé]fono', 'radio', 'Comunicación'),
 (r'prohib|no deber[aá]|no se permit|est[aá] prohibido', 'prohibido', 'Prohibido'), (r'deber[aá]|obligatori|debe ', 'check', 'Obligatorio'),
 (r'mineral|metal|oro|plata', 'mineral', 'Mineral'),
]
COL = ['#d4402b', '#2f7fc1', '#c39531', '#3a8f5c', '#e8731a', '#5a554b', '#7a4fb5']

def conceptos(t, n=4):
    low = t.lower(); found = []
    for rx, ic, lab in KW:
        m = re.search(r'\b(?:' + rx + ')', low)
        if m and ic not in [f[1] for f in found]: found.append((m.start(), ic, lab))
    # prioridad: lo específico (orden de la lista) y luego dónde aparece
    GEN = {'gerente', 'trabajador', 'grupo', 'check', 'prohibido', 'calendario', 'alerta', 'lupa', 'estandar', 'maquina', 'medico'}
    esp = [f for f in found if f[1] not in GEN]; gen = [f for f in found if f[1] in GEN]
    pick = esp[:n]
    for g in gen:
        if len(pick) >= max(2, min(n, len(esp) + 1)): break
        pick.append(g)
    return sorted(pick)

def items(t):
    for rx in (r'(?:^|(?<=[.;:])\s)((?:[a-zñ]|\d{1,2})\))\s+', r'(?:^|\s)(\d{1,2}\.)\s+(?=[A-ZÁÉÍÓÚ])'):
        bits = re.split(rx, ' ' + t)
        its = [(bits[i], bits[i + 1].strip()) for i in range(1, len(bits) - 1, 2)]
        its = [(a, b) for a, b in its if len(b) > 2]
        if len(its) >= 2: return its
    return []

STOP = set('el la los las de del y o e u en a al con por para que se su sus un una lo como debe deberá deben será serán cuando donde sea sean'.split())
def corto(s, maxc=30):
    s = re.sub(r'\(.*?\)', '', s).strip(' .;:,')
    w = s.split(); out = ''
    for x in w:
        if len(out) + len(x) + 1 > maxc: break
        out = (out + ' ' + x).strip()
    while out.split() and out.split()[-1].lower() in STOP: out = ' '.join(out.split()[:-1])
    return (out or s[:maxc]).rstrip(',;:')

def wrap(s, n=17):
    w = s.split(); lines = ['']
    for x in w:
        if len(lines[-1]) + len(x) + 1 > n and lines[-1]: lines.append(x)
        else: lines[-1] = (lines[-1] + ' ' + x).strip()
    return lines[:2] if len(lines) <= 2 else [lines[0], ' '.join(lines[1:])[:n - 1] + '…']

def tema_de(a):
    t = a['sub'].split(' · ', 1)[-1] if a['sub'] else a['cap'].split(' · ', 1)[-1]
    t = re.sub(r'^(Estándares? de las? |Gestión de (las? )?)', '', t).strip()
    return t

CSS = '''<style>
svg.A text{font-family:Montserrat,'Segoe UI','Arial Black',Arial,sans-serif}
.A .p{animation:Ap .7s cubic-bezier(.2,1.4,.4,1) both;transform-box:fill-box;transform-origin:center}
.A .u{animation:Au .7s cubic-bezier(.2,.8,.2,1) both}
.A .f{animation:Af 3s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.A .sh{animation:Ash .18s linear infinite}
.A .sp{animation:Asp 9s linear infinite;transform-box:fill-box;transform-origin:center}
.A .bl{animation:Abl 1.2s ease-in-out infinite}
.A .fl{animation:Afl .9s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
.A .wv{animation:Awv 2s ease-in-out infinite}
.A .mv{animation:Amv 3s linear infinite}
.A .pl{animation:Apl 1s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.A .gr{animation:Agr 1.2s .6s cubic-bezier(.2,.8,.2,1) both;transform-box:fill-box;transform-origin:50% 100%}
.A .dr{stroke-dasharray:120;animation:Adr 1s 1s ease-out both}
@keyframes Ap{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:none}}
@keyframes Au{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
@keyframes Af{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes Ash{0%{transform:translate(0,0)}25%{transform:translate(-3px,2px)}50%{transform:translate(3px,-1px)}75%{transform:translate(-2px,-2px)}}
@keyframes Asp{to{transform:rotate(360deg)}}
@keyframes Abl{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes Afl{from{transform:scale(1,1)}to{transform:scale(.92,1.08)}}
@keyframes Awv{0%,100%{transform:translateX(0)}50%{transform:translateX(12px)}}
@keyframes Amv{from{transform:translateX(-30px)}to{transform:translateX(30px)}}
@keyframes Apl{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
@keyframes Agr{from{transform:scaleY(0)}to{transform:none}}
@keyframes Adr{from{stroke-dashoffset:120}to{stroke-dashoffset:0}}
</style>'''

def esc(s): return html.escape(s, quote=True)

def band(n, tema, col):
    lab = f'ART. {n} · {tema.upper()}'
    if len(lab) > 52: lab = lab[:51].rstrip(' ,·') + '…'
    tw = min(890, len(lab) * 16.6); w = tw + 40
    return f'<g class="u"><rect x="16" y="10" width="{w:.0f}" height="42" rx="10" fill="{col}"/><text x="{16 + w / 2:.0f}" y="40" text-anchor="middle" font-size="22" font-weight="900" fill="#fff" letter-spacing="1.5" textLength="{tw:.0f}" lengthAdjust="spacingAndGlyphs">{esc(lab)}</text></g>'

def tiles(cs):
    n = len(cs); out = []; step = 920 / n
    sc = 1.0 if n <= 3 else .9
    for k, (_, ic, lab) in enumerate(cs):
        x = 20 + step * (k + .5); d = .3 + k * .45
        out.append(f'<g class="p" style="animation-delay:{d:.2f}s"><g transform="translate({x:.0f} 190) scale({sc})"><g class="{"f" if k % 2 else ""}">{I[ic]}</g></g></g>')
        ls = wrap(lab, 22 if n < 4 else 15)
        for j, l in enumerate(ls):
            out.append(f'<text class="u" style="animation-delay:{d + .25:.2f}s" x="{x:.0f}" y="{300 + j * 26 - (13 if len(ls) > 1 else 0)}" text-anchor="middle" font-size="22" font-weight="800" fill="#1a1917">{esc(l)}</text>')
    return ''.join(out)

def lista(its, col):
    its = its[:6]; n = len(its); cols = 3 if n > 4 else (2 if n > 1 else 1); rows = math.ceil(n / cols)
    w = (920 - (cols - 1) * 20) / cols; h = 84 if rows > 1 else 110; out = []
    for k, (num, txt) in enumerate(its):
        r, c = divmod(k, cols); x = 20 + c * (w + 20); y = 84 + r * (h + 26) + (40 if rows == 1 else 0); d = .3 + k * .35
        ls = wrap(corto(txt, 44), int(w / 11.5))
        out.append(f'<g class="u" style="animation-delay:{d:.2f}s"><rect x="{x:.0f}" y="{y}" width="{w:.0f}" height="{h}" rx="14" fill="#fff" stroke="{col}" stroke-width="5"/><circle cx="{x + 22:.0f}" cy="{y}" r="18" fill="{col}"/><text x="{x + 22:.0f}" y="{y + 7}" text-anchor="middle" font-size="17" font-weight="900" fill="#fff">{esc(num.rstrip(".)"))}</text>')
        for j, l in enumerate(ls):
            out.append(f'<text x="{x + w / 2:.0f}" y="{y + h / 2 + 7 + (j - (len(ls) - 1) / 2) * 24:.0f}" text-anchor="middle" font-size="19" font-weight="800" fill="#1a1917">{esc(l)}</text>')
        out.append('</g>')
    return ''.join(out)

def svg(n, k, tema, col, txt):
    its = items(txt)
    body = lista(its, col) if its else ''
    if body and len(its[:6]) <= (2 if len(its) <= 2 else 0) or (body and len(its) in (3, 4)):
        cs = conceptos(txt, 4)[:4]
        for k, (_, ic, _) in enumerate(cs):
            x = 480 + (k - (len(cs) - 1) / 2) * 150
            body += f'<g class="p" style="animation-delay:{1.2 + k * .3:.2f}s"><g transform="translate({x:.0f} {292 if len(its) <= 2 else 300}) scale(.36)"><g class="f">{I[ic]}</g></g></g>'
    if not body:
        cs = conceptos(txt, 4)
        if len(cs) < 3:
            base = [(-1, 'trabajador', 'Trabajadores'), (999, 'documento', 'Reglamento'), (998, 'casco', 'Seguridad')]
            cs = sorted((cs + [b for b in base if b[1] not in [c[1] for c in cs]])[:3])
        body = tiles(cs)
    return f'<svg xmlns="http://www.w3.org/2000/svg" class="A" viewBox="0 0 960 340" width="960" height="340">{CSS}\n{band(n, tema, col)}\n{body}</svg>'

def existentes(n):
    d = os.path.join(OUT, f'art{n}')
    return sorted(f for f in os.listdir(d) if f.endswith('.svg')) if os.path.isdir(d) else []

cat = {}; nsvg = 0
for n in range(DESDE, HASTA + 1):
    a = arts[str(n)]; tema = tema_de(a); col = COL[sum(map(ord, a['cap'])) % len(COL)]
    texto = f'Artículo {n}. ' + a['txt']
    ex = existentes(n)
    if n < NUEVOS_DESDE and ex:
        ps = partes(texto, n=len(ex)) if len(texto) < 520 * len(ex) else partes(texto)
        svgs = [f'assets/img/lucho/art{n}/{ex[min(i, len(ex) - 1)]}' for i in range(len(ps))]
    else:
        ps = partes(texto); d = os.path.join(OUT, f'art{n}'); os.makedirs(d, exist_ok=True); svgs = []
        for i, p in enumerate(ps):
            f = f'{i + 1:02d}.svg'; open(os.path.join(d, f), 'w', encoding='utf-8').write(svg(n, i, tema, col, p)); nsvg += 1
            svgs.append(f'assets/img/lucho/art{n}/{f}')
    cat[n] = {'c': a['cap'], 's': a['sub'], 't': tema, 'r': RES[n], 'p': [[voz(p), s] for p, s in zip(ps, svgs)], 'x': a['txt']}

js = ('/* Artículos del Reglamento de Seguridad y Salud Ocupacional en Minería (D.S. 024-2016-EM y modificatorias D.S. 023-2017-EM; D.S. 034-2023-EM).\n'
      '   Texto literal (edición Compañía Minera ARES, enero 2024). Cada artículo: c = capítulo, s = subcapítulo, t = tema, r = resumen corto, p = partes del guion [texto que lee el Ingeniero, animación], x = texto original.\n'
      '   Generado con tools/articulos (gen.py). */\nwindow.ARTICULOS=' + json.dumps(cat, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(REPO, 'data/articulos.js'), 'w', encoding='utf-8').write(js)
print('artículos', len(cat), 'svg nuevos', nsvg, 'kB', len(js) // 1024)
