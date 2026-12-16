# Presentaciones de Seguridad · U.M. Pallancata – Selene

Presentaciones web interactivas con estilo Hochschild para las reuniones de la unidad.
**Funcionan sin internet**: todas las librerías, fuentes e imágenes están dentro de esta carpeta.

## Cómo abrir
- En línea: el sitio desplegado en Vercel desde este repositorio.
- Sin internet: descargar el repositorio (Code → Download ZIP), extraer y doble clic en `index.html`.

La página de inicio muestra carpetas; cada carpeta agrupa sus presentaciones. Para agregar una presentación o carpeta, editar `data/catalogo.js`.

| Tecla | Acción |
|---|---|
| → / Espacio / clic | Siguiente lámina |
| ← | Lámina anterior |
| F | Pantalla completa |
| O | Ver todas las láminas e ir a cualquiera |
| E | Modo edición: textos, cifras, imágenes y datos de gráficos (se actualizan en vivo) |
| M | Modo mover: arrastrar elementos, esquina dorada para el tamaño, flechas para ajuste fino |
| P | Guardar PDF (en el diálogo elegir «Guardar como PDF») |

El minero 3D (solo en la página de inicio) se puede girar arrastrándolo; con un clic saluda.

## Crear presentaciones nuevas (como en Canva)
- En el inicio, entrar a una carpeta → **＋ Nueva presentación** → elegir plantilla, fecha y título. Se puede copiar el contenido de la última de la carpeta para solo actualizarla.
- Plantillas: `gum.html` (Reunión GUM, martes), `riesgos-opt.html` (Análisis de eventos y riesgos críticos, sábados), `riesgos-corp.html` (Riesgos críticos corporativo), `csst-noviembre-2026.html` (CSST) y `blanco.html`.
- Cada presentación se abre como `<plantilla>.html?d=<id>` y guarda sus cambios en la nube con ese id. Menú «⋯» en la tarjeta: renombrar, cambiar fecha o eliminar.
- Desde **Safety HOC** (análisis estadístico) → «Enviar a diapositivas» se abre `index.html#enviar&importar=<id>` para elegir dónde van los gráficos.

## Editor (como Canva)
- **✎ Editar** (tecla E) y luego **＋ Insertar**:
  - **Textos**: Título, Subtítulo, Texto normal o Recuadro oscuro.
  - **Nubes de texto y formas**: globo de diálogo, globo ovalado, nube de pensamiento, rectángulo, rectángulo redondeado, círculo, etiqueta con flecha y explosión.
  - Imagen, gráfico (barras, horizontal, líneas, dona, apilado) con datos editables, tabla, y láminas nuevas o duplicadas.
- **Un clic en un elemento** abre su panel arriba: fuente, **tamaño de letra en px** (A− / A+), negrita, cursiva, alineación, color de letra, color de fondo, borde, forma y cola de la nube, transparencia, traer adelante / enviar atrás, **duplicar** y eliminar.
- **Mover sin cambiar de modo**: arrastre el círculo dorado ✥ para mover y la esquina dorada para cambiar el tamaño. Al centrar aparece una guía roja. Flechas = ajuste fino (Mayús = 10 px), **Supr** elimina, **Ctrl+D** duplica, **Esc** suelta.
- **Barra de formato** al escribir: negrita, cursiva, subrayado, tachado, **tamaño exacto en px** para el texto seleccionado (o tamaños rápidos), color, resaltado, alineación y viñetas. En tablas: + fila / − fila / + columna / − columna y color de celda.
- **✥ Mover** (tecla M) sigue disponible para mover los elementos propios de la plantilla.

## Gráficos enviados desde Safety HOC
En el análisis estadístico se eligen los gráficos con «Agregar a la presentación» y se envían. Aquí aparece un aviso para elegir:
- **Presentación nueva**: carpeta y plantilla (la GUM además llena sus cifras automáticamente).
- **Agregar a una que ya existe**: los gráficos se agregan antes de la lámina de cierre.

Cada gráfico llega como una lámina con título, gráfico editable («✎ Datos del gráfico») y un recuadro con su lectura.

