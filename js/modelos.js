/* =====================================================================
   Modelos 3D de la web (three.js r128, sin archivos externos).
   Son ILUSTRACIONES: no representan el diseño final del club.
   UM3D.cubesat({u}), UM3D.cohete({motor}), UM3D.robot(), UM3D.globo(),
   UM3D.protoboard() devuelven un THREE.Group con .partes (para despiece)
   UM3D.visor(canvas, opciones) monta un visor interactivo.
   ===================================================================== */
(function () {
  const T = THREE;
  const NAR = 0xfd7209;
  const C = (h) => new T.Color(h).convertSRGBToLinear();

  /* ---------- Texturas generadas con canvas ---------- */
  const lienzo = (w, h, dibujar, marcas) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    dibujar(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.userData = t.userData || {};
    if (marcas) Object.assign(t.userData, marcas); // { pcb: true } o { carbono: true }: ver acabado()
    return t;
  };
  const cache = {};
  const tex = (k, f) => {
    if (cache[k]) return cache[k];
    const t = (cache[k] = f());
    // las texturas de placas de circuito se marcan para sacar de ellas relieve y metal (ver acabado)
    if (/^(pcb|placa|esp$|conector)/.test(k)) (t.userData || (t.userData = {})).pcb = true;
    return t;
  };

  /* ---------- Realismo ----------
     Nada en la realidad tiene aristas perfectamente vivas ni superficies perfectamente
     lisas: las aristas redondeadas recogen los brillos y los mapas de detalle (rayado
     del aluminio, rugosidad del plástico, pistas y pads de las placas) hacen que los
     reflejos se rompan como en una foto. Todo se genera aquí, sin imágenes externas. */
  const _p = new T.Vector3(), _n = new T.Vector3();
  // Ejes de cada cara de BoxGeometry (mismo orden que three.js) para rehacer las UV
  const CARAS = [["z", "y", -1, -1, "d", "h"], ["z", "y", 1, -1, "d", "h"], ["x", "z", 1, 1, "w", "d"], ["x", "z", 1, -1, "w", "d"], ["x", "y", 1, -1, "w", "h"], ["x", "y", -1, -1, "w", "h"]];
  function cajaGeo(w = 1, h = 1, d = 1) {
    const m = Math.min(w, h, d), r = Math.min(m * .16, .028);
    if (r < .0012) return new T.BoxGeometry(w, h, d);
    const s = (m > .1 ? 2 : 1) * 2 + 1;
    const geo = new T.BoxGeometry(1, 1, 1, s, s, s), plano = geo.toNonIndexed();
    geo.setIndex(null);
    geo.setAttribute("position", plano.attributes.position); geo.setAttribute("normal", plano.attributes.normal); geo.setAttribute("uv", plano.attributes.uv);
    const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, uv = geo.attributes.uv.array;
    const caja = { x: w / 2 - r, y: h / 2 - r, z: d / 2 - r }, tam = { w, h, d }, medio = .5 / s, porCara = pos.length / 3 / 6;
    for (let i = 0, j = 0, v = 0; i < pos.length; i += 3, j += 2, v++) {
      _p.fromArray(pos, i);
      _n.copy(_p); _n.x -= Math.sign(_n.x) * medio; _n.y -= Math.sign(_n.y) * medio; _n.z -= Math.sign(_n.z) * medio; _n.normalize();
      pos[i] = caja.x * Math.sign(_p.x) + _n.x * r; pos[i + 1] = caja.y * Math.sign(_p.y) + _n.y * r; pos[i + 2] = caja.z * Math.sign(_p.z) + _n.z * r;
      nor[i] = _n.x; nor[i + 1] = _n.y; nor[i + 2] = _n.z;
      const [eu, ev, du, dv, tu, tv] = CARAS[Math.min(5, Math.floor(v / porCara))];
      const q = { x: pos[i], y: pos[i + 1], z: pos[i + 2] };
      uv[j] = (q[eu] * du + tam[tu] / 2) / tam[tu]; uv[j + 1] = 1 - (q[ev] * dv + tam[tv] / 2) / tam[tv];
    }
    return geo;
  }
  // Cilindro con los cantos redondeados (los abiertos o parciales se quedan como estaban)
  function cilGeo(rt = 1, rb = 1, h = 1, seg = 16, hs = 1, abierto = false, t0 = 0, tl = Math.PI * 2) {
    const f = Math.min(Math.min(rt, rb) * .14, h * .2, .022);
    if (abierto || tl < Math.PI * 2 - 1e-6 || f < .0015 || rt <= 0 || rb <= 0) return new T.CylinderGeometry(rt, rb, h, seg, hs, abierto, t0, tl);
    const P = [new T.Vector2(0, -h / 2)];
    const arco = (cx, cy, a0, a1) => { for (let k = 0; k <= 3; k++) { const a = a0 + (a1 - a0) * k / 3; P.push(new T.Vector2(cx + Math.cos(a) * f, cy + Math.sin(a) * f)); } };
    arco(rb - f, -h / 2 + f, -Math.PI / 2, 0);
    arco(rt - f, h / 2 - f, 0, Math.PI / 2);
    P.push(new T.Vector2(0, h / 2));
    return new T.LatheGeometry(P, seg);
  }

  /* Mapas de detalle generados con canvas */
  const lienzoLineal = (w, h, dibujar, repetir = true) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    dibujar(c.getContext("2d"), w, h, c);
    const t = new T.CanvasTexture(c); t.anisotropy = 8; t.userData = t.userData || {};
    if (repetir) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };
  // Mapa de normales a partir de una imagen de alturas (gris) con Sobel
  const normalDesde = (lienzoAlto, fuerza = 2, repetir = true) => lienzoLineal(lienzoAlto.width, lienzoAlto.height, (g, w, h) => {
    const a = lienzoAlto.getContext("2d").getImageData(0, 0, w, h).data, o = g.createImageData(w, h), d = o.data;
    const H = (x, y) => a[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
      const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
      let nx = -dx * fuerza, ny = dy * fuerza, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const k = (y * w + x) * 4; d[k] = (nx * .5 + .5) * 255; d[k + 1] = (ny * .5 + .5) * 255; d[k + 2] = (nz * .5 + .5) * 255; d[k + 3] = 255;
    }
    g.putImageData(o, 0, 0);
  }, repetir);
  const alturas = (w, h, dibujar) => { const c = document.createElement("canvas"); c.width = w; c.height = h; dibujar(c.getContext("2d"), w, h); return c; };
  let _semilla = 12345; const azar = () => ((_semilla = (_semilla * 16807) % 2147483647) / 2147483647);
  const DETALLE = {
    // aluminio mecanizado: rayas finas en una dirección
    cepillado: () => tex("d-cepillado", () => normalDesde(alturas(512, 512, (g, w, h) => {
      g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) { const y = azar() * h, l = 20 + azar() * 200, x = azar() * w, v = 108 + azar() * 44; g.fillStyle = `rgb(${v},${v},${v})`; g.globalAlpha = .35 + azar() * .5; g.fillRect(x, y, l, 1); if (x + l > w) g.fillRect(x - w, y, l, 1); }
      g.globalAlpha = 1;
    }), 1.4)),
    // plástico inyectado: piel de naranja muy suave
    fino: () => tex("d-fino", () => normalDesde(alturas(256, 256, (g, w, h) => {
      g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2400; i++) { const v = 90 + azar() * 80; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.arc(azar() * w, azar() * h, .8 + azar() * 2.2, 0, 7); g.fill(); }
    }), 1.1)),
    // goma: grano más marcado
    goma: () => tex("d-goma", () => normalDesde(alturas(256, 256, (g, w, h) => {
      g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) { const v = 60 + azar() * 140; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(azar() * w, azar() * h, 1 + azar() * 2, 1 + azar() * 2); }
    }), 2.2)),
    // variación de rugosidad: huellas, marcas y zonas más pulidas (canal G = rugosidad)
    manchas: () => tex("d-manchas", () => lienzoLineal(512, 512, (g, w, h) => {
      g.fillStyle = "rgb(0,225,0)"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { const x = azar() * w, y = azar() * h, r = 20 + azar() * 90, v = 175 + azar() * 80; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,${v | 0},0,.55)`); gr.addColorStop(1, `rgba(0,${v | 0},0,0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      for (let i = 0; i < 160; i++) { const v = 150 + azar() * 105; g.strokeStyle = `rgba(0,${v | 0},0,.35)`; g.lineWidth = .6 + azar(); g.beginPath(); const x = azar() * w, y = azar() * h; g.moveTo(x, y); g.lineTo(x + (azar() - .5) * 120, y + (azar() - .5) * 40); g.stroke(); }
    })),
  };

  /* Placas de circuito: de su dibujo se sacan el relieve (pistas y pads) y qué es metal (pads dorados) */
  const mapasPlaca = (t) => {
    if (t.userData.mapas) return t.userData.mapas;
    const src = t.image, w = src.width, h = src.height;
    const px = src.getContext("2d").getImageData(0, 0, w, h).data;
    const alto = alturas(w, h, () => {}), ga = alto.getContext("2d"), ia = ga.createImageData(w, h);
    const orm = lienzoLineal(w, h, (g) => {
      const io = g.createImageData(w, h);
      for (let i = 0; i < w * h; i++) {
        const r = px[i * 4], gg = px[i * 4 + 1], b = px[i * 4 + 2];
        const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), lum = (r * .3 + gg * .59 + b * .11) / 255;
        const oro = r > 140 && gg > 100 && b < 120 && r - b > 55;
        const plata = mn > 150 && mx - mn < 26 && lum > .72 && lum < .9;
        const seri = mn > 200; // serigrafía blanca
        let rug = .34, met = 0, alt = .25 + lum * .35;
        if (oro) { rug = .24; met = 1; alt = .78; }
        else if (plata) { rug = .3; met = .9; alt = .7; }
        else if (seri) { rug = .62; alt = .5; }
        else if (lum < .1) { rug = .5; alt = .62; } // encapsulados (sobresalen)
        io.data[i * 4] = 255; io.data[i * 4 + 1] = rug * 255; io.data[i * 4 + 2] = met * 255; io.data[i * 4 + 3] = 255;
        ia.data[i * 4] = ia.data[i * 4 + 1] = ia.data[i * 4 + 2] = alt * 255; ia.data[i * 4 + 3] = 255;
      }
      g.putImageData(io, 0, 0);
    }, false);
    ga.putImageData(ia, 0, 0);
    const nor = normalDesde(alto, 1.6, false);
    [orm, nor].forEach((m) => { m.wrapS = t.wrapS; m.wrapT = t.wrapT; m.repeat.copy(t.repeat); });
    return (t.userData.mapas = { orm, nor });
  };
  // Fibra de carbono: el relieve del tejido sale de la propia imagen
  const normalTejido = (t) => t.userData.normal || (t.userData.normal = normalDesde(t.image, 1.2, false));

  const texContacto = () => tex("contacto", () => lienzoLineal(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.35, "rgba(255,255,255,.55)"); gr.addColorStop(.7, "rgba(255,255,255,.12)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, false));
  const esGoma = (m) => { m.userData.goma = true; return m; };
  /* Repasa los materiales de un modelo y les da acabado realista */
  function acabado(obj) {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (!m || !m.isMeshStandardMaterial || m.userData.acabado) return;
        m.userData.acabado = true;
        if (m.transparent && m.opacity < .95) return;
        const mapa = m.map && m.map.userData;
        if (mapa && mapa.pcb) {
          const { orm, nor } = mapasPlaca(m.map);
          m.roughnessMap = orm; m.metalnessMap = orm; m.roughness = 1; m.metalness = 1; m.normalMap = nor; m.normalScale.set(.9, .9);
        } else if (mapa && mapa.carbono) {
          m.normalMap = normalTejido(m.map); m.normalScale.set(.6, .6);
          if (m.isMeshPhysicalMaterial) { m.clearcoat = Math.max(m.clearcoat, .9); m.clearcoatRoughness = .08; }
        } else if (!m.normalMap) {
          if (m.metalness >= .6) { m.normalMap = DETALLE.cepillado(); m.normalScale.set(.12, .12); m.roughnessMap = DETALLE.manchas(); m.roughness = Math.min(1, m.roughness * 1.12 + .02); }
          else if (m.userData.goma) { m.normalMap = DETALLE.goma(); m.normalScale.set(.16, .16); m.roughnessMap = DETALLE.manchas(); }
          else if (!m.map) { m.normalMap = DETALLE.fino(); m.normalScale.set(.1, .1); m.roughnessMap = DETALLE.manchas(); m.roughness = Math.min(1, m.roughness + .04); }
        }
        m.envMapIntensity = m.metalness > .5 ? 1.05 : .9;
        m.needsUpdate = true;
      });
    });
    return obj;
  }

  const texPanel = (filas) => tex("panel" + filas, () => lienzo(256, 256 * filas / 2, (g, w, h) => {
    g.fillStyle = "#15171c"; g.fillRect(0, 0, w, h);
    const m = 14, gap = 8, cw = (w - 2 * m - gap) / 2, ch = (h - 2 * m - gap * (filas - 1)) / filas;
    for (let r = 0; r < filas; r++) for (let c = 0; c < 2; c++) {
      const x = m + c * (cw + gap), y = m + r * (ch + gap);
      const gr = g.createLinearGradient(x, y, x + cw, y + ch);
      gr.addColorStop(0, "#22336e"); gr.addColorStop(.45, "#1a2858"); gr.addColorStop(.55, "#2a3f86"); gr.addColorStop(1, "#151f47");
      g.fillStyle = gr; g.fillRect(x, y, cw, ch);
      g.strokeStyle = "rgba(200,210,235,.28)"; g.lineWidth = 1;
      for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(x + k * cw / 8, y); g.lineTo(x + k * cw / 8, y + ch); g.stroke(); }
      g.strokeStyle = "rgba(225,230,245,.75)"; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x, y + ch * .33); g.lineTo(x + cw, y + ch * .33); g.moveTo(x, y + ch * .66); g.lineTo(x + cw, y + ch * .66); g.stroke();
      g.fillStyle = "#b8bcc6"; g.fillRect(x + cw - 9, y + 3, 6, 6); g.fillRect(x + 3, y + ch - 9, 6, 6);
    }
    g.fillStyle = "#c9a04a"; for (let k = 0; k < 6; k++) g.fillRect(w / 2 - 2, m + k * (h - 2 * m) / 6, 4, 6);
  }));
  /* Placa de circuito realista: plano de masa, pistas a 0/45/90°, vías, chips QFP y
     SOIC con sus patillas, pasivos 0603, serigrafía blanca y taladros de montaje. */
  function pintarPCB(g, w, h, { fondo = "#0f3b26", pista = "rgba(60,150,95,.6)", semilla = 1, esquinas = false, logo = true, chips = 3, pasivos = 14, oro = "#c9a04a" } = {}) {
    let s = (semilla * 9301 + 49297) % 233280; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const k = w / 512;
    g.fillStyle = fondo; g.fillRect(0, 0, w, h);
    // plano de masa: cobre bajo la máscara, se ve algo más claro
    g.save(); g.globalAlpha = .22; g.fillStyle = pista;
    for (let i = 0; i < 2; i++) { const x = r() * w * .5, y = r() * h * .5; g.fillRect(x, y, w * (.3 + r() * .35), h * (.25 + r() * .35)); }
    g.restore();
    const comps = [], margen = 26 * k;
    const libre = (x, y, cw, ch) => x > margen && y > margen && x + cw < w - margen && y + ch < h - margen && comps.every((c) => x + cw < c.x - 14 * k || x > c.x + c.w + 14 * k || y + ch < c.y - 14 * k || y > c.y + c.h + 14 * k);
    for (let i = 0, n = 0; n < chips && i < 80; i++) {
      const qfp = r() > .45, cw = (qfp ? 46 + r() * 40 : 34 + r() * 30) * k, ch = qfp ? cw : (17 + r() * 10) * k, rot = !qfp && r() > .5;
      const W2 = rot ? ch : cw, H2 = rot ? cw : ch, x = r() * w, y = r() * h;
      if (!libre(x, y, W2, H2)) continue; comps.push({ x, y, w: W2, h: H2, tipo: qfp ? "qfp" : "soic", rot }); n++;
    }
    for (let i = 0, n = 0; n < pasivos && i < 200; i++) {
      const v = r() > .5, cw = (v ? 7 : 14) * k, ch = (v ? 14 : 7) * k, x = r() * w, y = r() * h;
      if (!libre(x, y, cw, ch)) continue; comps.push({ x, y, w: cw, h: ch, tipo: "pas", v, res: r() > .5 }); n++;
    }
    // pistas: salen de los componentes, giran a 45° y acaban en una vía
    g.strokeStyle = pista; g.lineCap = "round"; g.lineJoin = "round";
    const vias = [];
    comps.forEach((c) => {
      const n = c.tipo === "pas" ? 2 : 3 + Math.floor(r() * 5);
      for (let i = 0; i < n; i++) {
        const lado = Math.floor(r() * 4), t = .15 + r() * .7;
        let x = lado === 0 ? c.x + c.w * t : lado === 1 ? c.x + c.w : lado === 2 ? c.x + c.w * t : c.x;
        let y = lado === 0 ? c.y : lado === 1 ? c.y + c.h * t : lado === 2 ? c.y + c.h : c.y + c.h * t;
        const dx = lado === 1 ? 1 : lado === 3 ? -1 : 0, dy = lado === 0 ? -1 : lado === 2 ? 1 : 0;
        g.lineWidth = (r() > .85 ? 4.5 : 2.2) * k;
        g.beginPath(); g.moveTo(x, y);
        const l1 = (8 + r() * 30) * k; x += dx * l1; y += dy * l1; g.lineTo(x, y);
        const d = (r() > .5 ? 1 : -1), l2 = (6 + r() * 26) * k; x += (dx || d) * l2; y += (dy || d) * l2; g.lineTo(x, y);
        const l3 = (10 + r() * 70) * k; if (dx) y += d * l3; else x += d * l3; g.lineTo(x, y);
        g.stroke(); vias.push([x, y, r() > .6]);
      }
    });
    // pistas largas de un lado a otro (buses)
    for (let b = 0; b < 3; b++) {
      const y0 = margen + r() * (h - 2 * margen), n = 2 + Math.floor(r() * 4), dir = r() > .5;
      for (let i = 0; i < n; i++) {
        g.lineWidth = 2 * k; g.beginPath();
        const o = i * 7 * k;
        if (dir) { g.moveTo(margen, y0 + o); g.lineTo(w * .45, y0 + o); g.lineTo(w * .45 + 30 * k, y0 + o + 30 * k); g.lineTo(w - margen, y0 + o + 30 * k); }
        else { g.moveTo(y0 + o, margen); g.lineTo(y0 + o, h * .5); g.lineTo(y0 + o + 30 * k, h * .5 + 30 * k); g.lineTo(y0 + o + 30 * k, h - margen); }
        g.stroke();
      }
    }
    // vías: tapadas por la máscara (bulto) o abiertas (anillo dorado)
    vias.forEach(([x, y, abierta]) => {
      if (abierta) { g.fillStyle = oro; g.beginPath(); g.arc(x, y, 3.6 * k, 0, 7); g.fill(); g.fillStyle = "#0b0c0d"; g.beginPath(); g.arc(x, y, 1.5 * k, 0, 7); g.fill(); }
      else { g.fillStyle = pista; g.beginPath(); g.arc(x, y, 3.4 * k, 0, 7); g.fill(); }
    });
    // componentes
    const seri = "#ecebe6";
    comps.forEach((c, i) => {
      if (c.tipo === "pas") {
        g.fillStyle = oro; if (c.v) { g.fillRect(c.x, c.y - 2 * k, c.w, 4 * k); g.fillRect(c.x, c.y + c.h - 2 * k, c.w, 4 * k); } else { g.fillRect(c.x - 2 * k, c.y, 4 * k, c.h); g.fillRect(c.x + c.w - 2 * k, c.y, 4 * k, c.h); }
        g.fillStyle = c.res ? "#17181a" : "#b49a72"; g.fillRect(c.x + (c.v ? 0 : 3 * k), c.y + (c.v ? 3 * k : 0), c.w - (c.v ? 0 : 6 * k), c.h - (c.v ? 6 * k : 0));
        g.fillStyle = "#c5c9cf"; if (c.v) { g.fillRect(c.x, c.y, c.w, 3 * k); g.fillRect(c.x, c.y + c.h - 3 * k, c.w, 3 * k); } else { g.fillRect(c.x, c.y, 3 * k, c.h); g.fillRect(c.x + c.w - 3 * k, c.y, 3 * k, c.h); }
        g.fillStyle = seri; g.font = `600 ${7 * k}px Arial`; g.fillText((c.res ? "R" : "C") + (i + 1), c.x + c.w + 2 * k, c.y + 6 * k);
        return;
      }
      const paso = 5 * k, pl = 5 * k, pw = 2.2 * k;
      g.fillStyle = "#c5c9cf";
      const lados = c.tipo === "qfp" ? [0, 1, 2, 3] : c.rot ? [1, 3] : [0, 2];
      lados.forEach((ld) => {
        const largo = ld % 2 ? c.h : c.w;
        for (let p = paso; p < largo - paso / 2; p += paso) {
          if (ld === 0) g.fillRect(c.x + p - pw / 2, c.y - pl, pw, pl);
          if (ld === 2) g.fillRect(c.x + p - pw / 2, c.y + c.h, pw, pl);
          if (ld === 1) g.fillRect(c.x + c.w, c.y + p - pw / 2, pl, pw);
          if (ld === 3) g.fillRect(c.x - pl, c.y + p - pw / 2, pl, pw);
        }
      });
      const gr = g.createLinearGradient(c.x, c.y, c.x + c.w, c.y + c.h); gr.addColorStop(0, "#1d1f23"); gr.addColorStop(1, "#121316");
      g.fillStyle = gr; g.fillRect(c.x, c.y, c.w, c.h);
      g.fillStyle = "#2a2c31"; g.beginPath(); g.arc(c.x + 5 * k, c.y + 5 * k, 2 * k, 0, 7); g.fill();
      g.fillStyle = "#6b6f78"; g.font = `600 ${Math.max(6, 7 * k)}px Arial`; g.textAlign = "center";
      if (c.w > 30 * k) g.fillText(["ESP32", "STM32", "ATMEGA", "LM358", "TB6612", "MPU6050", "SX1276"][i % 7], c.x + c.w / 2, c.y + c.h / 2 + 3 * k);
      g.textAlign = "left";
      g.strokeStyle = seri; g.lineWidth = 1.2 * k; g.strokeRect(c.x - pl - 3 * k, c.y - pl - 3 * k, c.w + 2 * pl + 6 * k, c.h + 2 * pl + 6 * k);
      g.fillStyle = seri; g.font = `600 ${8 * k}px Arial`; g.fillText("U" + (i + 1), c.x - pl - 3 * k, c.y - pl - 6 * k);
    });
    // fiduciales
    g.fillStyle = oro; [[w - 40 * k, 40 * k], [40 * k, h - 60 * k]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 3 * k, 0, 7); g.fill(); });
    if (logo) { g.fillStyle = seri; g.font = `800 ${15 * k}px Arial`; g.fillText("UNI-MAKERS", 34 * k, h - 22 * k); g.font = `600 ${9 * k}px Arial`; g.fillText("EPSE · UMH  rev B", 34 * k, h - 10 * k); }
    if (esquinas) [[22, 22], [w / k - 22, 22], [22, h / k - 22], [w / k - 22, h / k - 22]].forEach(([x, y]) => {
      g.fillStyle = oro; g.beginPath(); g.arc(x * k, y * k, 12 * k, 0, 7); g.fill(); g.fillStyle = "#050505"; g.beginPath(); g.arc(x * k, y * k, 6.5 * k, 0, 7); g.fill();
    });
  }
  const texPCB = () => tex("pcb", () => lienzo(512, 512, (g, w, h) => pintarPCB(g, w, h, { fondo: "#14532d", pista: "rgba(70,165,105,.6)", semilla: 3, chips: 2 })));
  const texMLI = () => tex("mli", () => lienzo(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#b8862b"); gr.addColorStop(.3, "#f1cc6b"); gr.addColorStop(.5, "#a8741f"); gr.addColorStop(.75, "#e8c05e"); gr.addColorStop(1, "#8f6118");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalAlpha = .25; g.strokeStyle = "#5a3a08";
    for (let i = 0; i < 30; i++) { g.beginPath(); g.moveTo(Math.random() * w, 0); g.bezierCurveTo(Math.random() * w, h * .3, Math.random() * w, h * .7, Math.random() * w, h); g.stroke(); }
  }));
  const texCuerpoCohete = (largo) => tex("cohete" + largo, () => lienzo(512, 1024, (g, w, h) => {
    g.fillStyle = "#eceef1"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#0f1115"; g.fillRect(0, h * .78, w, h * .22);
    g.fillStyle = "#fd7209"; g.fillRect(0, h * .74, w, h * .035); g.fillRect(0, h * .1, w, h * .02);
    g.save(); g.translate(w * .25, h * .45); g.rotate(-Math.PI / 2); g.fillStyle = "#0f1115"; g.font = "900 64px Archivo, Arial Black, sans-serif"; g.textAlign = "center"; g.fillText("UNI-MAKERS", 0, 22); g.restore();
    g.fillStyle = "#fd7209"; g.font = "800 30px Archivo, Arial, sans-serif"; g.save(); g.translate(w * .25 + 46, h * .45); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText("EPSE · UMH", 0, 10); g.restore();
    g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 2; [0.32, 0.58].forEach((k) => { g.beginPath(); g.moveTo(0, h * k); g.lineTo(w, h * k); g.stroke(); });
    g.fillStyle = "#0f1115"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w * (i + .5) / 4, h * .58 - 10, 4, 0, 7); g.fill(); }
  }));

  /* ---------- Materiales ---------- */
  const M = {
    alu: () => new T.MeshStandardMaterial({ color: C(0xd6d9de), metalness: 1, roughness: .26 }),
    aluOsc: () => new T.MeshStandardMaterial({ color: C(0x8b9099), metalness: 1, roughness: .38 }),
    negro: () => new T.MeshStandardMaterial({ color: C(0x16181d), metalness: .1, roughness: .7 }),
    naranja: () => new T.MeshStandardMaterial({ color: C(NAR), metalness: .2, roughness: .4 }),
    blanco: () => new T.MeshStandardMaterial({ color: C(0xeef0f3), metalness: .05, roughness: .35 }),
    goma: () => esGoma(new T.MeshStandardMaterial({ color: C(0x1a1a1a), metalness: 0, roughness: .92 })),
    acero: () => new T.MeshStandardMaterial({ color: C(0xbfc4cc), metalness: 1, roughness: .18 }),
    pcb: () => new T.MeshStandardMaterial({ map: texPCB(), metalness: .2, roughness: .5 }),
    oro: () => new T.MeshStandardMaterial({ map: texMLI(), metalness: 1, roughness: .32 }),
  };
  const malla = (geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; };
  /* parte con dirección de despiece y etiqueta */
  /* nombre que se ve en la etiqueta: en las páginas en inglés, js/modelos-en.js trae la traducción */
  const nom = (n) => (typeof UM3D_EN !== "undefined" && UM3D_EN[n]) || n;
  const parte = (grupo, obj, nombre, dir) => { obj.userData = { nombre, dir: dir || new T.Vector3(), base: obj.position.clone() }; grupo.add(obj); grupo.partes.push(obj); return obj; };

  /* ================= CUBESAT =================
     Proporciones de un CubeSat real: 100 x 100 mm por unidad y 113,5 mm de alto,
     raíles de 8,5 mm en las esquinas, paneles con dos células solares de esquinas
     recortadas por cara y unidad, antenas de cinta en la cara superior, cámara y
     muelles de separación. 1 unidad de escena = 100 mm. */
  /* Célula solar de triple unión (GaAs), como las de los CubeSat: azul violáceo,
     dedos de contacto muy finos, una barra colectora en el borde largo con sus
     lengüetas de conexión y el cristal protector encima (el barniz del material). */
  const texCelula = () => tex("celula", () => lienzo(512, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w * .4, h);
    gr.addColorStop(0, "#161c47"); gr.addColorStop(.35, "#1d2559"); gr.addColorStop(.6, "#232a63"); gr.addColorStop(1, "#141a3f");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${azar() < .5 ? "120,90,200" : "20,30,80"},${.03 + azar() * .05})`; g.beginPath(); g.arc(azar() * w, azar() * h, 6 + azar() * 30, 0, 7); g.fill(); }
    g.fillStyle = "rgba(205,210,228,.55)"; for (let y = 10; y < h; y += 9) g.fillRect(30, y, w - 30, 1.4);
    g.fillStyle = "#cfd3dd"; g.fillRect(0, 0, 30, h);
    g.fillStyle = "#e6e8ee"; for (let k = 0; k < 3; k++) g.fillRect(0, h * (.18 + k * .32), 44, 46);
  }));
  const normalCelula = () => tex("celula-n", () => normalDesde(alturas(512, 1024, (g, w, h) => {
    g.fillStyle = "#606060"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#9a9a9a"; for (let y = 10; y < h; y += 9) g.fillRect(30, y, w - 30, 1.6);
    g.fillStyle = "#c8c8c8"; g.fillRect(0, 0, 30, h); for (let k = 0; k < 3; k++) g.fillRect(0, h * (.18 + k * .32), 44, 46);
  }), 2.4, false));
  const texPlaca = (semilla) => tex("placa" + semilla, () => lienzo(1024, 1024, (g, w, h) => pintarPCB(g, w, h, { fondo: "#0f3b26", pista: "rgba(70,160,100,.55)", semilla, esquinas: true, chips: 4, pasivos: 22 })));
  const texConector = () => tex("conector", () => lienzo(256, 32, (g, w, h) => {
    g.fillStyle = "#111"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#d4af37"; for (let x = 4; x < w; x += 8) { g.fillRect(x, 6, 3, 3); g.fillRect(x, h - 9, 3, 3); }
  }));
  function cubesat({ u = 1 } = {}) {
    const g = new T.Group(); g.partes = [];
    const alto = 1.135 * u, R = .5, rail = .085;
    const matRail = new T.MeshStandardMaterial({ color: C(0x8e949c), metalness: .9, roughness: .42 });
    const matMarco = new T.MeshStandardMaterial({ color: C(0xb9bec6), metalness: .95, roughness: .3 });
    const matNegroPCB = new T.MeshStandardMaterial({ color: C(0x111317), metalness: .15, roughness: .55 });
    const matCelula = new T.MeshPhysicalMaterial({ map: texCelula(), normalMap: normalCelula(), normalScale: new T.Vector2(.6, .6), metalness: .45, roughness: .28, clearcoat: 1, clearcoatRoughness: .03, reflectivity: .5 });
    const matOro = new T.MeshStandardMaterial({ color: C(0xd4af37), metalness: 1, roughness: .28 });
    const matTornillo = new T.MeshStandardMaterial({ color: C(0x2a2d32), metalness: .8, roughness: .35 });

    /* Estructura: 4 raíles, marcos arriba, abajo y entre unidades, tornillos */
    const est = new T.Group();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const r = malla(cajaGeo(rail, alto, rail), matRail); r.position.set(sx * (R - rail / 2), 0, sz * (R - rail / 2)); est.add(r);
      // chaflán exterior del raíl
      const ch = malla(cajaGeo(.03, alto, .03), matMarco); ch.position.set(sx * (R - .012), 0, sz * (R - .012)); ch.rotation.y = Math.PI / 4; est.add(ch);
      // tornillos en las dos caras visibles del raíl
      for (let k = 0; k < u * 3; k++) {
        const y = -alto / 2 + (k + .5) * (alto / (u * 3));
        for (const eje of ["x", "z"]) {
          const t = malla(cilGeo(.014, .014, .006, 12), matTornillo);
          if (eje === "x") { t.rotation.z = Math.PI / 2; t.position.set(sx * (R + .002), y, sz * (R - rail / 2)); }
          else { t.rotation.x = Math.PI / 2; t.position.set(sx * (R - rail / 2), y, sz * (R + .002)); }
          est.add(t);
        }
      }
    }
    for (let k = 0; k <= u; k++) {
      const y = -alto / 2 + .02 + k * ((alto - .04) / u);
      for (const [w, d, x, z] of [[.83, .03, 0, R - .03], [.83, .03, 0, -(R - .03)], [.03, .83, R - .03, 0], [.03, .83, -(R - .03), 0]]) {
        const b = malla(cajaGeo(w, .04, d), matMarco); b.position.set(x, y, z); est.add(b);
      }
    }
    // muelles de separación y pulsadores de apagado en los extremos de los raíles
    for (const [sx, sz] of [[1, 1], [-1, -1]]) {
      const m = malla(cilGeo(.018, .018, .03, 16), matMarco); m.position.set(sx * (R - rail / 2), alto / 2 + .015, sz * (R - rail / 2)); est.add(m);
      const p = malla(cilGeo(.014, .014, .025, 16), matOro); p.position.set(sx * (R - rail / 2), -alto / 2 - .012, sz * (R - rail / 2)); est.add(p);
    }
    parte(g, est, "Estructura y raíles", new T.Vector3());

    /* Pila de placas PC/104: ordenador, energía con baterías, radio, orientación y carga útil */
    const nombres = ["Carga útil", "Energía y baterías", "Ordenador de a bordo", "Radio", "Orientación"];
    const nPl = 2 + u * 2;
    for (let i = 0; i < nPl; i++) {
      const p = new T.Group();
      const pl = malla(cajaGeo(.82, .016, .82), [M.negro(), M.negro(), new T.MeshStandardMaterial({ map: texPlaca(i + 1), roughness: .5, metalness: .2 }), M.negro(), M.negro(), M.negro()]);
      p.add(pl);
      const con = malla(cajaGeo(.5, .05, .05), [new T.MeshStandardMaterial({ color: C(0x111111) }), new T.MeshStandardMaterial({ color: C(0x111111) }), new T.MeshStandardMaterial({ map: texConector(), roughness: .4 }), new T.MeshStandardMaterial({ color: C(0x111111) }), new T.MeshStandardMaterial({ color: C(0x111111) }), new T.MeshStandardMaterial({ color: C(0x111111) })]);
      con.position.set(-.08, .032, -.33); p.add(con);
      const paso = (alto - .24) / (nPl - 1 || 1);
      if (i < nPl - 1) for (const [x, z] of [[-.36, -.36], [.36, -.36], [-.36, .36], [.36, .36]]) { const sep = malla(cilGeo(.016, .016, paso, 10), matOro); sep.position.set(x, paso / 2, z); p.add(sep); }
      const tipo = nombres[i % nombres.length];
      if (tipo === "Energía y baterías") for (let b = 0; b < 2; b++) { const bat = malla(cilGeo(.065, .065, .62, 24), new T.MeshStandardMaterial({ color: C(b ? 0x2d6cdf : 0x3a7bd5), roughness: .35, metalness: .2 })); bat.rotation.z = Math.PI / 2; bat.position.set(0, .075, -.06 + b * .17); p.add(bat); }
      if (tipo === "Radio") { const sma = malla(cilGeo(.025, .025, .08, 12), matOro); sma.rotation.z = Math.PI / 2; sma.position.set(.38, .03, .2); p.add(sma); }
      p.position.y = -alto / 2 + .12 + i * ((alto - .24) / (nPl - 1 || 1));
      parte(g, p, tipo, new T.Vector3(0, (p.position.y / alto) * 2.6 + .1, 0));
    }

    /* Paneles solares: uno por cara y unidad, con dos células cada uno */
    const forma = new T.Shape(); const cw = .37, chh = .86, c = .06;
    forma.moveTo(-cw / 2, -chh / 2 + c); forma.lineTo(-cw / 2 + c, -chh / 2); forma.lineTo(cw / 2, -chh / 2); forma.lineTo(cw / 2, chh / 2 - c); forma.lineTo(cw / 2 - c, chh / 2); forma.lineTo(-cw / 2, chh / 2); forma.closePath();
    const geoCel = new T.ShapeGeometry(forma);
    { // UV de 0 a 1
      geoCel.computeBoundingBox(); const bb = geoCel.boundingBox, uv = geoCel.attributes.uv, pos = geoCel.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
    }
    const caras = [[0, 1, 0], [Math.PI / 2, 0, 1], [Math.PI, -1, 0], [-Math.PI / 2, 0, -1]];
    caras.forEach(([ry, dx, dz], ci) => {
      const cara = new T.Group();
      for (let k = 0; k < u; k++) {
        const panel = new T.Group();
        const pcb = malla(cajaGeo(.82, 1.0, .016), matNegroPCB); panel.add(pcb);
        [-1, 1].forEach((s) => { const cel = malla(geoCel, matCelula); cel.position.set(s * .2, -.03, .0095); if (s > 0) cel.rotation.z = Math.PI; panel.add(cel); });
        if (ci === 0 && k === u - 1) { // sensor de sol
          const ss = malla(cajaGeo(.07, .05, .012), M.negro()); ss.position.set(0, .45, .012); panel.add(ss);
          const vid = malla(cajaGeo(.03, .02, .004), new T.MeshPhysicalMaterial({ color: C(0x223355), metalness: 1, roughness: .05, clearcoat: 1 })); vid.position.set(0, .45, .02); panel.add(vid);
        }
        panel.position.y = -alto / 2 + (k + .5) * (alto / u);
        cara.add(panel);
      }
      cara.rotation.y = ry; cara.position.set(dz * 0, 0, 0);
      const fuera = new T.Group(); fuera.add(cara); cara.position.z = R - .012;
      fuera.rotation.y = ry; cara.rotation.y = 0;
      const d = new T.Vector3(Math.sin(ry), 0, Math.cos(ry)).multiplyScalar(1.9);
      parte(g, fuera, "Paneles solares", d);
    });

    /* Cara superior: módulo de antenas de cinta desplegadas */
    const ant = new T.Group();
    const base = malla(cajaGeo(.86, .03, .86), matNegroPCB); ant.add(base);
    const cub = malla(cajaGeo(.7, .006, .7), new T.MeshStandardMaterial({ map: texPlaca(9), roughness: .5, metalness: .2 })); cub.position.y = .018; ant.add(cub);
    const matCinta = new T.MeshStandardMaterial({ color: C(0xd9dde3), metalness: 1, roughness: .25, side: T.DoubleSide });
    for (let k = 0; k < 4; k++) {
      const geo = new T.PlaneGeometry(.62, .028, 40, 1); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .31; p.setZ(i, x * x * .12); p.setX(i, x); }
      geo.computeVertexNormals();
      const cinta = malla(geo, matCinta); cinta.rotation.x = -Math.PI / 2;
      const brazo = new T.Group(); brazo.add(cinta); const ang = k * Math.PI / 2 + Math.PI / 4;
      brazo.rotation.y = -ang; brazo.position.set(Math.cos(ang) * .3, .045, Math.sin(ang) * .3); ant.add(brazo);
      const caja = malla(cajaGeo(.09, .04, .09), M.negro()); caja.position.set(Math.cos(ang) * .3, .045, Math.sin(ang) * .3); caja.rotation.y = -ang; ant.add(caja);
    }
    ant.position.y = alto / 2 + .02;
    parte(g, ant, "Antenas", new T.Vector3(0, 1.4, 0));

    /* Cara inferior: cámara */
    const cam = new T.Group();
    const bc = malla(cajaGeo(.86, .03, .86), matNegroPCB); cam.add(bc);
    const cuerpo = malla(cilGeo(.12, .14, .08, 40), M.negro()); cuerpo.position.y = -.05; cam.add(cuerpo);
    const anillo = malla(new T.TorusGeometry(.105, .012, 12, 40), matMarco); anillo.rotation.x = Math.PI / 2; anillo.position.y = -.09; cam.add(anillo);
    const lente = malla(new T.SphereGeometry(.09, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.5), new T.MeshPhysicalMaterial({ color: C(0x0b1530), metalness: .9, roughness: .02, clearcoat: 1 })); lente.rotation.x = Math.PI; lente.position.y = -.085; cam.add(lente);
    cam.position.y = -alto / 2 - .02;
    parte(g, cam, "Cámara", new T.Vector3(0, -1.4, 0));

    g.userData.alto = alto; g.userData.suelo = false; // está en órbita: sin suelo
    return g;
  }

  /* ================= COHETE =================
     Cohete de competición tipo EuRoC con proporciones realistas (1 unidad = 100 mm
     dentro del modelo; luego se escala). De arriba abajo: ojiva von Kármán con punta
     de aluminio, bahía de carga útil con una carga en formato CubeSat 1U, bahía del
     paracaídas principal, bahía de aviónica con banda de interruptores y tomas de
     presión, bahía del paracaídas de frenado y propulsor de carbono con el motor,
     aletas con filetes, raíl, cámara de a bordo y cola troncocónica.
     Es una ilustración: el diseño real aún no está decidido. */
  const texTubo = (clave, largo, R, op) => { const t = texTubo0(clave, largo, R, op); if (op.carbono) (t.userData || (t.userData = {})).carbono = true; return t; };
  const texTubo0 = (clave, largo, R, op) => tex("tubo" + clave, () => {
    const w = 1024, h = Math.min(4096, Math.round(w * largo / (2 * Math.PI * R)));
    return lienzo(w, h, (g) => {
      if (op.carbono) {
        const c = 14;
        for (let y = 0; y < h; y += c) for (let x = 0; x < w; x += c) {
          const hor = (((x / c) + (y / c)) % 4) < 2;
          const gr = hor ? g.createLinearGradient(x, y, x, y + c) : g.createLinearGradient(x, y, x + c, y);
          gr.addColorStop(0, "#15171a"); gr.addColorStop(.5, "#30343b"); gr.addColorStop(1, "#121416");
          g.fillStyle = gr; g.fillRect(x, y, c, c);
        }
      } else {
        g.fillStyle = op.fondo || "#f1f0ec"; g.fillRect(0, 0, w, h);
        g.globalAlpha = .035; g.strokeStyle = "#5a5040"; g.lineWidth = 1;
        for (let k = -h; k < w; k += 6) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke(); g.beginPath(); g.moveTo(k + h, 0); g.lineTo(k, h); g.stroke(); }
        g.globalAlpha = 1;
      }
      (op.bandas || []).forEach(([v0, v1, col]) => { g.fillStyle = col; g.fillRect(0, h * (1 - v1), w, h * (v1 - v0)); });
      if (op.rollo) { const [v0, v1] = op.rollo; for (let q = 0; q < 4; q++) { g.fillStyle = q % 2 ? "#111" : "#f1f0ec"; g.fillRect(q * w / 4, h * (1 - v1), w / 4, h * (v1 - v0)); } }
      (op.textos || []).forEach((t) => {
        g.save(); g.translate(t.u * w, h * (1 - t.v)); if (t.vertical) g.rotate(-Math.PI / 2);
        g.fillStyle = t.color || "#111"; g.font = t.fuente; g.textAlign = "center"; g.textBaseline = "middle";
        if (t.caja) { const m = g.measureText(t.txt).width; g.fillRect(-m / 2 - 14, -t.caja / 2, m + 28, t.caja); g.fillStyle = t.colorTxt || "#111"; }
        g.fillText(t.txt, 0, 0); g.restore();
      });
    });
  });

  function cohete({ motor = "solido", horizontal = false } = {}) {
    const g = new T.Group(); g.partes = [];
    const giro = new T.Group(); g.add(giro); if (horizontal) giro.rotation.z = -Math.PI / 2;
    const k = new T.Group(); k.scale.setScalar(.25); giro.add(k); k.partes = g.partes;
    const hib = motor === "hibrido";
    const R = .78, e = .035, SEG = 72;
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const fis = (o) => new T.MeshPhysicalMaterial({ roughness: .3, metalness: 0, clearcoat: .9, clearcoatRoughness: .12, ...o });
    const matInt = new T.MeshStandardMaterial({ color: C(0xcdbf98), roughness: .85, side: T.BackSide });
    const matCanto = new T.MeshStandardMaterial({ color: C(0xcdbf98), roughness: .85, side: T.DoubleSide });
    const matNar = fis({ color: C(NAR) });
    const matAluAnod = new T.MeshStandardMaterial({ color: C(0x1b1d22), metalness: .8, roughness: .35 });
    const matTornillo = new T.MeshStandardMaterial({ color: C(0x2a2d32), metalness: .9, roughness: .3 });
    const matGrafito = new T.MeshStandardMaterial({ color: C(0x2b2c2e), metalness: .3, roughness: .55 });
    const matMadera = new T.MeshStandardMaterial({ color: C(0xc49a6c), roughness: .8 });
    const matTela = (col) => new T.MeshStandardMaterial({ color: C(col), roughness: .95 });
    const lathe = (perfil, mat, seg = SEG) => malla(new T.LatheGeometry(perfil.map(([r, y]) => new T.Vector2(r, y)), seg), mat);

    const tubo = (l, mat) => {
      const t = new T.Group();
      t.add(malla(cilGeo(R, R, l, SEG, 1, true), mat));
      t.add(malla(cilGeo(R - e, R - e, l, SEG, 1, true), matInt));
      const anillo = new T.RingGeometry(R - e, R, SEG);
      [1, -1].forEach((s) => { const a = malla(anillo, matCanto); a.rotation.x = -s * Math.PI / 2; a.position.y = s * l / 2; t.add(a); });
      return t;
    };
    const tornillos = (grupo, y, n, fase = 0, mat = matTornillo) => {
      for (let i = 0; i < n; i++) {
        const a = fase + i * 2 * Math.PI / n;
        const s = malla(cilGeo(.045, .045, .02, 16), mat);
        s.rotation.x = Math.PI / 2; const p = new T.Group(); s.position.z = R + .006; p.add(s); p.rotation.y = a; p.position.y = y; grupo.add(p);
      }
    };
    const mamparo = (conCargas) => { // disco con cáncamo y, si toca, pocillos de las cargas de eyección
      const b = new T.Group();
      b.add(malla(cilGeo(R - e - .005, R - e - .005, .12, SEG), M.alu()));
      const u = malla(new T.TorusGeometry(.13, .025, 12, 24, Math.PI), M.acero()); u.position.y = .06; b.add(u);
      if (conCargas) [-.32, .32].forEach((x) => { const c = malla(cilGeo(.08, .07, .16, 20), new T.MeshStandardMaterial({ color: C(0xb3261e), roughness: .5 })); c.position.set(x, .14, .12); b.add(c); });
      return b;
    };

    let y = 0; // vamos bajando desde la punta
    /* Ojiva von Kármán, 4 calibres, punta de aluminio */
    const Ln = 6.2, pts = [];
    for (let i = 0; i <= 60; i++) { const x = i / 60; const th = Math.acos(1 - 2 * x); pts.push([R * Math.sqrt((th - Math.sin(2 * th) / 2) / Math.PI), Ln * (1 - x)]); }
    const ojiva = new T.Group();
    const corte = 7;
    ojiva.add(lathe(pts.slice(corte).map(([r, yy]) => [r, yy - Ln]), matNar));
    const pt = lathe([[0, 0], ...pts.slice(0, corte + 1)].map(([r, yy]) => [r, yy - Ln]), M.alu()); ojiva.add(pt);
    const hombro = tubo(1.3, fis({ color: C(0xe9e3d3) })); hombro.scale.set((R - e) / R, 1, (R - e) / R); hombro.position.y = -Ln - .65; ojiva.add(hombro);
    ojiva.position.y = y; parte(k, ojiva, "Ojiva", V(0, 9.0, 0)); y -= Ln;

    /* Bahía de carga útil */
    const lCarga = 4.2;
    const bc = tubo(lCarga, fis({ map: texTubo("carga", lCarga, R, { bandas: [[.9, .94, "#fd7209"]], textos: [
      { u: .25, v: .5, txt: "UNI-MAKERS", fuente: "900 112px Archivo, Arial Black, Arial", vertical: true },
      { u: .31, v: .5, txt: "EPSE · UMH", fuente: "800 54px Archivo, Arial", color: "#fd7209", vertical: true },
      { u: .75, v: .5, txt: "UNI-MAKERS", fuente: "900 112px Archivo, Arial Black, Arial", vertical: true },
      { u: .5, v: .2, txt: "CARGA ÚTIL", fuente: "700 30px Arial", caja: 46, color: "#111", colorTxt: "#f1f0ec" }] }) }));
    bc.position.y = y - lCarga / 2; parte(k, bc, "Bahía de carga útil", V(0, 6.0, 0));
    tornillos(k, y - .3, 6, .3);
    const cub = cubesat({ u: 1 }); const caja3 = new T.Box3().setFromObject(cub); const cen = caja3.getCenter(new T.Vector3());
    const carga = new T.Group(); cub.position.sub(cen); carga.add(cub);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const v = malla(cilGeo(.03, .03, 2.6, 8), M.acero()); v.position.set(sx * .6, -.4, sz * .3); carga.add(v); }
    const mb = mamparo(false); mb.position.y = -1.7; carga.add(mb);
    carga.position.y = y - 1.9; parte(k, carga, "Carga útil (formato CubeSat 1U)", V(6, 6.0, 0)); y -= lCarga;

    /* Bahía del paracaídas principal */
    const lPpal = 3.8;
    const bp = tubo(lPpal, fis({ map: texTubo("ppal", lPpal, R, { rollo: [.7, .82], textos: [
      { u: .0, v: .35, txt: "PELIGRO · CARGAS DE EYECCIÓN", fuente: "800 28px Arial", caja: 44, color: "#fd7209", colorTxt: "#111" },
      { u: .5, v: .35, txt: "PELIGRO · CARGAS DE EYECCIÓN", fuente: "800 28px Arial", caja: 44, color: "#fd7209", colorTxt: "#111" }] }) }));
    bp.position.y = y - lPpal / 2; parte(k, bp, "Bahía del paracaídas principal", V(0, 3.5, 0));
    // pasadores de cizalla (nylon) en la separación
    tornillos(k, y - .25, 4, .8, new T.MeshStandardMaterial({ color: C(0xf2efe6), roughness: .5 }));
    const ppal = new T.Group();
    const bolsa = lathe([[0, -.95], [.5, -.92], [.6, -.75], [.6, .75], [.5, .92], [0, .95]], matTela(NAR), 40); ppal.add(bolsa);
    const costura = malla(new T.TorusGeometry(.605, .015, 8, 40), matTela(0x222222)); costura.rotation.x = Math.PI / 2; ppal.add(costura);
    const nomex = malla(cajaGeo(.9, .14, .9), matTela(0xd9b44a)); nomex.position.y = -1.08; ppal.add(nomex);
    for (let i = 0; i < 6; i++) { const c = malla(new T.TorusGeometry(.4, .05, 10, 30), matTela(0xe6d6a8)); c.rotation.x = Math.PI / 2; c.position.y = 1.05 + i * .1; ppal.add(c); }
    ppal.position.y = y - 1.7; parte(k, ppal, "Paracaídas principal", V(-6, 3.5, 0)); y -= lPpal;

    /* Bahía de aviónica: banda de interruptores de carbono */
    const lAv = 2.2;
    const av = tubo(lAv, fis({ map: texTubo("avionica", lAv, R, { carbono: true, textos: [
      { u: .045, v: .62, txt: "ARM A", fuente: "800 30px Arial", color: "#f1f0ec" }, { u: .045, v: .38, txt: "ARM B", fuente: "800 30px Arial", color: "#f1f0ec" },
      { u: .5, v: .5, txt: "AVIÓNICA", fuente: "800 40px Arial", color: "#f1f0ec", vertical: true }] }), roughness: .35, metalness: .2 }));
    // interruptores de llave y tomas de presión estática
    [.12, -.12].forEach((yy, i) => { const s = new T.Group(); const b = malla(cilGeo(.09, .09, .05, 24), M.acero()); b.rotation.x = Math.PI / 2; s.add(b);
      const ll = malla(cajaGeo(.03, .12, .06), new T.MeshStandardMaterial({ color: C(i ? 0x2f6fd6 : 0xd62f2f), roughness: .4 })); ll.position.z = .05; s.add(ll); s.position.set(0, yy * 3, R + .015); av.add(s); });
    for (let i = 0; i < 3; i++) { const a = Math.PI * .35 + i * 2 * Math.PI / 3; const h = malla(new T.CircleGeometry(.035, 16), new T.MeshBasicMaterial({ color: 0x000000 })); h.position.set(Math.sin(a) * (R + .003), -.15, Math.cos(a) * (R + .003)); h.lookAt(Math.sin(a) * 3, -.15, Math.cos(a) * 3); av.add(h); }
    av.position.y = y - lAv / 2; parte(k, av, "Bahía de aviónica", V(0, 0.6, 0));
    tornillos(k, y - .2, 6, 0); tornillos(k, y - lAv + .2, 6, 0);
    const trineo = new T.Group();
    const placa = (sem) => malla(cajaGeo(.95, 1.3, .03), [M.negro(), M.negro(), M.negro(), M.negro(), new T.MeshStandardMaterial({ map: texPlaca(sem), roughness: .5, metalness: .2 }), M.negro()]);
    const p1 = placa(4); p1.position.z = .2; trineo.add(p1);
    const p2 = placa(7); p2.position.z = -.2; p2.rotation.y = Math.PI; trineo.add(p2);
    const base = malla(cajaGeo(1.05, 1.5, .06), new T.MeshStandardMaterial({ color: C(0x26292f), roughness: .6 })); trineo.add(base);
    [-.42, .42].forEach((x) => { const b9 = malla(cajaGeo(.26, .46, .16), new T.MeshStandardMaterial({ color: C(0x111111), roughness: .5 })); b9.position.set(x, -.35, .35); trineo.add(b9);
      const et = malla(cajaGeo(.265, .2, .165), M.naranja()); et.position.set(x, -.3, .35); trineo.add(et); });
    const antG = malla(cilGeo(.012, .012, .5, 8), M.acero()); antG.position.set(.35, .85, .2); trineo.add(antG);
    [-.45, .45].forEach((x) => { const v = malla(cilGeo(.025, .025, 2.1, 8), M.acero()); v.position.x = x; trineo.add(v); });
    [1.05, -1.05].forEach((yy, i) => { const m = mamparo(true); m.position.y = yy; if (i) m.rotation.x = Math.PI; trineo.add(m); });
    trineo.position.y = y - lAv / 2; parte(k, trineo, "Ordenadores de vuelo", V(6, 0.6, 0)); y -= lAv;

    /* Bahía del paracaídas de frenado */
    const lFr = 2.4;
    const bf = tubo(lFr, fis({ map: texTubo("freno", lFr, R, { bandas: [[.08, .12, "#fd7209"]], textos: [
      { u: .25, v: .55, txt: "UNI-MAKERS", fuente: "900 90px Archivo, Arial Black, Arial", vertical: true },
      { u: .75, v: .55, txt: "UNI-MAKERS", fuente: "900 90px Archivo, Arial Black, Arial", vertical: true }] }) }));
    bf.position.y = y - lFr / 2; parte(k, bf, "Bahía del paracaídas de frenado", V(0, -1.6, 0));
    const fr = new T.Group();
    fr.add(lathe([[0, -.5], [.38, -.48], [.42, -.35], [.42, .35], [.38, .48], [0, .5]], matTela(0x1d1f24), 32));
    for (let i = 0; i < 4; i++) { const c = malla(new T.TorusGeometry(.32, .045, 10, 28), matTela(0xe6d6a8)); c.rotation.x = Math.PI / 2; c.position.y = .6 + i * .09; fr.add(c); }
    fr.position.y = y - 1.0; parte(k, fr, "Paracaídas de frenado", V(-6, -1.6, 0)); y -= lFr;

    /* Propulsor: tubo de carbono, motor, aletas y cola */
    const lProp = hib ? 10.5 : 6.6;
    const yProp = y;
    const pr = tubo(lProp, fis({ map: texTubo("prop" + motor, lProp, R, { carbono: true, textos: [
      { u: .25, v: .62, txt: "UNI-MAKERS EPSE", fuente: "900 64px Archivo, Arial Black, Arial", color: "#f1f0ec", vertical: true },
      { u: .75, v: .62, txt: "UNI-MAKERS EPSE", fuente: "900 64px Archivo, Arial Black, Arial", color: "#f1f0ec", vertical: true },
      { u: .25, v: .2, txt: "UMH · ELCHE", fuente: "700 34px Arial", color: "#fd7209", vertical: true }] }), roughness: .35, metalness: .2 }));
    pr.position.y = y - lProp / 2; parte(k, pr, "Propulsor (tubo de fibra de carbono)", V(0, -4.5, 0));
    tornillos(k, y - .25, 6, .3);
    // cámara de a bordo en carenado
    const camG = new T.Group();
    const car = lathe([[0, .55], [.1, .4], [.14, .1], [.14, -.3], [.1, -.45], [0, -.5]], matAluAnod, 24); car.scale.z = .6; camG.add(car);
    const len = malla(new T.SphereGeometry(.06, 20, 12), new T.MeshPhysicalMaterial({ color: C(0x0b1530), metalness: .9, roughness: .02, clearcoat: 1 })); len.position.set(0, -.42, .02); camG.add(len);
    camG.position.set(0, y - 1.2, -R - .07); parte(k, camG, "Cámara de a bordo", V(0, -4.5, -2));

    // motor
    const lMot = hib ? 8.8 : 5.4, rM = .56;
    const mot = new T.Group(); let ycH = 0;
    if (hib) {
      const lT = 4.6;
      mot.add(lathe([[0, lT / 2 + rM * .55], [rM * .5, lT / 2 + rM * .45], [rM * .85, lT / 2 + rM * .22], [rM, lT / 2], [rM, -lT / 2], [rM * .85, -lT / 2 - rM * .22], [rM * .5, -lT / 2 - rM * .45], [0, -lT / 2 - rM * .55]], M.alu()));
      const et = malla(cilGeo(rM + .003, rM + .003, 1, SEG, 1, true), new T.MeshStandardMaterial({ map: texTubo("n2o", 1, rM, { fondo: "#2f6fd6", textos: [{ u: .5, v: .5, txt: "N₂O", fuente: "900 120px Arial", color: "#fff" }] }), roughness: .4 })); et.position.y = .6; mot.add(et);
      const tv = malla(cilGeo(.06, .06, .3, 16), M.acero()); tv.position.y = lT / 2 + .45; mot.add(tv);
      const tl = malla(new T.TorusGeometry(.18, .02, 8, 24, Math.PI), M.acero()); tl.position.set(.18, lT / 2 + .55, 0); mot.add(tl);
      const yv = -lT / 2 - .55;
      const vb = malla(cajaGeo(.34, .32, .34), M.naranja()); vb.position.y = yv - .2; mot.add(vb);
      const servo = malla(cajaGeo(.2, .24, .38), M.negro()); servo.position.set(.3, yv - .2, 0); mot.add(servo);
      const iny = malla(cilGeo(rM, rM, .12, SEG), M.acero()); iny.position.y = yv - .45; mot.add(iny);
      const lC = 2.9, yc = yv - .5 - lC / 2;
      const cam = malla(cilGeo(rM, rM, lC, SEG, 1, true), M.aluOsc()); cam.position.y = yc; mot.add(cam);
      const camI = malla(cilGeo(rM - .03, rM - .03, lC, SEG, 1, true), new T.MeshStandardMaterial({ color: C(0xe8dcb5), roughness: .7, side: T.BackSide })); camI.position.y = yc; mot.add(camI);
      ycH = yc;
    } else {
      mot.add(malla(cilGeo(rM, rM, lMot, SEG, 1, true), M.aluOsc()));
      mot.add(malla(cilGeo(rM - .03, rM - .03, lMot, SEG, 1, true), new T.MeshStandardMaterial({ color: C(0x3a3d42), roughness: .6, side: T.BackSide })));
      const tapa = lathe([[0, .25], [.3, .22], [rM, .05], [rM, -.1], [0, -.1]], M.alu()); tapa.position.y = lMot / 2; mot.add(tapa);
    }
    mot.position.y = y - .4 - lMot / 2; parte(k, mot, hib ? "Tanque de N₂O, válvula y cámara" : "Carcasa del motor", V(-7, -4.5, 0));
    // grano(s)
    const granos = new T.Group(), matGrano = new T.MeshStandardMaterial({ color: C(hib ? 0xe8dcb5 : 0x7d6a52), roughness: .9 });
    const grano = (l, rIn) => lathe([[rIn, -l / 2], [rM - .04, -l / 2], [rM - .04, l / 2], [rIn, l / 2], [rIn, -l / 2]], matGrano, 48);
    if (hib) { const gr = grano(2.7, .2); gr.position.y = mot.position.y + ycH; granos.add(gr); }
    else for (let i = 0; i < 4; i++) { const gr = grano(1.25, .19); gr.position.y = mot.position.y + lMot / 2 - .7 - i * 1.32; granos.add(gr); }
    parte(k, granos, hib ? "Grano de combustible (parafina)" : "Granos de propelente", V(-11, -4.5, 0));
    // anillos de centrado
    const anillos = new T.Group();
    [0.3, .5, .85].forEach((f) => { const a = lathe([[rM + .005, -.06], [R - e - .005, -.06], [R - e - .005, .06], [rM + .005, .06], [rM + .005, -.06]], matMadera, 48); a.position.y = yProp - lProp * f; anillos.add(a); });
    parte(k, anillos, "Anillos de centrado", V(4, -4.5, 0));
    y -= lProp;

    /* Aletas: 4, trapezoidales, con canto redondeado y filetes */
    const raiz = 2.4, punta = 1.0, env = 1.35, flecha = 1.1;
    const fs = new T.Shape(); fs.moveTo(0, 0); fs.lineTo(env, -flecha); fs.lineTo(env, -flecha - punta); fs.lineTo(0, -raiz); fs.lineTo(0, 0);
    const geoAl = new T.ExtrudeGeometry(fs, { depth: .05, bevelEnabled: true, bevelThickness: .025, bevelSize: .02, bevelSegments: 4, curveSegments: 4 });
    const fShape = new T.Shape(); fShape.moveTo(0, 0); fShape.lineTo(.09, 0); fShape.lineTo(0, .09); fShape.lineTo(0, 0);
    const geoFil = new T.ExtrudeGeometry(fShape, { depth: raiz - .1, bevelEnabled: false });
    const aletas = new T.Group();
    const matAleta = fis({ color: C(NAR), clearcoat: 1 });
    for (let i = 0; i < 4; i++) {
      const p = new T.Group(); p.rotation.y = Math.PI / 4 + i * Math.PI / 2;
      const a = malla(geoAl, matAleta); a.position.set(R - .02, 0, -.025); p.add(a);
      [1, -1].forEach((s) => { const f = malla(geoFil, M.negro()); f.rotation.x = Math.PI / 2; f.scale.y = s; f.position.set(R - .01, -.05, s * .05); p.add(f); });
      aletas.add(p);
    }
    aletas.position.y = y + raiz + .5; parte(k, aletas, "Aletas", V(0, -7.5, 0));

    /* Guías de raíl entre aletas (delante) */
    const guias = new T.Group();
    [yProp - 1.0, y + 1.0].forEach((yy) => { const b = new T.Group(); const pie = malla(cilGeo(.13, .13, .04, 24), M.negro()); pie.rotation.x = Math.PI / 2; b.add(pie);
      const cue = malla(cilGeo(.08, .08, .07, 24), M.negro()); cue.rotation.x = Math.PI / 2; cue.position.z = .05; b.add(cue);
      const cab = malla(cilGeo(.12, .12, .03, 24), M.negro()); cab.rotation.x = Math.PI / 2; cab.position.z = .1; b.add(cab);
      const t = malla(cilGeo(.03, .03, .02, 12), M.acero()); t.rotation.x = Math.PI / 2; t.position.z = .12; b.add(t);
      b.position.set(0, yy, R + .02); guias.add(b); });
    parte(k, guias, "Guías del raíl de lanzamiento", V(0, -4.5, 2.5));

    /* Cola troncocónica, retén del motor y tobera */
    const cola = lathe([[R, 0], [R * .97, -.3], [R * .86, -.75], [R * .78, -1.0], [R * .78 - e, -1.0], [R - e, 0]], fis({ map: texTubo("cola", 1, R, { carbono: true }), roughness: .35, metalness: .2 }));
    cola.position.y = y; parte(k, cola, "Cola", V(0, -9.0, 0));
    const reten = lathe([[rM + .02, 0], [R * .74, 0], [R * .74, -.25], [rM - .06, -.25], [rM - .06, -.18], [rM + .02, -.18]], matAluAnod, 48);
    reten.position.y = y - .9; parte(k, reten, "Retén del motor", V(0, -10.0, 0));
    const tob = lathe([[.5, .4], [.5, .1], [.26, -.15], [.2, -.3], [.26, -.45], [.44, -.95], [.48, -.95], [.48, -.85], [.3, -.42], [.24, -.3], [.3, -.15], [.48, .1], [.48, .4]], matGrafito, 48);
    tob.position.y = y - .85; parte(k, tob, "Tobera de grafito", V(0, -12.0, 0));
    y -= 1.9;

    g.partes.forEach((p) => { if (/^(Guías|Cámara|Anillos|Retén|Cola$)/.test(p.userData.nombre)) p.userData.sinEtiqueta = true; });
    k.position.y = -(0 + y) / 2 * .25;
    g.userData.suelo = false;
    return g;
  }

  /* ================= ROBOT (minisumo genérico) ================= */
  function robot() {
    const g = new T.Group(); g.partes = [];
    const chasis = new T.Group();
    const base = malla(cajaGeo(1, .16, 1), M.negro()); base.position.y = .14; chasis.add(base);
    const lat1 = malla(cajaGeo(.06, .3, 1), M.aluOsc()); lat1.position.set(.47, .3, 0); chasis.add(lat1);
    const lat2 = lat1.clone(); lat2.position.x = -.47; chasis.add(lat2);
    parte(g, chasis, "Chasis", new T.Vector3(0, -.2, 0));
    // pala delantera
    const fp = new T.Shape(); fp.moveTo(0, 0); fp.lineTo(.32, 0); fp.lineTo(0, .3); fp.lineTo(0, 0);
    const pala = malla(new T.ExtrudeGeometry(fp, { depth: 1, bevelEnabled: false }), M.acero());
    pala.rotation.y = Math.PI / 2; pala.position.set(-.5, .04, .5);
    const palaG = new T.Group(); palaG.add(pala); parte(g, palaG, "Pala de acero", new T.Vector3(0, 0, .9));
    // ruedas
    const ruedas = new T.Group();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const w = new T.Group();
      const neu = malla(cilGeo(.17, .17, .14, 32), M.goma()); neu.rotation.z = Math.PI / 2; w.add(neu);
      const llanta = malla(cilGeo(.09, .09, .15, 20), M.naranja()); llanta.rotation.z = Math.PI / 2; w.add(llanta);
      w.position.set(sx * .58, .17, sz * .28 - .08); ruedas.add(w);
    }
    parte(g, ruedas, "Motores y ruedas", new T.Vector3(.9, 0, 0));
    // electrónica
    const el = new T.Group();
    const pcb = malla(cajaGeo(.8, .025, .8), M.pcb()); el.add(pcb);
    const mcu = malla(cajaGeo(.2, .03, .34), M.aluOsc()); mcu.position.set(-.1, .03, 0); el.add(mcu);
    const bat = malla(cajaGeo(.5, .14, .25), M.naranja()); bat.position.set(.1, .1, .22); el.add(bat);
    for (const x of [-.25, .25]) { const s = malla(cajaGeo(.12, .08, .06), M.negro()); s.position.set(x, .05, .4); el.add(s); const l = malla(cilGeo(.025, .025, .02, 16), new T.MeshStandardMaterial({ color: C(0xff2020), emissive: C(0xff2020), emissiveIntensity: .8 })); l.rotation.x = Math.PI / 2; l.position.set(x, .05, .435); el.add(l); }
    el.position.y = .47; parte(g, el, "Electrónica y sensores", new T.Vector3(0, .9, 0));
    const tapa = malla(cajaGeo(.98, .03, .7), new T.MeshStandardMaterial({ color: C(0x1b1e24), metalness: .5, roughness: .35, transparent: true, opacity: .55 })); tapa.position.set(0, .63, -.1);
    parte(g, tapa, "Tapa", new T.Vector3(0, 1.5, 0));
    g.position.y = -.35;
    return g;
  }

  /* ================= GLOBO (pico balloon) ================= */
  function globo() {
    const g = new T.Group(); g.partes = [];
    const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; const y = Math.cos(t * Math.PI); const r = Math.sin(t * Math.PI) * (1 - .08 * Math.cos(t * Math.PI)); pts.push(new T.Vector2(r * .9, y * .55)); }
    const env = malla(new T.LatheGeometry(pts.reverse(), 64), new T.MeshStandardMaterial({ color: C(0xe9ecf1), metalness: .9, roughness: .22 }));
    env.position.y = 1.2; parte(g, env, "Globo de lámina", new T.Vector3(0, .6, 0));
    const hilo = malla(cilGeo(.004, .004, 1.4, 6), M.blanco()); hilo.position.y = -.05; g.add(hilo);
    const rastreador = new T.Group();
    const pc = malla(cajaGeo(.18, .02, .12), M.pcb()); rastreador.add(pc);
    const sol = malla(cajaGeo(.22, .01, .16), new T.MeshStandardMaterial({ map: texPanel(2), metalness: .6, roughness: .25 })); sol.position.y = .03; rastreador.add(sol);
    for (const s of [-1, 1]) { const a = malla(cilGeo(.003, .003, 1.6, 6), M.naranja()); a.rotation.z = s * 1.2; a.position.set(s * .72, -.3, 0); rastreador.add(a); }
    rastreador.position.y = -.78; parte(g, rastreador, "Rastreador solar y antena", new T.Vector3(0, -.5, 0));
    g.userData.suelo = false;
    return g;
  }

  /* ================= PROTOBOARD con placa ESP32 ================= */
  const texProto = () => tex("proto", () => lienzo(1024, 360, (g, w, h) => {
    g.fillStyle = "#f3f1ea"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#dcd8cd"; g.fillRect(0, h / 2 - 8, w, 16);
    const fila = (y) => { for (let x = 22; x < w - 14; x += 15.6) { g.fillStyle = "#3b3a37"; g.fillRect(x, y, 6, 6); } };
    for (let r = 0; r < 5; r++) { fila(70 + r * 15.6); fila(h / 2 + 22 + r * 15.6); }
    for (const y of [14, 30, h - 36, h - 20]) fila(y);
    g.fillStyle = "#d33"; g.fillRect(14, 8, w - 28, 2); g.fillRect(14, h - 40, w - 28, 2);
    g.fillStyle = "#26a"; g.fillRect(14, 42, w - 28, 2); g.fillRect(14, h - 8, w - 28, 2);
  }));
  const texESP = () => tex("esp", () => lienzo(512, 256, (g, w, h) => {
    g.fillStyle = "#1b1d22"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#c9a04a"; for (let i = 0; i < 19; i++) { g.beginPath(); g.arc(30 + i * 24, 14, 6, 0, 7); g.fill(); g.beginPath(); g.arc(30 + i * 24, h - 14, 6, 0, 7); g.fill(); }
    g.strokeStyle = "#2b3a33"; g.lineWidth = 2; for (let i = 0; i < 25; i++) { g.beginPath(); g.moveTo(Math.random() * w, 30 + Math.random() * (h - 60)); g.lineTo(Math.random() * w, 30 + Math.random() * (h - 60)); g.stroke(); }
    g.fillStyle = "#e9e9e9"; g.font = "600 18px Arial"; g.fillText("ESP32 DEVKIT", 210, 140);
  }));
  function protoboard() {
    const g = new T.Group(); g.partes = [];
    const pb = malla(cajaGeo(3.2, .14, 1.12), [M.blanco(), M.blanco(), new T.MeshStandardMaterial({ map: texProto(), roughness: .65 }), M.blanco(), M.blanco(), M.blanco()]);
    g.add(pb);
    // placa ESP32 pinchada a la izquierda
    const esp = new T.Group();
    const placa = malla(cajaGeo(1.1, .035, .5), [M.negro(), M.negro(), new T.MeshStandardMaterial({ map: texESP(), roughness: .5 }), M.negro(), M.negro(), M.negro()]); esp.add(placa);
    const blindaje = malla(cajaGeo(.36, .06, .3), M.acero()); blindaje.position.set(.3, .045, 0); esp.add(blindaje);
    const antena = malla(cajaGeo(.16, .02, .3), M.pcb()); antena.position.set(.56, .025, 0); esp.add(antena);
    const usb = malla(cajaGeo(.12, .06, .16), M.acero()); usb.position.set(-.53, .045, 0); esp.add(usb);
    for (const z of [-.22, .22]) { const pines = malla(cajaGeo(1.0, .1, .04), M.negro()); pines.position.set(0, -.06, z); esp.add(pines); }
    esp.position.set(-.9, .2, 0); g.add(esp);
    // LEDs con resistencias
    const cols = [0xff3b30, 0xfd7209, 0x34c759, 0x0a84ff];
    cols.forEach((c, i) => {
      const x = .35 + i * .3;
      const led = new T.Group();
      const cuerpo = malla(cilGeo(.05, .05, .09, 20), new T.MeshStandardMaterial({ color: C(c), emissive: C(c), emissiveIntensity: 1.4, transparent: true, opacity: .92, roughness: .15 }));
      const cupula = malla(new T.SphereGeometry(.05, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cuerpo.material); cupula.position.y = .045;
      cuerpo.position.y = 0; led.add(cuerpo, cupula);
      for (const dx of [-.02, .02]) { const p = malla(cilGeo(.006, .006, .14, 6), M.acero()); p.position.set(dx, -.1, 0); led.add(p); }
      led.position.set(x, .24, -.18); g.add(led);
      const res = new T.Group();
      const rc = malla(cilGeo(.025, .025, .14, 12), new T.MeshStandardMaterial({ color: C(0xd8c39a), roughness: .6 })); rc.rotation.x = Math.PI / 2; res.add(rc);
      [0xa0522d, 0x111111, 0xd33].forEach((b, k) => { const anillo = malla(cilGeo(.027, .027, .014, 12), new T.MeshStandardMaterial({ color: C(b) })); anillo.rotation.x = Math.PI / 2; anillo.position.z = -.04 + k * .03; res.add(anillo); });
      for (const s of [-1, 1]) { const p = malla(cilGeo(.005, .005, .14, 6), M.acero()); p.position.set(0, -.05, s * .1); res.add(p); }
      res.position.set(x, .14, .14); g.add(res);
      // cable de colores en arco desde la placa
      const curva = new T.CubicBezierCurve3(new T.Vector3(-.6 + i * .12, .1, .38), new T.Vector3(-.5 + i * .1, .55 + i * .05, .45), new T.Vector3(x - .1, .45, .4), new T.Vector3(x, .08, .32));
      const cable = malla(new T.TubeGeometry(curva, 40, .016, 8), new T.MeshStandardMaterial({ color: C(cols[(i + 2) % 4]), roughness: .45 }));
      g.add(cable);
    });
    // pulsador y potenciómetro
    const pul = malla(cajaGeo(.14, .06, .14), M.negro()); pul.position.set(1.42, .1, .2); g.add(pul);
    const boton = malla(cilGeo(.04, .04, .05, 16), new T.MeshStandardMaterial({ color: C(0xd33), roughness: .4 })); boton.position.set(1.42, .15, .2); g.add(boton);
    const pot = malla(cilGeo(.09, .09, .08, 24), new T.MeshStandardMaterial({ color: C(0x2463c9), roughness: .5 })); pot.position.set(1.4, .12, -.22); g.add(pot);
    return g;
  }

  /* ================= VELOCISTA (siguelíneas) =================
     Ilustración detallada de un siguelíneas de competición: PCB negra que hace
     de chasis, regleta de 8 sensores, dos micromotores N20 con reductora,
     ruedas de silicona, ESP32, batería LiPo, bola loca y cableado.
     Mira hacia -Z. 1 unidad = 10 cm. */
  const texPCBNegra = () => tex("pcbnegra", () => lienzo(1024, 1024, (g, w, h) => {
    g.fillStyle = "#0d0f12"; g.fillRect(0, 0, w, h);
    // pistas (se ven como relieve brillante bajo la máscara)
    g.strokeStyle = "#1c2026"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round";
    for (let i = 0; i < 8; i++) { const x = 98 + i * 118; g.beginPath(); g.moveTo(x, 150); g.lineTo(x, 172); g.lineTo(440 + i * 20, 330); g.lineTo(440 + i * 20, 440); g.stroke(); }
    for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(330, 560 + i * 18); g.lineTo(280, 600 + i * 18); g.lineTo(280, 900); g.stroke(); g.beginPath(); g.moveTo(694, 560 + i * 18); g.lineTo(744, 600 + i * 18); g.lineTo(744, 900); g.stroke(); }
    g.lineWidth = 16; g.beginPath(); g.moveTo(512, 980); g.lineTo(512, 900); g.lineTo(380, 860); g.stroke(); g.beginPath(); g.moveTo(512, 900); g.lineTo(650, 860); g.stroke();
    // pads dorados
    g.fillStyle = "#caa24a";
    for (let i = 0; i < 8; i++) { const x = 98 + i * 118; g.fillRect(x - 22, 100, 12, 16); g.fillRect(x + 10, 100, 12, 16); g.fillRect(x - 22, 128, 12, 16); g.fillRect(x + 10, 128, 12, 16); }
    [[200, 650], [824, 650], [200, 960], [824, 960], [512, 330]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); });
    g.fillStyle = "#000"; [[200, 650], [824, 650], [200, 960], [824, 960], [512, 330]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); });
    g.fillStyle = "#caa24a"; for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(250 + (k * 137) % 520, 380 + (k * 89) % 560, 5, 0, 7); g.fill(); }
    // serigrafía blanca
    g.strokeStyle = "#e8e8e8"; g.lineWidth = 2.5; g.fillStyle = "#e8e8e8";
    g.font = "700 26px Arial"; g.textAlign = "center";
    for (let i = 0; i < 8; i++) g.fillText("S" + (i + 1), 98 + i * 118, 70);
    g.strokeRect(370, 540, 284, 420);
    g.font = "900 40px Archivo, Arial Black, Arial"; g.save(); g.translate(250, 800); g.rotate(-Math.PI / 2); g.fillText("UNI-MAKERS", 0, 0); g.restore();
    g.fillStyle = "#fd7209"; g.font = "800 28px Archivo, Arial"; g.save(); g.translate(784, 800); g.rotate(-Math.PI / 2); g.fillText("EPSE · UMH", 0, 0); g.restore();
    g.fillStyle = "#e8e8e8"; g.font = "600 20px Arial"; g.fillText("+  BAT  −", 512, 1000);
  }));
  const texBlindaje = () => tex("blindaje", () => lienzo(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#dfe3e8"); gr.addColorStop(1, "#b6bcc5");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#4a4f57"; g.textAlign = "center"; g.font = "700 22px Arial"; g.fillText("ESP32-WROOM-32E", w / 2, 110);
    g.font = "500 18px Arial"; g.fillText("Wi-Fi · Bluetooth", w / 2, 145); g.strokeStyle = "#4a4f57"; g.lineWidth = 2; g.strokeRect(14, 14, w - 28, h - 28);
  }));
  const texLipo = () => tex("lipo", () => lienzo(512, 256, (g, w, h) => {
    g.fillStyle = "#16181c"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fd7209"; g.fillRect(0, h * .3, w, h * .4);
    g.fillStyle = "#111"; g.font = "900 64px Archivo, Arial Black, Arial"; g.textAlign = "center"; g.fillText("LiPo 2S", w / 2, h * .62);
    g.fillStyle = "#e6e6e6"; g.font = "600 22px Arial"; g.fillText("7,4 V", w / 2, h * .2);
  }));
  function velocista() {
    const g = new T.Group(); g.partes = [];
    const matPCB = new T.MeshPhysicalMaterial({ map: texPCBNegra(), metalness: .1, roughness: .32, clearcoat: .6, clearcoatRoughness: .25 });
    const matCanto = new T.MeshStandardMaterial({ color: C(0x6b5b3a), roughness: .7 });
    const matNegro = new T.MeshStandardMaterial({ color: C(0x111214), roughness: .45, metalness: .1 });
    const matGoma = esGoma(new T.MeshStandardMaterial({ color: C(0x1c1d20), roughness: .62, metalness: 0 }));
    const matCromo = new T.MeshStandardMaterial({ color: C(0xe9edf2), metalness: 1, roughness: .08 });
    const matAcero = new T.MeshStandardMaterial({ color: C(0xc5cad2), metalness: 1, roughness: .28 });
    const matLaton = new T.MeshStandardMaterial({ color: C(0xc9a24e), metalness: 1, roughness: .3 });
    const matNar = new T.MeshStandardMaterial({ color: C(NAR), roughness: .45, metalness: .05 });
    const matBlanco = new T.MeshStandardMaterial({ color: C(0xf1eee6), roughness: .5 });
    const matLed = new T.MeshStandardMaterial({ color: C(0xff3b2a), emissive: C(0xff2a1a), emissiveIntensity: 4, roughness: .3 });

    /* Chasis: una sola PCB con la regleta delante */
    const s = new T.Shape();
    const P = [[-.6, -.78], [.6, -.78], [.65, -.73], [.65, -.6], [.6, -.55], [.17, -.55], [.29, -.36], [.29, .48], [.2, .56], [-.2, .56], [-.29, .48], [-.29, -.36], [-.17, -.55], [-.6, -.55], [-.65, -.6], [-.65, -.73]];
    s.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(([x, y]) => s.lineTo(x, y)); s.closePath();
    // agujeros de tornillo
    [[-.58, -.665], [.58, -.665], [-.22, .47], [.22, .47]].forEach(([x, y]) => { const hh = new T.Path(); hh.absarc(x, y, .018, 0, Math.PI * 2, true); s.holes.push(hh); });
    const geo = new T.ExtrudeGeometry(s, { depth: .016, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2 });
    // UV del plano superior: mapea x[-.65,.65] y[-.78,.56] a [0,1]
    { const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + .65) / 1.3, 1 - (pos.getY(i) + .78) / 1.34); }
    const pcb = new T.Mesh(geo, [matPCB, matCanto]); pcb.castShadow = pcb.receiveShadow = true;
    pcb.rotation.x = Math.PI / 2; pcb.position.y = .23;
    const chasis = new T.Group(); chasis.add(pcb);
    // tornillos
    [[-.58, -.665], [.58, -.665], [-.22, .47], [.22, .47]].forEach(([x, z]) => { const t = malla(cilGeo(.03, .03, .012, 20), matAcero); t.position.set(x, .225, z); chasis.add(t); const ra = malla(cajaGeo(.04, .004, .006), matNegro); ra.position.set(x, .232, z); chasis.add(ra); });
    parte(g, chasis, "Chasis: la propia PCB", new T.Vector3(0, 0, 0));

    /* Regleta de 8 sensores reflectivos con sus LEDs */
    const reg = new T.Group();
    for (let i = 0; i < 8; i++) {
      const x = -.525 + i * .15;
      const sen = malla(cajaGeo(.06, .035, .05), matNegro); sen.position.set(x, .2, -.7); reg.add(sen);
      const l1 = malla(cilGeo(.012, .012, .01, 12), new T.MeshStandardMaterial({ color: C(0x1d2f7a), roughness: .1, metalness: .3 })); l1.position.set(x - .015, .178, -.7); reg.add(l1);
      const led = malla(cajaGeo(.03, .012, .018), matLed); led.position.set(x, .245, -.585); reg.add(led);
      const res = malla(cajaGeo(.03, .01, .016), matNegro); res.position.set(x + .045, .243, -.585); reg.add(res);
      const ic = malla(cajaGeo(.05, .012, .03), matNegro); ic.position.set(x, .243, -.69); reg.add(ic);
    }
    parte(g, reg, "8 sensores infrarrojos", new T.Vector3(0, -.3, -.6));

    /* Bola loca */
    const bola = new T.Group();
    const sop = malla(cilGeo(.05, .045, .14, 24), matNegro); sop.position.set(0, .15, -.4); bola.add(sop);
    const esf = malla(new T.SphereGeometry(.042, 24, 16), matCromo); esf.position.set(0, .045, -.4); bola.add(esf);
    parte(g, bola, "Bola loca", new T.Vector3(0, -.6, 0));

    /* Motores N20 con reductora, bajo la PCB */
    const motores = new T.Group();
    for (const sx of [-1, 1]) {
      const cuerpo = malla(cilGeo(.06, .06, .2, 28), matAcero); cuerpo.rotation.z = Math.PI / 2; cuerpo.position.set(sx * .09, .16, .3); motores.add(cuerpo);
      const tapa = malla(cilGeo(.058, .058, .02, 28), matNegro); tapa.rotation.z = Math.PI / 2; tapa.position.set(sx * -.0, .16, .3); motores.add(tapa);
      const caja = malla(cajaGeo(.09, .12, .12), matLaton); caja.position.set(sx * .235, .16, .3); motores.add(caja);
      const eje = malla(cilGeo(.015, .015, .1, 12), matAcero); eje.rotation.z = Math.PI / 2; eje.position.set(sx * .31, .16, .3); motores.add(eje);
      const sopM = malla(cajaGeo(.25, .025, .15), matNegro); sopM.position.set(sx * .14, .21, .3); motores.add(sopM);
      // cables del motor
      const cur = new T.CatmullRomCurve3([new T.Vector3(sx * .01, .17, .27), new T.Vector3(sx * .02, .26, .22), new T.Vector3(sx * .1, .26, .14)]);
      motores.add(malla(new T.TubeGeometry(cur, 20, .007, 6), new T.MeshStandardMaterial({ color: C(0xc62020), roughness: .5 })));
      const cur2 = new T.CatmullRomCurve3([new T.Vector3(sx * .01, .15, .27), new T.Vector3(sx * .04, .25, .2), new T.Vector3(sx * .12, .26, .13)]);
      motores.add(malla(new T.TubeGeometry(cur2, 20, .007, 6), new T.MeshStandardMaterial({ color: C(0x151515), roughness: .5 })));
    }
    parte(g, motores, "Micromotores N20", new T.Vector3(0, -.7, .2));

    /* Ruedas de silicona con llanta impresa */
    const ruedas = new T.Group();
    for (const sx of [-1, 1]) {
      const r = new T.Group();
      const perfil = []; const R = .17, W = .13;
      for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; perfil.push(new T.Vector2(R - .025 + Math.cos(a) * .025, Math.sin(a) * W / 2)); }
      perfil.unshift(new T.Vector2(.115, -W / 2)); perfil.push(new T.Vector2(.115, W / 2));
      const neu = malla(new T.LatheGeometry(perfil, 64), matGoma); neu.rotation.z = Math.PI / 2; r.add(neu);
      const llanta = malla(cilGeo(.118, .118, W - .01, 48), matNar); llanta.rotation.z = Math.PI / 2; r.add(llanta);
      for (let k = 0; k < 5; k++) { const hueco = malla(cilGeo(.025, .025, W + .002, 16), matNegro); hueco.rotation.z = Math.PI / 2; const a = k / 5 * Math.PI * 2; hueco.position.set(0, Math.cos(a) * .065, Math.sin(a) * .065); r.add(hueco); }
      const buje = malla(cilGeo(.03, .03, W + .02, 20), matAcero); buje.rotation.z = Math.PI / 2; r.add(buje);
      r.position.set(sx * .43, .17, .3);
      ruedas.add(r);
    }
    parte(g, ruedas, "Ruedas de silicona", new T.Vector3(.8, 0, 0));
    g.userData.ruedas = ruedas;

    /* Electrónica: ESP32, driver, regulador, botones */
    const el = new T.Group();
    const mod = malla(cajaGeo(.26, .012, .4), [matNegro, matNegro, new T.MeshStandardMaterial({ color: C(0x16181c), roughness: .5 }), matNegro, matNegro, matNegro]); mod.position.set(0, .245, -.02); el.add(mod);
    const blind = malla(cajaGeo(.22, .03, .26), [matAcero, matAcero, new T.MeshStandardMaterial({ map: texBlindaje(), metalness: .9, roughness: .3 }), matAcero, matAcero, matAcero]); blind.position.set(0, .265, .03); el.add(blind);
    const antena = malla(cajaGeo(.22, .004, .1), new T.MeshStandardMaterial({ color: C(0x1d2026), roughness: .4 })); antena.position.set(0, .253, -.17); el.add(antena);
    const zig = new T.Shape(); // antena en zigzag dorada
    const pz = []; for (let k = 0; k < 9; k++) pz.push([-.09 + k * .0225, k % 2 ? -.2 : -.15]);
    const geoZ = new T.BufferGeometry().setFromPoints(pz.map(([x, z]) => new T.Vector3(x, .256, z)));
    el.add(new T.Line(geoZ, new T.LineBasicMaterial({ color: 0xd4af37 })));
    const drv = malla(cajaGeo(.07, .015, .07), matNegro); drv.position.set(.18, .245, .12); el.add(drv);
    const regu = malla(cajaGeo(.06, .02, .05), matNegro); regu.position.set(-.18, .245, .12); el.add(regu);
    for (const [x, z] of [[-.2, -.2], [.2, -.2]]) { const c = malla(cilGeo(.025, .025, .06, 20), new T.MeshStandardMaterial({ color: C(0x1d2a5a), roughness: .35 })); c.position.set(x, .27, z); el.add(c); const tp = malla(cilGeo(.022, .022, .002, 20), matAcero); tp.position.set(x, .301, z); el.add(tp); }
    const pul = malla(cajaGeo(.06, .03, .06), matNegro); pul.position.set(-.21, .255, -.28); el.add(pul);
    const bot = malla(cilGeo(.018, .018, .02, 16), matNar); bot.position.set(-.21, .275, -.28); el.add(bot);
    const inter = malla(cajaGeo(.08, .03, .035), new T.MeshStandardMaterial({ color: C(0x22324a), roughness: .4 })); inter.position.set(.21, .255, -.28); el.add(inter);
    const pal = malla(cajaGeo(.018, .02, .015), matBlanco); pal.position.set(.2, .275, -.28); el.add(pal);
    parte(g, el, "ESP32 y electrónica", new T.Vector3(0, .5, -.2));

    /* Batería LiPo con cables y conector */
    const bat = new T.Group();
    const cuerpoB = malla(cajaGeo(.2, .07, .34), [matNegro, matNegro, new T.MeshStandardMaterial({ map: texLipo(), roughness: .45 }), matNegro, matNegro, matNegro]); cuerpoB.position.set(0, .28, .36); cuerpoB.rotation.y = Math.PI / 2 * 0; bat.add(cuerpoB);
    for (const [col, dx] of [[0xc62020, -.03], [0x141414, .03]]) {
      const cur = new T.CatmullRomCurve3([new T.Vector3(dx, .28, .16), new T.Vector3(dx * 2, .3, .1), new T.Vector3(dx * 4, .27, .14), new T.Vector3(dx * 2.5, .25, .22)]);
      bat.add(malla(new T.TubeGeometry(cur, 24, .01, 8), new T.MeshStandardMaterial({ color: C(col), roughness: .45 })));
    }
    const jst = malla(cajaGeo(.06, .03, .035), matBlanco); jst.position.set(0, .26, .54); bat.add(jst);
    parte(g, bat, "Batería LiPo", new T.Vector3(0, .8, .3));

    g.position.y = -.17;
    return g;
  }

  /* ================= MODELOS DE LOS KITS =================
     Ilustraciones de cada kit con sus piezas reales: placas, sensores, motores,
     baterías y estructuras. 1 unidad ≈ 100 mm salvo donde se indica. */
  const texPlacaColor = (semilla, fondo, pista) => tex("placac" + semilla + fondo, () => lienzo(512, 512, (g, w, h) => pintarPCB(g, w, h, { fondo, pista, semilla, chips: 2, pasivos: 8, logo: false })));
  const matPlaca = (semilla, fondo = "#123a8c", pista = "rgba(120,170,255,.45)") => new T.MeshStandardMaterial({ map: texPlacaColor(semilla, fondo, pista), roughness: .45, metalness: .15 });
  const placa = (w, d, mat, grosor = .016) => { const lado = new T.MeshStandardMaterial({ color: C(0x2a2a2a), roughness: .6 }); return malla(cajaGeo(w, grosor, d), [lado, lado, mat, lado, lado, lado]); };
  const caja = (w, h, d, col, op = {}) => malla(cajaGeo(w, h, d), new T.MeshStandardMaterial({ color: C(col), roughness: .5, metalness: 0, ...op }));
  const cil = (r, h, col, op = {}, seg = 32) => malla(cilGeo(r, r, h, seg), new T.MeshStandardMaterial({ color: C(col), roughness: .45, ...op }));
  const pines = (n, paso = .025) => { const gg = new T.Group(); const base = caja(n * paso, .025, .025, 0x111111); gg.add(base); for (let i = 0; i < n; i++) { const p = caja(.006, .06, .006, 0xd4af37, { metalness: 1, roughness: .3 }); p.position.set(-n * paso / 2 + paso / 2 + i * paso, .03, 0); gg.add(p); } return gg; };
  const cable = (pts, col, r = .008) => malla(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z))), 32, r, 8), new T.MeshStandardMaterial({ color: C(col), roughness: .45 }));
  const lipo = (w, h, d) => { const gg = new T.Group(); const neg = new T.MeshStandardMaterial({ color: C(0x16181c), roughness: .45 }); gg.add(malla(cajaGeo(w, h, d), [neg, neg, new T.MeshStandardMaterial({ map: texLipo(), roughness: .45 }), neg, neg, neg])); return gg; };
  const ruedaGoma = (R, W, colLlanta = NAR) => {
    const r = new T.Group(); const perfil = [];
    for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; perfil.push(new T.Vector2(R - R * .15 + Math.cos(a) * R * .15, Math.sin(a) * W / 2)); }
    perfil.unshift(new T.Vector2(R * .68, -W / 2)); perfil.push(new T.Vector2(R * .68, W / 2));
    const neu = malla(new T.LatheGeometry(perfil, 56), esGoma(new T.MeshStandardMaterial({ color: C(0x1c1d20), roughness: .62 }))); neu.rotation.z = Math.PI / 2; r.add(neu);
    const ll = cil(R * .7, W - .01, colLlanta, { roughness: .4 }, 40); ll.rotation.z = Math.PI / 2; r.add(ll);
    for (let k = 0; k < 5; k++) { const h = cil(R * .14, W + .003, 0x111111, {}, 14); h.rotation.z = Math.PI / 2; const a = k / 5 * Math.PI * 2; h.position.set(0, Math.cos(a) * R * .38, Math.sin(a) * R * .38); r.add(h); }
    const b = cil(R * .16, W + .02, 0xc5cad2, { metalness: 1, roughness: .25 }, 20); b.rotation.z = Math.PI / 2; r.add(b);
    return r;
  };
  const n20 = (sx, encoder = false) => {
    const m = new T.Group(); const acero = { metalness: 1, roughness: .28 };
    const cu = cil(.06, .2, 0xc5cad2, acero, 28); cu.rotation.z = Math.PI / 2; m.add(cu);
    const caj = caja(.09, .12, .12, 0xc9a24e, acero); caj.position.x = sx * .145; m.add(caj);
    const eje = cil(.015, .1, 0xc5cad2, acero, 12); eje.rotation.z = Math.PI / 2; eje.position.x = sx * .22; m.add(eje);
    if (encoder) { const disco = cil(.05, .012, 0x222222, {}, 24); disco.rotation.z = Math.PI / 2; disco.position.x = -sx * .12; m.add(disco); const pe = placa(.012, .13, matPlaca(3, "#0f3b26"), .13); pe.position.x = -sx * .14; m.add(pe); }
    return m;
  };

  /* ---- Piezas pequeñas comunes de los kits ---- */
  const mats = () => ({
    negro: new T.MeshStandardMaterial({ color: C(0x141518), roughness: .45, metalness: .1 }),
    acero: new T.MeshStandardMaterial({ color: C(0xc5cad2), metalness: 1, roughness: .26 }),
    aceroOsc: new T.MeshStandardMaterial({ color: C(0x5d636d), metalness: 1, roughness: .34 }),
    alu: new T.MeshStandardMaterial({ color: C(0xd3d7dd), metalness: 1, roughness: .3 }),
    laton: new T.MeshStandardMaterial({ color: C(0xc9a24e), metalness: 1, roughness: .3 }),
    cobre: new T.MeshStandardMaterial({ color: C(0xb87333), metalness: 1, roughness: .32 }),
    blanco: new T.MeshStandardMaterial({ color: C(0xf1eee6), roughness: .5 }),
    rojo: new T.MeshStandardMaterial({ color: C(0xd62f2f), roughness: .4 }),
    led: new T.MeshStandardMaterial({ color: C(0x5cff7a), emissive: C(0x22ff55), emissiveIntensity: 3, roughness: .3 }),
    ledR: new T.MeshStandardMaterial({ color: C(0xff3b2a), emissive: C(0xff2a1a), emissiveIntensity: 3, roughness: .3 }),
    lente: new T.MeshStandardMaterial({ color: C(0x1d2f7a), roughness: .08, metalness: .4 }),
    pc: new T.MeshPhysicalMaterial({ color: C(0xdfe9f2), roughness: .08, metalness: 0, transparent: true, opacity: .22, depthWrite: false, clearcoat: 1, side: T.DoubleSide }),
  });
  // Tornillo Allen visto desde arriba (cabeza con hexágono oscuro)
  const tornillo = (r, mt) => { const t = new T.Group(); t.add(malla(cilGeo(r, r, r * .55, 20), mt.acero)); const hx = malla(new T.CylinderGeometry(r * .45, r * .45, r * .2, 6), mt.negro); hx.position.y = r * .2; t.add(hx); return t; };
  // Circuito integrado con patas a los lados
  const chipIC = (w, d, mt, patas = 4) => {
    const c = new T.Group(); c.add(malla(cajaGeo(w, w * .18, d), mt.negro));
    for (const s of [-1, 1]) for (let i = 0; i < patas; i++) { const p = malla(new T.BoxGeometry(w * .12, w * .05, d / (patas * 2.2)), mt.acero); p.position.set(s * w * .55, -w * .05, -d / 2 + d / patas * (i + .5)); c.add(p); }
    return c;
  };
  // Conector JST blanco
  const jst = (n, mt) => { const c = malla(cajaGeo(.025 * n + .02, .045, .05), mt.blanco); return c; };
  // Placa con componentes: PCB texturizada, un chip y unos pasivos
  const placaComp = (w, d, semilla, fondo, pista, mt, chipW = 0) => {
    const g = new T.Group(); g.add(placa(w, d, matPlaca(semilla, fondo, pista)));
    if (chipW) { const ch = chipIC(chipW, chipW, mt, 4); ch.position.y = .02; g.add(ch); }
    return g;
  };
  // Servo MG996R: cuerpo, orejas de fijación, etiqueta y bocina en cruz
  const servoMG = (mt) => {
    const s = new T.Group();
    const cuerpo = malla(cajaGeo(.4, .37, .2), mt.negro); s.add(cuerpo);
    const orejas = malla(cajaGeo(.55, .025, .2), mt.negro); orejas.position.y = .09; s.add(orejas);
    [-.245, .245].forEach((x) => [-.05, .05].forEach((z) => { const a = malla(new T.CylinderGeometry(.016, .016, .03, 12), new T.MeshStandardMaterial({ color: 0x000000 })); a.position.set(x, .09, z); s.add(a); }));
    const et = malla(new T.BoxGeometry(.3, .16, .003), new T.MeshStandardMaterial({ color: C(0x2b3a8c), roughness: .5 })); et.position.set(0, -.04, .101); s.add(et);
    const tapa = malla(cilGeo(.075, .075, .05, 28), mt.negro); tapa.position.set(.1, .21, 0); s.add(tapa);
    const eje = malla(cilGeo(.03, .03, .04, 16), mt.laton); eje.position.set(.1, .25, 0); s.add(eje);
    const bocina = new T.Group(); [0, Math.PI / 2].forEach((a) => { const b = malla(cajaGeo(.32, .018, .045), mt.blanco); b.rotation.y = a; bocina.add(b); });
    bocina.position.set(.1, .27, 0); s.add(bocina);
    return s;
  };

  /* ================= KIT AVIÓNICA =================
     La bahía de aviónica de un cohete: tubo acoplador de fibra de vidrio (translúcido para ver
     dentro), anillo exterior, dos mamparos de contrachapado con cáncamos, varillas roscadas y el
     trineo con la electrónica. */
  function avionica() {
    const g = new T.Group(); g.partes = []; const mt = mats();
    const R = .3, L = 1.5, cy = .32;
    // tubo acoplador (translúcido) y anillo exterior: no tapan el ratón a las piezas de dentro
    const tubo = new T.Group();
    const vidrio = new T.MeshPhysicalMaterial({ color: C(0xe8efe9), roughness: .25, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide, clearcoat: .6 });
    const t1 = malla(new T.CylinderGeometry(R, R, L, 64, 1, true), vidrio); t1.rotation.x = Math.PI / 2; t1.castShadow = false; tubo.add(t1);
    const anillo = malla(new T.CylinderGeometry(R + .025, R + .025, .3, 64, 1, true), new T.MeshPhysicalMaterial({ color: C(0x1b1d22), roughness: .35, clearcoat: .7, side: T.DoubleSide })); anillo.rotation.x = Math.PI / 2; tubo.add(anillo);
    // agujero del interruptor de llave en el anillo
    const llave = malla(cilGeo(.03, .03, .03, 16), mt.acero); llave.position.set(0, R + .03, 0); tubo.add(llave);
    tubo.position.y = cy; tubo.traverse((o) => { o.raycast = () => {}; });
    parte(g, tubo, "Tubo acoplador de fibra de vidrio", new T.Vector3(0, 1.1, 0));
    // mamparos con cáncamo
    const ply = new T.MeshStandardMaterial({ color: C(0xc49a6c), roughness: .8 });
    [-1, 1].forEach((s) => {
      const m = new T.Group();
      const disco = malla(cilGeo(R - .005, R - .005, .05, 48), ply); disco.rotation.x = Math.PI / 2; m.add(disco);
      const tope = malla(cilGeo(R + .025, R + .025, .03, 48), ply); tope.rotation.x = Math.PI / 2; tope.position.z = s * .035; m.add(tope);
      const ojo = malla(new T.TorusGeometry(.06, .014, 12, 32), mt.acero); ojo.position.z = s * .12; m.add(ojo);
      const vast = malla(cilGeo(.014, .014, .07, 12), mt.acero); vast.rotation.x = Math.PI / 2; vast.position.z = s * .07; m.add(vast);
      [-.14, .14].forEach((x) => { const tu = malla(new T.CylinderGeometry(.03, .03, .025, 6), mt.acero); tu.rotation.x = Math.PI / 2; tu.position.set(x, 0, s * .06); m.add(tu); });
      m.position.set(0, cy, s * (L / 2 - .02));
      parte(g, m, "Mamparos con cáncamo", new T.Vector3(0, 0, s * .9));
    });
    // varillas roscadas
    const varillas = new T.Group();
    [-.14, .14].forEach((x) => { const v = malla(cilGeo(.012, .012, L + .1, 10), mt.acero); v.rotation.x = Math.PI / 2; v.position.set(x, cy, 0); varillas.add(v); });
    parte(g, varillas, "Varillas roscadas", new T.Vector3(0, -.5, 0));
    // trineo con la electrónica
    const e = new T.Group(); e.position.y = cy;
    const sub = (obj, nombre, dir) => { e.add(obj); obj.userData = { nombre, dir, base: obj.position.clone() }; g.partes.push(obj); };
    g.add(e);
    const tri = new T.Group(); const trineo = malla(cajaGeo(.4, .03, 1.24), ply); trineo.position.y = -.03; tri.add(trineo);
    [-.14, .14].forEach((x) => [-.5, 0, .5].forEach((z) => { const gu = malla(cilGeo(.03, .03, .05, 16), mt.blanco); gu.rotation.x = Math.PI / 2; gu.position.set(x, -.03, z); tri.add(gu); }));
    sub(tri, "Trineo de contrachapado", new T.Vector3(0, -.55, 0));
    // Arduino Nano
    const nano = new T.Group(); nano.add(placa(.18, .44, matPlaca(11)));
    const mcu = chipIC(.08, .08, mt, 8); mcu.rotation.y = Math.PI / 4; mcu.position.y = .02; nano.add(mcu);
    const usb = malla(cajaGeo(.08, .04, .06), mt.acero); usb.position.set(0, .028, -.2); nano.add(usb);
    const ledN = malla(cajaGeo(.02, .01, .015), mt.led); ledN.position.set(.05, .014, .1); nano.add(ledN);
    [-.08, .08].forEach((x) => { const p = pines(15, .028); p.rotation.y = Math.PI / 2; p.position.set(x, -.03, 0); p.rotation.z = Math.PI; nano.add(p); });
    nano.position.set(0, .04, -.25); sub(nano, "Arduino Nano", new T.Vector3(0, .55, -.1));
    // BMP280 y MPU-6050 sobre separadores
    const bmp = placaComp(.11, .13, 5, "#5a2a82", "rgba(220,170,255,.45)", mt); const sb = malla(cajaGeo(.025, .01, .025), mt.acero); sb.position.y = .014; bmp.add(sb); bmp.position.set(-.1, .03, .14);
    sub(bmp, "Barómetro BMP280", new T.Vector3(-.5, .45, 0));
    const mpu = placaComp(.16, .2, 6, "#123a8c", "rgba(120,170,255,.45)", mt, .045); mpu.position.set(.1, .03, .16);
    sub(mpu, "Acelerómetro y giroscopio MPU-6050", new T.Vector3(.5, .45, 0));
    // microSD
    const sd = new T.Group(); sd.add(placa(.2, .26, matPlaca(8))); const ra = malla(cajaGeo(.15, .02, .16), mt.acero); ra.position.y = .018; sd.add(ra); const tj = malla(cajaGeo(.11, .006, .12), new T.MeshStandardMaterial({ color: C(0x1b2a6a), roughness: .4 })); tj.position.set(0, .03, .03); sd.add(tj);
    sd.position.set(0, .03, .43); sub(sd, "Módulo microSD", new T.Vector3(0, .45, .35));
    // micro servo azul (SG90) que libera la ojiva
    const servo = new T.Group(); const azul = new T.MeshStandardMaterial({ color: C(0x2d5fd6), roughness: .35 });
    servo.add(malla(cajaGeo(.12, .2, .23), azul)); const orej = malla(cajaGeo(.12, .015, .32), azul); orej.position.y = .05; servo.add(orej);
    const brazo = malla(cajaGeo(.02, .02, .18), mt.blanco); brazo.position.set(0, .125, .05); servo.add(brazo);
    servo.rotation.y = Math.PI / 2; servo.position.set(-.1, .1, -.56); sub(servo, "Micro servo del paracaídas", new T.Vector3(-.4, .3, -.4));
    // zumbador, interruptor y batería
    const zum = new T.Group(); zum.add(malla(cilGeo(.06, .06, .05, 28), mt.negro)); const hz = malla(cilGeo(.012, .012, .052, 10), new T.MeshStandardMaterial({ color: 0x000000 })); zum.add(hz);
    zum.position.set(.12, .03, -.55); sub(zum, "Zumbador", new T.Vector3(.5, .3, -.3));
    const bat = lipo(.16, .08, .3); bat.position.set(.1, .055, -.2); bat.rotation.y = Math.PI / 2; bat.position.set(-.1, .055, .02); sub(bat, "LiPo 2S 300 mAh", new T.Vector3(-.4, .35, 0));
    // cableado
    e.add(cable([[-.1, .1, -.05], [-.05, .16, -.12], [0, .08, -.2]], 0xc62020, .006));
    e.add(cable([[-.12, .1, -.05], [-.07, .14, -.12], [-.02, .08, -.2]], 0x111111, .006));
    e.add(cable([[.06, .05, .12], [.04, .12, 0], [.03, .07, -.12]], 0xf2c200, .005));
    e.add(cable([[-.08, .05, .12], [-.05, .13, 0], [-.03, .07, -.12]], 0x2d8f3a, .005));
    e.add(cable([[0, .05, .36], [.12, .1, .2], [.05, .07, -.05]], 0x2a6fd6, .005));
    g.position.y = -.05;
    return g;
  }

  function cansat() {
    const g = new T.Group(); g.partes = [];
    const R = .33, H = 1.15;
    const est = new T.Group(); const petg = new T.MeshPhysicalMaterial({ color: C(NAR), roughness: .35, clearcoat: .5 });
    [H / 2 - .03, -H / 2 + .03, 0].forEach((y) => { const a = malla(new T.TorusGeometry(R - .02, .025, 10, 48), petg); a.rotation.x = Math.PI / 2; a.position.y = y; est.add(a); });
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const c = malla(cajaGeo(.05, H - .04, .04), petg); c.position.set(Math.cos(a) * (R - .02), 0, Math.sin(a) * (R - .02)); c.rotation.y = -a; est.add(c); }
    const tapa = malla(cilGeo(R, R, .04, 48), petg); tapa.position.y = -H / 2 - .02; est.add(tapa);
    parte(g, est, "Estructura impresa en PETG", new T.Vector3(0, 0, 0));
    const pila = new T.Group();
    const p1 = placa(.42, .42, matPlaca(21, "#0f1a14")); p1.position.y = -.25; pila.add(p1);
    const esp = caja(.2, .03, .3, 0xc5cad2, { metalness: .9, roughness: .3 }); esp.position.set(0, -.22, 0); pila.add(esp);
    const p2 = placa(.42, .42, matPlaca(22)); p2.position.y = .05; pila.add(p2);
    const bmp = placa(.1, .12, matPlaca(5, "#5a2a82", "rgba(220,170,255,.45)")); bmp.position.set(-.1, .07, .08); pila.add(bmp);
    const mpu = placa(.14, .17, matPlaca(6)); mpu.position.set(.09, .07, -.05); pila.add(mpu);
    const p3 = placa(.42, .42, matPlaca(23, "#0f3b26")); p3.position.y = .33; pila.add(p3);
    const gps = caja(.2, .05, .2, 0xc9b27a, { roughness: .6 }); gps.position.y = .37; pila.add(gps);
    const gpsT = caja(.12, .004, .12, 0xd8d8d8, { metalness: .8, roughness: .3 }); gpsT.position.y = .397; pila.add(gpsT);
    for (const [x, z] of [[.17, .17], [-.17, .17], [.17, -.17], [-.17, -.17]]) { const v = cil(.012, .7, 0xd4af37, { metalness: 1, roughness: .3 }, 10); v.position.set(x, .04, z); pila.add(v); }
    parte(g, pila, "ESP32, sensores y GPS", new T.Vector3(.9, .1, 0));
    const lora = new T.Group(); const pl = placa(.17, .17, matPlaca(9, "#0f3b26")); lora.add(pl); const bl = caja(.13, .02, .13, 0xc5cad2, { metalness: 1, roughness: .3 }); bl.position.y = .018; lora.add(bl);
    const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120; pts.push(new T.Vector3(Math.cos(t * Math.PI * 24) * .025, .03 + t * .45, Math.sin(t * Math.PI * 24) * .025)); }
    lora.add(malla(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 400, .005, 6), new T.MeshStandardMaterial({ color: C(0xd4af37), metalness: 1, roughness: .3 })));
    lora.position.set(0, .45, 0); parte(g, lora, "Radio LoRa 433 MHz", new T.Vector3(0, .8, 0));
    const bat = lipo(.25, .07, .32); bat.position.set(0, -.42, 0); parte(g, bat, "LiPo 1S 1000 mAh", new T.Vector3(0, -.7, 0));
    const para = new T.Group(); const tela = malla(new T.SphereGeometry(.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), new T.MeshStandardMaterial({ color: C(NAR), roughness: .9, side: T.DoubleSide })); para.add(tela);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; para.add(cable([[Math.cos(a) * .37, .3, Math.sin(a) * .37], [0, -.45, 0]], 0xeeeeee, .003)); }
    para.position.y = 1.05; para.scale.setScalar(.75); parte(g, para, "Paracaídas", new T.Vector3(0, .6, 0));
    g.position.y = -.25;
    return g;
  }

  /* ================= KIT ESTACIÓN DE TIERRA ================= */
  function estacion() {
    const g = new T.Group(); g.partes = []; const mt = mats();
    // trípode
    const tri = new T.Group();
    const col = malla(cilGeo(.04, .04, .9, 20), mt.aluOsc || mt.aceroOsc); col.position.y = .75; tri.add(col);
    const nudo = malla(cilGeo(.08, .08, .12, 24), mt.negro); nudo.position.y = .55; tri.add(nudo);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + .5; const pie = new T.Vector3(Math.cos(a) * .85, .02, Math.sin(a) * .85), arriba = new T.Vector3(0, .55, 0);
      const largo = pie.distanceTo(arriba); const pata = malla(cilGeo(.025, .025, largo, 12), mt.aceroOsc);
      pata.position.copy(pie).add(arriba).multiplyScalar(.5); pata.lookAt(arriba); pata.rotateX(Math.PI / 2); tri.add(pata);
      const goma = malla(cilGeo(.04, .04, .04, 14), mt.negro); goma.position.copy(pie); tri.add(goma);
    }
    parte(g, tri, "Trípode", new T.Vector3(0, -.4, 0));
    // pan-tilt: servo de giro, soporte en U de aluminio y servo de elevación
    const pt = new T.Group();
    const base = malla(cajaGeo(.5, .03, .32), mt.alu); base.position.y = 1.22; pt.add(base);
    const s1 = servoMG(mt); s1.rotation.z = 0; s1.position.set(-.1, 1.42, 0); pt.add(s1);
    const u = new T.Group(); const pl = malla(cajaGeo(.62, .025, .26), mt.alu); u.add(pl);
    [-.3, .3].forEach((x) => { const lado = malla(cajaGeo(.025, .42, .26), mt.alu); lado.position.set(x, .21, 0); u.add(lado); });
    u.position.set(0, 1.71, 0); pt.add(u);
    const s2 = servoMG(mt); s2.rotation.z = Math.PI / 2; s2.position.set(-.42, 1.95, 0); pt.add(s2);
    parte(g, pt, "Pan-tilt con dos servos MG996R", new T.Vector3(0, .1, 0));
    // antena Yagi: brazo cuadrado de aluminio, 7 elementos, dipolo con su caja y el coaxial
    const yagi = new T.Group();
    const boom = malla(cajaGeo(2.5, .06, .06), mt.alu); yagi.add(boom);
    const largos = [.82, .74, .68, .65, .62, .6, .58];
    largos.forEach((l, i) => {
      const x = -1.12 + i * .37;
      if (i === 1) { // dipolo partido con la caja de alimentación
        [-1, 1].forEach((s) => { const e = malla(cilGeo(.012, .012, l * .55, 10), mt.alu); e.rotation.x = Math.PI / 2; e.position.set(x, 0, s * (l * .275 + .03)); yagi.add(e); });
        const cj = malla(cajaGeo(.1, .09, .1), mt.negro); cj.position.set(x, -.06, 0); yagi.add(cj);
      } else { const e = malla(cilGeo(.012, .012, l * 1.15, 10), mt.alu); e.rotation.x = Math.PI / 2; e.position.set(x, 0, 0); yagi.add(e); }
      const clip = malla(cajaGeo(.05, .08, .05), mt.negro); clip.position.set(x, 0, 0); yagi.add(clip);
    });
    yagi.add(cable([[-.75, -.1, 0], [-.4, -.09, .04], [0, -.09, .04], [.2, -.25, .05]], 0x111111, .014));
    yagi.position.set(0, 2.18, 0); yagi.rotation.z = .3; parte(g, yagi, "Antena Yagi de 7 elementos", new T.Vector3(0, .7, 0));
    // caja con el ESP32 y la pantalla OLED
    const caja2 = new T.Group(); const bx = malla(cajaGeo(.7, .24, .46), new T.MeshPhysicalMaterial({ color: C(0x1d2026), roughness: .5, clearcoat: .3 })); caja2.add(bx);
    const pant = placa(.28, .15, new T.MeshStandardMaterial({ map: tex("oled", () => lienzo(256, 128, (c, w, h) => { c.fillStyle = "#02040a"; c.fillRect(0, 0, w, h); c.fillStyle = "#7fd3ff"; c.font = "700 22px monospace"; c.fillText("RSSI -97", 16, 40); c.fillText("SNR  8.5", 16, 72); c.fillText("AZ 212 EL 34", 16, 104); })), emissive: C(0x223344), emissiveIntensity: .6 }), .01);
    pant.rotation.x = Math.PI / 2; pant.position.set(-.12, .02, .231); caja2.add(pant);
    [.16, .24].forEach((x, i) => { const b = malla(cilGeo(.025, .025, .02, 16), i ? mt.rojo : mt.negro); b.rotation.x = Math.PI / 2; b.position.set(x, .02, .235); caja2.add(b); });
    const led = malla(cilGeo(.012, .012, .01, 12), mt.led); led.rotation.x = Math.PI / 2; led.position.set(.2, -.06, .233); caja2.add(led);
    const sma = malla(cilGeo(.025, .025, .06, 6), mt.laton); sma.position.set(.25, .15, -.1); caja2.add(sma);
    [[-.3, .08], [.3, .08], [-.3, -.08], [.3, -.08]].forEach(([x, z]) => { const t = tornillo(.018, mt); t.position.set(x, .12, z * 2.4); caja2.add(t); });
    caja2.position.set(.75, .12, .55); caja2.rotation.y = -.5;
    caja2.add(cable([[.25, .17, -.1], [.25, .45, -.3], [-.3, 1.1, -.7]], 0x111111, .014));
    parte(g, caja2, "Caja con ESP32 y pantalla OLED", new T.Vector3(.5, -.1, .4));
    g.position.y = -1;
    return g;
  }

  /* ================= KIT MICROMOUSE =================
     El robot en una casilla del laberinto reglamentario (18 cm, paredes rojas con el canto
     blanco): el suelo y las paredes son decorado, no piezas. */
  function micromouse() {
    const g = new T.Group(); g.partes = []; const mt = mats();
    // la casilla
    const lab = new T.Group();
    const suelo = malla(cajaGeo(1.4, .03, 1.4), new T.MeshStandardMaterial({ color: C(0x16171a), roughness: .85 })); suelo.position.y = -.015; lab.add(suelo);
    const pared = (L, rot, x, z) => { const p = new T.Group(); const lado = malla(cajaGeo(L, .36, .08), new T.MeshStandardMaterial({ color: C(0xb3261e), roughness: .6 })); lado.position.y = .18; p.add(lado); const tope = malla(cajaGeo(L, .012, .08), mt.blanco); tope.position.y = .366; p.add(tope); p.rotation.y = rot; p.position.set(x, 0, z); lab.add(p); };
    pared(1.4, 0, 0, -.66); pared(1.4, Math.PI / 2, -.66, 0);
    [[-.66, -.66], [.66, -.66], [-.66, .66]].forEach(([x, z]) => { const po = malla(cajaGeo(.1, .38, .1), mt.blanco); po.position.set(x, .19, z); lab.add(po); });
    lab.traverse((o) => { o.raycast = () => {}; }); g.add(lab);
    const r = new T.Group(); r.position.set(.08, 0, .1); r.rotation.y = -.45; g.add(r);
    const sub = (obj, nombre, dir) => { r.add(obj); obj.userData = { nombre, dir, base: obj.position.clone() }; g.partes.push(obj); };
    // PCB con huecos para las ruedas
    const s = new T.Shape();
    const P = [[-.3, .46], [.3, .46], [.3, .3], [.44, .3], [.44, .02], [.3, .02], [.3, -.18], [.2, -.4], [0, -.48], [-.2, -.4], [-.3, -.18], [-.3, .02], [-.44, .02], [-.44, .3], [-.3, .3]];
    s.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(([x, y]) => s.lineTo(x, y)); s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth: .016, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2 });
    { const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + .46) / .92, (pos.getY(i) + .52) / .98); }
    const pcb = new T.Mesh(geo, [new T.MeshPhysicalMaterial({ map: texPlacaColor(31, "#0d0f12", "rgba(253,114,9,.35)"), roughness: .35, clearcoat: .6 }), new T.MeshStandardMaterial({ color: C(0x6b5b3a) })]); pcb.castShadow = pcb.receiveShadow = true; pcb.rotation.x = Math.PI / 2; pcb.position.y = .2;
    const chas = new T.Group(); chas.add(pcb);
    [[-.24, .4], [.24, .4], [-.2, -.3], [.2, -.3]].forEach(([x, z]) => { const t = tornillo(.022, mt); t.position.set(x, .205, z); chas.add(t); });
    sub(chas, "PCB del robot", new T.Vector3(0, 0, 0));
    // tres sensores ToF: frente y diagonales
    const tof = new T.Group();
    [[0, -.47, 0], [-.27, -.3, Math.PI / 4], [.27, -.3, -Math.PI / 4]].forEach(([x, z, a]) => { const t = new T.Group(); const p = placa(.13, .1, matPlaca(41, "#5a2a82", "rgba(220,170,255,.45)")); p.rotation.x = Math.PI / 2; t.add(p);
      const v = malla(cajaGeo(.05, .03, .02), mt.negro); v.position.z = -.012; t.add(v); [-.012, .012].forEach((dx) => { const l = malla(cilGeo(.007, .007, .01, 10), mt.lente); l.rotation.x = Math.PI / 2; l.position.set(dx, 0, -.025); t.add(l); });
      t.position.set(x, .26, z); t.rotation.y = a; tof.add(t); });
    sub(tof, "3 sensores de distancia VL53L0X", new T.Vector3(0, .3, -.4));
    const mot = new T.Group(); [-1, 1].forEach((sx) => { const m = n20(sx, true); m.position.set(sx * .17, .13, .16); mot.add(m); });
    sub(mot, "Motores N20 con encoder", new T.Vector3(0, -.4, 0));
    const ru = new T.Group(); [-1, 1].forEach((sx) => { const w = ruedaGoma(.13, .1); w.position.set(sx * .37, .13, .16); ru.add(w); });
    sub(ru, "Ruedas", new T.Vector3(.55, 0, 0));
    // ESP32-WROOM con su lata metálica y antena, driver, giroscopio, botones y LEDs
    const el = new T.Group();
    const wroom = new T.Group(); wroom.add(placa(.18, .25, new T.MeshStandardMaterial({ color: C(0x1a1a1a), roughness: .5 }), .012)); const lata = malla(cajaGeo(.15, .025, .17), mt.acero); lata.position.set(0, .018, .03); wroom.add(lata);
    const ant = malla(new T.BoxGeometry(.14, .002, .05), mt.laton); ant.position.set(0, .008, -.09); wroom.add(ant);
    wroom.position.set(0, .225, .05); el.add(wroom);
    const drv = chipIC(.08, .08, mt, 6); drv.position.set(.17, .225, .22); el.add(drv);
    const giro = chipIC(.05, .05, mt, 3); giro.position.set(-.17, .222, -.1); el.add(giro);
    [-.1, .1].forEach((x, i) => { const b = new T.Group(); b.add(malla(cajaGeo(.06, .025, .06), mt.acero)); const bt = malla(cilGeo(.018, .018, .02, 14), i ? mt.rojo : mt.negro); bt.position.y = .02; b.add(bt); b.position.set(x, .225, .36); el.add(b); });
    [-.06, 0, .06].forEach((x, i) => { const l = malla(cajaGeo(.03, .015, .02), i === 1 ? mt.ledR : mt.led); l.position.set(x, .224, -.2); el.add(l); });
    sub(el, "ESP32 y driver", new T.Vector3(0, .45, 0));
    const bat = lipo(.14, .06, .3); bat.position.set(0, .27, .3); bat.rotation.y = Math.PI / 2; const bg = new T.Group(); bg.add(bat);
    bg.add(cable([[-.1, .27, .3], [-.18, .3, .22], [-.2, .24, .12]], 0xc62020, .007)); bg.add(cable([[-.1, .26, .32], [-.2, .29, .24], [-.22, .24, .14]], 0x111111, .007));
    sub(bg, "LiPo 2S", new T.Vector3(0, .6, .25));
    return g;
  }

  /* ================= KIT MINISUMO =================
     10 × 10 cm y 500 g: chasis bajo de PETG sobre una placa de lastre de acero, cuchilla de acero
     en ángulo delante, ruedas de silicona dentro del ancho reglamentario y la PCB encima. */
  function minisumo() {
    const g = new T.Group(); g.partes = []; const mt = mats();
    const petg = new T.MeshPhysicalMaterial({ color: C(0x1d1f24), roughness: .5, clearcoat: .2 });
    const ch = new T.Group();
    const lastre = malla(cajaGeo(.6, .05, .7), mt.aceroOsc); lastre.position.set(0, .05, .07); ch.add(lastre);
    const cuerpo = malla(cajaGeo(.56, .2, .62), petg); cuerpo.position.set(0, .18, .1); ch.add(cuerpo);
    const frente = malla(cajaGeo(.9, .16, .1), petg); frente.position.set(0, .14, -.25); ch.add(frente);
    const trasera = malla(cajaGeo(.9, .14, .08), petg); trasera.position.set(0, .13, .42); ch.add(trasera);
    [-.3, .3].forEach((x) => { const v = malla(cajaGeo(.1, .05, .03), new T.MeshStandardMaterial({ color: 0x050506 })); v.position.set(x * .6, .16, -.3); ch.add(v); }); // ventanas de los sensores
    [-1, 1].forEach((s) => { const f = malla(cajaGeo(.04, .012, .1), mt.naranja || new T.MeshStandardMaterial({ color: C(NAR) })); f.position.set(s * .42, .225, -.25); ch.add(f); });
    sub0(g, ch, "Chasis impreso y PCB", new T.Vector3(0, 0, 0));
    function sub0(gr, obj, nombre, dir) { parte(gr, obj, nombre, dir); }
    // cuchilla de acero inclinada, con tornillos avellanados
    const cu = new T.Group(); const hoja = malla(cajaGeo(.9, .016, .26), new T.MeshStandardMaterial({ color: C(0xe3e6ea), metalness: .85, roughness: .22 }));
    cu.add(hoja); [-.3, 0, .3].forEach((x) => { const t = malla(cilGeo(.018, .012, .01, 16), mt.acero); t.position.set(x, .01, .08); cu.add(t); });
    cu.rotation.x = -.6; cu.position.set(0, .085, -.4);
    parte(g, cu, "Cuchilla de acero", new T.Vector3(0, -.05, -.45));
    const mot = new T.Group(); [-1, 1].forEach((sx) => { const m = n20(sx); m.position.set(sx * .2, .17, .12); mot.add(m); });
    parte(g, mot, "Micromotores N20", new T.Vector3(0, -.45, 0));
    const ru = new T.Group(); [-1, 1].forEach((sx) => { const w = ruedaGoma(.17, .13); w.position.set(sx * .385, .17, .12); ru.add(w); });
    parte(g, ru, "Ruedas de silicona", new T.Vector3(.5, 0, 0));
    const sen = new T.Group(); [-.18, .18].forEach((x) => { const t = new T.Group(); const p = placa(.12, .1, matPlaca(41, "#5a2a82", "rgba(220,170,255,.45)")); p.rotation.x = Math.PI / 2; t.add(p); const v = malla(cajaGeo(.05, .03, .02), mt.negro); v.position.z = -.012; t.add(v); [-.012, .012].forEach((dx) => { const l = malla(cilGeo(.007, .007, .01, 10), mt.lente); l.rotation.x = Math.PI / 2; l.position.set(dx, 0, -.025); t.add(l); }); t.position.set(x, .16, -.19); sen.add(t); });
    parte(g, sen, "Sensores de rival VL53L0X", new T.Vector3(0, .25, -.35));
    const lin = new T.Group(); [-.38, .38].forEach((x) => { const q = malla(cajaGeo(.06, .03, .06), mt.negro); q.position.set(x, .06, -.25); lin.add(q); });
    parte(g, lin, "Sensores de línea QRE1113", new T.Vector3(0, -.35, -.2));
    // PCB superior con Nano, driver, módulo de arranque, interruptor y LEDs
    const el = new T.Group();
    const pcb = placa(.58, .72, new T.MeshPhysicalMaterial({ map: texPlacaColor(51, "#0d0f12", "rgba(253,114,9,.35)"), roughness: .35, clearcoat: .6 })); pcb.position.set(0, .3, .08); el.add(pcb);
    [[-.25, -.24], [.25, -.24], [-.25, .4], [.25, .4]].forEach(([x, z]) => { const t = tornillo(.02, mt); t.position.set(x, .31, z); el.add(t); });
    const nano = new T.Group(); nano.add(placa(.17, .42, matPlaca(11))); const mcu = chipIC(.07, .07, mt, 8); mcu.rotation.y = Math.PI / 4; mcu.position.y = .02; nano.add(mcu); const usb = malla(cajaGeo(.07, .035, .05), mt.acero); usb.position.set(0, .025, .2); nano.add(usb);
    nano.position.set(-.16, .33, .08); el.add(nano);
    const drv = placaComp(.14, .12, 52, "#7a1d1d", "rgba(255,150,150,.4)", mt, .05); drv.position.set(.15, .33, .25); el.add(drv);
    const ir = new T.Group(); ir.add(placa(.14, .14, matPlaca(52, "#0f3b26"))); const rec = malla(cajaGeo(.06, .07, .05), mt.negro); rec.position.y = .04; ir.add(rec); const dom = malla(new T.SphereGeometry(.025, 16, 10), new T.MeshStandardMaterial({ color: C(0x111111), roughness: .1 })); dom.position.set(0, .05, -.03); ir.add(dom);
    ir.position.set(.15, .33, -.12); el.add(ir);
    const intr = new T.Group(); intr.add(malla(cajaGeo(.08, .04, .04), mt.negro)); const pal = malla(cajaGeo(.015, .04, .015), mt.acero); pal.position.set(.015, .035, 0); pal.rotation.z = -.4; intr.add(pal); intr.position.set(.2, .33, .04); el.add(intr);
    [0, .05].forEach((z, i) => { const l = malla(cajaGeo(.03, .015, .02), i ? mt.ledR : mt.led); l.position.set(.06, .315, z - .2); el.add(l); });
    parte(g, el, "Arduino Nano y módulo de arranque IR", new T.Vector3(0, .5, 0));
    const bg = new T.Group(); const bat = lipo(.3, .07, .16); bat.position.set(-.05, .37, .36); bg.add(bat);
    bg.add(cable([[.11, .37, .36], [.2, .4, .3], [.22, .34, .22]], 0xc62020, .008)); bg.add(cable([[.11, .36, .38], [.22, .39, .33], [.25, .34, .24]], 0x111111, .008));
    const xt = malla(cajaGeo(.05, .04, .07), new T.MeshStandardMaterial({ color: C(0xe8c21a), roughness: .5 })); xt.position.set(.23, .34, .2); bg.add(xt);
    parte(g, bg, "LiPo 2S 450 mAh", new T.Vector3(.2, .6, .3));
    g.position.y = -.15;
    return g;
  }

  /* ================= KITS ANTWEIGHT (150 g) =================
     Cuña con elevador: carcasa de TPU naranja con tapa de policarbonato transparente, ruedas más
     altas que el chasis (puede luchar del revés) y un elevador de titanio delante.
     Spinner: chasis negro en U, motor brushless exterior en la boca y barra de acero encima, que gira. */
  function antweight({ spinner = false } = {}) {
    const g = new T.Group(); g.partes = []; const mt = mats();
    const tpu = new T.MeshPhysicalMaterial({ color: C(spinner ? 0x1d1f24 : NAR), roughness: .55, clearcoat: .2 });
    const ch = new T.Group();
    if (!spinner) {
      // perfil lateral de cuña (z hacia delante es negativo)
      const pf = new T.Shape(); pf.moveTo(-.5, .015); pf.lineTo(-.15, .22); pf.lineTo(.42, .22); pf.lineTo(.46, .18); pf.lineTo(.46, .02); pf.lineTo(.42, 0); pf.lineTo(-.48, 0); pf.closePath();
      const cuerpo = malla(new T.ExtrudeGeometry(pf, { depth: .56, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 3 }), tpu);
      cuerpo.rotation.y = -Math.PI / 2; cuerpo.position.set(.28, 0, 0); ch.add(cuerpo);
    } else {
      const base = malla(cajaGeo(.56, .04, .86), new T.MeshStandardMaterial({ color: C(0x2a2d33), metalness: .7, roughness: .35 })); base.position.set(0, .04, .1); ch.add(base);
      [-1, 1].forEach((s) => { const lado = malla(cajaGeo(.07, .2, 1.0), tpu); lado.position.set(s * .245, .12, .03); ch.add(lado); });
      const tras = malla(cajaGeo(.56, .2, .08), tpu); tras.position.set(0, .12, .5); ch.add(tras);
      const puente = malla(cajaGeo(.56, .16, .07), tpu); puente.position.set(0, .1, -.08); ch.add(puente);
    }
    // tapa transparente con tornillos
    const tapa = malla(cajaGeo(spinner ? .56 : .5, .012, spinner ? .5 : .52), mt.pc); tapa.position.set(0, spinner ? .23 : .232, spinner ? .22 : .16); tapa.raycast = () => {}; ch.add(tapa);
    [[-.22, -.06], [.22, -.06], [-.22, .4], [.22, .4]].forEach(([x, z]) => { const t = tornillo(.016, mt); t.position.set(x, .24, z + (spinner ? .0 : -.02)); ch.add(t); });
    const inter = new T.Group(); inter.add(malla(cilGeo(.045, .045, .03, 20), mt.rojo)); const asa = malla(cajaGeo(.07, .03, .02), mt.rojo); asa.position.y = .03; inter.add(asa);
    inter.position.set(.16, .25, .38); ch.add(inter);
    parte(g, ch, spinner ? "Chasis de TPU" : "Chasis de TPU", new T.Vector3(0, 0, 0));
    const ru = new T.Group(); [-1, 1].forEach((sx) => { const w = ruedaGoma(.17, .11, spinner ? NAR : 0x1d1f24); w.position.set(sx * .355, .17, .24); ru.add(w); });
    parte(g, ru, "Ruedas de TPU", new T.Vector3(.5, 0, 0));
    const mot = new T.Group(); [-1, 1].forEach((sx) => { const m = n20(sx); m.scale.setScalar(.85); m.position.set(sx * .16, .17, .24); mot.add(m); });
    parte(g, mot, "Micromotores N20", new T.Vector3(0, -.4, 0));
    // electrónica bajo la tapa
    const mal = new T.Group(); mal.add(placa(.2, .26, matPlaca(61, "#14161a"))); const ic = chipIC(.05, .05, mt, 4); ic.position.y = .02; mal.add(ic);
    mal.add(cable([[-.085, .012, .11], [-.1, .08, .14], [-.14, .15, .19]], 0x111111, .004));
    mal.position.set(-.1, .12, spinner ? .3 : .05); parte(g, mal, "Malenki Nano (receptor y variadores)", new T.Vector3(0, .55, 0));
    if (spinner) {
      // motor exterior: campana con ranuras, bobinado de cobre y la barra con dientes
      const arma = new T.Group();
      const soporte = malla(cajaGeo(.4, .03, .24), mt.alu); soporte.position.y = .07; arma.add(soporte);
      const est = malla(cilGeo(.11, .11, .06, 28), mt.cobre); est.position.y = .11; arma.add(est);
      const campana = malla(cilGeo(.13, .13, .1, 36), new T.MeshStandardMaterial({ color: C(0x2a2d33), metalness: .85, roughness: .28 })); campana.position.y = .19; arma.add(campana);
      const rotor = new T.Group(); rotor.position.y = .25;
      const barra = malla(cajaGeo(1.02, .045, .13), new T.MeshStandardMaterial({ color: C(0xd6dade), metalness: .9, roughness: .22 })); rotor.add(barra);
      [-1, 1].forEach((s) => { const d = malla(cajaGeo(.08, .06, .14), new T.MeshStandardMaterial({ color: C(0x8f959e), metalness: 1, roughness: .3 })); d.position.set(s * .48, 0, s * .01); rotor.add(d); });
      [[-.05, -.03], [.05, -.03], [-.05, .03], [.05, .03]].forEach(([x, z]) => { const t = tornillo(.014, mt); t.position.set(x, .025, z); rotor.add(t); });
      arma.add(rotor); arma.position.set(0, 0, -.34);
      parte(g, arma, "Arma: brushless y barra de acero", new T.Vector3(0, .55, -.2));
      g.userData.animar = (t, desp) => { rotor.rotation.y = t * 2.2; };
      const esc = malla(cajaGeo(.12, .05, .2), new T.MeshStandardMaterial({ color: C(0x2a6fd6), roughness: .3, clearcoat: .5 })); esc.position.set(.12, .1, .2);
      const bat = lipo(.24, .06, .13); bat.position.set(.06, .12, .4); const bg = new T.Group(); bg.add(esc); bg.add(bat);
      parte(g, bg, "LiPo 2S 300 mAh", new T.Vector3(.35, .5, .3));
    } else {
      // elevador: placa de titanio sobre la cuña, dos brazos y el eje con su engranaje
      const el = new T.Group(); const ti = new T.MeshStandardMaterial({ color: C(0x9aa1ab), metalness: .9, roughness: .3 });
      const pala = malla(cajaGeo(.5, .014, .42), ti); pala.rotation.x = -.54; pala.position.set(0, .14, -.33); el.add(pala);
      [-.2, .2].forEach((x) => { const b = malla(cajaGeo(.025, .05, .55), ti); b.position.set(x, .275, .02); b.rotation.x = -.08; el.add(b); });
      const eje = malla(cilGeo(.02, .02, .5, 14), mt.acero); eje.rotation.z = Math.PI / 2; eje.position.set(0, .29, .3); el.add(eje);
      const eng = malla(cilGeo(.06, .06, .03, 24), mt.laton); eng.rotation.z = Math.PI / 2; eng.position.set(.06, .29, .3); el.add(eng);
      const m = n20(1); m.scale.setScalar(.7); m.position.set(-.05, .2, .3); el.add(m);
      parte(g, el, "Elevador con motor N20", new T.Vector3(0, .45, -.25));
      const bat = lipo(.22, .05, .12); bat.position.set(.13, .1, .1); parte(g, bat, "LiPo 2S 180 mAh", new T.Vector3(.4, .5, .2));
    }
    return g;
  }

  /* ================= Entorno (luz y reflejos) =================
     Un estudio fotográfico pequeño hecho con paneles que emiten luz (valores por
     encima de 1, como un HDR): softbox principal, relleno frío, tiras de contorno
     y un toque naranja del club. Se pasa por PMREM para que los metales, el barniz
     y el cristal lo reflejen con el desenfoque correcto según su rugosidad.
     "espacio" es para la portada: fondo negro, el Sol y la Tierra debajo. */
  const _entornos = new WeakMap();
  function entorno(renderer, tono = "estudio") {
    let porRender = _entornos.get(renderer); if (!porRender) _entornos.set(renderer, (porRender = {}));
    if (porRender[tono]) return porRender[tono];
    const esc = new T.Scene();
    const emisor = (col, k) => { const m = new T.MeshBasicMaterial({ color: col, side: T.DoubleSide, toneMapped: false }); m.color.multiplyScalar(k); return m; };
    const panel = (w, h, pos, col, k, mira = [0, 0, 0]) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), emisor(col, k)); p.position.set(...pos); p.lookAt(...mira); esc.add(p); return p; };
    const disco = (r, pos, col, k) => { const p = new T.Mesh(new T.CircleGeometry(r, 32), emisor(col, k)); p.position.set(...pos); p.lookAt(0, 0, 0); esc.add(p); return p; };
    // sala: degradado vertical (suelo, horizonte, techo)
    const sala = new T.SphereGeometry(30, 48, 24), cols = [], pos = sala.attributes.position;
    const espacio = tono === "espacio", claro = tono === "claro";
    // nunca negro puro: el formato HDR de PMREM (RGBE) da NaN con ceros exactos en algunas GPU
    const cA = new T.Color(espacio ? 0x030407 : claro ? 0xbfc3ca : 0x0c0d10), cH = new T.Color(espacio ? 0x070a12 : claro ? 0xe9e7e2 : 0x1d2027), cS = new T.Color(espacio ? 0x040507 : claro ? 0x6d6a66 : 0x08090b);
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 30; const c = y > 0 ? cH.clone().lerp(cA, Math.min(1, y * 1.6)) : cH.clone().lerp(cS, Math.min(1, -y * 3)); cols.push(c.r, c.g, c.b); }
    sala.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    esc.add(new T.Mesh(sala, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true, toneMapped: false })));
    if (espacio) {
      // Sol (misma dirección que en escena.js) y la Tierra iluminada debajo
      const S = new T.Vector3(-0.55, 0.42, 0.72).normalize().multiplyScalar(20);
      disco(1.1, [S.x, S.y, S.z], 0xfff4e0, 40);
      // (sin materiales transparentes: en el formato HDR de PMREM la transparencia estropea el brillo)
      const tierra = new T.Mesh(new T.SphereGeometry(14, 48, 24), new T.MeshBasicMaterial({ color: new T.Color(0x4f72a8).multiplyScalar(.75), toneMapped: false }));
      tierra.position.set(9, -24, -6); esc.add(tierra);
    } else {
      const k = claro ? 1.4 : 1;
      panel(9, 6, [7, 8, 7], 0xfff4e8, 7 * k);         // softbox principal, arriba a la derecha
      panel(10, 4, [0, 13, 0], 0xffffff, 2.6 * k);      // cenital
      panel(7, 7, [-11, 2.5, 4], 0xcfe0ff, 1.6 * k);    // relleno frío
      panel(1.4, 10, [-6, 3, -10], 0xffffff, 7 * k);    // tiras de contorno detrás
      panel(1.4, 10, [9, 3, -8], 0xffffff, 5.5 * k);
      panel(5, 1.5, [-9, -1.2, -3], NAR, 2.4);          // reflejo naranja del club
      panel(16, 16, [0, -6, 0], 0x2b2d33, .6 * k, [0, 0, 0]); // suelo que devuelve algo de luz
    }
    let res = null;
    try { const pm = new T.PMREMGenerator(renderer); res = pm.fromScene(esc, .035).texture; pm.dispose(); } catch (e) { res = null; }
    esc.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return (porRender[tono] = res);
  }

  /* ================= Visor interactivo ================= */
  function visor(canvas, op = {}) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!op.captura });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = op.exposicion || 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.physicallyCorrectLights = false;
    const escena = new T.Scene();
    if (!op.sinEntorno) escena.environment = entorno(renderer, op.tono || "estudio");
    const cam = new T.PerspectiveCamera(op.fov || 30, 1, .05, 100);
    // luz principal (la que da sombras), relleno frío y contraluz naranja: el estudio del entorno pone el resto
    const sol = new T.DirectionalLight(0xfff3e6, op.sinEntorno ? 2.6 : 1.9); sol.position.set(4, 7, 5); sol.castShadow = true;
    const grande = Math.min(innerWidth, innerHeight) > 500;
    sol.shadow.mapSize.set(grande ? 2048 : 1024, grande ? 2048 : 1024); sol.shadow.bias = -.0004; sol.shadow.normalBias = .012;
    escena.add(sol, sol.target);
    const relleno = new T.DirectionalLight(0x8fb4ff, op.sinEntorno ? .6 : .22); relleno.position.set(-5, 1, -3); escena.add(relleno);
    const borde = new T.DirectionalLight(NAR, op.borde ?? .55); borde.position.set(-3, 3, -6); escena.add(borde);
    if (op.sinEntorno) escena.add(new T.AmbientLight(0xffffff, .15));
    const piv = new T.Group(); escena.add(piv);
    /* Suelo invisible que solo recoge la sombra, y una sombra de contacto difusa debajo */
    const sombraSuelo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: .34 }));
    sombraSuelo.rotation.x = -Math.PI / 2; sombraSuelo.receiveShadow = true; sombraSuelo.visible = false; escena.add(sombraSuelo);
    const contacto = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texContacto(), transparent: true, depthWrite: false, color: 0x000000, opacity: .55, toneMapped: false }));
    contacto.rotation.x = -Math.PI / 2; contacto.visible = false; escena.add(contacto);
    let modelo = null, despiece = 0, desp = 0;
    let rotY = op.rotY ?? .6, rotX = op.rotX ?? .15, vY = 0, auto = op.auto !== false, arrastrando = false, px = 0, py = 0;
    const dist0 = op.distancia || 5.5; let dist = dist0, tam = null;
    /* Distancia para que el modelo quepa entero, tenga la forma que tenga el visor y lo mire
       desde donde lo mire. Se usa el radio del modelo alrededor de su eje de giro, así al girarlo
       ninguna esquina se sale del encuadre y la cámara nunca puede quedar dentro del modelo. */
    let radioGiro = 0, altoMax = 0, distFit = dist0;
    const fit = (el) => {
      const tv = Math.tan((op.fov || 30) * Math.PI / 360), th = tv * (cam.aspect || 1);
      const vertical = altoMax * Math.abs(Math.cos(el)) + radioGiro * Math.abs(Math.sin(el));
      return Math.max(dist0 * .5, Math.max(radioGiro / th, vertical / tv) * 1.04 + radioGiro * .25);
    };
    const ajustarDist = () => { if (tam) dist = distFit = fit(rotX); };
    const etiquetas = op.etiquetas || null;
    const poner = (m) => {
      if (modelo) piv.remove(modelo);
      modelo = m; acabado(m); piv.add(m);
      const caja = new T.Box3().setFromObject(m); tam = caja.getSize(new T.Vector3());
      radioGiro = Math.hypot(Math.max(-caja.min.x, caja.max.x), Math.max(-caja.min.z, caja.max.z));
      altoMax = Math.max(Math.abs(caja.max.y - (op.mirarY || 0)), Math.abs(caja.min.y - (op.mirarY || 0)));
      ajustarDist();
      // sombras: la cámara de sombras abarca justo el modelo para que sean nítidas
      const radio = caja.getBoundingSphere(new T.Sphere()).radius;
      const sc = sol.shadow.camera; sc.left = sc.bottom = -radio * 1.25; sc.right = sc.top = radio * 1.25; sc.near = .05; sc.far = radio * 12; sc.updateProjectionMatrix();
      sol.position.set(4, 7, 5).normalize().multiplyScalar(radio * 5); sol.target.position.set(0, 0, 0);
      const suelo = op.suelo ?? m.userData.suelo !== false;
      sombraSuelo.visible = contacto.visible = suelo;
      if (suelo) {
        sombraSuelo.position.y = caja.min.y - .001; sombraSuelo.scale.setScalar(radio * 8);
        contacto.position.y = caja.min.y; const hu = Math.max(tam.x, tam.z) * 1.25; contacto.scale.set(hu, hu, 1);
      }
      const vistos = new Set();
      m.partes.forEach((p) => { p.userData.conEtiqueta = !!p.userData.nombre && !p.userData.sinEtiqueta && !vistos.has(p.userData.nombre); if (p.userData.nombre) vistos.add(p.userData.nombre); });
      m.updateMatrixWorld(true);
      m.partes.forEach((p) => { const c = new T.Box3().setFromObject(p).getCenter(new T.Vector3()); p.userData.centro = p.worldToLocal(c); });
      if (etiquetas) etiquetas.innerHTML = m.partes.filter((p) => p.userData.conEtiqueta).map((p, i) => `<span data-i="${i}">${nom(p.userData.nombre)}</span>`).join("");
    };
    const ajustar = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); ajustarDist(); };
    new ResizeObserver(ajustar).observe(canvas); ajustar();
    if (op.interactivo) {
      canvas.style.touchAction = "pan-y";
      canvas.addEventListener("pointerdown", (e) => { arrastrando = true; px = e.clientX; py = e.clientY; auto = false; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener("pointermove", (e) => { if (!arrastrando) return; vY = (e.clientX - px) * .008; rotY += vY; rotX = Math.max(-.6, Math.min(.9, rotX + (e.clientY - py) * .005)); px = e.clientX; py = e.clientY; });
      canvas.addEventListener("pointerup", () => { arrastrando = false; });
    }
    /* Al pasar el ratón: el modelo se gira hacia el cursor (abrirAlPasar lo abriría un poco; ya no se usa) y
       la pieza que tocas se ilumina y dice su nombre */
    let sobre = false, mxN = 0, myN = 0, tilt = 0, tiltX = 0, resaltada = null;
    const rc = new T.Raycaster(), pm = new T.Vector2();
    const rotulo = document.createElement("span");
    rotulo.className = "rotulo-3d";
    if (op.hover !== false && canvas.parentElement) { canvas.parentElement.style.position ||= "relative"; canvas.parentElement.appendChild(rotulo); }
    const marcar = (p, on) => p && p.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (!m.emissive) return; if (on) { m.userData.em = m.emissive.getHex(); m.userData.ei = m.emissiveIntensity; m.emissive.setHex(0xfd7209); m.emissiveIntensity = .35; } else if (m.userData.em !== undefined) { m.emissive.setHex(m.userData.em); m.emissiveIntensity = m.userData.ei; } }); });
    if (op.hover !== false) {
      canvas.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const r = canvas.getBoundingClientRect();
        mxN = (e.clientX - r.left) / r.width * 2 - 1; myN = (e.clientY - r.top) / r.height * 2 - 1; sobre = true;
        if (!modelo || arrastrando) return;
        pm.set(mxN, -myN); rc.setFromCamera(pm, cam);
        const hit = rc.intersectObject(modelo, true)[0];
        let p = hit && hit.object; while (p && !modelo.partes.includes(p)) p = p.parent;
        if (p && !p.userData.nombre) p = null;
        if (p !== resaltada) { marcar(resaltada, false); resaltada = p; marcar(p, true); }
        rotulo.textContent = p ? nom(p.userData.nombre) : "";
        rotulo.style.opacity = p ? 1 : 0;
        rotulo.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top - 10}px)`;
      });
      canvas.addEventListener("pointerleave", () => { sobre = false; marcar(resaltada, false); resaltada = null; rotulo.style.opacity = 0; });
    }
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = new T.Vector3();
    const reloj = new T.Clock();
    const bucle = () => {
      requestAnimationFrame(bucle);
      if (!visible || !modelo) return;
      const dt = Math.min(.05, reloj.getDelta()), t = reloj.elapsedTime;
      if (auto && !reducir) rotY += dt * (op.velocidad || .35) * (sobre ? .25 : 1);
      if (!arrastrando) { rotY += vY; vY *= .92; }
      const objetivoDesp = Math.max(despiece, sobre && !reducir ? (op.abrirAlPasar ?? 0) : 0);
      desp += (objetivoDesp - desp) * .08;
      tilt += ((sobre ? mxN * .35 : 0) - tilt) * .06; tiltX += ((sobre ? myN * .18 : 0) - tiltX) * .06;
      modelo.partes.forEach((p) => { p.position.copy(p.userData.base).addScaledVector(p.userData.dir, desp); });
      if (modelo.userData.animar && !reducir) modelo.userData.animar(t, desp);
      piv.rotation.set(0, rotY + tilt, 0);
      if (op.flotar && !reducir) piv.position.y = Math.sin(t * .8) * .06;
      // la inclinación se hace moviendo la cámara alrededor del modelo
      const el = rotX + tiltX, ce = Math.cos(el), se = Math.sin(el);
      if (tam) { distFit += (fit(el) - distFit) * .12; dist = distFit; }
      const D = dist * (1 + desp * .55) + desp * 1.2 * Math.min(1, radioGiro), cy = op.camY || .4, my = op.mirarY || 0;
      cam.position.set(0, cy * ce + D * se, D * ce - cy * se);
      cam.up.set(0, ce, -se); cam.lookAt(0, my * ce, -my * se); if (op.alabeo) cam.rotateZ(op.alabeo);
      renderer.render(escena, cam);
      if (etiquetas && desp > .3) {
        const w = canvas.clientWidth, h = canvas.clientHeight; let i = 0;
        modelo.partes.forEach((p) => { if (!p.userData.conEtiqueta) return; const el = etiquetas.children[i++]; if (!el) return; v.copy(p.userData.centro || v.set(0, 0, 0)); p.localToWorld(v); v.project(cam); el.style.transform = `translate(${(v.x * .5 + .5) * w}px, ${(-v.y * .5 + .5) * h}px)`; el.style.opacity = Math.min(1, (desp - .3) * 2); });
      } else if (etiquetas) [...etiquetas.children].forEach((el) => (el.style.opacity = 0));
    };
    bucle();
    return { poner, renderer, escena, camara: cam, set despiece(x) { despiece = x; }, get despiece() { return despiece; }, set auto(a) { auto = a; } };
  }

  window.UM3D = { cubesat, cohete, robot, globo, protoboard, velocista, avionica, cansat, estacion, micromouse, minisumo, antweight, spinner: () => antweight({ spinner: true }), visor, entorno, acabado };
})();
