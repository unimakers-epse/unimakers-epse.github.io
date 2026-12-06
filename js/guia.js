/* Guía de fondo: un siguelíneas recorre una pista de cobre que baja por los
   márgenes de la página mientras haces scroll. Solo pasa por los márgenes y por
   los huecos entre secciones, nunca por encima del texto. Solo en pantallas anchas.
   Usa el render del modelo 3D visto desde arriba (img/velocista-arriba.webp). */
{
  const raizSVG = "http://www.w3.org/2000/svg";
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const secciones = [...document.querySelectorAll("main > section")].slice(1); // sin la portada
  if (secciones.length > 1) {
    const raiz = document.body.dataset.raiz || "";
    const svg = document.createElementNS(raizSVG, "svg");
    svg.classList.add("guia");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<path class="guia-fondo"/><path class="guia-cobre"/><path class="guia-hecha"/>
      <g class="guia-robot"><g class="guia-escala"><ellipse class="guia-luz" cx="0" cy="-72" rx="200" ry="30"/><image href="${raiz}img/velocista-arriba.webp" x="-244" y="-130" width="488" height="500"/></g></g>`;
    document.body.appendChild(svg);
    const [fondo, cobre, hecha] = svg.querySelectorAll("path");
    const robot = svg.querySelector(".guia-robot"), escala = svg.querySelector(".guia-escala");
    let largo = 0, muestras = [], activo = false, actual = 0, angulo = 0;

    const construir = () => {
      const W = document.documentElement.clientWidth;
      const ancho = Math.min(1240, W - 2 * Math.max(W * .05, 18));
      const margen = (W - ancho) / 2;
      activo = margen >= 70;
      svg.style.display = activo ? "" : "none";
      if (!activo) return;
      const H = document.documentElement.scrollHeight;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.style.height = H + "px";
      const xi = margen / 2, xd = W - margen / 2;
      let lado = 0, d = "";
      secciones.forEach((s, i) => {
        const r = s.getBoundingClientRect(), top = r.top + scrollY, cs = getComputedStyle(s);
        const pt = parseFloat(cs.paddingTop) || 60;
        const x = lado ? xd : xi;
        if (i === 0) { d = `M ${x} ${top + 10}`; return; }
        const prev = secciones[i - 1], pb = parseFloat(getComputedStyle(prev).paddingBottom) || 60;
        const ya = top - pb * .55, yb = top + pt * .55;
        const otro = lado ? xi : xd;
        d += ` L ${x} ${ya} C ${x} ${(ya + yb) / 2} ${otro} ${(ya + yb) / 2} ${otro} ${yb}`;
        lado = 1 - lado;
      });
      const ult = secciones[secciones.length - 1].getBoundingClientRect();
      d += ` L ${lado ? xd : xi} ${ult.bottom + scrollY - 20}`;
      fondo.setAttribute("d", d); cobre.setAttribute("d", d); hecha.setAttribute("d", d);
      largo = hecha.getTotalLength();
      hecha.style.strokeDasharray = largo;
      muestras = [];
      for (let l = 0; l <= largo; l += 6) { const p = hecha.getPointAtLength(l); muestras.push([l, p.y]); }
      escala.setAttribute("transform", `scale(${Math.min(.16, margen * .62 / 488)})`);
    };
    const largoPara = (y) => { // búsqueda binaria: primera muestra con y >= objetivo
      let a = 0, b = muestras.length - 1;
      if (!muestras.length) return 0;
      while (a < b) { const m = (a + b) >> 1; if (muestras[m][1] < y) a = m + 1; else b = m; }
      return muestras[a][0];
    };
    const bucle = () => {
      requestAnimationFrame(bucle);
      if (!activo || !largo) return;
      const objetivo = largoPara(scrollY + innerHeight * .55);
      actual += (objetivo - actual) * (reducir ? 1 : .09);
      const p = hecha.getPointAtLength(actual), q = hecha.getPointAtLength(Math.min(largo, actual + 4));
      const a = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI + 90;
      if (Math.hypot(q.x - p.x, q.y - p.y) > .5) angulo += (((a - angulo + 540) % 360) - 180) * .2;
      robot.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${angulo})`);
      hecha.style.strokeDashoffset = largo - actual;
      svg.classList.toggle("en-marcha", Math.abs(objetivo - actual) > 2);
    };
    new ResizeObserver(() => construir()).observe(document.body);
    addEventListener("load", construir);
    construir();
    bucle();
  }
}
