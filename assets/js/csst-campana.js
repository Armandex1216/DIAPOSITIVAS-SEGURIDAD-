/* CSST: cronograma de videos de autocuidado y próximas actividades.
   El estado (Ejecutado / Pendiente) se lee del texto de cada tarjeta, así que se actualiza editando (tecla E).
   «Esta semana», «hoy» y «mañana» se calculan con la fecha del día. */
(function () {
  if (!window.DECK) return;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ED = () => DECK.editing();
  const hoy = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const fecha = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const DIA = 864e5;

  /* ---------- videos de autocuidado ---------- */
  const videos = anim => {
    const ws = $$('#s-videos .vw'), t = hoy(); let done = 0, now = -1;
    ws.forEach((w, i) => {
      const st = (w.querySelector('.vst') || {}).textContent || '', ok = /ejecut|entreg|cumpl|listo/i.test(st);
      w.classList.toggle('done', ok); if (ok) done = i + 1;
      const n = ((w.querySelector('.vf') || {}).textContent || '').match(/\d+/g);
      const mesDic = t.getMonth() === 11 && t.getFullYear() === 2026;
      const dentro = n && mesDic && t.getDate() >= +n[0] && t.getDate() <= +(n[1] || n[0]);
      w.classList.toggle('now', !!dentro && !ok); if (dentro) now = i;
      const dot = w.querySelector('.vdot span'); if (dot) dot.textContent = ok ? '✓' : String(i + 1);
    });
    const fill = document.querySelector('#s-videos .vfill'); if (!fill) return;
    const w = ws.length > 1 ? Math.max(0, Math.min(100, (Math.max(done, now + 1) - 1) / (ws.length - 1) * 100)) : 0;
    gsap.killTweensOf(fill);
    anim ? gsap.fromTo(fill, { width: 0 }, { width: w + '%', duration: 1.6, delay: .9, ease: 'power3.inOut' }) : gsap.set(fill, { width: w + '%' });
  };

  /* ---------- próximas actividades: hoy / mañana / en N días y pasos de la elección ---------- */
  const proximo = () => {
    const t = hoy();
    $$('#s-proximo .nx-cuando').forEach(p => { const d = Math.round((fecha(p.dataset.fecha) - t) / DIA);
      p.textContent = d === 0 ? '¡Hoy!' : d === 1 ? 'Mañana' : d > 1 ? `En ${d} días` : 'Realizada'; });
    $$('#s-proximo .stp').forEach(s => { const a = fecha(s.dataset.ini), b = fecha(s.dataset.fin), st = s.querySelector('.stp-st');
      const done = t > b, now = t >= a && t <= b; s.classList.toggle('done', done); s.classList.toggle('now', now);
      if (st) st.textContent = done ? 'Cumplido' : now ? (+b === +t && +a !== +b ? 'Cierra hoy' : 'En curso') : ''; });
  };

  ['enter', 'edit', 'edited', 'print'].forEach(ev => {
    DECK.on('s-videos', ev, () => videos(ev === 'enter' && !ED()));
    DECK.on('s-proximo', ev, proximo);
  });
  videos(false); proximo();
})();
