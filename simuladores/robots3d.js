/* =====================================================================
   Robots y arena en 3D del simulador de combate (three.js r128).
   Todo se genera aquí, geometría y texturas (con canvas), sin archivos externos.
   Unidades del simulador: 1 unidad ≈ 5 mm (un escarabajo de 1,5 kg mide ~60 × 60).
   Ejes del robot: +x hacia delante, +y arriba, +z a su derecha.

   Robots3D.robot(opciones)        robot completo, con las piezas que se mueven
   Robots3D.pieza(tipo, color)     piezas sueltas que salen volando
   Robots3D.arena(escena, op)      suelo de chapa, foso, muros, policarbonato y pabellón
   Robots3D.entorno(renderer)      luz y reflejos del pabellón (PMREM)
   Robots3D.particulas()           texturas para humo, fuego y chispas
   ===================================================================== */
(function () {
  const T = THREE;
  const lin = (h) => new T.Color(h).convertSRGBToLinear();
  let _sem = 1234567;
  const sembrar = (s) => { _sem = (Math.abs(s | 0) % 2147483646) + 1; };
  const azar = () => ((_sem = (_sem * 16807) % 2147483647) / 2147483647);
  const entre = (a, b) => a + azar() * (b - a);
  const UVK = 40; // unidades del mundo por cada repetición de las texturas de detalle
  const ALTA = Math.min(screen.width, screen.height) >= 700 && !(navigator.connection && navigator.connection.saveData);
  const PI = Math.PI;

  /* ================= Texturas con canvas ================= */
  const lienzo = (w, h, dib) => { const c = document.createElement("canvas"); c.width = w; c.height = h; dib(c.getContext("2d"), w, h); return c; };
  const textura = (c, srgb, repetir = true) => {
    const t = new T.CanvasTexture(c);
    if (srgb) t.encoding = T.sRGBEncoding;
    if (repetir) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8; return t;
  };
  // Relieve (gris) -> mapa de normales, con Sobel y bordes que se repiten
  function normalDe(alto, fuerza = 2, repetir = true) {
    const w = alto.width, h = alto.height, a = alto.getContext("2d").getImageData(0, 0, w, h).data;
    return textura(lienzo(w, h, (g) => {
      const o = g.createImageData(w, h), d = o.data;
      const H = (x, y) => a[((((y + h) % h) * w) + ((x + w) % w)) * 4];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
        const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
        const nx = -dx / 255 * fuerza, ny = dy / 255 * fuerza, l = 1 / Math.hypot(nx, ny, 1);
        const k = (y * w + x) * 4; d[k] = (nx * l * .5 + .5) * 255; d[k + 1] = (ny * l * .5 + .5) * 255; d[k + 2] = (l * .5 + .5) * 255; d[k + 3] = 255;
      }
      g.putImageData(o, 0, 0);
    }), false, repetir);
  }
  // dibuja algo 9 veces desplazado para que la textura empalme por los bordes
  const envolver = (w, h, f) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) f(dx, dy); };
  const cacheT = {};
  const una = (k, f) => cacheT[k] || (cacheT[k] = f());
  const gris = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;

  const DET = {
    // aluminio fresado y cepillado: rayas finas en una dirección
    cepillado: () => una("cep", () => { sembrar(11); return normalDe(lienzo(512, 512, (g, w, h) => {
      g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4200; i++) { const y = azar() * h, l = 30 + azar() * 260, x = azar() * w; g.fillStyle = gris(100 + azar() * 56, .3 + azar() * .5); g.fillRect(x, y, l, 1); if (x + l > w) g.fillRect(x - w, y, l, 1); }
    }), 1.6); }),
    // acero rectificado a mano (Hardox): remolinos de la radial
    rectificado: () => una("rect", () => { sembrar(12); return normalDe(lienzo(512, 512, (g, w, h) => {
      g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); g.lineWidth = 1;
      for (let i = 0; i < 700; i++) {
        const cx = azar() * w, cy = azar() * h, r = 50 + azar() * 260, a = azar() * 6.28, b = .25 + azar() * .8;
        g.strokeStyle = gris(92 + azar() * 76, .22 + azar() * .4);
        envolver(w, h, (dx, dy) => { g.beginPath(); g.arc(cx + dx, cy + dy, r, a, a + b); g.stroke(); });
      }
    }), 1.4); }),
    // pintura y plástico: piel de naranja muy suave
    fino: () => una("fino", () => { sembrar(13); return normalDe(lienzo(256, 256, (g, w, h) => {
      g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const x = azar() * w, y = azar() * h, r = .8 + azar() * 2; g.fillStyle = gris(95 + azar() * 70, .45); envolver(w, h, (dx, dy) => { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }); }
    }), 1.2); }),
    // pieza impresa en 3D: líneas de capa
    capas: () => una("capas", () => { sembrar(14); return normalDe(lienzo(256, 256, (g, w, h) => {
      for (let y = 0; y < h; y += 2) { g.fillStyle = gris(y % 4 ? 150 : 95 + azar() * 20); g.fillRect(0, y, w, 2); }
    }), 1.4); }),
    // grano de la goma
    goma: () => una("goma", () => { sembrar(15); return normalDe(lienzo(256, 256, (g, w, h) => {
      g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) { g.fillStyle = gris(60 + azar() * 140); g.fillRect(azar() * w, azar() * h, 1 + azar() * 2, 1 + azar() * 2); }
    }), 2); }),
    // disco torneado: surcos concéntricos (el brillo hace anillos, como en uno de verdad)
    torneado: () => una("torn", () => { sembrar(16); return normalDe(lienzo(512, 512, (g, w, h) => {
      const o = g.createImageData(w, h), d = o.data, fase = [];
      for (let i = 0; i < 64; i++) fase.push(azar());
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const r = Math.hypot(x - w / 2, y - h / 2), k = (y * w + x) * 4;
        const v = 128 + 22 * Math.sin(r * 3.1) + 7 * Math.sin(r * .5 + fase[(r / 10 | 0) % 64] * 6) + (azar() - .5) * 8;
        d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
      }
      g.putImageData(o, 0, 0);
    }), 1.1, false); }),
    // dibujo del neumático (u: alrededor de la rueda, v: a lo ancho)
    pisada: (tipo) => una("pis" + tipo, () => { sembrar(17); return normalDe(lienzo(1024, 128, (g, w, h) => {
      g.fillStyle = "#d0d0d0"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#5a5a5a"; g.fillRect(0, 0, w, h * .16); g.fillRect(0, h * .84, w, h * .16); // flancos lisos
      const n = tipo === "torque" ? 30 : 46;
      for (let i = 0; i < n; i++) {
        const x = i * w / n;
        g.fillStyle = "#1e1e1e";
        if (tipo === "fast") { g.fillRect(x, h * .2, 3, h * .6); }                       // casi liso: ranuras finas
        else if (tipo === "torque") {                                                     // tacos grandes alternos
          const o = i % 2 ? h * .1 : 0;
          g.fillRect(x + w / n * .62, h * .16 + o, w / n * .38, h * .3); g.fillRect(x + w / n * .62, h * .54 - o, w / n * .38, h * .3);
        } else {                                                                          // espiga en V
          g.beginPath(); g.moveTo(x, h * .18); g.lineTo(x + 7, h * .18); g.lineTo(x + 19, h * .5); g.lineTo(x + 7, h * .82); g.lineTo(x, h * .82); g.lineTo(x + 12, h * .5); g.closePath(); g.fill();
        }
      }
      for (let i = 0; i < 1600; i++) { g.fillStyle = gris(azar() * 255, .08); g.fillRect(azar() * w, azar() * h, 2, 2); }
    }), 2.4); }),
    // variación de rugosidad (canal G): huellas, zonas pulidas y rayas
    manchas: () => una("man", () => { sembrar(18); return textura(lienzo(512, 512, (g, w, h) => {
      g.fillStyle = "rgb(0,225,0)"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const x = azar() * w, y = azar() * h, r = 20 + azar() * 90, v = 175 + azar() * 80 | 0;
        envolver(w, h, (dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(0,${v},0,.55)`); gr.addColorStop(1, `rgba(0,${v},0,0)`); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); });
      }
      for (let i = 0; i < 160; i++) { const v = 150 + azar() * 105 | 0; g.strokeStyle = `rgba(0,${v},0,.35)`; g.lineWidth = .6 + azar(); g.beginPath(); const x = azar() * w, y = azar() * h; g.moveTo(x, y); g.lineTo(x + (azar() - .5) * 120, y + (azar() - .5) * 40); g.stroke(); }
    })); }),
  };

  // Color con rozaduras y suciedad (se repite): para HDPE, Hardox y aluminio negro
  const texRozado = (base, claro) => una("roz" + base, () => { sembrar(19); return textura(lienzo(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = azar() * w, y = azar() * h, r = 30 + azar() * 110; envolver(w, h, (dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, azar() < .5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.06)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); }); }
    for (let i = 0; i < 150; i++) { const x = azar() * w, y = azar() * h, l = 6 + azar() * 40, a = (azar() - .5) * .8; g.strokeStyle = azar() < .75 ? claro : "rgba(0,0,0,.35)"; g.globalAlpha = .25 + azar() * .5; g.lineWidth = .5 + azar() * 1.1; envolver(w, h, (dx, dy) => { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); }); }
    g.globalAlpha = 1;
  }), true); });

  /* ================= Geometría ================= */
  const _p = new T.Vector3(), _n = new T.Vector3();
  // Ejes de cada cara de BoxGeometry (mismo orden que three.js) para rehacer las UV
  const CARAS = [["z", "y", -1, -1, "d", "h"], ["z", "y", 1, -1, "d", "h"], ["x", "z", 1, 1, "w", "d"], ["x", "z", 1, -1, "w", "d"], ["x", "y", 1, -1, "w", "h"], ["x", "y", -1, -1, "w", "h"]];
  // Caja con las aristas redondeadas (radio r). UV en unidades del mundo o de 0 a 1 por cara.
  function caja(w, h, d, r, s, modoUV = "mundo") {
    const m = Math.min(w, h, d);
    if (r === undefined) r = m * .18;
    r = Math.max(.02, Math.min(r, m / 2 - .01));
    if (!s) s = r > 1.6 ? 7 : r > .5 ? 5 : 3;
    const base = new T.BoxGeometry(1, 1, 1, s, s, s), geo = base.toNonIndexed(); base.dispose();
    const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, uv = geo.attributes.uv.array;
    const ci = { x: w / 2 - r, y: h / 2 - r, z: d / 2 - r }, tam = { w, h, d }, medio = .5 / s, porCara = pos.length / 3 / 6;
    for (let i = 0, j = 0, v = 0; i < pos.length; i += 3, j += 2, v++) {
      _p.fromArray(pos, i);
      _n.set(_p.x - Math.sign(_p.x) * medio, _p.y - Math.sign(_p.y) * medio, _p.z - Math.sign(_p.z) * medio).normalize();
      const q = { x: ci.x * Math.sign(_p.x) + _n.x * r, y: ci.y * Math.sign(_p.y) + _n.y * r, z: ci.z * Math.sign(_p.z) + _n.z * r };
      pos[i] = q.x; pos[i + 1] = q.y; pos[i + 2] = q.z; nor[i] = _n.x; nor[i + 1] = _n.y; nor[i + 2] = _n.z;
      const [eu, ev, du, dv, tu, tv] = CARAS[Math.min(5, Math.floor(v / porCara))];
      if (modoUV === "cara") { uv[j] = (q[eu] * du + tam[tu] / 2) / tam[tu]; uv[j + 1] = 1 - (q[ev] * dv + tam[tv] / 2) / tam[tv]; }
      else { uv[j] = q[eu] * du / UVK; uv[j + 1] = -q[ev] * dv / UVK; }
    }
    return geo;
  }
  // Cilindro (eje y) con los cantos redondeados
  function cil(rt, rb, h, seg = 24, f) {
    if (f === undefined) f = Math.min(rt, rb, h) * .15;
    f = Math.min(f, Math.min(rt, rb) * .45, h * .45);
    if (f < .04) return new T.CylinderGeometry(rt, rb, h, seg);
    const P = [new T.Vector2(0, -h / 2)];
    const arco = (cx, cy, a0, a1) => { for (let k = 0; k <= 3; k++) { const a = a0 + (a1 - a0) * k / 3; P.push(new T.Vector2(cx + Math.cos(a) * f, cy + Math.sin(a) * f)); } };
    arco(rb - f, -h / 2 + f, -PI / 2, 0);
    arco(rt - f, h / 2 - f, 0, PI / 2);
    P.push(new T.Vector2(0, h / 2));
    return new T.LatheGeometry(P, seg);
  }
  const escalarUV = (g, k) => { const uv = g.attributes.uv; if (!uv) return g; for (let i = 0; i < uv.array.length; i++) uv.array[i] *= k; return g; };
  // Perfil 2D (plano xy) extruido a lo largo de z, centrado y con bisel
  function perfil(puntos, prof, bisel = .6, agujeros = [], curva = 12) {
    const s = new T.Shape(puntos.map(([x, y]) => new T.Vector2(x, y)));
    agujeros.forEach((a) => s.holes.push(a));
    const b = Math.max(0, Math.min(bisel, prof * .3));
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(.01, prof - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: curva });
    g.translate(0, 0, -(prof - 2 * b) / 2);
    return escalarUV(g, 1 / UVK);
  }
  const circulo = (cx, cy, r, n = 20) => { const p = new T.Path(); p.absarc(cx, cy, r, 0, PI * 2, true); return p; };
  // Tubo (cables, correas)
  const tubo = (puntos, r = .45, cerrado = false, seg = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(puntos.map((p) => new T.Vector3(p[0], p[1], p[2])), cerrado), seg, r, 6, cerrado);
  // UV planas a partir de dos ejes de la posición (para pegatinas y discos)
  function uvPlanas(g, eu, ev, u0, u1, v0, v1) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const q = { x: p.getX(i), y: p.getY(i), z: p.getZ(i) }; uv.setXY(i, (q[eu] - u0) / (u1 - u0), (q[ev] - v0) / (v1 - v0)); }
    uv.needsUpdate = true; return g;
  }

  // Junta varias geometrías (con su matriz) en una sola: menos llamadas de dibujo
  function fusionar(lista) {
    const partes = []; let n = 0;
    for (const [g, mx] of lista) { const ng = g.index ? g.toNonIndexed() : g.clone(); ng.applyMatrix4(mx); partes.push(ng); n += ng.attributes.position.count; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g of partes) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3);
      if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2);
      o += c; g.dispose();
    }
    const r = new T.BufferGeometry();
    r.setAttribute("position", new T.BufferAttribute(pos, 3)); r.setAttribute("normal", new T.BufferAttribute(nor, 3)); r.setAttribute("uv", new T.BufferAttribute(uv, 2));
    r.computeBoundingSphere(); return r;
  }
  const _e = new T.Euler(), _q = new T.Quaternion(), _v = new T.Vector3(), _s = new T.Vector3();
  const matriz = (pos = [0, 0, 0], rot = [0, 0, 0], esc = [1, 1, 1]) => { _e.set(rot[0], rot[1], rot[2], rot[3] || "XYZ"); _q.setFromEuler(_e); return new T.Matrix4().compose(_v.set(pos[0], pos[1], pos[2]), _q, _s.set(esc[0], esc[1], esc[2])); };
  // Montaje: acumula piezas por material y al final hace una malla por material
  class Montaje {
    constructor() { this.por = new Map(); }
    pon(mat, geo, pos, rot, esc) { if (!this.por.has(mat)) this.por.set(mat, []); this.por.get(mat).push([geo, matriz(pos, rot, esc)]); return this; }
    ponM(mat, geo, mx) { if (!this.por.has(mat)) this.por.set(mat, []); this.por.get(mat).push([geo, mx]); return this; }
    hacer(destino, sombra = true) {
      for (const [mat, l] of this.por) { const m = new T.Mesh(fusionar(l), mat); m.castShadow = sombra && !mat.transparent; m.receiveShadow = true; destino.add(m); }
      this.por.clear(); return destino;
    }
  }

  /* ================= Materiales ================= */
  const cacheM = new Map();
  const memo = (k, f) => { if (!cacheM.has(k)) { const m = f(); m.userData.compartido = true; cacheM.set(k, m); } return cacheM.get(k); };
  const v2 = (a) => new T.Vector2(a, a);
  const std = (o) => new T.MeshStandardMaterial(o);
  const MAT = {
    alu: () => memo("alu", () => std({ color: lin(0xc6cbd1), metalness: 1, roughness: .33, normalMap: DET.cepillado(), normalScale: v2(.16), roughnessMap: DET.manchas() })),
    aluNegro: () => memo("aluN", () => std({ map: texRozado("#2a2d33", "#8d939b"), metalness: .7, roughness: .36, normalMap: DET.cepillado(), normalScale: v2(.12), roughnessMap: DET.manchas() })),
    hardox: () => memo("hdx", () => std({ map: texRozado("#80858c", "#c3c8ce"), metalness: 1, roughness: .44, normalMap: DET.rectificado(), normalScale: v2(.3), roughnessMap: DET.manchas() })),
    herramienta: () => memo("herr", () => std({ color: lin(0xcdd2d9), metalness: 1, roughness: .3, normalMap: DET.rectificado(), normalScale: v2(.22), roughnessMap: DET.manchas() })),
    torneado: () => memo("torn", () => std({ color: lin(0xc9ced5), metalness: 1, roughness: .27, normalMap: DET.torneado(), normalScale: v2(.16), roughnessMap: DET.manchas() })),
    hdpe: () => memo("hdpe", () => std({ map: texRozado("#2c2f35", "#6b7078"), metalness: 0, roughness: .58, normalMap: DET.fino(), normalScale: v2(.3), roughnessMap: DET.manchas() })),
    goma: (tipo) => memo("goma" + tipo, () => std({ color: lin(0x1c1d20), metalness: 0, roughness: .86, normalMap: DET.pisada(tipo), normalScale: v2(1.1) })),
    nylon: (c) => memo("nyl" + c, () => std({ color: lin(c), metalness: 0, roughness: .66, normalMap: DET.capas(), normalScale: v2(.4) })),
    tornillo: () => memo("tornillo", () => std({ color: lin(0x9ea4ab), metalness: .55, roughness: .42 })),
    inox: () => memo("inox", () => std({ color: lin(0xbfc5cc), metalness: 1, roughness: .2 })),
    cobre: () => memo("cobre", () => std({ color: lin(0xb87040), metalness: 1, roughness: .34, normalMap: DET.capas(), normalScale: v2(.6) })),
    negro: () => memo("negro", () => std({ color: lin(0x0c0d0f), metalness: 0, roughness: .7 })),
    campana: (c) => memo("camp" + c, () => std({ color: lin(c), metalness: .85, roughness: .28, normalMap: DET.cepillado(), normalScale: v2(.1) })),
    plastico: (c, r = .5) => memo("pl" + c + r, () => std({ color: lin(c), metalness: 0, roughness: r, normalMap: DET.fino(), normalScale: v2(.15) })),
    cable: (c) => memo("cab" + c, () => std({ color: lin(c), metalness: 0, roughness: .4 })),
    led: (c) => memo("led" + c, () => { const m = new T.MeshBasicMaterial({ color: lin(c), toneMapped: false }); m.color.multiplyScalar(2.2); return m; }),
    pcb: () => memo("pcb", () => std({ map: texPCB(), roughness: .45, metalness: .1 })),
    lipo: () => memo("lipo", () => std({ map: texLipo(), roughness: .38, metalness: 0 })),
    servo: () => memo("servo", () => std({ map: texServo(), roughness: .5, metalness: 0 })),
    // pintura de las piezas sin pegatinas (laterales, cuñas pintadas, bujes)
    pintura: (c, tipo) => memo("pin" + c + tipo, () => {
      const o = { color: lin(c), metalness: tipo === "anod" ? .8 : 0, roughness: tipo === "poli" ? .18 : tipo === "anod" ? .34 : .42, roughnessMap: DET.manchas(), normalMap: tipo === "anod" ? DET.cepillado() : DET.fino(), normalScale: v2(tipo === "anod" ? .12 : .14) };
      if (tipo === "anod") return std(o);
      return new T.MeshPhysicalMaterial(Object.assign(o, { clearcoat: tipo === "poli" ? 1 : .3, clearcoatRoughness: tipo === "poli" ? .05 : .3 }));
    }),
  };

  /* Texturas pequeñas: placas, batería, servo, rejilla del motor */
  const texPCB = () => una("pcb", () => textura(lienzo(256, 128, (g, w, h) => {
    sembrar(21); g.fillStyle = "#13161a"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(90,110,130,.5)"; g.lineWidth = 1.2;
    for (let i = 0; i < 40; i++) { g.beginPath(); let x = azar() * w, y = azar() * h; g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (azar() - .5) * 80; g.lineTo(x, y); y += (azar() - .5) * 40; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = "#b8bec6"; g.fillRect(w * .52, h * .18, w * .36, h * .64);                   // blindaje metálico del módulo
    g.fillStyle = "#9aa1aa"; g.font = "bold 13px sans-serif"; g.fillText("ESP32", w * .58, h * .55);
    g.fillStyle = "#0a0a0a"; g.fillRect(w * .12, h * .3, w * .2, h * .4);
    g.fillStyle = "#c9a04a"; for (let i = 0; i < 18; i++) { g.fillRect(6 + i * 13.6, 4, 6, 6); g.fillRect(6 + i * 13.6, h - 10, 6, 6); }
  }), true, false));
  const texLipo = () => una("lipo", () => textura(lienzo(256, 256, (g, w, h) => {
    g.fillStyle = "#1d3f8f"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#f2c94c"; g.fillRect(0, h * .62, w, h * .14);
    g.fillStyle = "#fff"; g.font = "bold 44px sans-serif"; g.fillText("LiPo 3S", 20, 80); g.font = "bold 30px sans-serif"; g.fillText("450 mAh 75C", 20, 130);
    g.fillStyle = "#132a5e"; g.font = "bold 22px sans-serif"; g.fillText("11.1 V  NO CORTOCIRCUITAR", 12, h * .72);
  }), true, false));
  const texServo = () => una("servo", () => textura(lienzo(128, 128, (g, w, h) => {
    g.fillStyle = "#141518"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#c62f2f"; g.fillRect(0, h * .38, w, h * .24);
    g.fillStyle = "#eee"; g.font = "bold 18px sans-serif"; g.fillText("SERVO 25 kg", 8, h * .56);
  }), true, false));
  // Lateral de la campana del brushless: ranuras por las que se ve el bobinado
  const texCampana = (c) => una("campT" + c, () => textura(lienzo(256, 64, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = "#3a2414"; g.fillRect(i * 32 + 6, h * .5, 18, h * .42); g.fillStyle = "rgba(184,112,64,.8)"; g.fillRect(i * 32 + 9, h * .6, 12, h * .28); }
    g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, 2, w, 3);
  }), true));

  /* ================= Pegatinas y pintura de las tapas ================= */
  // Devuelve { mapa, orm } de una tapa: pintura con desgaste, desconchones en los bordes,
  // arañazos y el rótulo. Se dibuja dos veces con la misma semilla: color y rugosidad/metal.
  const cacheL = new Map();
  function librea({ color, tipo, ancho, largo, texto = "", sub = "", franjas = false, semilla = 1 }) {
    const k = [color, tipo, ancho, largo, texto, sub, franjas, semilla].join("|");
    if (cacheL.has(k)) return cacheL.get(k);
    const W = 512, H = Math.max(96, Math.round(512 * ancho / largo / 8) * 8);
    const c = new T.Color(color), lum = .3 * c.r + .59 * c.g + .11 * c.b;
    const tinta = lum > .55 ? "#15171a" : "#f3f4f6";
    const metal = tipo === "anod" ? "#d3d7dc" : tipo === "acero" ? "#8f959c" : "rgba(235,238,242,.3)";
    const pinta = (g, pal) => {
      sembrar(semilla * 977 + 3);
      g.fillStyle = pal.base; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { const x = azar() * W, y = azar() * H, r = 30 + azar() * 120; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, pal.nube(azar())); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      if (franjas) { // banda de peligro en el borde delantero
        g.save(); g.beginPath(); g.rect(0, 0, W, H * .2); g.clip();
        for (let x = -H; x < W + H; x += 34) { g.fillStyle = pal.franjaA; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 17, 0); g.lineTo(x + 17 - H * .2, H * .2); g.lineTo(x - H * .2, H * .2); g.fill(); }
        g.restore();
      }
      if (texto) {
        g.fillStyle = pal.tinta; g.textAlign = "center"; g.textBaseline = "middle";
        let fs = H * .46; g.font = `700 ${fs}px "Barlow Condensed", "Arial Narrow", sans-serif`;
        const mw = g.measureText(texto.toUpperCase()).width; if (mw > W * .82) { fs *= W * .82 / mw; g.font = `700 ${fs}px "Barlow Condensed", "Arial Narrow", sans-serif`; }
        g.fillText(texto.toUpperCase(), W / 2, H * (sub ? .45 : .52));
        if (sub) { g.font = `600 ${H * .12}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(sub, W / 2, H * .8); }
      } else if (sub) { g.fillStyle = pal.tinta; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `600 ${H * .16}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(sub, W / 2, H * .6); }
      // desconchones en los bordes (asoma el material de debajo)
      g.fillStyle = pal.metal;
      for (let i = 0; i < 55; i++) {
        const lado = azar() * 4 | 0, t = azar(), p = lado < 2 ? [t * W, lado ? H - azar() * 7 : azar() * 7] : [lado === 2 ? azar() * 7 : W - azar() * 7, t * H];
        g.beginPath(); const r = 1 + azar() * 3.4; for (let a = 0; a < 6; a++) { const rr = r * (.5 + azar()); g.lineTo(p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr); } g.fill();
      }
      // arañazos y golpes (más delante, donde pegan los rivales)
      for (let i = 0; i < 34; i++) {
        const x = azar() * W, y = azar() * H * (azar() < .6 ? .45 : 1), l = 4 + azar() * 26, a = azar() * PI;
        g.strokeStyle = pal.raya(azar()); g.lineWidth = .5 + azar() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
    };
    const gb = { acero: [.42, 0], poli: [.16, 0], anod: [.33, .85] }[tipo];
    const orm = (r, m) => `rgb(255,${r * 255 | 0},${m * 255 | 0})`;
    const mapa = textura(lienzo(W, H, (g) => pinta(g, {
      base: color, tinta, metal, franjaA: lum > .55 ? "#15171a" : "#f2b705",
      nube: (a) => a < .5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)",
      raya: (a) => a < .7 ? (tipo === "poli" ? "rgba(255,255,255,.16)" : tipo === "anod" ? "rgba(225,229,234,.55)" : "rgba(150,156,163,.6)") : "rgba(0,0,0,.18)",
    })), true, false);
    const rm = textura(lienzo(W, H, (g) => pinta(g, {
      base: orm(gb[0], gb[1]), tinta: orm(tipo === "poli" ? .2 : .34, 0), metal: tipo === "poli" ? orm(.62, 0) : orm(.36, 1), franjaA: orm(.36, 0),
      nube: (a) => a < .5 ? `rgba(255,${gb[0] * 210 | 0},${gb[1] * 255 | 0},.4)` : `rgba(255,${Math.min(255, gb[0] * 330) | 0},${gb[1] * 255 | 0},.4)`,
      raya: () => tipo === "poli" ? orm(.55, 0) : orm(.3, 1),
    })), false, false);
    const r = { mapa, orm: rm };
    cacheL.set(k, r); return r;
  }
  const cacheTapa = new Map();
  function matTapa(op) {
    const kk = JSON.stringify(op);
    if (cacheTapa.has(kk) && cacheL.size) return cacheTapa.get(kk);
    const { mapa, orm } = librea(op);
    const o = { map: mapa, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, normalMap: op.tipo === "anod" ? DET.cepillado() : DET.fino(), normalScale: v2(op.tipo === "anod" ? .1 : .12) };
    const m = op.tipo === "anod" ? std(o) : new T.MeshPhysicalMaterial(Object.assign(o, { clearcoat: op.tipo === "poli" ? .75 : .3, clearcoatRoughness: op.tipo === "poli" ? .08 : .3 }));
    m.userData.compartido = true; // las texturas se reutilizan entre rondas
    cacheTapa.set(kk, m); return m;
  }

  /* ================= Piezas pequeñas ================= */
  const GEO = {};
  const geoUna = (k, f) => GEO[k] || (GEO[k] = f());
  // tornillo de cabeza abombada con el hexágono del allen
  const cabeza = () => geoUna("cab", () => new T.LatheGeometry([new T.Vector2(.001, .58), new T.Vector2(.42, .55), new T.Vector2(.76, .4), new T.Vector2(.95, .18), new T.Vector2(1, 0)], 10));
  const allen = () => geoUna("allen", () => new T.CylinderGeometry(.3, .3, .06, 6));
  const tuerca = () => geoUna("tuerca", () => new T.CylinderGeometry(1, 1, .8, 6));
  // tornillos en una cara: normal 'y' (arriba), 'x' o 'z'; r = radio de la cabeza
  function tornillos(m, puntos, r = 1, eje = "y", signo = 1) {
    const rot = eje === "y" ? (signo > 0 ? [0, 0, 0] : [PI, 0, 0]) : eje === "x" ? [0, 0, -signo * PI / 2] : [signo * PI / 2, 0, 0];
    for (const [x, y, z] of puntos) {
      m.pon(MAT.tornillo(), cabeza(), [x, y, z], rot, [r, r, r]);
      const d = .555 * r, o = eje === "y" ? [0, d * signo, 0] : eje === "x" ? [d * signo, 0, 0] : [0, 0, d * signo];
      m.pon(MAT.negro(), allen(), [x + o[0], y + o[1], z + o[2]], rot, [r, 1, r]);
    }
  }
  // tornillos avellanados (planos) sobre una chapa inclinada: base en (x,y,z) y normal (nx,ny)
  function avellanados(m, puntos, ang, r = 1.1) {
    for (const [x, y, z] of puntos) {
      m.pon(MAT.tornillo(), geoUna("avell", () => new T.CylinderGeometry(1, .8, .3, 12)), [x, y, z], [0, 0, ang], [r, 1, r]);
      m.pon(MAT.negro(), allen(), [x - Math.sin(ang) * .16, y + Math.cos(ang) * .16, z], [0, 0, ang], [r, 1, r]);
    }
  }

  /* ================= Rueda ================= */
  // Neumático de goma con dibujo y buje impreso. Eje de giro: z. 'lado' = +1 mira a +z.
  function rueda(colorBuje, traccion = "normal", R = 13, A = 9, lado = 1) {
    const g = new T.Group(), giro = new T.Group(); g.add(giro);
    const m = new Montaje();
    const rh = R - 4.2, h2 = A / 2;
    const pts = [[rh, -h2 + .3], [R - 3, -h2], [R - 1.2, -h2 + .3], [R - .3, -h2 + 1.2], [R, -h2 + 2.2], [R, h2 - 2.2], [R - .3, h2 - 1.2], [R - 1.2, h2 - .3], [R - 3, h2], [rh, h2 - .3]];
    const neu = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 48);
    { const p = neu.attributes.position, uv = neu.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) + h2) / A); } // v a lo ancho
    m.pon(MAT.goma(traccion), neu, [0, 0, 0], [PI / 2, 0, 0]);
    // buje: llanta, radios y tapa; impreso en nylon del color del equipo
    const nyl = MAT.nylon(colorBuje);
    m.pon(nyl, cil(rh + .25, rh + .25, A - 1.4, 32, .5), [0, 0, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5; m.pon(MAT.negro(), cil(1.7, 1.7, .4, 14, 0), [Math.cos(a) * 5, Math.sin(a) * 5, lado * (h2 - .55)], [PI / 2, 0, 0]); }
    m.pon(nyl, cil(2.8, 3.2, 1.6, 20, .4), [0, 0, lado * (h2 - .1)], [PI / 2, 0, 0]);
    m.pon(MAT.inox(), tuerca(), [0, 0, lado * (h2 + .9)], [PI / 2, 0, 0], [1.5, 1, 1.5]);
    m.hacer(giro);
    return { g, giro };
  }

  /* ================= Brushless (rotor exterior) ================= */
  // estátor fijo en 'mEst' (eje y, base en yb); la campana va en 'mGiro' (coordenadas del arma)
  function brushless(mEst, mGiro, x, yb, yArma, r, color = "#8f1d22") {
    mEst.pon(MAT.aluNegro(), cil(r + .9, r + .9, 1.6, 28, .45), [x, yb + .8, 0]);
    mEst.pon(MAT.cobre(), cil(r - .8, r - .8, 2.4, 28, .2), [x, yb + 2.8, 0]);
    const y0 = yb + 3.6 - yArma, y1 = -2.6, h = y1 - y0;
    const lados = new T.CylinderGeometry(r, r, h, 32, 1, true);
    mGiro.pon(new T.MeshStandardMaterial({ map: texCampana(color), metalness: .85, roughness: .3 }), lados, [0, y0 + h / 2, 0]);
    mGiro.pon(MAT.campana(color), cil(r, r, .9, 32, .3), [0, y1 - .2, 0]);
    mGiro.pon(MAT.alu(), cil(r * .45, r * .45, 1.2, 20, .3), [0, y1 + .3, 0]);
  }

  /* ================= Robot completo ================= */
  /* op: arma ('wedge' | 'bar' | 'hdisc' | 'vdisc' | 'none' | 'flipper' | 'hammer'), acc (servo:
     'flipper' | 'hammer' | 'lift' | 'srim' | null), reach, wr, rad, ww (medidas del arma, las del
     simulador), color (pintura), blindaje ('light' | 'medium' | 'heavy'), traccion, nombre, rival. */
  function robot(op) {
    const { arma = "none", acc = null, reach = 40, wr = 34, rad = 20, ww = 12, color = "#f2b705", blindaje = "medium", traccion = "normal", nombre = "", rival = false } = op;
    const tipo = blindaje === "light" ? "anod" : blindaje === "heavy" ? "acero" : "poli";
    const semilla = [...(nombre + color + arma)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) & 0xffff;
    const g = new T.Group(); g.rotation.order = "YXZ";
    const P = { g, wheels: [], top: [], weapon: [], spin: null, spinAxis: "y", blur: null, arm: null, armMode: acc, flip: null, hammer: null, dark: false, ruedas: [], leds: [], extra: [] };
    const est = new Montaje(); // chasis fijo
    const marco = blindaje === "light" ? MAT.alu() : blindaje === "heavy" ? MAT.hardox() : MAT.hdpe();
    const pint = MAT.pintura(color, tipo);
    const estilo = arma === "wedge" ? "cuna" : (acc === "flipper" || acc === "lift") ? "rampa" : "caja";
    const x0 = estilo === "cuna" ? -30 : -29, x1 = estilo === "cuna" ? 14 : 29, L = x1 - x0, cx = (x0 + x1) / 2;
    const RZ = 33.6; // centro de las ruedas en z

    // ----- chasis: chapa inferior, laterales y trasera -----
    est.pon(MAT.alu(), caja(L, 1.4, 56, .5), [cx, 3.7, 0]);
    if (estilo === "rampa") {
      // laterales con la parte delantera en rampa (la pala descansa encima)
      const perf = [[-29, 4], [29, 4], [29, 5.6], [-4, 21.4], [-29, 21.4]];
      for (const s of [-1, 1]) est.pon(marco, perfil(perf, 4, .8), [0, 0, s * 27]);
      // tapa inclinada entre los laterales (queda por debajo de la pala o las horquillas)
      const ang = Math.atan2(21.4 - 5.6, 33), nI = [Math.sin(ang), Math.cos(ang)];
      est.pon(MAT.alu(), caja(Math.hypot(33, 15.8) + 1, 1.2, 50, .4), [12.5 - nI[0] * .6, 13.5 - nI[1] * .6, 0], [0, 0, -ang]);
      est.pon(marco, caja(4, 2.5, 50, .8), [27, 5.25, 0]);
    } else {
      for (const s of [-1, 1]) est.pon(marco, caja(L, 20, 4, 1.2), [cx, 14, s * 27]);
      if (estilo === "caja") est.pon(marco, caja(4, 20, 50, 1), [x1 - 2, 14, 0]);
    }
    const yT = estilo === "rampa" ? 21.4 : 24; // altura del chasis sin tapas
    est.pon(marco, caja(4, yT - 4, 50, 1), [x0 + 2, (yT + 4) / 2, 0]);
    // tornillos de los laterales (se ven por fuera, entre las ruedas y las esquinas)
    for (const s of [-1, 1]) tornillos(est, (estilo === "rampa" ? [[x0 + 4, 8, s * 29], [x0 + 4, 17, s * 29], [x1 - 9, 5.4, s * 29]] : [[x0 + 4, 8, s * 29], [x0 + 4, 19, s * 29], [x1 - 4, 8, s * 29], [x1 - 4, 19, s * 29]]), .9, "z", s);
    tornillos(est, [[x0, 8, -18], [x0, 8, 18], [x0, 19, -18], [x0, 19, 18]], .9, "x", -1);

    // ----- interior: motores de tracción, batería, electrónica y cables -----
    const int = new Montaje();
    for (const s of [-1, 1]) {
      int.pon(MAT.inox(), cil(4.4, 4.4, 10, 20, .5), [-8, 13, s * 17.5], [PI / 2, 0, 0]);
      int.pon(MAT.aluNegro(), caja(9, 10, 5.5, .8), [-8, 13, s * 22.3]);
      int.pon(MAT.cable(0xc0221f), tubo([[-8, 17, s * 13], [-4, 18, s * 9], [4, 9, s * 6]], .4), [0, 0, 0]);
    }
    int.pon(MAT.lipo(), caja(9, 7.5, 32, 1.2, 5, "cara"), [-21.5, 8.6, 0]);
    int.pon(MAT.pcb(), caja(13, .9, 8, .2, 3, "cara"), [9, 6, -9]);
    int.pon(MAT.pcb(), caja(11, .9, 8, .2, 3, "cara"), [9, 6, 9]);
    if (["bar", "hdisc", "vdisc"].includes(arma)) int.pon(MAT.plastico(0x2b5fa8, .45), caja(12, 3.5, 7, 1.2), [estilo === "caja" ? 18 : 2, 6.5, 0]); // variador del arma (termorretráctil azul)
    int.pon(MAT.cable(0xc0221f), tubo([[-17, 12.5, -6], [-8, 16, -4], [8, 9, -3], [16, 7, -2]], .55), [0, 0, 0]);
    int.pon(MAT.cable(0x111214), tubo([[-17, 12.5, 6], [-8, 16, 4], [8, 9, 3], [16, 7, 2]], .55), [0, 0, 0]);
    int.pon(MAT.cable(0xf2c94c), tubo([[3, 6.8, -9], [6, 9, 0], [3, 6.8, 9]], .25), [0, 0, 0]);
    int.hacer(g, false);

    // ----- tapas superiores (se pierden con los golpes) -----
    const ponTapa = (xa, xb, za, zb, y, conTexto, franjas, sub) => {
      const tg = new T.Group(), m = new Montaje(), lx = xb - xa, lz = zb - za;
      const geo = uvPlanas(caja(lx, 2, lz, .8, 5), "z", "x", -lz / 2, lz / 2, -lx / 2, lx / 2);
      m.pon(matTapa({ color, tipo, ancho: lx, largo: lz, texto: conTexto ? nombre : "", sub, franjas, semilla: semilla + (franjas ? 1 : 0) + Math.round(xa) }), geo, [(xa + xb) / 2, y + 1, (za + zb) / 2]);
      const pts = [];
      const nx = Math.max(2, Math.round(lx / 9)), nz = Math.max(2, Math.round(lz / 10));
      for (let i = 0; i <= nx; i++) for (const zz of [za + 2.2, zb - 2.2]) pts.push([xa + 2.2 + (lx - 4.4) * i / nx, y + 2, zz]);
      for (let i = 1; i < nz; i++) for (const xx of [xa + 2.2, xb - 2.2]) pts.push([xx, y + 2, za + 2.2 + (lz - 4.4) * i / nz]);
      tornillos(m, pts, .95);
      m.hacer(tg); g.add(tg); P.top.push(tg); return tg;
    };
    const club = rival ? "RIVAL · ARENA EPSE" : "UNI·MAKERS EPSE";
    if (estilo === "rampa") {
      ponTapa(-29.5, -6.6, -29.5, -.3, yT, false, false, club);
      ponTapa(-29.5, -6.6, .3, 29.5, yT, false, false, rival ? "R-0" + (1 + semilla % 9) : "Nº " + String(1 + semilla % 98).padStart(2, "0"));
    } else {
      const xm = estilo === "cuna" ? -8 : 0;
      ponTapa(x0 - .5, xm - .3, -29.5, 29.5, 24, true, false, club);
      ponTapa(xm + .3, x1 + .5, -29.5, 29.5, 24, false, true, "");
    }
    // interruptor (llave allen roja), LED de encendido y antena
    const yTop = yT + 2;
    est.pon(MAT.campana("#b3262b"), cil(2.5, 2.5, 1.1, 20, .3), [x0 + 6, yTop + .5, -15]);
    est.pon(MAT.inox(), cil(1.3, 1.3, .8, 6, 0), [x0 + 6, yTop + 1.3, -15]);
    est.pon(MAT.negro(), cil(1.5, 1.5, .5, 16, 0), [x0 + 6, yTop + .2, -9.5]);
    const led = new T.Mesh(new T.SphereGeometry(.85, 12, 8, 0, PI * 2, 0, PI / 2), MAT.led(rival ? 0xff3b30 : 0x31f27a));
    led.position.set(x0 + 6, yTop + .4, -9.5); g.add(led); P.leds.push(led);
    est.pon(MAT.negro(), tubo([[x0 + 5, yTop, 15], [x0 + 4.4, yTop + 6, 15.5], [x0 + 3.2, yTop + 11, 16.2]], .55, false, 10), [0, 0, 0]);
    est.pon(MAT.plastico(0x111214, .4), new T.SphereGeometry(.8, 10, 8), [x0 + 3.2, yTop + 11, 16.2]);

    // ----- ruedas -----
    const colBuje = rival ? 0x26282c : 0x1f2124;
    for (const s of [-1, 1]) {
      const r = rueda(colBuje, traccion, 13, 9, s);
      r.g.position.set(-8, 13, s * RZ); g.add(r.g);
      P.wheels.push(r.g); P.ruedas.push({ giro: r.giro, lado: s });
    }

    // ----- frontal según el estilo -----
    if (estilo === "cuna") {
      const w = new T.Group(), m = new Montaje();
      const A = [13, 24.6], B = [50, 2.4], th = Math.atan2(A[1] - B[1], B[0] - A[0]), Lc = Math.hypot(B[0] - A[0], A[1] - B[1]);
      const n = [Math.sin(th), Math.cos(th)];
      m.pon(MAT.hardox(), caja(Lc, 2.6, 60, .7), [(A[0] + B[0]) / 2 - n[0] * 1.3, (A[1] + B[1]) / 2 - n[1] * 1.3, 0], [0, 0, -th]);
      // cuchilla de acero templado atornillada en el borde (la que toca el suelo)
      const dir = [Math.cos(th), -Math.sin(th)], cc = [B[0] - dir[0] * 3.6 + n[0] * .45, B[1] - dir[1] * 3.6 + n[1] * .45];
      m.pon(MAT.herramienta(), caja(7.2, .9, 59, .3), [cc[0], cc[1], 0], [0, 0, -th]);
      const pc = []; for (const z of [-22, -11, 0, 11, 22]) pc.push([cc[0] + n[0] * .45, cc[1] + n[1] * .45, z]);
      avellanados(m, pc, -th, .9);
      // cartelas laterales bajo la cuña
      for (const s of [-1, 1]) m.pon(MAT.hardox(), perfil([[12, 3], [38, 3], [12, 21]], 2.4, .5), [0, 0, s * 28.6]);
      const pa = []; for (const z of [-24, -14, -5, 5, 14, 24]) pa.push([A[0] + Math.cos(th) * 3.2 + n[0] * .02, A[1] - Math.sin(th) * 3.2 + n[1] * .02, z]);
      avellanados(m, pa, -th, 1.2);
      m.hacer(w); g.add(w); P.weapon.push(w);
    }

    // ----- armas -----
    if (arma === "bar" || arma === "hdisc") {
      const yA = 30, xr = reach;
      // nariz que sostiene el motor del arma, y horquillas para meterse bajo el rival
      est.pon(MAT.alu(), caja(xr + 11 - 27, 13, 24, 2.2), [(27 + xr + 11) / 2, 9.6, 0]);
      tornillos(est, [[xr - 6, 16.1, -8], [xr - 6, 16.1, 8], [xr + 6, 16.1, -8], [xr + 6, 16.1, 8]], .85);
      for (const s of [-1, 1]) est.pon(MAT.herramienta(), perfil([[0, 0], [14, 0], [14, .4], [0, 4.2]], 4, .3), [xr + 4, .25, s * 8]);
      const sp = new T.Group(); sp.position.set(xr, yA, 0);
      const mg = new Montaje();
      brushless(est, mg, xr, 16.1, yA, 8, rival ? "#3b3f47" : "#8f1d22");
      if (arma === "bar") {
        // barra de acero: cuerpo afilado hacia las puntas y dos impactadores
        const b = perfil([[-wr + 8, -4.2], [-8, -5], [8, -5], [wr - 8, -4.2], [wr - 8, 4.2], [8, 5], [-8, 5], [-wr + 8, 4.2]], 5, .6);
        mg.pon(MAT.herramienta(), b, [0, 0, 0], [-PI / 2, 0, 0]);
        for (const s of [-1, 1]) mg.pon(MAT.hardox(), perfil([[0, -4.8], [7.5, -3.6], [8.6, 0], [7.5, 3.6], [0, 4.8]], 6.4, .7), [s * (wr - 8.4), 0, 0], [-PI / 2, s > 0 ? 0 : PI, 0]);
        mg.pon(MAT.herramienta(), cil(7, 7, 6.4, 28, .8), [0, 0, 0]);
        tornillos(mg, [[3.6, 3.2, 0], [-3.6, 3.2, 0], [0, 3.2, 3.6], [0, 3.2, -3.6]], .8);
      } else {
        // disco con dos dientes en gancho y agujeros de aligerado
        const R0 = wr - 1.8, pts = [];
        for (let i = 0; i < 160; i++) {
          const a = i / 160 * PI * 2, f = ((a % PI) / PI);
          const diente = f < .16 ? 3.6 * (f / .16) : 0; // rampa y caída brusca: diente en gancho
          pts.push([Math.cos(a) * (R0 + diente), Math.sin(a) * (R0 + diente)]);
        }
        const hs = []; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .5; hs.push(circulo(Math.cos(a) * R0 * .58, Math.sin(a) * R0 * .58, R0 * .17)); }
        const d = perfil(pts, 4, .5, hs, 10);
        uvPlanas(d, "x", "y", -wr, wr, -wr, wr);
        mg.pon(MAT.torneado(), d, [0, 0, 0], [-PI / 2, 0, 0]);
        mg.pon(MAT.herramienta(), cil(8.5, 8.5, 6, 28, .8), [0, 0, 0]);
        tornillos(mg, [[4.5, 3, 0], [-4.5, 3, 0], [0, 3, 4.5], [0, 3, -4.5]], .8);
      }
      mg.hacer(sp); g.add(sp);
      P.spin = sp; P.spinAxis = "y"; P.weapon.push(sp);
      // estela del arma girando (se ve como un disco borroso)
      const bl = new T.Mesh(new T.CircleGeometry(wr + .6, 64), new T.MeshBasicMaterial({ map: texEstela(), color: 0xd9dee5, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
      bl.rotation.x = -PI / 2; bl.position.set(xr, yA + 3.6, 0); g.add(bl); P.blur = bl; P.weapon.push(bl);
      const bl2 = bl.clone(); bl2.position.y = yA - 3.4; g.add(bl2); P.extra.push(bl2); P.weapon.push(bl2);
    }
    if (arma === "vdisc") {
      const tambor = ww > 22, cy = rad + 4, xr = reach;
      const sp = new T.Group(); sp.position.set(xr, cy, 0);
      const mg = new Montaje();
      if (!tambor) {
        // disco vertical con dos dientes en gancho
        const R0 = rad - 1.2, pts = [];
        for (let i = 0; i < 120; i++) { const a = i / 120 * PI * 2, f = (a % PI) / PI; const diente = f < .2 ? 3.4 * (f / .2) : 0; pts.push([Math.cos(a) * (R0 + diente), Math.sin(a) * (R0 + diente)]); }
        const hs = []; for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + .3; hs.push(circulo(Math.cos(a) * R0 * .55, Math.sin(a) * R0 * .55, R0 * .16)); }
        const d = perfil(pts, ww, .8, hs, 10); uvPlanas(d, "x", "y", -rad - 2, rad + 2, -rad - 2, rad + 2);
        mg.pon(MAT.torneado(), d);
        mg.pon(MAT.herramienta(), cil(4.6, 4.6, ww + 3, 24, .5), [0, 0, 0], [PI / 2, 0, 0]);
        mg.pon(MAT.aluNegro(), cil(5.4, 5.4, 2.4, 28, .4), [0, 0, ww / 2 + 1.9], [PI / 2, 0, 0]); // polea
      } else {
        // tambor con tres filas de dientes
        mg.pon(MAT.herramienta(), cil(rad - 2, rad - 2, ww - 2.4, 40, .6), [0, 0, 0], [PI / 2, 0, 0]);
        for (const s of [-1, 1]) {
          mg.pon(MAT.torneado(), uvPlanas(cil(rad - 1.2, rad - 1.2, 1.4, 40, .4), "x", "z", -rad, rad, -rad, rad), [0, 0, s * (ww / 2 - 1)], [PI / 2, 0, 0]);
          const pt = []; for (let i = 0; i < 6; i++) { const a = i * PI / 3; pt.push([Math.cos(a) * (rad - 5), Math.sin(a) * (rad - 5), s * (ww / 2 - .2)]); }
          tornillos(mg, pt, .75, "z", s);
        }
        const filas = [-ww / 3.2, 0, ww / 3.2];
        filas.forEach((z, k) => { for (const a0 of [0, PI]) { const a = a0 + k * PI / 3; mg.pon(MAT.hardox(), perfil([[0, -2.8], [4.6, -1.6], [4.6, 1.2], [0, 2.8]], 7, .5), [Math.cos(a) * (rad - 2.6), Math.sin(a) * (rad - 2.6), z], [0, 0, a]); } });
      }
      mg.hacer(sp); g.add(sp);
      P.spin = sp; P.spinAxis = "z"; P.weapon.push(sp);
      // brazos que sujetan el arma (aluminio 7075) y el eje
      const zb = ww / 2 + (tambor ? 3 : 4.6);
      const brazo = [[16, 4], [26, 4], [xr - 4, cy - 7], [xr + 3, cy - 6.2], [xr + 7, cy], [xr + 3, cy + 6.2], [xr - 4, cy + 6.6], [16, 24]];
      const wm = new T.Group(), m2 = new Montaje();
      for (const s of [-1, 1]) {
        m2.pon(MAT.alu(), perfil(brazo, 3.2, .7), [0, 0, s * zb]);
        tornillos(m2, [[xr, cy, s * (zb + 1.6)]], 1.5, "z", s);
        m2.pon(MAT.inox(), tuerca(), [xr, cy, s * (zb + 2.4)], [PI / 2, 0, 0], [1.6, 1, 1.6]);
        tornillos(m2, [[19, 8, s * (zb + 1.6)], [19, 19, s * (zb + 1.6)]], .85, "z", s);
      }
      if (!tambor) {
        // motor del arma dentro del chasis y correa hasta la polea del disco
        const zc = ww / 2 + 1.9, a = [14, 12], b = [xr, cy];
        m2.pon(MAT.campana("#8f1d22"), cil(5, 5, 9, 28, .6), [a[0], a[1], zc - 6], [PI / 2, 0, 0]);
        m2.pon(MAT.aluNegro(), cil(2.6, 2.6, 2.4, 20, .3), [a[0], a[1], zc], [PI / 2, 0, 0]);
        const pc = []; const r1 = 2.9, r2 = 5.9, ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (let i = 0; i <= 12; i++) { const t = ang + PI / 2 + i / 12 * PI; pc.push([a[0] + Math.cos(t) * r1, a[1] + Math.sin(t) * r1, zc]); }
        for (let i = 0; i <= 12; i++) { const t = ang - PI / 2 + i / 12 * PI; pc.push([b[0] + Math.cos(t) * r2, b[1] + Math.sin(t) * r2, zc]); }
        m2.pon(MAT.cable(0x15161a), tubo(pc, .7, true, 64));
      }
      m2.hacer(wm); g.add(wm); P.weapon.push(wm);
      // frontal bajo el arma
      est.pon(MAT.hardox(), perfil([[0, 0], [10, 0], [10, .5], [0, 4]], tambor ? 40 : 30, .4), [29, .3, 0]);
      const bl = new T.Mesh(tambor ? new T.CylinderGeometry(rad + .6, rad + .6, ww - 1.4, 40, 1, true) : new T.CircleGeometry(rad + 1.6, 48),
        new T.MeshBasicMaterial({ map: texEstela(), color: 0xd9dee5, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
      if (tambor) bl.rotation.x = PI / 2;
      bl.position.set(xr, cy, 0); g.add(bl); P.blur = bl; P.weapon.push(bl);
      if (!tambor) { bl.scale.set(1, 1, 1); const bl2 = bl.clone(); bl.position.z = ww / 2 + .3; bl2.position.z = -ww / 2 - .3; g.add(bl2); P.extra.push(bl2); P.weapon.push(bl2); }
    }

    // ----- servo: pala volteadora -----
    if (acc === "flipper") {
      const pv = new T.Group(); pv.position.set(-6, 25.6, 0);
      const inner = new T.Group(); inner.rotation.z = -.44; pv.add(inner);
      const m = new Montaje(), largo = 51;
      const geo = uvPlanas(caja(largo, 2, 54, .7), "z", "x", -27, 27, -largo / 2, largo / 2);
      m.pon(matTapa({ color, tipo, ancho: largo, largo: 54, texto: nombre, sub: rival ? "" : "UNI·MAKERS EPSE", semilla: semilla + 5 }), geo, [largo / 2, -1, 0]);
      m.pon(MAT.herramienta(), perfil([[0, 0], [5, -1.4], [5, -1.7], [0, -2]], 54, .25), [largo - .2, 0, 0]);
      for (const z of [-13, 13]) m.pon(MAT.aluNegro(), caja(40, 1.2, 2, .4), [22, -2.5, z]);
      for (const z of [-20, -7, 7, 20]) m.pon(MAT.inox(), cil(2.2, 2.2, 5, 18, .3), [0, -1, z], [PI / 2, 0, 0]);
      const pts = []; for (const x of [8, 20, 32, 44]) for (const z of [-24.5, 24.5]) pts.push([x, 0, z]);
      tornillos(m, pts, .85);
      m.hacer(inner); g.add(pv);
      P.flip = pv; P.weapon.push(pv);
      // cilindro (neumático o empujador del servo) entre el chasis y la pala
      const ram = cilindroActuador(); g.add(ram.g); P.weapon.push(ram.g);
      const ancla = new T.Vector3(0, 6.5, 0), enPala = new T.Vector3(30, -2, 0);
      P.extra.push({ anim: () => { const q = enPala.clone().applyMatrix4(new T.Matrix4().makeRotationZ(inner.rotation.z + pv.rotation.z)).add(pv.position); ram.unir(ancla, q); } });
    }
    // ----- servo: elevador (horquillas) -----
    if (acc === "lift") {
      const pv = new T.Group(); pv.position.set(-6, 26.4, 0);
      const inner = new T.Group(); inner.rotation.z = -.45; pv.add(inner);
      const m = new Montaje(), largo = 50;
      for (const z of [-17, 17]) {
        m.pon(MAT.aluNegro(), perfil([[-3, -2.8], [largo - 6, -2.6], [largo, -1.6], [largo, 0], [-3, 2.8]], 3.2, .6), [0, 0, z]);
        m.pon(MAT.herramienta(), perfil([[0, 0], [6, -1.5], [6, -1.9], [0, -2.6]], 3.4, .3), [largo - .3, 0, z]);
      }
      m.pon(MAT.alu(), cil(1.8, 1.8, 36, 18, .3), [16, -.6, 0], [PI / 2, 0, 0]);
      m.pon(MAT.alu(), cil(1.8, 1.8, 36, 18, .3), [largo - 12, -1.4, 0], [PI / 2, 0, 0]);
      m.pon(MAT.inox(), cil(1.4, 1.4, 42, 16, .2), [0, 0, 0], [PI / 2, 0, 0]);
      m.pon(pint, caja(14, 1.6, 38, .6), [largo - 12, -.2, 0]);
      tornillos(m, [[largo - 12, .6, -12], [largo - 12, .6, 12]], .8);
      m.hacer(inner); g.add(pv);
      P.arm = pv; P.armMode = "lift"; P.weapon.push(pv);
      // soportes del eje y servo
      for (const z of [-20.5, 20.5]) est.pon(MAT.alu(), caja(7, 6, 3, 1), [-6, yT + 4.6, z]);
      est.pon(MAT.servo(), caja(9, 6.5, 13, .8, 3, "cara"), [-15, yT + 5.2, 0]);
    }
    // ----- servo: martillo / hacha -----
    if (acc === "hammer") {
      const torre = [[-15, 0], [-1, 0], [-1, 8], ...arcoP(-8, 8, 7, 0, PI, 10), [-15, 8]];
      for (const z of [-6, 6]) est.pon(MAT.alu(), perfil(torre, 3, .6), [0, 26, z]);
      tornillos(est, [[-8, 34, 7.6]], 1.3, "z", 1); tornillos(est, [[-8, 34, -7.6]], 1.3, "z", -1);
      est.pon(MAT.aluNegro(), cil(5.6, 5.6, 6, 28, .6), [-8, 34, -11.5], [PI / 2, 0, 0]); // reductora
      est.pon(MAT.inox(), cil(3.8, 3.8, 9, 24, .5), [-8, 34, -19], [PI / 2, 0, 0]);      // motor
      const pv = new T.Group(); pv.position.set(-8, 34, 0);
      const m = new Montaje();
      m.pon(MAT.aluNegro(), caja(70, 7, 6, 1.2), [31, 0, 0]);
      for (const x of [14, 28, 42]) for (const s of [-1, 1]) m.pon(MAT.negro(), cil(1.8, 1.8, .3, 16, 0), [x, 0, s * 3.05], [PI / 2, 0, 0]);
      m.pon(MAT.herramienta(), caja(11, 9, 15, 1.4), [64, -1, 0]);
      m.pon(MAT.herramienta(), new T.ConeGeometry(3.6, 13, 4), [64, -12, 0], [PI, PI / 4, 0]);
      m.pon(MAT.hardox(), new T.ConeGeometry(2.4, 6, 4), [69.5, 2.5, 0], [0, PI / 4, -PI / 2, "ZYX"]);
      tornillos(m, [[60, -1, 7.6], [68, -1, 7.6]], .9, "z", 1);
      tornillos(m, [[60, -1, -7.6], [68, -1, -7.6]], .9, "z", -1);
      m.hacer(pv); g.add(pv);
      P.hammer = pv; P.weapon.push(pv);
    }
    // ----- servo: brazo trasero para levantarse -----
    if (acc === "srim") {
      const pv = new T.Group(); pv.position.set(-22, 28, 0);
      const m = new Montaje();
      m.pon(MAT.aluNegro(), caja(30, 3, 8, .8), [-15, 0, 0]);
      m.pon(MAT.goma("normal"), caja(4, 4, 12, 1.2), [-29, -1, 0]);
      m.hacer(pv); g.add(pv); P.arm = pv; P.armMode = "srim"; P.weapon.push(pv);
    }

    est.hacer(g);
    // nombre de cada malla para depurar y para quemarlo luego
    g.traverse((o) => { if (o.isMesh) o.userData.robot = true; });

    /* --- animación propia: ruedas que ruedan, estela del arma, cilindros --- */
    let prev = null;
    P.anim = (b, dt) => {
      if (prev) {
        const dx = b.x - prev.x, dy = b.y - prev.y, c = Math.cos(b.a), s = Math.sin(b.a);
        const av = dx * c + dy * s; let da = b.a - prev.a; da = Math.atan2(Math.sin(da), Math.cos(da));
        const inv = b.inverted ? -1 : 1;
        if (Math.abs(av) < 40 && Math.abs(da) < 1) for (const r of P.ruedas) r.giro.rotation.z -= inv * (av - inv * r.lado * RZ * da) / 13;
      }
      prev = { x: b.x, y: b.y, a: b.a };
      if (P.blur) {
        const k = Math.max(0, Math.min(1, (b.rpm - .12) / .55));
        for (const bl of [P.blur, ...P.extra.filter((e) => e.isMesh)]) { bl.material.opacity = k * .5; bl.visible = k > .01 && !P.dark; }
      }
      for (const e of P.extra) if (e.anim) e.anim();
    };
    /* --- robot destruido: pintura quemada, LED apagado --- */
    P.destruir = () => {
      g.traverse((o) => { if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map(quemado) : quemado(o.material); });
      for (const l of P.leds) l.visible = false;
      if (P.blur) P.blur.visible = false;
    };
    P.liberar = () => {
      g.traverse((o) => { if (o.isMesh) { if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { if (m && !m.userData.compartido) m.dispose(); }); } });
    };
    return P;
  }
  const arcoP = (cx, cy, r, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };

  // Cilindro de dos piezas (camisa y vástago) que se estira entre dos puntos
  function cilindroActuador() {
    const g = new T.Group(), cam = new T.Mesh(cil(2.1, 2.1, 12, 18, .5), MAT.alu()), vas = new T.Mesh(new T.CylinderGeometry(.9, .9, 1, 12), MAT.inox());
    cam.castShadow = vas.castShadow = true; g.add(cam, vas);
    const Y = new T.Vector3(0, 1, 0), d = new T.Vector3();
    return {
      g, unir(a, b) {
        d.subVectors(b, a); const l = d.length(); d.normalize();
        g.position.copy(a); g.quaternion.setFromUnitVectors(Y, d);
        cam.position.y = 6; const lv = Math.max(.5, l - 11); vas.scale.y = lv; vas.position.y = 11 + lv / 2 - .5;
      },
    };
  }
  // estela de un arma girando: anillo más marcado en las puntas, rayas de movimiento
  const texEstela = () => una("estela", () => textura(lienzo(256, 256, (g, w, h) => {
    const c = w / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, "rgba(255,255,255,.05)"); gr.addColorStop(.3, "rgba(255,255,255,.3)"); gr.addColorStop(.8, "rgba(255,255,255,.45)"); gr.addColorStop(.92, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    sembrar(31); g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 40; i++) { const r = azar() * c; g.strokeStyle = `rgba(0,0,0,${.15 + azar() * .3})`; g.lineWidth = 1 + azar() * 3; g.beginPath(); g.arc(c, c, r, 0, PI * 2); g.stroke(); }
  }), false, false));

  // Material quemado (cuando el robot queda destruido)
  const cacheQ = new Map();
  function quemado(m) {
    if (!m || m.isMeshBasicMaterial) return m;
    if (cacheQ.has(m)) return cacheQ.get(m);
    const q = m.clone(); q.userData = { compartido: true };
    if (q.color) q.color.multiplyScalar(.22);
    q.roughness = Math.min(1, (q.roughness || .5) + .35); q.metalness = Math.min(q.metalness, .4);
    if (q.clearcoat !== undefined) q.clearcoat = 0;
    cacheQ.set(m, q); return q;
  }

  /* ================= Piezas sueltas (salen volando) ================= */
  function pieza(tipo, color, w = 30, l = 20) {
    let o;
    if (tipo === "wheel") { o = rueda(0x1f2124, "normal", 13, 9, 1).g; o.rotation.order = "YXZ"; }
    else {
      const m = new Montaje(); o = new T.Group();
      if (tipo === "panel") { m.pon(MAT.pintura(color, "acero"), caja(w, 1.8, l, .6)); tornillos(m, [[w / 2 - 2, .9, l / 2 - 2], [-w / 2 + 2, .9, -l / 2 + 2]], .9); }
      else if (tipo === "weapon") { m.pon(MAT.herramienta(), caja(w, 4, l, 1)); m.pon(MAT.hardox(), caja(8, 5.4, l + 1, 1), [w / 2 - 4, 0, 0]); }
      else m.pon(color === "#6b7886" ? MAT.hardox() : MAT.pintura(color, "acero"), caja(w, 1.4, l, .4));
      m.hacer(o);
    }
    o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    o.liberar = () => o.traverse((c) => { if (c.isMesh && c.geometry && !Object.values(GEO).includes(c.geometry)) c.geometry.dispose(); });
    return o;
  }

  /* ================= Entorno: pabellón con focos ================= */
  const _env = new WeakMap();
  function entorno(renderer) {
    if (_env.has(renderer)) return _env.get(renderer);
    const esc = new T.Scene();
    const emisor = (col, k) => { const m = new T.MeshBasicMaterial({ color: col, side: T.DoubleSide, toneMapped: false }); m.color.multiplyScalar(k); return m; };
    const panel = (w, h, pos, col, k, mira) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), emisor(col, k)); p.position.set(pos[0], pos[1], pos[2]); p.lookAt(mira ? new T.Vector3(...mira) : new T.Vector3(pos[0], 0, pos[2])); esc.add(p); };
    // pabellón (nunca negro puro: PMREM guarda en RGBE y los ceros dan problemas en algunas GPU)
    const sala = new T.SphereGeometry(40, 48, 24), cols = [], pos = sala.attributes.position;
    const techo = new T.Color(0x12151b), horiz = new T.Color(0x262a31), suelo = new T.Color(0x22262b);
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 40; const c = y > 0 ? horiz.clone().lerp(techo, Math.min(1, y * 2)) : horiz.clone().lerp(suelo, Math.min(1, -y * 4)); cols.push(c.r, c.g, c.b); }
    sala.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    esc.add(new T.Mesh(sala, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true, toneMapped: false })));
    // suelo de la arena iluminado, muros con franjas amarillas y gradas con público (dan brillo al horizonte)
    const disco = new T.Mesh(new T.CircleGeometry(30, 48), emisor(0x5b6067, .35)); disco.rotation.x = -PI / 2; disco.position.y = -3; esc.add(disco);
    const anillo = (r, y0, y1, col, k) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, y1 - y0, 48, 1, true), emisor(col, k)); m.position.y = (y0 + y1) / 2; esc.add(m); };
    anillo(19, -3, -1.6, 0xf2b705, .3);
    anillo(19.5, -1.6, 4, 0x3b414a, .3);
    anillo(27, 4, 13, 0x6d6258, .22);
    // parrilla de focos LED sobre la arena, techo claro difuso y focos laterales
    for (const x of [-7, 0, 7]) for (const z of [-7, 0, 7]) panel(5.2, 2.6, [x, 15, z], 0xfff6ea, 2.6);
    panel(26, 26, [0, 17, 0], 0x8f9cb0, .12);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; panel(10, 4, [Math.cos(a) * 17, 11, Math.sin(a) * 17], 0xeef3ff, 1.1, [0, 0, 0]); }
    // focos de las gradas (cálidos)
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + .2; panel(2.4, 1.4, [Math.cos(a) * 25, 9, Math.sin(a) * 25], 0xffd7a0, 3.2, [0, 0, 0]); }
    let res = null;
    try { const pm = new T.PMREMGenerator(renderer); res = pm.fromScene(esc, .04).texture; pm.dispose(); } catch (e) { res = null; }
    esc.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    _env.set(renderer, res); return res;
  }

  /* ================= Arena ================= */
  // Suelo: chapa lagrimada pintada, gastada en el centro, con juntas, huellas de goma,
  // arañazos de las armas, el logo del club y el foso con su banda de peligro.
  function pintarSuelo(g, S, o, pal) {
    const { W, WALL, PIT } = o;
    sembrar(41);
    g.save(); g.scale(S, S);
    g.fillStyle = pal.base; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 140; i++) { const x = azar() * W, y = azar() * W, r = 30 + azar() * 140; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, pal.nube(azar())); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    // pintura gastada donde más se conduce: manchas alargadas y suaves, sobre todo en el centro
    for (let i = 0; i < 46; i++) {
      const cx = W / 2 + (azar() - .5) * W * .66, cy = W / 2 + (azar() - .5) * W * .56, r = 24 + azar() * 60, e = .35 + azar() * .4, a = azar() * PI;
      g.save(); g.translate(cx, cy); g.rotate(a); g.scale(1, e);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, pal.gastado(.32)); gr.addColorStop(1, pal.gastado(0)); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r);
      g.restore();
    }
    // polvillo de pintura saltada (puntitos)
    for (let i = 0; i < 2600; i++) { const x = W / 2 + (azar() - .5) * W * .9, y = W / 2 + (azar() - .5) * W * .9; g.fillStyle = pal.gastado(.35 + azar() * .4); g.fillRect(x, y, .6 + azar() * 1.6, .6 + azar() * 1.2); }
    // logo del club en el centro, pintura blanca medio borrada
    g.save(); g.translate(W / 2, W / 2);
    g.strokeStyle = pal.logo(.34); g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 112, 0, PI * 2); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 100, 0, PI * 2); g.stroke();
    g.fillStyle = pal.logo(.3); g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `700 58px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText("UNI·MAKERS", 0, -8);
    g.font = `600 26px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText("ARENA EPSE · ELCHE", 0, 36);
    g.restore();
    // el logo se borra a rayas finas (por donde pasan las ruedas) y a puntitos
    for (let i = 0; i < 900; i++) { const x = W / 2 + (azar() - .5) * 250, y = W / 2 + (azar() - .5) * 250; g.fillStyle = pal.base2; g.fillRect(x, y, 1 + azar() * 3, 1 + azar() * 2); }
    for (let i = 0; i < 40; i++) { const y = W / 2 + (azar() - .5) * 230; g.fillStyle = pal.base2; g.globalAlpha = .25 + azar() * .4; g.fillRect(W / 2 - 130, y, 260, 2 + azar() * 6); g.globalAlpha = 1; }
    // zonas de salida (esquinas pintadas)
    const salida = (x, y, col) => { g.strokeStyle = col; g.lineWidth = 4; const s = 46; for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + dx * s, y + dy * (s - 16)); g.lineTo(x + dx * s, y + dy * s); g.lineTo(x + dx * (s - 16), y + dy * s); g.stroke(); } };
    salida(200, 400, pal.salidaA); salida(600, 400, pal.salidaB);
    // juntas de las chapas (cada 200) con tornillos avellanados
    g.strokeStyle = pal.junta; g.lineWidth = 2.2;
    for (let i = 200; i < W; i += 200) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, W); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
    for (let i = 0; i <= W; i += 200) for (let j = 0; j <= W; j += 50) for (const [x, y] of [[i, j], [j, i]]) { g.fillStyle = pal.tornillo; g.beginPath(); g.arc(x + 5, y + 5, 2.4, 0, PI * 2); g.fill(); g.fillStyle = pal.junta; g.fillRect(x + 4, y + 4.4, 2, 1.2); }
    // huellas de goma: trayectorias de robots (dos rodadas paralelas separadas como las ruedas), tenues y cruzadas
    g.lineCap = "round";
    for (let i = 0; i < 34; i++) {
      let x = 120 + azar() * (W - 240), y = 120 + azar() * (W - 240), a = azar() * PI * 2, giro = (azar() - .5) * .05;
      const pasos = 20 + azar() * 50 | 0, al = .025 + azar() * .05, pts = [];
      for (let k = 0; k < pasos; k++) { pts.push([x, y, a]); a += giro + (azar() - .5) * .03; x += Math.cos(a) * 6; y += Math.sin(a) * 6; if (azar() < .04) giro = (azar() - .5) * .12; }
      for (const lado of [-33, 33]) {
        g.strokeStyle = pal.goma(al); g.lineWidth = 6 + azar() * 2;
        g.beginPath(); pts.forEach(([px, py, pa], k) => { const qx = px - Math.sin(pa) * lado, qy = py + Math.cos(pa) * lado; if (k) g.lineTo(qx, qy); else g.moveTo(qx, qy); }); g.stroke();
      }
    }
    // frenazos y derrapes cortos, más oscuros
    for (let i = 0; i < 26; i++) { const x = 100 + azar() * (W - 200), y = 100 + azar() * (W - 200), a = azar() * PI, l = 10 + azar() * 26; g.strokeStyle = pal.goma(.06 + azar() * .07); g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.lineCap = "butt";
    // arañazos y mordiscos de las armas (líneas claras finas, en grupos)
    for (let i = 0; i < 90; i++) {
      const x = 60 + azar() * (W - 120), y = 60 + azar() * (W - 120), a = azar() * PI;
      for (let k = 0; k < 3 + azar() * 6; k++) {
        const l = 5 + azar() * 22, ox = (azar() - .5) * 14, oy = (azar() - .5) * 14, aa = a + (azar() - .5) * .25;
        g.strokeStyle = pal.raya(azar()); g.lineWidth = .3 + azar() * .5;
        g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(aa) * l, y + oy + Math.sin(aa) * l); g.stroke();
      }
    }
    // foso: banda de peligro alrededor y rótulo
    g.save(); const m = 9;
    g.beginPath(); g.rect(PIT.x - m, PIT.y - m, PIT.w + 2 * m, PIT.h + 2 * m); g.rect(PIT.x, PIT.y, PIT.w, PIT.h); g.clip("evenodd");
    g.fillStyle = pal.peligroB; g.fillRect(PIT.x - m, PIT.y - m, PIT.w + 2 * m, PIT.h + 2 * m);
    g.fillStyle = pal.peligroA;
    for (let x = PIT.x - PIT.h - 2 * m; x < PIT.x + PIT.w + m; x += 16) { g.beginPath(); g.moveTo(x, PIT.y + PIT.h + m); g.lineTo(x + 8, PIT.y + PIT.h + m); g.lineTo(x + 8 + PIT.h + 2 * m, PIT.y - m); g.lineTo(x + PIT.h + 2 * m, PIT.y - m); g.fill(); }
    g.restore();
    g.fillStyle = pal.peligroA; g.font = `700 22px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = "center";
    g.save(); g.translate(PIT.x - 22, PIT.y + PIT.h / 2); g.rotate(-PI / 2); g.fillText("FOSO", 0, 0); g.restore();
    g.fillText("FOSO", PIT.x + PIT.w / 2, PIT.y - 18);
    // pintura saltada de la banda
    for (let i = 0; i < 80; i++) { const t = azar(); const lado = azar() * 4 | 0; const x = lado < 2 ? PIT.x - m + t * (PIT.w + 2 * m) : (lado === 2 ? PIT.x - m : PIT.x + PIT.w) + azar() * m; const y = lado >= 2 ? PIT.y - m + t * (PIT.h + 2 * m) : (lado === 0 ? PIT.y - m : PIT.y + PIT.h) + azar() * m; g.fillStyle = pal.metal; g.beginPath(); g.arc(x, y, .8 + azar() * 2.2, 0, PI * 2); g.fill(); }
    g.restore();
  }
  // Chapa lagrimada: relieve de los gajos (se repite muchas veces por el suelo)
  const texLagrimado = () => una("lagr", () => {
    const c = lienzo(256, 256, (g, w, h) => {
      g.fillStyle = "#707070"; g.fillRect(0, 0, w, h);
      const paso = w / 4;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const x = (i + .5) * paso, y = (j + .5) * paso, a = (i + j) % 2 ? PI / 4 : -PI / 4;
        for (let k = 0; k < 6; k++) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = gris(112 + k * 22); const l = paso * .74 * (1 - k * .1), an = paso * .2 * (1 - k * .14); g.beginPath(); g.ellipse(0, 0, l / 2, an / 2, 0, 0, PI * 2); g.fill(); g.restore(); }
      }
    });
    return normalDe(c, 3);
  });
  function arena(escena, renderer, o) {
    const { W, WALL, PIT, peligro = "#f2b705" } = o;
    const H = W / 2, maxAniso = renderer.capabilities.getMaxAnisotropy();
    const grupo = new T.Group(); escena.add(grupo);
    const res = ALTA ? 2048 : 1024;
    const cv = document.createElement("canvas"), co = document.createElement("canvas");
    cv.width = cv.height = res; co.width = co.height = res / 2;
    const tCol = new T.CanvasTexture(cv), tOrm = new T.CanvasTexture(co);
    tCol.encoding = T.sRGBEncoding; tCol.anisotropy = tOrm.anisotropy = maxAniso;
    const repintar = () => {
      pintarSuelo(cv.getContext("2d"), res / W, o, {
        base: "#3b4149", base2: "#3e444c", nube: (a) => a < .5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.06)",
        gastado: (a) => `rgba(112,118,126,${a * .5})`, logo: (a) => `rgba(232,236,240,${a})`, salidaA: "rgba(232,236,240,.4)", salidaB: "rgba(229,72,77,.45)",
        junta: "rgba(10,12,14,.75)", tornillo: "#7d838a", goma: (a) => `rgba(8,9,10,${a})`, raya: (a) => a < .75 ? `rgba(170,176,183,${.18 + a * .35})` : "rgba(0,0,0,.22)",
        peligroA: peligro, peligroB: "#16191d", metal: "#8a9096",
      });
      const orm = (r, m, a = 1) => `rgba(255,${r * 255 | 0},${m * 255 | 0},${a})`;
      pintarSuelo(co.getContext("2d"), res / 2 / W, o, {
        base: orm(.68, 0), base2: orm(.68, 0), nube: (a) => a < .5 ? orm(.6, 0, .4) : orm(.78, 0, .4),
        gastado: (a) => orm(.42, 1, a * .9), logo: (a) => orm(.5, 0, a * 1.6), salidaA: orm(.5, 0, .8), salidaB: orm(.5, 0, .8),
        junta: orm(.9, 0, .8), tornillo: orm(.35, 1), goma: (a) => orm(.9, 0, a * 2), raya: (a) => a < .75 ? orm(.28, 1, .9) : orm(.8, 0, .4),
        peligroA: orm(.55, 0), peligroB: orm(.6, 0), metal: orm(.4, 1),
      });
      tCol.needsUpdate = tOrm.needsUpdate = true;
    };
    repintar();
    // suelo con el agujero del foso (forma con hueco); UV = coordenadas del simulador
    const forma = new T.Shape([new T.Vector2(-H, -H), new T.Vector2(H, -H), new T.Vector2(H, H), new T.Vector2(-H, H)]);
    const hx0 = PIT.x - H, hx1 = PIT.x + PIT.w - H, hz0 = PIT.y - H, hz1 = PIT.y + PIT.h - H;
    const hueco = new T.Path([new T.Vector2(hx0, -hz0), new T.Vector2(hx0, -hz1), new T.Vector2(hx1, -hz1), new T.Vector2(hx1, -hz0)]);
    forma.holes.push(hueco);
    const gs = new T.ShapeGeometry(forma); gs.rotateX(-PI / 2);
    uvPlanas(gs, "x", "z", -H, H, H, -H);
    const lagr = texLagrimado();
    const mSuelo = new T.MeshStandardMaterial({ map: tCol, roughnessMap: tOrm, metalnessMap: tOrm, roughness: 1, metalness: 1, normalMap: lagr, normalScale: v2(.55) });
    mSuelo.onBeforeCompile = (sh) => {
      sh.uniforms.repNormal = { value: W / 22 };
      // los #include se expanden después: hay que sustituir el trozo entero
      sh.fragmentShader = "uniform float repNormal;\n" + sh.fragmentShader.replace("#include <normal_fragment_maps>", T.ShaderChunk.normal_fragment_maps.split("texture2D( normalMap, vUv )").join("texture2D( normalMap, vUv * repNormal )"));
    };
    const suelo = new T.Mesh(gs, mSuelo); suelo.receiveShadow = true; grupo.add(suelo);
    // foso: paredes interiores oscuras y fondo
    const tf = textura(lienzo(64, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5a6068"); gr.addColorStop(.12, "#2a2e33"); gr.addColorStop(.5, "#0d0f11"); gr.addColorStop(1, "#040506"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 18; y += 6) { g.fillStyle = y % 12 ? "#16191d" : peligro; g.fillRect(0, y, w, 6); }
    }), true, false);
    const mFoso = new T.MeshStandardMaterial({ map: tf, roughness: .8, metalness: .3, side: T.BackSide });
    const fondo = 140, foso = new T.Mesh(new T.BoxGeometry(PIT.w, fondo, PIT.h, 1, 1, 1), [mFoso, mFoso, new T.MeshBasicMaterial({ visible: false }), new T.MeshStandardMaterial({ color: lin(0x050607), roughness: 1, side: T.BackSide }), mFoso, mFoso]);
    foso.position.set((hx0 + hx1) / 2, -fondo / 2, (hz0 + hz1) / 2); foso.receiveShadow = true; grupo.add(foso);
    // muros: chapa de acero con franjas de peligro (desgastadas) por dentro
    const tPel = textura(lienzo(512, 64, (g, w, h) => {
      sembrar(51); g.fillStyle = "#15181c"; g.fillRect(0, 0, w, h);
      g.fillStyle = peligro; for (let x = -h; x < w + h; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.fill(); }
      for (let i = 0; i < 260; i++) { g.fillStyle = azar() < .7 ? "#7f858c" : "rgba(0,0,0,.4)"; g.beginPath(); g.arc(azar() * w, h * (azar() < .6 ? .7 + azar() * .3 : azar()), .6 + azar() * 2.6, 0, PI * 2); g.fill(); }
      for (let i = 0; i < 60; i++) { g.strokeStyle = "rgba(160,166,172,.6)"; g.lineWidth = .6; g.beginPath(); const x = azar() * w, y = azar() * h; g.moveTo(x, y); g.lineTo(x + (azar() - .5) * 60, y + (azar() - .5) * 8); g.stroke(); }
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(.75, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(20,16,10,.45)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }), true);
    tPel.repeat.set(W / 80, 1);
    const mPel = new T.MeshStandardMaterial({ map: tPel, roughness: .55, metalness: .25, normalMap: DET.fino(), normalScale: v2(.2) });
    const mAcero = MAT.hardox(), mNegro = std({ color: lin(0x1b1d21), roughness: .5, metalness: .6, normalMap: DET.fino(), normalScale: v2(.2) });
    const wh = 36, m = new Montaje();
    for (const [w, d, x, z, giro] of [[W, WALL, 0, -H + WALL / 2, 0], [W, WALL, 0, H - WALL / 2, PI], [WALL, W, -H + WALL / 2, 0, PI / 2], [WALL, W, H - WALL / 2, 0, -PI / 2]]) {
      m.pon(mAcero, caja(w, wh, d, 1.5), [x, wh / 2, z]);
      m.pon(mAcero, caja(Math.max(w, d) - (w > d ? 0 : 0), 2.4, 6, .8), [x, wh + 1.2, z], [0, w > d ? 0 : PI / 2, 0]);
      // cara interior con las franjas
      const p = new T.PlaneGeometry(W - 2 * WALL, wh - 2, 1, 1);
      const nx = Math.sin(giro), nz = Math.cos(giro);
      m.pon(mPel, p, [x + nx * (WALL / 2 + .05), wh / 2, z + nz * (WALL / 2 + .05)], [0, giro, 0]);
    }
    // postes de la estructura y largueros arriba
    const altoP = 250, postes = [];
    for (let i = 0; i <= 4; i++) { const t = -H + WALL / 2 + i * (W - WALL) / 4; postes.push([t, -H + WALL / 2], [t, H - WALL / 2], [-H + WALL / 2, t], [H - WALL / 2, t]); }
    const vistos = new Set();
    for (const [x, z] of postes) { const k = x.toFixed(1) + "," + z.toFixed(1); if (vistos.has(k)) continue; vistos.add(k); m.pon(mNegro, caja(7, altoP - wh, 7, 1.2), [x, wh + (altoP - wh) / 2, z]); }
    for (const [w, d, x, z] of [[W - WALL + 7, 7, 0, -H + WALL / 2], [W - WALL + 7, 7, 0, H - WALL / 2], [7, W - WALL + 7, -H + WALL / 2, 0], [7, W - WALL + 7, H - WALL / 2, 0]]) {
      m.pon(mNegro, caja(w, 6, d, 1.2), [x, altoP, z]);
    }
    m.hacer(grupo);
    // policarbonato: casi invisible, solo reflejos y alguna marca
    const tPoli = textura(lienzo(512, 256, (g, w, h) => {
      sembrar(61); g.fillStyle = "rgb(80,80,80)"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 120; i++) { const v = 60 + azar() * 120; g.strokeStyle = gris(v); g.lineWidth = .5 + azar(); g.beginPath(); const x = azar() * w, y = h * (.5 + azar() * .5); g.moveTo(x, y); g.lineTo(x + (azar() - .5) * 50, y + (azar() - .5) * 20); g.stroke(); }
      for (let i = 0; i < 14; i++) { const x = azar() * w, y = h * (.6 + azar() * .35), r = 3 + azar() * 9; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgb(200,200,200)"); gr.addColorStop(1, "rgba(20,20,20,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    }), false);
    const mPoli = new T.MeshPhysicalMaterial({ color: lin(0xe4edf5), metalness: 0, roughness: .06, transparent: true, opacity: .2, alphaMap: tPoli, depthWrite: false, side: T.DoubleSide, envMapIntensity: 2.2 });
    mPoli.alphaMap.repeat.set(4, 1);
    const altoV = altoP - wh - 4;
    for (const [x, z, ry] of [[0, -H + WALL / 2, 0], [0, H - WALL / 2, PI], [-H + WALL / 2, 0, PI / 2], [H - WALL / 2, 0, -PI / 2]]) {
      const pv = new T.Mesh(new T.PlaneGeometry(W - WALL, altoV), mPoli); pv.position.set(x, wh + 2 + altoV / 2, z); pv.rotation.y = ry; pv.renderOrder = 2; grupo.add(pv);
    }
    // pabellón: suelo de hormigón alrededor y luces lejanas
    const exterior = new T.Mesh(new T.RingGeometry(H * 1.02 * Math.SQRT2, 2600, 4, 1, PI / 4), std({ color: lin(0x15171b), roughness: .92, metalness: 0 }));
    exterior.rotation.x = -PI / 2; exterior.rotation.z = 0; exterior.position.y = -.5; exterior.receiveShadow = true; grupo.add(exterior);
    const mLuz = new T.MeshBasicMaterial({ color: lin(0xfff1dc), toneMapped: false }); mLuz.color.multiplyScalar(3);
    const luces = new Montaje();
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, r = 1300; luces.pon(mLuz, new T.PlaneGeometry(60, 24), [Math.cos(a) * r, 520 + (i % 2) * 60, Math.sin(a) * r], [0, -a - PI / 2, 0]); }
    luces.hacer(grupo, false);
    return { grupo, repintar, suelo };
  }

  /* Texturas de partículas: humo suave y punto de fuego */
  function particulas() {
    return una("part", () => ({
      humo: textura(lienzo(128, 128, (g, w, h) => {
        sembrar(71);
        for (let i = 0; i < 14; i++) { const x = w / 2 + (azar() - .5) * w * .4, y = h / 2 + (azar() - .5) * h * .4, r = w * (.18 + azar() * .2); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      }), false, false),
      fuego: textura(lienzo(64, 64, (g, w, h) => {
        const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.25, "rgba(255,255,255,.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }), false, false),
    }));
  }

  // Cuando cargan las fuentes, los rótulos se repintan con la buena
  function fuentesListas() { cacheL.clear(); cacheTapa.clear(); }

  window.Robots3D = { robot, pieza, arena, entorno, particulas, fuentesListas, ALTA, lin, MAT };
})();