## Carpetas nuevas y formato de carpeta
- En el inicio, **＋ Nueva carpeta**: nombre y plantilla base (por defecto «En blanco»). Se guarda en la nube (fila de `diapo_decks` con `carpeta = '_carpetas'`), la ven todos; dentro, **✎ Carpeta** para renombrarla o eliminarla.
- Adentro se crean presentaciones vacías (como en Canva) o desde un PPT / texto de Claude.
- **⭐ Formato de la carpeta** (menú ⋯ de una presentación): las nuevas presentaciones de esa carpeta parten de ella (láminas, títulos, tablas y diseño). Sin ⭐, parten de la última. Se guarda en `diapo_cambios` como `_formato:<carpeta>`.

## Editor Pro (diciembre 2026)
- **← Presentaciones** y **⌂ Portal** arriba a la izquierda de cada presentación (al editar siempre a la vista; al presentar, al mover el mouse): guardan y vuelven al menú o al Portal de Seguridad (el portal aparece cuando las presentaciones se abren desde él, en …/presentaciones/). El menú de presentaciones también tiene «← Portal de Seguridad».
- **⌂ Menú** (arriba en la barra derecha): guarda en la nube y vuelve al menú con todas las presentaciones.
- La **tira de láminas** de abajo (en modo edición) reemplaza a «▦ Láminas» y «⧉ Duplicar»: clic para ir, arrastrar para ordenar, 🚫/👁 ocultar o mostrar, ⧉ duplicar y 🗑 eliminar. La tecla O sigue abriendo la vista de todas las láminas.
- **T Texto**: pulse «T Texto» y haga clic en cualquier punto de la lámina; ahí aparece el cuadro.
- **Copiar formato (brocha)**: 🖌 en el panel del elemento o **Ctrl+Shift+C**; luego clic en otro elemento (o **Ctrl+Shift+V**). En un texto seleccionado también funciona (🖌 / 📋 en la barra de texto).
- **Varios a la vez**: Shift + clic o arrastrar un recuadro en un espacio vacío; se mueven juntos y la barra **Alinear** los alinea, distribuye o iguala de tamaño. Guías rojas al alinear con otros elementos.
- **Ctrl+C / Ctrl+X / Ctrl+V** copian, cortan y pegan elementos (también a otra lámina o presentación). **Ctrl+A** selecciona todo. **Ctrl+L** bloquea. Asa redonda ⟳ para girar.
- **Clic derecho**: menú del elemento (copiar, formato, capas, bloquear, eliminar) y de la lámina.
- **Tablas**: clic derecho en una celda → insertar fila arriba/abajo, columna izquierda/derecha, eliminar, unir y separar celdas, alinear columna, fila de encabezado. Arrastre el borde derecho de una celda para el ancho. Pegue celdas de Excel dentro de la tabla (agrega filas y columnas) o en la lámina (crea una tabla). «▦ Tabla (elegir filas y columnas)» en ＋ Insertar.
- **25 gráficos**: a los 15 de antes se suman Pareto (80/20), cascada, dispersión, burbujas, embudo, mapa de calor, mapa de árbol, área apilada, real vs meta (viñeta) e histograma. En «✎ Datos del gráfico»: **+ Serie / − Serie** y **📋 Pegar desde Excel**.

