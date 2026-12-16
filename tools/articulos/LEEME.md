# Artículos del reglamento para «Aprendamos juntos»

Genera `data/articulos.js` (Art. 102 al 423 del D.S. 024-2016-EM y modificatorias, texto literal) y las animaciones
`assets/img/lucho/art<N>/NN.svg` (una por parte del guion) del artículo 145 en adelante.

1. Texto del PDF «DS 034-2023 - RSSOM 2024.pdf» (edición Compañía Minera ARES, enero 2024), una página del libro por vez:
   `for p in $(seq 1 243); do for x in 0 298; do pdftotext -r 72 -f $p -l $p -x $x -y 30 -W 297 -H 368 RSSOM.pdf - >> all.txt; echo "@@PAGE $p $x" >> all.txt; done; done`
2. `python3 parse.py all.txt arts.json` → artículos con su título, capítulo y subcapítulo.
3. `python3 gen.py arts.json <carpeta del repositorio>` → catálogo y animaciones (íconos en icons.py, palabras clave en gen.py).
4. `python3 tools/gen-sw.py`
