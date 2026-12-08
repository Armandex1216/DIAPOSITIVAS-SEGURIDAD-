/* Datos de la reunión ordinaria CSST de diciembre 2026 (resultados de noviembre).
   Fuentes: Indicadores de Seguridad, Informes ejecutivos y mensuales, CPI COF-DGG14-07,
   Resumen de AL/AInc/Inc/DAP (Pallancata y Selene, noviembre 2026) e informes de los incidentes N° 11 y N° 12.
   Todo se puede editar luego en la presentación (tecla E). */
window.CSST = {
  now: 11, // diciembre en el rol del momento de seguridad (0 = enero)
  mes: 'Noviembre',
  // [evento, color, mes Pallancata, acumulado Pallancata]
  ev: [
    ['Accidente mortal', '#4b86d9', 0, 0],
    ['Accidente con tiempo perdido', '#33b2d9', 0, 1],
    ['Accidentes leves', '#ee7448', 0, 2],
    ['Incidentes', '#f2b61c', 1, 11],
    ['Incidentes peligrosos', '#d9534f', 0, 0],
    ['Daño a la propiedad', '#a67be0', 0, 0],
    ['Enfermedades ocupacionales leves', '#7cbd4a', 0, 0],
    ['Enfermedades ocupacionales', '#3fa58e', 0, 0]
  ],
  // Selene: [mes, acumulado] en el mismo orden
  sel: [[0, 0], [0, 0], [0, 0], [1, 1], [0, 0], [0, 0], [0, 0], [0, 0]],
  // índices acumulados mes a mes (ene–nov); diciembre queda vacío
  indices: {
    ifp: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.86, 0.75, null],
    isp: [0, 0, 0, 0, 0, 0, 0, 0, 0, 8.60, 7.45, null],
    ifs: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, null],
    iss: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, null]
  },
  areaSerie: 'CPI noviembre (%)',
  area: [['Seguridad Civil', 96.10], ['Gestión Humana', 96.07], ['Mantenimiento', 96.02], ['Salud e Higiene', 95.90], ['Logística', 95.40], ['Medio Ambiente', 95.11], ['Tecnología', 95.10], ['Planeamiento / Infraestructura', 94.70], ['Proyectos', 94.70], ['Gestión Social', 94.40]],
  cpi: [95.15, 95.21, 96.20, 95.09, 95.21, 95.01, 95.02, 95.04, 95.07, 95.00, 94.99],
  // planes de acción de los incidentes N° 11 y N° 12
  acHead: ['N°', 'Evento', 'Hallazgo', 'Estado', 'Acción correctiva / preventiva', 'Responsable', 'Fecha', 'Avance'],
  acPend: 'Por verificar',
  ac: [
    ['Inc. N° 11 · Selene', 'No coordinó pedales y frenado al reiniciar el retroceso', 'EN CURSO', 'Reevaluación práctica del operador de camión grúa', 'Mantenimiento Planta', '15/12/2026', null],
    ['Inc. N° 11 · Selene', 'Se posicionó a 20 cm de la pasarela, sin espacio para maniobrar', 'EN CURSO', 'Evaluación psicológica sobre percepción del riesgo', 'Mantenimiento Planta', '31/12/2026', null],
    ['Inc. N° 11 · Selene', 'La pasarela de la faja 22 reduce el radio de giro de los vehículos', 'EN CURSO', 'Modificar o retirar la pasarela de la faja 22', 'Mantenimiento Planta', '31/12/2026', null],
    ['Inc. N° 11 · Selene', 'Oportunidad de mejora', 'EN CURSO', 'Perfilar, nivelar y cementar el acceso a la zona de molienda', 'Infraestructura', '31/12/2026', null],
    ['Inc. N° 12 · Pallancata', 'Pasó bajo la garza confiando en que no la impactaría', 'EN CURSO', 'Evaluación psicológica al operador de volquete', 'Residente E.C. COMIN', '10/12/2026', null],
    ['Inc. N° 12 · Pallancata', 'Por apuro, intentó estacionar en una zona no estandarizada', 'EN CURSO', 'Reevaluación de manejo al operador involucrado', 'Residente E.C. COMIN', '15/12/2026', null],
    ['Inc. N° 12 · Pallancata', 'Oportunidad de mejora', 'EN CURSO', 'Estandarizar y señalizar el acceso a la plataforma de abastecimiento de agua', 'CIA / E.C. COMIN', '10/12/2026', null]
  ]
};
