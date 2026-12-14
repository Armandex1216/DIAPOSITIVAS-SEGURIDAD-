/* Carpetas, plantillas y presentaciones fijas de la página de inicio.
   Las presentaciones creadas con «+ Nueva» se guardan en la nube (tabla diapo_decks). */
window.PLANTILLAS = {
  diario: { nombre: 'Reporte diario de seguridad', archivo: 'diario.html', dia: 'm', titulo: 'Reporte diario de seguridad', laminas: 6 },
  gum: { nombre: 'Reunión GUM (martes)', archivo: 'gum.html', dia: 2, titulo: 'Reunión GUM', laminas: 11 },
  'riesgos-opt': { nombre: 'Análisis de eventos y riesgos críticos · OPT (sábados)', archivo: 'riesgos-opt.html', dia: 6, titulo: 'Análisis de eventos y riesgos críticos', laminas: 10 },
  'riesgos-corp': { nombre: 'Riesgos críticos corporativo', archivo: 'riesgos-corp.html', titulo: 'Riesgos críticos corporativo', laminas: 5 },
  minijornada: { nombre: 'Minijornada de Seguridad · Fin de Año (viernes)', archivo: 'minijornada.html', dia: 5, titulo: 'Minijornada de Seguridad', laminas: 11 },
  gerencia: { nombre: 'Reunión gerencia corporativa (viernes)', archivo: 'gerencia.html', dia: 5, titulo: 'Reunión gerencia corporativa', laminas: 2 },
  semanal: { nombre: 'Reporte semanal de seguridad (lunes)', archivo: 'reporte-semanal.html', dia: 1, titulo: 'Reporte semanal de seguridad', laminas: 10 },
  csst: { nombre: 'Reunión ordinaria CSST', archivo: 'csst-noviembre-2026.html', titulo: 'Reunión ordinaria CSST', laminas: 16 },
  blanco: { nombre: 'En blanco', archivo: 'blanco.html', titulo: 'Nueva presentación', laminas: 3 }
};
/* Unidades: todo el catálogo de abajo es de PALLANCATA. SELENE tiene las mismas carpetas (id «sel-…»),
   vacías, para llenarlas desde cero; las presentaciones se guardan igual en diapo_decks con carpeta = «sel-…». */
window.UNIDADES = [
  { id: 'pallancata', nombre: 'PALLANCATA', sub: 'U.M. Pallancata', portada: 'assets/img/portada.jpg' },
  { id: 'selene', nombre: 'SELENE', sub: 'U.M. Selene', prefijo: 'sel-', portada: 'assets/img/diario/portada-diario.jpg' }
];
window.CATALOGO = [
  { id: 'campana-fin-anio', nombre: 'CAMPAÑA FIN DE AÑO', plantilla: 'blanco', portada: 'assets/img/navidad/portada.jpg', items: [
    { titulo: 'Plan de Seguridad de Fin de Año 2026 · En esta Navidad, elige volver', fecha: 'Temporada navideña 2026', archivo: 'navidad-2026.html', deck: 'navidad-2026', laminas: 11, portada: 'assets/img/navidad/portada.jpg' }
  ] },
  { id: 'minijornadas-fin', nombre: 'MINI JORNADAS CAMPAÑA FIN DE AÑO', plantilla: 'minijornada', portada: 'assets/img/minijornada/mina.jpg', items: [] },
  { id: 'reporte-diario', nombre: 'REPORTE DIARIO', plantilla: 'diario', anual: true, portada: 'assets/img/diario/portada-diario.jpg', items: [] },
  { id: 'riesgos-opt', nombre: 'RIESGOS CRÍTICOS OPT', plantilla: 'riesgos-opt', portada: 'assets/img/portada.jpg', items: [] },
  { id: 'gum', nombre: 'REUNIÓN GUM', plantilla: 'gum', portada: 'assets/img/portada.jpg', items: [
    { titulo: 'Reunión GUM · hallazgos y OTO', fecha: 'Octubre 2026', archivo: 'gum-octubre-2026.html', deck: 'gum-2026-10', laminas: 15, portada: 'assets/img/portada.jpg' }
  ] },
  // GUM corta de los viernes: adicional a la REUNIÓN GUM principal (martes), solo comunicados de 1 lámina
  { id: 'gum-corta', nombre: 'GUM CORTA · VIERNES (adicional)', plantilla: 'blanco', portada: '', items: [] },
  { id: 'gerencia-co', nombre: 'REUNIÓN GERENCIA CORPORATIVA', plantilla: 'gerencia', portada: 'assets/img/portada.jpg', items: [] },
  // reporte semanal (lunes): semana de lunes a domingo según el formato «Reporte semanal Pallancata – Selene» (Excel)
  { id: 'reporte-semanal', nombre: 'REPORTE SEMANAL', plantilla: 'semanal', portada: 'assets/img/semanal/2026-12-14/pal-bordelibre-b.jpg', items: [
    { titulo: 'Reporte semanal · 07 al 13 de diciembre', fecha: 'Lunes 14/12/2026', archivo: 'reporte-semanal.html', deck: 'semanal-2026-12-14', laminas: 7, portada: 'assets/img/semanal/2026-12-14/pal-bordelibre-b.jpg' }
  ] },
  { id: 'riesgos-cor', nombre: 'RIESGOS CRÍTICOS CORPORATIVOS', plantilla: 'riesgos-corp', portada: 'assets/img/portada.jpg', items: [] },
  { id: 'mensaje', nombre: 'MENSAJE DE SEGURIDAD', plantilla: 'blanco', portada: '', items: [] },
  { id: 'certificados', nombre: 'Certificados', plantilla: 'blanco', portada: '', items: [] },
  { id: 'csst', nombre: 'REUNIÓN CSST', plantilla: 'csst', portada: 'assets/img/portada.jpg', items: [
    { titulo: 'Reunión ordinaria CSST', fecha: 'Diciembre 2026 · resultados de noviembre', archivo: 'csst-diciembre-2026.html', deck: 'csst-2026-12', laminas: 18, portada: 'assets/img/portada.jpg' },
    { titulo: 'Reunión ordinaria CSST', fecha: 'Noviembre 2026 · resultados de octubre', archivo: 'csst-noviembre-2026.html', deck: 'csst-2026-11', laminas: 16, portada: 'assets/img/portada.jpg' }
  ] },
  { id: 'gerencial-ec', nombre: 'Reunión Gerencial E.C.', plantilla: 'blanco', portada: '', items: [] },
  { id: 'reconocimiento-oto', nombre: 'RECONOCIMIENTO OTO', plantilla: 'blanco', portada: '', items: [] },
  { id: 'jornada', nombre: 'JORNADA DE SEGURIDAD', plantilla: 'blanco', portada: '', items: [] },
  { id: 'benchmarking', nombre: 'BENCHMARKING 2026', plantilla: 'blanco', portada: '', items: [] },
  { id: 'csst-2026', nombre: 'CSST 2026', plantilla: 'csst', portada: '', items: [] },
  { id: 'dia-mundial', nombre: 'DÍA MUNDIAL DE LA SEGURIDAD', plantilla: 'blanco', portada: '', items: [] },
  { id: 'panel', nombre: 'PANEL DE SEGURIDAD', plantilla: 'blanco', portada: '', items: [] }
];
