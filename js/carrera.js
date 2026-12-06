/* El camino (página de robots): una pista blanca con línea negra baja por el
   centro de la sección. El velocista (render del modelo 3D visto desde arriba)
   la sigue según bajas, y cada parada se enciende cuando el robot llega a ella.
   La línea se calcula a partir de la posición de cada parada, así que se adapta
   sola al texto y al tamaño de pantalla. */
{
  const tablero = document.querySelector(".carrera-tablero");
  if (tablero) {
    const pista = tablero.querySelector(".carrera-pista");
    const svg = pista.querySelector("svg");
    const [sombra, linea] = svg.querySelectorAll("path");
    const robot = pista.querySelector(".carrera-robot");
    const hitos = [...tablero.querySelectorAll(".parada")];
    const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cola = 40, largo = 0, muestras = [], marcas = [], actual = 0, angulo = 0, vel = 0;

    const construir = () => {
      const caja = pista.getBoundingClientRect();
      const W = caja.width, H = caja.height;
      if (!W || !H) return;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const cx = W / 2, amp = Math.min(W * .3, 110);
      const movil = W < 140;
      // un punto por parada, del lado donde está su texto; y uno intermedio
      const pts = [[cx, 0]];
      hitos.forEach((h, i) => {
        const r = h.getBoundingClientRect();
        const y = r.top - caja.top + Math.min(r.height / 2, 90);
        const lado = movil ? (i % 2 ? 1 : -1) : (h.dataset.lado === "i" ? -1 : 1);
        const x = cx + lado * amp * (i === 0 || i === hitos.length - 1 ? 0 : .75);
        const prev = pts[pts.length - 1];
        if (i > 0 && y - prev[1] > 420) pts.push([cx - lado * amp * .35, (prev[1] + y) / 2]);
        pts.push([x, y]);
      });
      pts.push([cx, H]);
      let d = `M ${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dy = (y1 - y0) / 2;
        d += ` C ${x0} ${y0 + dy} ${x1} ${y1 - dy} ${x1} ${y1}`;
      }
      sombra.setAttribute("d", d); linea.setAttribute("d", d);
      largo = linea.getTotalLength();
      muestras = [];
      for (let l = 0; l <= largo; l += 4) muestras.push([l, linea.getPointAtLength(l).y]);
      marcas = hitos.map((h) => {
        const r = h.getBoundingClientRect();
        return largoPara(r.top - caja.top + Math.min(r.height / 2, 90));
      });
      const ancho = movil ? 50 : Math.min(124, W * .4);
      robot.style.width = ancho + "px"; cola = ancho * .75;
    };
    const largoPara = (y) => {
      let a = 0, b = muestras.length - 1;
      if (!muestras.length) return 0;
      while (a < b) { const m = (a + b) >> 1; if (muestras[m][1] < y) a = m + 1; else b = m; }
      return muestras[a][0];
    };
    const bucle = () => {
      requestAnimationFrame(bucle);
      if (!largo) return;
      const caja = pista.getBoundingClientRect();
      if (caja.bottom < -200 || caja.top > innerHeight + 200) return;
      const objetivo = largoPara(innerHeight * .5 - caja.top);
      const antes = actual;
      actual += (objetivo - actual) * (reducir ? 1 : .08);
      vel += ((actual - antes) - vel) * .2;
      const p = linea.getPointAtLength(actual), q = linea.getPointAtLength(Math.max(0, actual - cola));
      if (Math.hypot(q.x - p.x, q.y - p.y) > .5) {
        const a = Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI + 90;
        angulo += (((a - angulo + 540) % 360) - 180) * .25;
      }
      robot.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -12%) rotate(${angulo}deg)`;
      robot.style.transformOrigin = "50% 12%";
      pista.classList.toggle("en-marcha", Math.abs(vel) > .3);
      hitos.forEach((h, i) => h.classList.toggle("vista", actual >= marcas[i] - 30));
    };
    new ResizeObserver(construir).observe(tablero);
    addEventListener("load", construir);
    document.fonts && document.fonts.ready.then(construir);
    construir();
    bucle();
  }
}