## Importar PPT o contenido de Claude al formato de la plantilla
- En el inicio: **＋ Nueva presentación → 📥 Desde un PPT o de Claude**. En una presentación abierta: **＋ Insertar → 📥 Importar…**.
- **PPT (.pptx)**: se lee en el navegador (no se sube a ningún servidor). Cada lámina queda con el encabezado (sección + título), letras, colores, tablas y animaciones de la plantilla; los gráficos quedan editables y las fotos comprimidas. La primera lámina va a la portada si la presentación es nueva. Los .ppt antiguos se guardan antes como .pptx.
- Ventana en 3 pasos: **Elegir** (arrastrar el .pptx o pegar el texto de Claude) → **Revisar** (vista previa de cada lámina, elegir cuáles y corregir títulos) → **Crear** (con barra de avance).
- La **portada de la plantilla no se toca**: en una GUM queda «Reunión GUM» con la fecha de la reunión; la portada del PPT se omite (se puede marcar para incluirla). El botón del inicio usa la plantilla elegida.
- **Diseño**: las cifras grandes pasan a **tarjetas de cifra** (cuentan desde 0 al presentar), los recuadros con número a **tarjetas numeradas**, los círculos «!» a un **aviso** destacado. También se agregan desde ＋ Insertar → Tarjetas, y el color se cambia en el panel del elemento.
- **Animaciones**: todo lo agregado (cuadros, textos, tarjetas, tablas, fotos y gráficos) entra uno por uno al terminar el cambio de lámina; las filas de las tablas caen en cascada. Vale para todas las reuniones.
- **Contenido de Claude**: pegue texto en Markdown (`#` lámina, `##` sección, viñetas, `- **56** texto` = tarjetas de cifra, `1. **Título** — fecha · lugar — texto` = tarjetas numeradas, `> !` = aviso, tablas `| a | b |`, bloques ```` ```grafico barras ```` con datos tipo CSV, `>` conclusión). El diálogo trae las indicaciones para copiarlas en Claude.
- **✨ Ordenar con IA (opcional)**: manda solo el texto a `api/ordenar` (Claude Haiku 5.5, menos de 1 centavo por presentación). Se activa poniendo `ANTHROPIC_API_KEY` en Vercel → Settings → Environment Variables. Sin la clave, el importador funciona igual sin IA.

## Consumo de Supabase y Vercel
- Fotos en WebP (≈30 % menos que JPEG). Guardado agrupado (2,5 s) y sin escribir si nada cambió; al guardar se consulta solo la fecha, no la presentación completa.
- `supabase/optimizar-historial.sql` (ejecutar una vez): una versión del historial cada 3 minutos como máximo, en vez de una por cada guardado.
- El lector de PPT (`assets/lib/pptxtojson.min.js`, MIT) y el importador se cargan solo cuando se usan.

## Diciembre 2026 · edición completa, sin letras plomas y video solo local (PR de 16/12/2026)
- **Lámina en blanco** con el mismo fondo, colores y adornos de la presentación (hexágonos, barra dorada, logo; en Navidad los adornos navideños). Sin contenido.
- **Todo se edita**: en modo edición un clic en cualquier pieza (íconos, figuras, círculos, flechas, logos, portada) la selecciona. Barra del marco: 🎨 color, ▧ fondo, A− / A+ (letra o tamaño del ícono), ⟳ girar 15° (Mayús: al revés), ⤓ Pieza (lo de adentro), ⤒ Cuadro (lo que lo contiene), 👁 Ocultar, 🗑 Eliminar, ↺ Original. Alt+clic = la pieza de adentro. Se guarda en `layout['<lámina>:p<camino>']`.
- **Sin letras plomas**: todo texto gris pasa solo a negro (lámina clara) o a blanco (fondo oscuro), también en gráficos, para que se lea en el proyector.
- **Importar PPT**: además de textos, tarjetas, tablas, gráficos y fotos, ahora entran las formas (flechas, cheurones, estrellas, líneas, rombos, círculos…) como formas editables, los recuadros oscuros con su color y las viñetas de los marcadores de contenido.
- **Riesgos críticos corporativo · «📝 Datos de la reunión»** (modo edición): formulario con unidades, control de fatiga, indicadores OPT, cada lámina de OPT (riesgo crítico, PETS, área, supervisor, nivel, fortalezas, oportunidades de mejora), «＋ Agregar otra OPT» y el video.
- **Video solo en esta PC**: «🔄 Cambiar video» / «✕ Quitar video»; nunca se sube a Supabase (se quitó `D.uploadVideo`). Va dentro del archivo «⬇ Descargar» (.html).

## Guardado en la nube (Supabase)
- Edición libre: no hay inicio de sesión. Todo lo que se edita (textos, cifras, gráficos, imágenes, posiciones, láminas ocultas) se guarda solo en la nube y todos lo ven al abrir.
- Botón **☁ Guardado**: muestra el estado y permite **restaurar una versión anterior** (se guardan las últimas 300 por presentación).
- Sin internet sigue funcionando con lo guardado en el equipo y sube los cambios cuando vuelve la conexión.
- Configuración en `data/nube.js`; estructura de la base en `supabase/instalar.sql`.

## Sin internet en el dominio
- Al abrir el sitio una vez con internet, se guarda todo en el navegador (páginas, gráficos, fuentes, imágenes y la última versión de la nube).
- Si luego se va el internet, el mismo link sigue abriendo y se puede presentar y editar; los cambios se suben solos al volver la conexión.
- Al subir cambios al repositorio: ejecutar `python3 tools/gen-sw.py` para actualizar la lista de archivos (sw.js).

## Presentar con proyector (HDMI)
1. Conectar el HDMI y pulsar **Windows + P** → **Duplicar** (lo más seguro: se ve lo mismo en la laptop y el proyector).
   Si usa **Extender**, arrastre la ventana del navegador a la pantalla del proyector antes de pulsar F.
2. Abrir la presentación y pulsar **F** (o F5 del control remoto) para pantalla completa.
3. Se adapta sola a cualquier resolución (1024×768, 1280×800, 1366×768, 1920×1080, 4K): si el proyector es 4:3 aparecen franjas negras arriba y abajo, sin cortar nada.
4. Control remoto (clicker): avanza con Av Pág / Re Pág o flechas. **B** o **.** = pantalla negra, **W** = pantalla blanca; cualquier tecla vuelve.
5. El cursor y la barra se ocultan solos; la pantalla no se apaga mientras la presentación está abierta.
6. Funciona sin internet. Probado también con la computadora a 1/4 de su velocidad: las animaciones siguen fluidas.

## Llevarla en USB para presentar
1. Copiar **toda la carpeta `presentaciones`** al USB (no solo el .html: necesita `assets/` y `data/`).
2. En la otra PC: abrir el USB y doble clic en `index.html` o en `csst-noviembre-2026.html`. No necesita internet ni instalar nada.
3. Recomendado: Chrome o Edge, tecla **F** para pantalla completa.

## Editar y que los cambios viajen en el USB
- Tecla **E** (o botón ✎ Editar): clic en cualquier texto o cifra y escribir. Las cifras siguen animándose con el valor nuevo y los medidores, barras y anillos se ajustan solos.
- Gráficos: en modo edición, botón **✎ Datos del gráfico** para cambiar meses, áreas y valores.
- Imágenes (Momento de seguridad, fotos de eventos): en modo edición, clic en el recuadro para elegir archivo, arrastrar la imagen o pegarla con Ctrl+V.
- Comentarios oscuros: en modo edición, botón «🚫 Ocultar comentario» / «👁 Mostrar comentario» encima de cada uno. Los ocultos no salen al presentar ni en el PDF.
- Ocultar láminas: botón **Láminas** (tecla O) → 🚫 Ocultar / 👁 Mostrar. Las ocultas no salen al presentar ni en el PDF.
- Los cambios se guardan solos **en ese navegador**. Para llevarlos a otra PC: **💾 Guardar cambios** descarga `csst-2026-11-cambios.js`; copiarlo en la carpeta `data/` del USB (reemplazando si existe). Al abrir en cualquier PC, los cambios ya aparecen.
- **📂 Abrir** carga un archivo de cambios sin copiarlo a `data/`.

## Presentaciones
| Archivo | Reunión | Fuente de datos |
|---|---|---|
| `csst-noviembre-2026.html` | Reunión ordinaria CSST · noviembre 2026 (resultados de octubre) | PPT CSST, cifras de octubre e informes de eventos ATP 01, INC 09 e INC 10 |
| `gum-octubre-2026.html` | Reunión GUM · hallazgos y OTO · octubre 2026 | Safety HOC (ConsultaEvento, OTOListaExcel) y programa OTO corregido |
| `reporte-semanal.html` | Reporte semanal de seguridad Pallancata – Selene · lunes 14/12/2026 (semana del 07 al 13 de diciembre). Carpeta **REPORTE SEMANAL** y plantilla «Reporte semanal de seguridad (lunes)» | Excel «Reporte semanal Pallancata – Selene»: indicadores, incidente del 08/12, actividades críticas, Safety HOC y OTO/OPT/IG; fotos en `assets/img/semanal/2026-12-14/` |

## Estructura
```
index.html                 inicio con el minero 3D
csst-noviembre-2026.html   presentación CSST
data/*-cambios.js          ediciones guardadas con «Guardar cambios» (opcional)
gum-octubre-2026.html      presentación GUM
data/gum-data.js           cifras de la presentación GUM
assets/css/deck.css        estilo Hochschild (colores, tipografía, impresión)
assets/js/deck.js          motor: transiciones, animaciones, edición, PDF
assets/js/miner3d.js       minero 3D (Three.js)
assets/js/charts.js        tema de gráficos (Chart.js)
assets/js/csst*.js, gum*.js contenido y gráficos de cada presentación
assets/lib/                three.js, gsap, chart.js (sin red)
assets/fonts/              Montserrat
assets/img/                fotos y logos del PPT original
```

## Crear la presentación del próximo mes
1. Copiar `csst-noviembre-2026.html` (o la de GUM) con el nombre del nuevo mes.
2. Cambiar `data-deck="csst-2026-11"` y el nombre del archivo de cambios en el `<script src="data/...-cambios.js">` en `<body>` por el nuevo mes (así las ediciones no se mezclan).
3. Actualizar cifras en `assets/js/csst-build.js` / `csst.js` (CPI, eventos, inspecciones) o regenerar `data/gum-data.js`.
4. Agregar la tarjeta en `index.html`.

## Atributos útiles al editar el HTML
- `data-a="up|down|left|right|zoom|pop|fade|flip|grow|rise|blur"`: animación de entrada. `data-d=".3"` agrega retraso.
- `data-count="95.07" data-dec="2" data-suf="%"`: cifra que sube contando.
- `data-frag`: el elemento aparece con el siguiente clic.
- `data-transition="push|cube|zoom|fade|rise|flip"` en una `<section class="slide">`: transición de entrada.
- `data-miner="wave|point|thumbs|idle"`: minero 3D.
- `data-hidden` en una lámina: oculta por defecto.
- `.slot[data-slot]`: recuadro para pegar una imagen.
- `data-go="s-agenda"`: al hacer clic salta a esa lámina.

> Las presentaciones contienen datos internos con nombres de trabajadores. No publicarlas en un sitio abierto sin protección de acceso.

## Diciembre 2026 (15/12): todo se mueve, barra a la izquierda, artículo a elección
- **Todo editable como Canva**: en modo edición, un clic en cualquier título, texto, tabla o cuadro de la plantilla lo marca; se mueve con ✥ o arrastrando el borde y cambia de tamaño con la esquina dorada (el texto se acomoda solo, no se corta). «↺ Original» lo devuelve a su lugar. Alt+clic marca el bloque de adentro.
- **Barra de edición a la izquierda**: los paneles de texto, elemento, foto y alinear se juntan en una columna a la izquierda; ya no tapan la lámina.
- **＋ Lámina en blanco** al final de la tira de láminas (en todas las presentaciones): agrega una lámina vacía.
- **Sin casillas para fotos**: las casillas vacías no se ven ni al editar; las fotos se pegan libres con Ctrl+V donde esté el mouse.
- **Reporte diario · 📖 Elegir artículo** (lámina «Aprendamos juntos», modo edición): cualquier artículo del 102 al 423 del reglamento, buscando por número o palabra; uno o **dos artículos** en la misma lámina. Cada artículo trae su guion literal y sus animaciones (`data/articulos.js`, `assets/img/lucho/art<N>/`). Opción «Correr también los días siguientes»: los reportes ya creados de los días siguientes toman los artículos que siguen, en orden. El guion ya no lleva fotos.
- Reporte diario nuevo: toma solo el artículo que sigue al del último reporte.
- **Carpeta**: menú ⋯ de cada presentación → ✎ Nombre (renombrar) y **⧉ Hacer una copia** (misma carpeta, nombre + «COPIA»).
- Generador de artículos y animaciones: `tools/articulos/` (ver LEEME.md).
