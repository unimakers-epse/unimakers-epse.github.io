/* Simuladores de la página «Para los más curiosos».
   Todos son modelos sencillos y honestos: sirven para entender la física, no para diseñar. */
{
  const fmt = (x, d = 0) => x.toLocaleString(tr("es-ES", "en-GB"), { minimumFractionDigits: d, maximumFractionDigits: d });
  const SVG = "http://www.w3.org/2000/svg";
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Enlaza los deslizadores de un laboratorio con su función de cálculo */
  const lab = (nombre, unidades, calcular) => {
    const caja = document.querySelector(`[data-lab="${nombre}"]`);
    if (!caja) return null;
    const ent = {}, sal = {};
    caja.querySelectorAll("[data-i]").forEach((i) => (ent[i.dataset.i] = i));
    caja.querySelectorAll("[data-o]").forEach((o) => (sal[o.dataset.o] = o));
    const r = (k) => caja.querySelector(`[data-r="${k}"]`);
    const v = () => Object.fromEntries(Object.entries(ent).map(([k, i]) => [k, +i.value]));
    const actualizar = () => { const x = v(); for (const k in sal) sal[k].textContent = unidades[k] ? unidades[k](x[k]) : x[k]; calcular(x, r, caja); };
    Object.values(ent).forEach((i) => i.addEventListener("input", actualizar));
    actualizar();
    return { caja, ent, actualizar };
  };
  const linea = (svg, pts, clase) => { const p = document.createElementNS(SVG, "path"); p.setAttribute("d", "M" + pts.map((q) => q.map((n) => n.toFixed(1)).join(" ")).join(" L")); p.setAttribute("class", clase); svg.appendChild(p); return p; };
  const texto = (svg, x, y, t, clase = "g-txt", anchor = "start") => { const e = document.createElementNS(SVG, "text"); e.setAttribute("x", x); e.setAttribute("y", y); e.setAttribute("class", clase); e.setAttribute("text-anchor", anchor); e.textContent = t; svg.appendChild(e); return e; };

  /* 01 · Tsiolkovski */
  lab("tsiolkovski", { isp: (x) => x + " s", m0: (x) => x + " kg", mp: (x) => fmt(x, 1) + " kg" }, (x, r, caja) => {
    const ent = caja.querySelector('[data-i="mp"]'); ent.max = x.m0 - 1;
    const mp = Math.min(x.mp, x.m0 - 1);
    const dv = x.isp * 9.80665 * Math.log(x.m0 / (x.m0 - mp));
    r("dv").textContent = fmt(dv) + " m/s";
    r("nota").textContent = dv < 1000 ? tr("Sin aire ni gravedad. La gravedad y la resistencia se comen buena parte en un cohete real.", "Without air or gravity. In a real rocket, gravity and drag eat a good part of it.")
      : dv < 7800 ? tr(`Son ${fmt(dv / 7800 * 100)} % de los 7,8 km/s de una órbita baja.`, `That is ${fmt(dv / 7800 * 100)} % of the 7.8 km/s of a low orbit.`) : tr("¡Suficiente para una órbita baja, si no hubiera aire ni gravedad!", "Enough for a low orbit, if there were no air or gravity!");
  });

  /* Clases de impulso */
  const clases = document.getElementById("clases");
  if (clases) {
    const letras = "ABCDEFGHIJKLMNO".split("");
    clases.innerHTML = letras.map((l, i) => { const max = 2.5 * 2 ** i; return `<div class="clase${l === "O" ? " limite" : ""}" style="--h:${(i + 1) / letras.length}"><span class="barra"></span><b>${l}</b><small>${max >= 1000 ? fmt(max / 1000, max < 10000 ? 2 : 1) + " k" : fmt(max, max < 10 ? 1 : 0)}</small></div>`; }).join("");
  }

  /* 02 · Grano BATES */
  const bates = lab("bates", { L: (x) => x + " mm", d: (x) => x + " mm", x: (x) => x + " %" }, (x, r, caja) => {
    const D = 98, L0 = x.L, d0 = Math.min(x.d, D - 10), web = Math.min((D - d0) / 2, L0 / 2);
    const area = (w) => { const d = d0 + 2 * w, L = L0 - 2 * w; if (d >= D || L <= 0) return 0; return Math.PI * d * L + 2 * Math.PI / 4 * (D * D - d * d); };
    const pts = []; let amax = 0;
    for (let i = 0; i <= 60; i++) { const w = web * i / 60, a = area(Math.min(w, web - 1e-6)); pts.push([w, a]); amax = Math.max(amax, a); }
    const g = caja.querySelector('[data-g="bates"]'); g.innerHTML = "";
    const X = (w) => 20 + w / web * 290, Y = (a) => 105 - a / (amax * 1.1) * 90;
    linea(g, [[20, 105], [310, 105]], "g-eje");
    linea(g, pts.map(([w, a]) => [X(w), Y(a)]), "g-curva");
    const wa = web * x.x / 100; const c = document.createElementNS(SVG, "circle"); c.setAttribute("cx", X(wa)); c.setAttribute("cy", Y(area(Math.min(wa, web - 1e-6)))); c.setAttribute("r", 5); c.setAttribute("class", "g-punto"); g.appendChild(c);
    texto(g, 20, 118, tr("inicio", "start"), "g-txt"); texto(g, 310, 118, tr("fin", "end"), "g-txt", "end"); texto(g, 24, 14, tr("superficie que arde", "burning surface"), "g-txt");
    const a0 = pts[0][1], a1 = pts[pts.length - 2][1], amid = pts[30][1];
    const rel = (Math.max(a0, a1, amid) - Math.min(a0, a1, amid)) / amax;
    r("tipo").textContent = rel < .17 ? tr("Casi neutra", "Almost neutral") : a1 > a0 ? tr("Progresiva", "Progressive") : tr("Regresiva", "Regressive");
    // dibujo del grano en sección (corte longitudinal)
    const s = caja.querySelector(".bates-dibujo"); const esc = 140 / Math.max(L0, 120), cx = 160, cy = 85, R = D / 2 * 1.4;
    const L = (L0 - 2 * wa) * esc, rin = (d0 / 2 + wa) * 1.4, Lt = L0 * esc;
    s.innerHTML = `<rect x="${cx - Lt / 2 - 8}" y="${cy - R - 8}" width="${Lt + 16}" height="${2 * R + 16}" rx="4" class="b-carcasa"/>
      <rect x="${cx - Lt / 2}" y="${cy - R}" width="${Lt}" height="${2 * R}" class="b-hueco"/>
      ${L > 0 && rin < R ? `<rect x="${cx - L / 2}" y="${cy - R}" width="${L}" height="${R - rin}" class="b-grano"/><rect x="${cx - L / 2}" y="${cy + rin}" width="${L}" height="${R - rin}" class="b-grano"/>
      <rect x="${cx - L / 2}" y="${cy - R}" width="${L}" height="${R - rin}" class="b-llama-borde"/><rect x="${cx - L / 2}" y="${cy + rin}" width="${L}" height="${R - rin}" class="b-llama-borde"/>` : ""}
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" class="g-txt">${tr("canal", "core")}</text>
      <text x="${cx}" y="186" text-anchor="middle" class="g-txt">${tr("corte del grano · arde por dentro y por las caras", "grain cross-section · burns inside and on both ends")}</text>`;
  });

  /* 05 · Vuelo vertical */
  lab("vuelo", { m: (x) => fmt(x, 1) + " kg", mp: (x) => fmt(x, 1) + " kg", F: (x) => fmt(x) + " N", tb: (x) => fmt(x, 1) + " s", D: (x) => x + " mm" }, (x, r, caja) => {
    const mp = Math.min(x.mp, x.m * .6), A = Math.PI * (x.D / 2000) ** 2, Cd = .5, g0 = 9.80665;
    let t = 0, h = 0, v = 0, m = x.m, vmax = 0, tb = x.tb, hb = 0, pts = [[0, 0]], quemado = false;
    const dt = .02, mdot = mp / tb;
    if (x.F <= x.m * g0) { r("apogeo").textContent = tr("No despega", "No lift-off"); r("nota").textContent = tr(`El empuje (${fmt(x.F)} N) no supera el peso (${fmt(x.m * g0)} N).`, `The thrust (${fmt(x.F)} N) doesn't exceed the weight (${fmt(x.m * g0)} N).`); caja.querySelector('[data-g="vuelo"]').innerHTML = ""; return; }
    while (t < 300) {
      const rho = 1.225 * Math.exp(-h / 8500);
      const F = t < tb ? x.F : 0;
      const drag = .5 * rho * v * Math.abs(v) * Cd * A;
      const a = (F - drag) / m - g0;
      v += a * dt; h += v * dt; t += dt; if (t < tb) m -= mdot * dt; else if (!quemado) { quemado = true; hb = h; }
      vmax = Math.max(vmax, v);
      if (Math.round(t / dt) % 5 === 0) pts.push([t, h]);
      if (v < 0 && t > tb) break;
    }
    const imp = x.F * tb, letra = "ABCDEFGHIJKLMNOP"[Math.max(0, Math.ceil(Math.log2(imp / 2.5)))];
    r("apogeo").textContent = fmt(h) + " m";
    r("nota").textContent = tr(`Llega en ${fmt(t, 1)} s. Velocidad máxima ${fmt(vmax)} m/s (Mach ${fmt(vmax / 340, 2)}). Impulso total ${fmt(imp)} N·s, clase ${letra}${imp > 40960 ? ": por encima del límite de EuRoC" : ""}.`, `Reaches it in ${fmt(t, 1)} s. Top speed ${fmt(vmax)} m/s (Mach ${fmt(vmax / 340, 2)}). Total impulse ${fmt(imp)} N·s, class ${letra}${imp > 40960 ? ": above the EuRoC limit" : ""}.`);
    const g = caja.querySelector('[data-g="vuelo"]'); g.innerHTML = "";
    const hmax = Math.max(3300, h * 1.1), X = (tt) => 30 + tt / t * 280, Y = (hh) => 135 - hh / hmax * 120;
    linea(g, [[30, 135], [310, 135]], "g-eje"); linea(g, [[30, 15], [30, 135]], "g-eje");
    [3000, 9000].forEach((obj) => { if (obj < hmax) { linea(g, [[30, Y(obj)], [310, Y(obj)]], "g-obj"); texto(g, 308, Y(obj) - 4, fmt(obj) + " m", "g-txt", "end"); } });
    linea(g, pts.map(([tt, hh]) => [X(tt), Y(hh)]), "g-curva");
    const fin = document.createElementNS(SVG, "circle"); fin.setAttribute("cx", X(tb)); fin.setAttribute("cy", Y(hb)); fin.setAttribute("r", 4); fin.setAttribute("class", "g-punto2"); g.appendChild(fin);
    const ap = document.createElementNS(SVG, "circle"); ap.setAttribute("cx", X(t)); ap.setAttribute("cy", Y(h)); ap.setAttribute("r", 5); ap.setAttribute("class", "g-punto"); g.appendChild(ap);
    texto(g, X(tb) + 6, Y(hb) + 4, tr("fin del motor", "burnout")); texto(g, X(t) - 6, Y(h) - 8, tr("apogeo", "apogee"), "g-txt", "end");
    texto(g, 34, 148, "0 s"); texto(g, 310, 148, fmt(t) + " s", "g-txt", "end");
  });

  /* 06 · Órbitas */
  const orb = lab("orbita", { h: (x) => fmt(x) + " km" }, (x, r, caja) => {
    const mu = 398600.4418, Re = 6371, h = +caja.dataset.h || x.h, rr = Re + h;
    const v = Math.sqrt(mu / rr), T = 2 * Math.PI * Math.sqrt(rr ** 3 / mu);
    r("v").textContent = fmt(v, 2) + " km/s"; r("T").textContent = T < 7200 ? fmt(T / 60, 1) + " min" : fmt(T / 3600, 1) + " h";
    r("n").textContent = fmt(86400 / T, 1); r("ecl").textContent = fmt(Math.asin(Re / rr) / Math.PI * 100) + tr(" % de la vuelta", " % of the lap");
    caja._orb = { rr, T };
  });
  if (orb) {
    orb.caja.querySelectorAll("[data-h]").forEach((b) => b.addEventListener("click", () => {
      const h = +b.dataset.h; if (h <= 2000) { orb.caja.dataset.h = ""; orb.ent.h.value = h; } else { orb.caja.dataset.h = h; }
      orb.actualizar(); if (h > 2000) orb.caja.querySelector('[data-o="h"]').textContent = fmt(h) + " km";
    }));
    orb.ent.h.addEventListener("input", () => { orb.caja.dataset.h = ""; orb.actualizar(); });
    const cv = orb.caja.querySelector(".orbita-lienzo"), c = cv.getContext("2d");
    let ang = 0, ult = performance.now();
    const dibujar = (ahora) => {
      requestAnimationFrame(dibujar);
      const dt = (ahora - ult) / 1000; ult = ahora;
      const { rr, T } = orb.caja._orb, W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
      const esc = Math.min(260 / rr, 250 / 6371 * .62 * (rr > 20000 ? 1 : 1.55));
      const re = 6371 * esc, ro = rr * esc;
      ang += reducir ? 0 : dt * (2 * Math.PI / T) * 600; // 600 veces más rápido
      c.clearRect(0, 0, W, H);
      // sombra de la Tierra (el Sol a la izquierda)
      c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(cx, cy - re, W, 2 * re);
      const gr = c.createRadialGradient(cx - re * .4, cy - re * .4, re * .1, cx, cy, re);
      gr.addColorStop(0, "#3d7bd9"); gr.addColorStop(.7, "#1c3f86"); gr.addColorStop(1, "#0b1a3a");
      c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, re, 0, 7); c.fill();
      c.strokeStyle = "rgba(120,180,255,.35)"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, re + 2, 0, 7); c.stroke();
      c.setLineDash([4, 6]); c.strokeStyle = "rgba(253,114,9,.6)"; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, ro, 0, 7); c.stroke(); c.setLineDash([]);
      const sx = cx + Math.cos(ang) * ro, sy = cy + Math.sin(ang) * ro;
      const sombra = Math.cos(ang) > 0 && Math.abs(Math.sin(ang) * ro) < re;
      c.fillStyle = sombra ? "#6d7486" : "#fd7209"; c.beginPath(); c.arc(sx, sy, 7, 0, 7); c.fill();
      c.fillStyle = "rgba(255,255,255,.55)"; c.font = "600 18px Archivo, sans-serif"; c.fillText(tr("☀ Sol", "☀ Sun"), 16, 30);
      c.fillStyle = "rgba(255,255,255,.4)"; c.font = "500 15px Archivo, sans-serif"; c.fillText(sombra ? tr("en sombra", "in shadow") : tr("al sol", "in sunlight"), sx + 12, sy - 10);
      c.fillText(tr("a escala · 600 veces más rápido", "to scale · 600 times faster"), 16, H - 16);
    };
    requestAnimationFrame(dibujar);
  }

  /* 07 · Balance de enlace */
  lab("enlace", { d: (x) => fmt(x) + " km", f: (x) => fmt(x) + " MHz", pt: (x) => `${x} dBm (${x >= 30 ? fmt(10 ** (x / 10) / 1000, 1) + " W" : fmt(10 ** (x / 10)) + " mW"})`, gr: (x) => fmt(x, 1) + " dBi", s: (x) => x + " dBm" }, (x, r, caja) => {
    const fspl = 20 * Math.log10(x.d) + 20 * Math.log10(x.f) + 32.44;
    const pr = x.pt + 0 + x.gr - fspl - 3, margen = pr - x.s;
    r("margen").textContent = (margen >= 0 ? "+" : "") + fmt(margen, 1) + " dB";
    r("nota").textContent = tr(`Pérdidas en el espacio: ${fmt(fspl, 1)} dB. Llegan ${fmt(pr, 1)} dBm. `, `Free-space loss: ${fmt(fspl, 1)} dB. ${fmt(pr, 1)} dBm arrives. `) + (margen > 10 ? tr("Enlace cómodo.", "Comfortable link.") : margen > 3 ? tr("Enlace justo: se suele pedir al menos 3 dB.", "Tight link: at least 3 dB is usually required.") : margen >= 0 ? tr("Al límite: con cualquier pérdida extra se corta.", "On the edge: any extra loss cuts it.") : tr("No hay enlace.", "No link."));
    const pos = (v) => Math.max(0, Math.min(100, (v + 160) / 100 * 100));
    caja.querySelector(".enlace-relleno").style.width = pos(pr) + "%";
    caja.querySelector(".enlace-relleno").classList.toggle("mal", margen < 3);
    caja.querySelector(".enlace-umbral").style.left = pos(x.s) + "%";
  });

  /* 08 · PID de un velocista */
  let pidSim = null;
  const pid = lab("pid", { kp: (x) => fmt(x, 1), ki: (x) => fmt(x, 2), kd: (x) => fmt(x, 2), v: (x) => fmt(x, 2) + " m/s" }, () => { if (pidSim) pidSim.reiniciar(); });
  if (pid) {
    const cv = pid.caja.querySelector(".pid-lienzo"), c = cv.getContext("2d");
    const lineaX = (y) => .16 * Math.sin(y / .55) + .07 * Math.sin(y / .23 + 1) + (y > 4 ? .12 * Math.sin((y - 4) / .35) : 0); // en metros
    const presets = [[6, 0, 0, 1.2], [6, 0, .06, 1.2], [2, 0, 0, 1.2]];
    pid.caja.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
      const p = presets[+b.dataset.preset]; ["kp", "ki", "kd", "v"].forEach((k, i) => (pid.ent[k].value = p[i])); pid.actualizar();
    }));
    let st, rastro, errores;
    pidSim = {
      reiniciar() { st = { x: lineaX(0), y: 0, th: 0, w: 0, ie: 0, ep: 0, t: 0, fuera: false, emax: 0, esum: 0, n: 0 }; rastro = []; errores = []; },
    };
    pidSim.reiniciar();
    const L = .09, barra = .045; // sensores 9 cm por delante, la regleta ve ±4,5 cm
    const paso = (dt) => {
      const p = { kp: +pid.ent.kp.value, ki: +pid.ent.ki.value, kd: +pid.ent.kd.value, v: +pid.ent.v.value };
      if (st.fuera || st.y > 7.5) return;
      const sx = st.x + Math.sin(st.th) * L, sy = st.y + Math.cos(st.th) * L;
      let e = (sx - lineaX(sy)); // metros
      if (Math.abs(e) > barra) { st.fuera = true; return; }
      e = e / barra; // -1..1 como la regleta
      st.ie = Math.max(-1, Math.min(1, st.ie + e * dt)); // anti-windup
      const de = (e - st.ep) / dt; st.ep = e;
      const u = p.kp * e + p.ki * st.ie + p.kd * de; // diferencia de velocidad relativa
      const wc = -Math.max(-1, Math.min(1, u * .25)) * p.v / .06; // giro pedido (rad/s), ancho de ejes 12 cm
      st.w += (wc - st.w) * dt / .07; // la inercia del robot y los motores tardan en responder
      st.th += st.w * dt; st.x += Math.sin(st.th) * p.v * dt; st.y += Math.cos(st.th) * p.v * dt; st.t += dt;
      st.emax = Math.max(st.emax, Math.abs(e)); st.esum += Math.abs(e); st.n++;
      if (st.n % 4 === 0) { rastro.push([st.x, st.y]); errores.push(e); }
    };
    const r = (k) => pid.caja.querySelector(`[data-r="${k}"]`);
    let ult = performance.now(), visible = false;
    new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(cv);
    const dibujar = (ahora) => {
      requestAnimationFrame(dibujar);
      const dt = Math.min(.05, (ahora - ult) / 1000); ult = ahora;
      if (!visible) return;
      for (let i = 0; i < 20; i++) paso(dt / 20 * (reducir ? 4 : 1));
      if (st.fuera || st.y > 7.5) { if (!st.pausa) st.pausa = ahora; if (ahora - st.pausa > 2200) pidSim.reiniciar(); }
      const W = cv.width, H = cv.height, esc = 380; // px por metro
      const vista = Math.max(0, st.y - .25);
      c.fillStyle = "#ecebe6"; c.fillRect(0, 0, W, H - 120);
      const X = (x) => W / 2 + x * esc, Y = (y) => H - 140 - (y - vista) * esc;
      c.strokeStyle = "#121316"; c.lineWidth = .019 * esc; c.lineCap = "round"; c.beginPath();
      for (let y = vista - .1; y < vista + 1; y += .005) { const px = X(lineaX(y)), py = Y(y); y === vista - .1 ? c.moveTo(px, py) : c.lineTo(px, py); }
      c.stroke();
      c.strokeStyle = "rgba(253,114,9,.85)"; c.lineWidth = 2.5; c.beginPath();
      rastro.forEach(([x, y], i) => { if (y < vista - .1) return; i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)); }); c.stroke();
      // robot visto desde arriba
      c.save(); c.translate(X(st.x), Y(st.y)); c.rotate(st.th);
      c.fillStyle = "#16181c"; c.fillRect(-.04 * esc, -.03 * esc, .08 * esc, .1 * esc);
      c.fillRect(-barra * esc - 4, -L * esc - 6, (2 * barra) * esc + 8, 12);
      for (let i = 0; i < 8; i++) { c.fillStyle = st.fuera ? "#555" : "#ff4a3a"; c.fillRect(-barra * esc + i * (2 * barra * esc) / 7 - 2, -L * esc - 2, 4, 4); }
      c.fillStyle = "#2a2c31"; c.fillRect(-.065 * esc, -.01 * esc, .02 * esc, .045 * esc); c.fillRect(.045 * esc, -.01 * esc, .02 * esc, .045 * esc);
      c.fillStyle = "#fd7209"; c.fillRect(-.02 * esc, .01 * esc, .04 * esc, .05 * esc);
      c.restore();
      // gráfica del error
      c.fillStyle = "#0d0f14"; c.fillRect(0, H - 120, W, 120);
      c.strokeStyle = "#2e3444"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, H - 60); c.lineTo(W, H - 60); c.stroke();
      c.strokeStyle = "#fd7209"; c.lineWidth = 2; c.beginPath();
      const ult200 = errores.slice(-300); ult200.forEach((e, i) => { const px = i / 300 * W, py = H - 60 - e * 50; i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke();
      c.fillStyle = "#6d7486"; c.font = "600 14px Archivo, sans-serif"; c.fillText(tr("error de la línea en la regleta", "line error on the sensor strip"), 12, H - 100);
      if (st.fuera) { c.fillStyle = "rgba(7,8,11,.75)"; c.fillRect(0, H / 2 - 110, W, 70); c.fillStyle = "#fff"; c.font = "800 28px Archivo, sans-serif"; c.textAlign = "center"; c.fillText(tr("¡Se ha salido de la línea!", "It left the line!"), W / 2, H / 2 - 66); c.textAlign = "start"; }
      const med = st.n ? st.esum / st.n : 0;
      r("estado").textContent = st.fuera ? tr("Se sale", "Leaves the line") : st.y > 7.5 ? tr("Vuelta completa", "Full lap") : med < .09 ? tr("Sigue fino", "Tracks smoothly") : med < .16 ? tr("Sigue, algo nervioso", "Tracks, a bit jittery") : tr("Oscila mucho", "Oscillates a lot");
      r("nota").textContent = tr(`Error medio ${fmt(med * 100)} % del ancho de la regleta. Recorrido ${fmt(st.y, 1)} m.`, `Average error ${fmt(med * 100)} % of the strip width. Distance ${fmt(st.y, 1)} m.`);
    };
    requestAnimationFrame(dibujar);
  }

  /* 04 · partículas de la tobera */
  const tob = document.querySelector(".esquema-tobera .particulas");
  if (tob && !reducir) {
    const perfil = (x) => x < 260 ? 80 : x < 420 ? 80 - (x - 260) / 160 * 62 : 18 + (x - 420) / 440 * 86; // semialto del canal
    const vel = (x) => x < 260 ? 1.2 : x < 420 ? 1.2 + (x - 260) / 160 * 4 : 5.2 + (x - 420) / 440 * 6;
    const ps = Array.from({ length: 70 }, () => ({ x: 40 + Math.random() * 820, f: Math.random() * 2 - 1 }));
    const els = ps.map(() => { const c = document.createElementNS(SVG, "circle"); c.setAttribute("r", 2.2); tob.appendChild(c); return c; });
    let vis = false; new IntersectionObserver(([e]) => (vis = e.isIntersecting)).observe(tob.ownerSVGElement);
    const mover = () => {
      requestAnimationFrame(mover); if (!vis) return;
      ps.forEach((p, i) => { p.x += vel(p.x); if (p.x > 860) { p.x = 40; p.f = Math.random() * 2 - 1; }
        els[i].setAttribute("cx", p.x); els[i].setAttribute("cy", 110 + p.f * perfil(p.x) * .85);
        els[i].setAttribute("fill", p.x < 420 ? "#ffb347" : "#9fd3ff"); });
    };
    mover();
  }
}
