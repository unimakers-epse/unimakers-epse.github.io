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
  const lienzo = (w, h, dibujar) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    dibujar(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  };
  const cache = {};
  const tex = (k, f) => cache[k] || (cache[k] = f());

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
  const texPCB = () => tex("pcb", () => lienzo(256, 256, (g, w, h) => {
    g.fillStyle = "#14532d"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#1f7a44"; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) { g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 120, y); g.lineTo(x + (Math.random() - .5) * 120, y + (Math.random() - .5) * 120); g.stroke(); }
    g.fillStyle = "#c9a04a"; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2.5, 0, 7); g.fill(); }
    g.fillStyle = "#111"; g.fillRect(90, 90, 70, 70); g.fillStyle = "#333"; g.fillRect(30, 30, 40, 22); g.fillRect(180, 190, 46, 26);
    g.fillStyle = "#d9d9d9"; for (let i = 0; i < 26; i++) g.fillRect(10 + i * 9, 238, 5, 12);
  }));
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
    goma: () => new T.MeshStandardMaterial({ color: C(0x1a1a1a), metalness: 0, roughness: .92 }),
    acero: () => new T.MeshStandardMaterial({ color: C(0xbfc4cc), metalness: 1, roughness: .18 }),
    pcb: () => new T.MeshStandardMaterial({ map: texPCB(), metalness: .2, roughness: .5 }),
    oro: () => new T.MeshStandardMaterial({ map: texMLI(), metalness: 1, roughness: .32 }),
  };
  const malla = (geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; };
  /* parte con dirección de despiece y etiqueta */
  const parte = (grupo, obj, nombre, dir) => { obj.userData = { nombre, dir: dir || new T.Vector3(), base: obj.position.clone() }; grupo.add(obj); grupo.partes.push(obj); return obj; };

  /* ================= CUBESAT =================
     Proporciones de un CubeSat real: 100 x 100 mm por unidad y 113,5 mm de alto,
     raíles de 8,5 mm en las esquinas, paneles con dos células solares de esquinas
     recortadas por cara y unidad, antenas de cinta en la cara superior, cámara y
     muelles de separación. 1 unidad de escena = 100 mm. */
  const texCelula = () => tex("celula", () => lienzo(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, "#1a1f4a"); gr.addColorStop(.45, "#232a63"); gr.addColorStop(.55, "#2b2f6e"); gr.addColorStop(1, "#151a3d");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(200,205,225,.38)"; g.lineWidth = 1;
    for (let x = 6; x < w; x += 7) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = "#c8ccd6"; [h * .18, h * .5, h * .82].forEach((y) => g.fillRect(0, y - 3, w, 6));
    g.fillStyle = "#e1e4ea"; g.fillRect(w * .5 - 14, h - 22, 28, 22); g.fillRect(w * .5 - 14, 0, 28, 14);
  }));
  const texPlaca = (semilla) => tex("placa" + semilla, () => lienzo(512, 512, (g, w, h) => {
    let s = semilla * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    g.fillStyle = "#0f3b26"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(60,150,95,.55)"; g.lineWidth = 2;
    for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); const a = r() > .5; g.lineTo(a ? x + (r() - .5) * 200 : x, a ? y : y + (r() - .5) * 200); g.lineTo(x + (r() - .5) * 200, y + (r() - .5) * 200); g.stroke(); }
    g.fillStyle = "#c9a04a"; for (let i = 0; i < 160; i++) g.fillRect(r() * w, r() * h, 4, 4);
    for (let i = 0; i < 9; i++) { const x = 40 + r() * (w - 140), y = 40 + r() * (h - 140), cw = 30 + r() * 70, ch = 30 + r() * 70;
      g.fillStyle = "#121314"; g.fillRect(x, y, cw, ch); g.fillStyle = "#c9a04a"; for (let k = 0; k < cw; k += 7) { g.fillRect(x + k, y - 5, 3, 5); g.fillRect(x + k, y + ch, 3, 5); } }
    for (let i = 0; i < 40; i++) { g.fillStyle = r() > .5 ? "#6b4a2b" : "#d9d4c4"; g.fillRect(r() * w, r() * h, 8, 4); }
    g.fillStyle = "#e9e9e9"; g.font = "600 16px Arial"; g.fillText("UNI-MAKERS", 22, h - 20);
    // agujeros de las esquinas
    g.fillStyle = "#c9a04a"; [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = "#000"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = "#c9a04a"; });
  }));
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
    const matCelula = new T.MeshPhysicalMaterial({ map: texCelula(), metalness: .35, roughness: .3, clearcoat: 1, clearcoatRoughness: .06, reflectivity: .6 });
    const matOro = new T.MeshStandardMaterial({ color: C(0xd4af37), metalness: 1, roughness: .28 });
    const matTornillo = new T.MeshStandardMaterial({ color: C(0x2a2d32), metalness: .8, roughness: .35 });

    /* Estructura: 4 raíles, marcos arriba, abajo y entre unidades, tornillos */
    const est = new T.Group();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const r = malla(new T.BoxGeometry(rail, alto, rail), matRail); r.position.set(sx * (R - rail / 2), 0, sz * (R - rail / 2)); est.add(r);
      // chaflán exterior del raíl
      const ch = malla(new T.BoxGeometry(.03, alto, .03), matMarco); ch.position.set(sx * (R - .012), 0, sz * (R - .012)); ch.rotation.y = Math.PI / 4; est.add(ch);
      // tornillos en las dos caras visibles del raíl
      for (let k = 0; k < u * 3; k++) {
        const y = -alto / 2 + (k + .5) * (alto / (u * 3));
        for (const eje of ["x", "z"]) {
          const t = malla(new T.CylinderGeometry(.014, .014, .006, 12), matTornillo);
          if (eje === "x") { t.rotation.z = Math.PI / 2; t.position.set(sx * (R + .002), y, sz * (R - rail / 2)); }
          else { t.rotation.x = Math.PI / 2; t.position.set(sx * (R - rail / 2), y, sz * (R + .002)); }
          est.add(t);
        }
      }
    }
    for (let k = 0; k <= u; k++) {
      const y = -alto / 2 + .02 + k * ((alto - .04) / u);
      for (const [w, d, x, z] of [[.83, .03, 0, R - .03], [.83, .03, 0, -(R - .03)], [.03, .83, R - .03, 0], [.03, .83, -(R - .03), 0]]) {
        const b = malla(new T.BoxGeometry(w, .04, d), matMarco); b.position.set(x, y, z); est.add(b);
      }
    }
    // muelles de separación y pulsadores de apagado en los extremos de los raíles
    for (const [sx, sz] of [[1, 1], [-1, -1]]) {
      const m = malla(new T.CylinderGeometry(.018, .018, .03, 16), matMarco); m.position.set(sx * (R - rail / 2), alto / 2 + .015, sz * (R - rail / 2)); est.add(m);
      const p = malla(new T.CylinderGeometry(.014, .014, .025, 16), matOro); p.position.set(sx * (R - rail / 2), -alto / 2 - .012, sz * (R - rail / 2)); est.add(p);
    }
    parte(g, est, "Estructura y raíles", new T.Vector3());

    /* Pila de placas PC/104: ordenador, energía con baterías, radio, orientación y carga útil */
    const nombres = ["Carga útil", "Energía y baterías", "Ordenador de a bordo", "Radio", "Orientación"];
    const nPl = 2 + u * 2;
    for (let i = 0; i < nPl; i++) {
      const p = new T.Group();
      const pl = malla(new T.BoxGeometry(.82, .016, .82), [M.negro(), M.negro(), new T.MeshStandardMaterial({ map: texPlaca(i + 1), roughness: .5, metalness: .2 }), M.negro(), M.negro(), M.negro()]);
      p.add(pl);
      const con = malla(new T.BoxGeometry(.5, .05, .05), [new T.MeshStandardMaterial({ color: C(0x111111) }), new T.MeshStandardMaterial({ color: C(0x111111) }), new T.MeshStandardMaterial({ map: texConector(), roughness: .4 }), new T.MeshStandardMaterial({ color: C(0x111111) }), new T.MeshStandardMaterial({ color: C(0x111111) }), new T.MeshStandardMaterial({ color: C(0x111111) })]);
      con.position.set(-.08, .032, -.33); p.add(con);
      const paso = (alto - .24) / (nPl - 1 || 1);
      if (i < nPl - 1) for (const [x, z] of [[-.36, -.36], [.36, -.36], [-.36, .36], [.36, .36]]) { const sep = malla(new T.CylinderGeometry(.016, .016, paso, 10), matOro); sep.position.set(x, paso / 2, z); p.add(sep); }
      const tipo = nombres[i % nombres.length];
      if (tipo === "Energía y baterías") for (let b = 0; b < 2; b++) { const bat = malla(new T.CylinderGeometry(.065, .065, .62, 24), new T.MeshStandardMaterial({ color: C(b ? 0x2d6cdf : 0x3a7bd5), roughness: .35, metalness: .2 })); bat.rotation.z = Math.PI / 2; bat.position.set(0, .075, -.06 + b * .17); p.add(bat); }
      if (tipo === "Radio") { const sma = malla(new T.CylinderGeometry(.025, .025, .08, 12), matOro); sma.rotation.z = Math.PI / 2; sma.position.set(.38, .03, .2); p.add(sma); }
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
        const pcb = malla(new T.BoxGeometry(.82, 1.0, .016), matNegroPCB); panel.add(pcb);
        [-1, 1].forEach((s) => { const cel = malla(geoCel, matCelula); cel.position.set(s * .2, -.03, .0095); if (s > 0) cel.rotation.z = Math.PI; panel.add(cel); });
        if (ci === 0 && k === u - 1) { // sensor de sol
          const ss = malla(new T.BoxGeometry(.07, .05, .012), M.negro()); ss.position.set(0, .45, .012); panel.add(ss);
          const vid = malla(new T.BoxGeometry(.03, .02, .004), new T.MeshPhysicalMaterial({ color: C(0x223355), metalness: 1, roughness: .05, clearcoat: 1 })); vid.position.set(0, .45, .02); panel.add(vid);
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
    const base = malla(new T.BoxGeometry(.86, .03, .86), matNegroPCB); ant.add(base);
    const cub = malla(new T.BoxGeometry(.7, .006, .7), new T.MeshStandardMaterial({ map: texPlaca(9), roughness: .5, metalness: .2 })); cub.position.y = .018; ant.add(cub);
    const matCinta = new T.MeshStandardMaterial({ color: C(0xd9dde3), metalness: 1, roughness: .25, side: T.DoubleSide });
    for (let k = 0; k < 4; k++) {
      const geo = new T.PlaneGeometry(.62, .028, 40, 1); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .31; p.setZ(i, x * x * .12); p.setX(i, x); }
      geo.computeVertexNormals();
      const cinta = malla(geo, matCinta); cinta.rotation.x = -Math.PI / 2;
      const brazo = new T.Group(); brazo.add(cinta); const ang = k * Math.PI / 2 + Math.PI / 4;
      brazo.rotation.y = -ang; brazo.position.set(Math.cos(ang) * .3, .045, Math.sin(ang) * .3); ant.add(brazo);
      const caja = malla(new T.BoxGeometry(.09, .04, .09), M.negro()); caja.position.set(Math.cos(ang) * .3, .045, Math.sin(ang) * .3); caja.rotation.y = -ang; ant.add(caja);
    }
    ant.position.y = alto / 2 + .02;
    parte(g, ant, "Antenas", new T.Vector3(0, 1.4, 0));

    /* Cara inferior: cámara */
    const cam = new T.Group();
    const bc = malla(new T.BoxGeometry(.86, .03, .86), matNegroPCB); cam.add(bc);
    const cuerpo = malla(new T.CylinderGeometry(.12, .14, .08, 40), M.negro()); cuerpo.position.y = -.05; cam.add(cuerpo);
    const anillo = malla(new T.TorusGeometry(.105, .012, 12, 40), matMarco); anillo.rotation.x = Math.PI / 2; anillo.position.y = -.09; cam.add(anillo);
    const lente = malla(new T.SphereGeometry(.09, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.5), new T.MeshPhysicalMaterial({ color: C(0x0b1530), metalness: .9, roughness: .02, clearcoat: 1 })); lente.rotation.x = Math.PI; lente.position.y = -.085; cam.add(lente);
    cam.position.y = -alto / 2 - .02;
    parte(g, cam, "Cámara", new T.Vector3(0, -1.4, 0));

    g.userData.alto = alto;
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
  const texTubo = (clave, largo, R, op) => tex("tubo" + clave, () => {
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
      t.add(malla(new T.CylinderGeometry(R, R, l, SEG, 1, true), mat));
      t.add(malla(new T.CylinderGeometry(R - e, R - e, l, SEG, 1, true), matInt));
      const anillo = new T.RingGeometry(R - e, R, SEG);
      [1, -1].forEach((s) => { const a = malla(anillo, matCanto); a.rotation.x = -s * Math.PI / 2; a.position.y = s * l / 2; t.add(a); });
      return t;
    };
    const tornillos = (grupo, y, n, fase = 0, mat = matTornillo) => {
      for (let i = 0; i < n; i++) {
        const a = fase + i * 2 * Math.PI / n;
        const s = malla(new T.CylinderGeometry(.045, .045, .02, 16), mat);
        s.rotation.x = Math.PI / 2; const p = new T.Group(); s.position.z = R + .006; p.add(s); p.rotation.y = a; p.position.y = y; grupo.add(p);
      }
    };
    const mamparo = (conCargas) => { // disco con cáncamo y, si toca, pocillos de las cargas de eyección
      const b = new T.Group();
      b.add(malla(new T.CylinderGeometry(R - e - .005, R - e - .005, .12, SEG), M.alu()));
      const u = malla(new T.TorusGeometry(.13, .025, 12, 24, Math.PI), M.acero()); u.position.y = .06; b.add(u);
      if (conCargas) [-.32, .32].forEach((x) => { const c = malla(new T.CylinderGeometry(.08, .07, .16, 20), new T.MeshStandardMaterial({ color: C(0xb3261e), roughness: .5 })); c.position.set(x, .14, .12); b.add(c); });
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
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const v = malla(new T.CylinderGeometry(.03, .03, 2.6, 8), M.acero()); v.position.set(sx * .6, -.4, sz * .3); carga.add(v); }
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
    const nomex = malla(new T.BoxGeometry(.9, .14, .9), matTela(0xd9b44a)); nomex.position.y = -1.08; ppal.add(nomex);
    for (let i = 0; i < 6; i++) { const c = malla(new T.TorusGeometry(.4, .05, 10, 30), matTela(0xe6d6a8)); c.rotation.x = Math.PI / 2; c.position.y = 1.05 + i * .1; ppal.add(c); }
    ppal.position.y = y - 1.7; parte(k, ppal, "Paracaídas principal", V(-6, 3.5, 0)); y -= lPpal;

    /* Bahía de aviónica: banda de interruptores de carbono */
    const lAv = 2.2;
    const av = tubo(lAv, fis({ map: texTubo("avionica", lAv, R, { carbono: true, textos: [
      { u: .045, v: .62, txt: "ARM A", fuente: "800 30px Arial", color: "#f1f0ec" }, { u: .045, v: .38, txt: "ARM B", fuente: "800 30px Arial", color: "#f1f0ec" },
      { u: .5, v: .5, txt: "AVIÓNICA", fuente: "800 40px Arial", color: "#f1f0ec", vertical: true }] }), roughness: .35, metalness: .2 }));
    // interruptores de llave y tomas de presión estática
    [.12, -.12].forEach((yy, i) => { const s = new T.Group(); const b = malla(new T.CylinderGeometry(.09, .09, .05, 24), M.acero()); b.rotation.x = Math.PI / 2; s.add(b);
      const ll = malla(new T.BoxGeometry(.03, .12, .06), new T.MeshStandardMaterial({ color: C(i ? 0x2f6fd6 : 0xd62f2f), roughness: .4 })); ll.position.z = .05; s.add(ll); s.position.set(0, yy * 3, R + .015); av.add(s); });
    for (let i = 0; i < 3; i++) { const a = Math.PI * .35 + i * 2 * Math.PI / 3; const h = malla(new T.CircleGeometry(.035, 16), new T.MeshBasicMaterial({ color: 0x000000 })); h.position.set(Math.sin(a) * (R + .003), -.15, Math.cos(a) * (R + .003)); h.lookAt(Math.sin(a) * 3, -.15, Math.cos(a) * 3); av.add(h); }
    av.position.y = y - lAv / 2; parte(k, av, "Bahía de aviónica", V(0, 0.6, 0));
    tornillos(k, y - .2, 6, 0); tornillos(k, y - lAv + .2, 6, 0);
    const trineo = new T.Group();
    const placa = (sem) => malla(new T.BoxGeometry(.95, 1.3, .03), [M.negro(), M.negro(), M.negro(), M.negro(), new T.MeshStandardMaterial({ map: texPlaca(sem), roughness: .5, metalness: .2 }), M.negro()]);
    const p1 = placa(4); p1.position.z = .2; trineo.add(p1);
    const p2 = placa(7); p2.position.z = -.2; p2.rotation.y = Math.PI; trineo.add(p2);
    const base = malla(new T.BoxGeometry(1.05, 1.5, .06), new T.MeshStandardMaterial({ color: C(0x26292f), roughness: .6 })); trineo.add(base);
    [-.42, .42].forEach((x) => { const b9 = malla(new T.BoxGeometry(.26, .46, .16), new T.MeshStandardMaterial({ color: C(0x111111), roughness: .5 })); b9.position.set(x, -.35, .35); trineo.add(b9);
      const et = malla(new T.BoxGeometry(.265, .2, .165), M.naranja()); et.position.set(x, -.3, .35); trineo.add(et); });
    const antG = malla(new T.CylinderGeometry(.012, .012, .5, 8), M.acero()); antG.position.set(.35, .85, .2); trineo.add(antG);
    [-.45, .45].forEach((x) => { const v = malla(new T.CylinderGeometry(.025, .025, 2.1, 8), M.acero()); v.position.x = x; trineo.add(v); });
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
      const et = malla(new T.CylinderGeometry(rM + .003, rM + .003, 1, SEG, 1, true), new T.MeshStandardMaterial({ map: texTubo("n2o", 1, rM, { fondo: "#2f6fd6", textos: [{ u: .5, v: .5, txt: "N₂O", fuente: "900 120px Arial", color: "#fff" }] }), roughness: .4 })); et.position.y = .6; mot.add(et);
      const tv = malla(new T.CylinderGeometry(.06, .06, .3, 16), M.acero()); tv.position.y = lT / 2 + .45; mot.add(tv);
      const tl = malla(new T.TorusGeometry(.18, .02, 8, 24, Math.PI), M.acero()); tl.position.set(.18, lT / 2 + .55, 0); mot.add(tl);
      const yv = -lT / 2 - .55;
      const vb = malla(new T.BoxGeometry(.34, .32, .34), M.naranja()); vb.position.y = yv - .2; mot.add(vb);
      const servo = malla(new T.BoxGeometry(.2, .24, .38), M.negro()); servo.position.set(.3, yv - .2, 0); mot.add(servo);
      const iny = malla(new T.CylinderGeometry(rM, rM, .12, SEG), M.acero()); iny.position.y = yv - .45; mot.add(iny);
      const lC = 2.9, yc = yv - .5 - lC / 2;
      const cam = malla(new T.CylinderGeometry(rM, rM, lC, SEG, 1, true), M.aluOsc()); cam.position.y = yc; mot.add(cam);
      const camI = malla(new T.CylinderGeometry(rM - .03, rM - .03, lC, SEG, 1, true), new T.MeshStandardMaterial({ color: C(0xe8dcb5), roughness: .7, side: T.BackSide })); camI.position.y = yc; mot.add(camI);
      ycH = yc;
    } else {
      mot.add(malla(new T.CylinderGeometry(rM, rM, lMot, SEG, 1, true), M.aluOsc()));
      mot.add(malla(new T.CylinderGeometry(rM - .03, rM - .03, lMot, SEG, 1, true), new T.MeshStandardMaterial({ color: C(0x3a3d42), roughness: .6, side: T.BackSide })));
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
    [yProp - 1.0, y + 1.0].forEach((yy) => { const b = new T.Group(); const pie = malla(new T.CylinderGeometry(.13, .13, .04, 24), M.negro()); pie.rotation.x = Math.PI / 2; b.add(pie);
      const cue = malla(new T.CylinderGeometry(.08, .08, .07, 24), M.negro()); cue.rotation.x = Math.PI / 2; cue.position.z = .05; b.add(cue);
      const cab = malla(new T.CylinderGeometry(.12, .12, .03, 24), M.negro()); cab.rotation.x = Math.PI / 2; cab.position.z = .1; b.add(cab);
      const t = malla(new T.CylinderGeometry(.03, .03, .02, 12), M.acero()); t.rotation.x = Math.PI / 2; t.position.z = .12; b.add(t);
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
    return g;
  }

  /* ================= ROBOT (minisumo genérico) ================= */
  function robot() {
    const g = new T.Group(); g.partes = [];
    const chasis = new T.Group();
    const base = malla(new T.BoxGeometry(1, .16, 1), M.negro()); base.position.y = .14; chasis.add(base);
    const lat1 = malla(new T.BoxGeometry(.06, .3, 1), M.aluOsc()); lat1.position.set(.47, .3, 0); chasis.add(lat1);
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
      const neu = malla(new T.CylinderGeometry(.17, .17, .14, 32), M.goma()); neu.rotation.z = Math.PI / 2; w.add(neu);
      const llanta = malla(new T.CylinderGeometry(.09, .09, .15, 20), M.naranja()); llanta.rotation.z = Math.PI / 2; w.add(llanta);
      w.position.set(sx * .58, .17, sz * .28 - .08); ruedas.add(w);
    }
    parte(g, ruedas, "Motores y ruedas", new T.Vector3(.9, 0, 0));
    // electrónica
    const el = new T.Group();
    const pcb = malla(new T.BoxGeometry(.8, .025, .8), M.pcb()); el.add(pcb);
    const mcu = malla(new T.BoxGeometry(.2, .03, .34), M.aluOsc()); mcu.position.set(-.1, .03, 0); el.add(mcu);
    const bat = malla(new T.BoxGeometry(.5, .14, .25), M.naranja()); bat.position.set(.1, .1, .22); el.add(bat);
    for (const x of [-.25, .25]) { const s = malla(new T.BoxGeometry(.12, .08, .06), M.negro()); s.position.set(x, .05, .4); el.add(s); const l = malla(new T.CylinderGeometry(.025, .025, .02, 16), new T.MeshStandardMaterial({ color: C(0xff2020), emissive: C(0xff2020), emissiveIntensity: .8 })); l.rotation.x = Math.PI / 2; l.position.set(x, .05, .435); el.add(l); }
    el.position.y = .47; parte(g, el, "Electrónica y sensores", new T.Vector3(0, .9, 0));
    const tapa = malla(new T.BoxGeometry(.98, .03, .7), new T.MeshStandardMaterial({ color: C(0x1b1e24), metalness: .5, roughness: .35, transparent: true, opacity: .55 })); tapa.position.set(0, .63, -.1);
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
    const hilo = malla(new T.CylinderGeometry(.004, .004, 1.4, 6), M.blanco()); hilo.position.y = -.05; g.add(hilo);
    const tr = new T.Group();
    const pc = malla(new T.BoxGeometry(.18, .02, .12), M.pcb()); tr.add(pc);
    const sol = malla(new T.BoxGeometry(.22, .01, .16), new T.MeshStandardMaterial({ map: texPanel(2), metalness: .6, roughness: .25 })); sol.position.y = .03; tr.add(sol);
    for (const s of [-1, 1]) { const a = malla(new T.CylinderGeometry(.003, .003, 1.6, 6), M.naranja()); a.rotation.z = s * 1.2; a.position.set(s * .72, -.3, 0); tr.add(a); }
    tr.position.y = -.78; parte(g, tr, "Rastreador solar y antena", new T.Vector3(0, -.5, 0));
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
    const pb = malla(new T.BoxGeometry(3.2, .14, 1.12), [M.blanco(), M.blanco(), new T.MeshStandardMaterial({ map: texProto(), roughness: .65 }), M.blanco(), M.blanco(), M.blanco()]);
    g.add(pb);
    // placa ESP32 pinchada a la izquierda
    const esp = new T.Group();
    const placa = malla(new T.BoxGeometry(1.1, .035, .5), [M.negro(), M.negro(), new T.MeshStandardMaterial({ map: texESP(), roughness: .5 }), M.negro(), M.negro(), M.negro()]); esp.add(placa);
    const blindaje = malla(new T.BoxGeometry(.36, .06, .3), M.acero()); blindaje.position.set(.3, .045, 0); esp.add(blindaje);
    const antena = malla(new T.BoxGeometry(.16, .02, .3), M.pcb()); antena.position.set(.56, .025, 0); esp.add(antena);
    const usb = malla(new T.BoxGeometry(.12, .06, .16), M.acero()); usb.position.set(-.53, .045, 0); esp.add(usb);
    for (const z of [-.22, .22]) { const pines = malla(new T.BoxGeometry(1.0, .1, .04), M.negro()); pines.position.set(0, -.06, z); esp.add(pines); }
    esp.position.set(-.9, .2, 0); g.add(esp);
    // LEDs con resistencias
    const cols = [0xff3b30, 0xfd7209, 0x34c759, 0x0a84ff];
    cols.forEach((c, i) => {
      const x = .35 + i * .3;
      const led = new T.Group();
      const cuerpo = malla(new T.CylinderGeometry(.05, .05, .09, 20), new T.MeshStandardMaterial({ color: C(c), emissive: C(c), emissiveIntensity: 1.4, transparent: true, opacity: .92, roughness: .15 }));
      const cupula = malla(new T.SphereGeometry(.05, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cuerpo.material); cupula.position.y = .045;
      cuerpo.position.y = 0; led.add(cuerpo, cupula);
      for (const dx of [-.02, .02]) { const p = malla(new T.CylinderGeometry(.006, .006, .14, 6), M.acero()); p.position.set(dx, -.1, 0); led.add(p); }
      led.position.set(x, .24, -.18); g.add(led);
      const res = new T.Group();
      const rc = malla(new T.CylinderGeometry(.025, .025, .14, 12), new T.MeshStandardMaterial({ color: C(0xd8c39a), roughness: .6 })); rc.rotation.x = Math.PI / 2; res.add(rc);
      [0xa0522d, 0x111111, 0xd33].forEach((b, k) => { const anillo = malla(new T.CylinderGeometry(.027, .027, .014, 12), new T.MeshStandardMaterial({ color: C(b) })); anillo.rotation.x = Math.PI / 2; anillo.position.z = -.04 + k * .03; res.add(anillo); });
      for (const s of [-1, 1]) { const p = malla(new T.CylinderGeometry(.005, .005, .14, 6), M.acero()); p.position.set(0, -.05, s * .1); res.add(p); }
      res.position.set(x, .14, .14); g.add(res);
      // cable de colores en arco desde la placa
      const curva = new T.CubicBezierCurve3(new T.Vector3(-.6 + i * .12, .1, .38), new T.Vector3(-.5 + i * .1, .55 + i * .05, .45), new T.Vector3(x - .1, .45, .4), new T.Vector3(x, .08, .32));
      const cable = malla(new T.TubeGeometry(curva, 40, .016, 8), new T.MeshStandardMaterial({ color: C(cols[(i + 2) % 4]), roughness: .45 }));
      g.add(cable);
    });
    // pulsador y potenciómetro
    const pul = malla(new T.BoxGeometry(.14, .06, .14), M.negro()); pul.position.set(1.42, .1, .2); g.add(pul);
    const boton = malla(new T.CylinderGeometry(.04, .04, .05, 16), new T.MeshStandardMaterial({ color: C(0xd33), roughness: .4 })); boton.position.set(1.42, .15, .2); g.add(boton);
    const pot = malla(new T.CylinderGeometry(.09, .09, .08, 24), new T.MeshStandardMaterial({ color: C(0x2463c9), roughness: .5 })); pot.position.set(1.4, .12, -.22); g.add(pot);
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
    const matGoma = new T.MeshStandardMaterial({ color: C(0x1c1d20), roughness: .62, metalness: 0 });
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
    [[-.58, -.665], [.58, -.665], [-.22, .47], [.22, .47]].forEach(([x, z]) => { const t = malla(new T.CylinderGeometry(.03, .03, .012, 20), matAcero); t.position.set(x, .225, z); chasis.add(t); const ra = malla(new T.BoxGeometry(.04, .004, .006), matNegro); ra.position.set(x, .232, z); chasis.add(ra); });
    parte(g, chasis, "Chasis: la propia PCB", new T.Vector3(0, 0, 0));

    /* Regleta de 8 sensores reflectivos con sus LEDs */
    const reg = new T.Group();
    for (let i = 0; i < 8; i++) {
      const x = -.525 + i * .15;
      const sen = malla(new T.BoxGeometry(.06, .035, .05), matNegro); sen.position.set(x, .2, -.7); reg.add(sen);
      const l1 = malla(new T.CylinderGeometry(.012, .012, .01, 12), new T.MeshStandardMaterial({ color: C(0x1d2f7a), roughness: .1, metalness: .3 })); l1.position.set(x - .015, .178, -.7); reg.add(l1);
      const led = malla(new T.BoxGeometry(.03, .012, .018), matLed); led.position.set(x, .245, -.585); reg.add(led);
      const res = malla(new T.BoxGeometry(.03, .01, .016), matNegro); res.position.set(x + .045, .243, -.585); reg.add(res);
      const ic = malla(new T.BoxGeometry(.05, .012, .03), matNegro); ic.position.set(x, .243, -.69); reg.add(ic);
    }
    parte(g, reg, "8 sensores infrarrojos", new T.Vector3(0, -.3, -.6));

    /* Bola loca */
    const bola = new T.Group();
    const sop = malla(new T.CylinderGeometry(.05, .045, .14, 24), matNegro); sop.position.set(0, .15, -.4); bola.add(sop);
    const esf = malla(new T.SphereGeometry(.042, 24, 16), matCromo); esf.position.set(0, .045, -.4); bola.add(esf);
    parte(g, bola, "Bola loca", new T.Vector3(0, -.6, 0));

    /* Motores N20 con reductora, bajo la PCB */
    const motores = new T.Group();
    for (const sx of [-1, 1]) {
      const cuerpo = malla(new T.CylinderGeometry(.06, .06, .2, 28), matAcero); cuerpo.rotation.z = Math.PI / 2; cuerpo.position.set(sx * .09, .16, .3); motores.add(cuerpo);
      const tapa = malla(new T.CylinderGeometry(.058, .058, .02, 28), matNegro); tapa.rotation.z = Math.PI / 2; tapa.position.set(sx * -.0, .16, .3); motores.add(tapa);
      const caja = malla(new T.BoxGeometry(.09, .12, .12), matLaton); caja.position.set(sx * .235, .16, .3); motores.add(caja);
      const eje = malla(new T.CylinderGeometry(.015, .015, .1, 12), matAcero); eje.rotation.z = Math.PI / 2; eje.position.set(sx * .31, .16, .3); motores.add(eje);
      const sopM = malla(new T.BoxGeometry(.25, .025, .15), matNegro); sopM.position.set(sx * .14, .21, .3); motores.add(sopM);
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
      const llanta = malla(new T.CylinderGeometry(.118, .118, W - .01, 48), matNar); llanta.rotation.z = Math.PI / 2; r.add(llanta);
      for (let k = 0; k < 5; k++) { const hueco = malla(new T.CylinderGeometry(.025, .025, W + .002, 16), matNegro); hueco.rotation.z = Math.PI / 2; const a = k / 5 * Math.PI * 2; hueco.position.set(0, Math.cos(a) * .065, Math.sin(a) * .065); r.add(hueco); }
      const buje = malla(new T.CylinderGeometry(.03, .03, W + .02, 20), matAcero); buje.rotation.z = Math.PI / 2; r.add(buje);
      r.position.set(sx * .43, .17, .3);
      ruedas.add(r);
    }
    parte(g, ruedas, "Ruedas de silicona", new T.Vector3(.8, 0, 0));
    g.userData.ruedas = ruedas;

    /* Electrónica: ESP32, driver, regulador, botones */
    const el = new T.Group();
    const mod = malla(new T.BoxGeometry(.26, .012, .4), [matNegro, matNegro, new T.MeshStandardMaterial({ color: C(0x16181c), roughness: .5 }), matNegro, matNegro, matNegro]); mod.position.set(0, .245, -.02); el.add(mod);
    const blind = malla(new T.BoxGeometry(.22, .03, .26), [matAcero, matAcero, new T.MeshStandardMaterial({ map: texBlindaje(), metalness: .9, roughness: .3 }), matAcero, matAcero, matAcero]); blind.position.set(0, .265, .03); el.add(blind);
    const antena = malla(new T.BoxGeometry(.22, .004, .1), new T.MeshStandardMaterial({ color: C(0x1d2026), roughness: .4 })); antena.position.set(0, .253, -.17); el.add(antena);
    const zig = new T.Shape(); // antena en zigzag dorada
    const pz = []; for (let k = 0; k < 9; k++) pz.push([-.09 + k * .0225, k % 2 ? -.2 : -.15]);
    const geoZ = new T.BufferGeometry().setFromPoints(pz.map(([x, z]) => new T.Vector3(x, .256, z)));
    el.add(new T.Line(geoZ, new T.LineBasicMaterial({ color: 0xd4af37 })));
    const drv = malla(new T.BoxGeometry(.07, .015, .07), matNegro); drv.position.set(.18, .245, .12); el.add(drv);
    const regu = malla(new T.BoxGeometry(.06, .02, .05), matNegro); regu.position.set(-.18, .245, .12); el.add(regu);
    for (const [x, z] of [[-.2, -.2], [.2, -.2]]) { const c = malla(new T.CylinderGeometry(.025, .025, .06, 20), new T.MeshStandardMaterial({ color: C(0x1d2a5a), roughness: .35 })); c.position.set(x, .27, z); el.add(c); const tp = malla(new T.CylinderGeometry(.022, .022, .002, 20), matAcero); tp.position.set(x, .301, z); el.add(tp); }
    const pul = malla(new T.BoxGeometry(.06, .03, .06), matNegro); pul.position.set(-.21, .255, -.28); el.add(pul);
    const bot = malla(new T.CylinderGeometry(.018, .018, .02, 16), matNar); bot.position.set(-.21, .275, -.28); el.add(bot);
    const inter = malla(new T.BoxGeometry(.08, .03, .035), new T.MeshStandardMaterial({ color: C(0x22324a), roughness: .4 })); inter.position.set(.21, .255, -.28); el.add(inter);
    const pal = malla(new T.BoxGeometry(.018, .02, .015), matBlanco); pal.position.set(.2, .275, -.28); el.add(pal);
    parte(g, el, "ESP32 y electrónica", new T.Vector3(0, .5, -.2));

    /* Batería LiPo con cables y conector */
    const bat = new T.Group();
    const cuerpoB = malla(new T.BoxGeometry(.2, .07, .34), [matNegro, matNegro, new T.MeshStandardMaterial({ map: texLipo(), roughness: .45 }), matNegro, matNegro, matNegro]); cuerpoB.position.set(0, .28, .36); cuerpoB.rotation.y = Math.PI / 2 * 0; bat.add(cuerpoB);
    for (const [col, dx] of [[0xc62020, -.03], [0x141414, .03]]) {
      const cur = new T.CatmullRomCurve3([new T.Vector3(dx, .28, .16), new T.Vector3(dx * 2, .3, .1), new T.Vector3(dx * 4, .27, .14), new T.Vector3(dx * 2.5, .25, .22)]);
      bat.add(malla(new T.TubeGeometry(cur, 24, .01, 8), new T.MeshStandardMaterial({ color: C(col), roughness: .45 })));
    }
    const jst = malla(new T.BoxGeometry(.06, .03, .035), matBlanco); jst.position.set(0, .26, .54); bat.add(jst);
    parte(g, bat, "Batería LiPo", new T.Vector3(0, .8, .3));

    g.position.y = -.17;
    return g;
  }

  /* ================= MODELOS DE LOS KITS =================
     Ilustraciones de cada kit con sus piezas reales: placas, sensores, motores,
     baterías y estructuras. 1 unidad ≈ 100 mm salvo donde se indica. */
  const texPlacaColor = (semilla, fondo, pista) => tex("placac" + semilla + fondo, () => lienzo(256, 256, (g, w, h) => {
    let s = semilla * 7919 + 17; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    g.fillStyle = fondo; g.fillRect(0, 0, w, h);
    g.strokeStyle = pista; g.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(r() > .5 ? x + (r() - .5) * 120 : x, y + (r() - .5) * 120); g.stroke(); }
    g.fillStyle = "#d4af37"; for (let i = 0; i < 70; i++) g.fillRect(r() * w, r() * h, 3, 3);
    for (let i = 0; i < 4; i++) { g.fillStyle = "#111"; g.fillRect(30 + r() * 150, 30 + r() * 150, 24 + r() * 40, 20 + r() * 30); }
    g.fillStyle = "#eee"; g.font = "600 13px Arial"; g.fillText("UNI-MAKERS", 10, h - 10);
  }));
  const matPlaca = (semilla, fondo = "#123a8c", pista = "rgba(120,170,255,.45)") => new T.MeshStandardMaterial({ map: texPlacaColor(semilla, fondo, pista), roughness: .45, metalness: .15 });
  const placa = (w, d, mat, grosor = .016) => { const lado = new T.MeshStandardMaterial({ color: C(0x2a2a2a), roughness: .6 }); return malla(new T.BoxGeometry(w, grosor, d), [lado, lado, mat, lado, lado, lado]); };
  const caja = (w, h, d, col, op = {}) => malla(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: C(col), roughness: .5, metalness: 0, ...op }));
  const cil = (r, h, col, op = {}, seg = 32) => malla(new T.CylinderGeometry(r, r, h, seg), new T.MeshStandardMaterial({ color: C(col), roughness: .45, ...op }));
  const pines = (n, paso = .025) => { const gg = new T.Group(); const base = caja(n * paso, .025, .025, 0x111111); gg.add(base); for (let i = 0; i < n; i++) { const p = caja(.006, .06, .006, 0xd4af37, { metalness: 1, roughness: .3 }); p.position.set(-n * paso / 2 + paso / 2 + i * paso, .03, 0); gg.add(p); } return gg; };
  const cable = (pts, col, r = .008) => malla(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z))), 32, r, 8), new T.MeshStandardMaterial({ color: C(col), roughness: .45 }));
  const lipo = (w, h, d) => { const gg = new T.Group(); const neg = new T.MeshStandardMaterial({ color: C(0x16181c), roughness: .45 }); gg.add(malla(new T.BoxGeometry(w, h, d), [neg, neg, new T.MeshStandardMaterial({ map: texLipo(), roughness: .45 }), neg, neg, neg])); return gg; };
  const ruedaGoma = (R, W, colLlanta = NAR) => {
    const r = new T.Group(); const perfil = [];
    for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; perfil.push(new T.Vector2(R - R * .15 + Math.cos(a) * R * .15, Math.sin(a) * W / 2)); }
    perfil.unshift(new T.Vector2(R * .68, -W / 2)); perfil.push(new T.Vector2(R * .68, W / 2));
    const neu = malla(new T.LatheGeometry(perfil, 56), new T.MeshStandardMaterial({ color: C(0x1c1d20), roughness: .62 })); neu.rotation.z = Math.PI / 2; r.add(neu);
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

  function avionica() {
    const g = new T.Group(); g.partes = [];
    const trineo = caja(.42, .03, 1.3, 0xc49a6c, { roughness: .8 }); parte(g, trineo, "Trineo de contrachapado", new T.Vector3(0, -.4, 0));
    const nano = new T.Group(); const pn = placa(.18, .44, matPlaca(11)); nano.add(pn);
    const chip = caja(.07, .012, .07, 0x111111); chip.position.y = .014; nano.add(chip);
    const usb = caja(.08, .04, .06, 0xc5cad2, { metalness: 1, roughness: .3 }); usb.position.set(0, .028, -.2); nano.add(usb);
    [-.08, .08].forEach((x) => { const p = pines(15, .028); p.rotation.y = Math.PI / 2; p.position.set(x, -.03, 0); p.rotation.z = Math.PI; nano.add(p); });
    nano.position.set(0, .08, -.3); parte(g, nano, "Arduino Nano", new T.Vector3(0, .6, -.2));
    const bmp = placa(.11, .13, matPlaca(5, "#5a2a82", "rgba(220,170,255,.45)")); bmp.position.set(-.1, .05, .15); const sb = caja(.025, .01, .025, 0xd8d8d8, { metalness: .9, roughness: .3 }); sb.position.y = .012; bmp.add(sb);
    parte(g, bmp, "Barómetro BMP280", new T.Vector3(-.6, .4, 0));
    const mpu = placa(.16, .2, matPlaca(6)); mpu.position.set(.1, .05, .18); const cm = caja(.04, .01, .04, 0x111111); cm.position.y = .012; mpu.add(cm);
    parte(g, mpu, "Acelerómetro y giroscopio MPU-6050", new T.Vector3(.6, .4, 0));
    const sd = new T.Group(); const ps = placa(.2, .26, matPlaca(8)); sd.add(ps); const ra = caja(.15, .02, .16, 0xc5cad2, { metalness: 1, roughness: .3 }); ra.position.y = .018; sd.add(ra); const tj = caja(.11, .006, .12, 0x1b2a6a); tj.position.set(0, .03, .02); sd.add(tj);
    sd.position.set(0, .05, .45); parte(g, sd, "Módulo microSD", new T.Vector3(0, .5, .4));
    const servo = new T.Group(); const cs = caja(.12, .22, .23, 0x2d5fd6, { roughness: .35 }); servo.add(cs); const orej = caja(.12, .015, .32, 0x2d5fd6, { roughness: .35 }); orej.position.y = .05; servo.add(orej);
    const brazo = caja(.02, .02, .18, 0xf2f2f2); brazo.position.set(0, .13, .05); servo.add(brazo); const ej = cil(.025, .04, 0xf2f2f2); ej.position.set(0, .12, -.04); servo.add(ej);
    servo.position.set(0, .13, .8); servo.rotation.y = Math.PI / 2; parte(g, servo, "Micro servo del paracaídas", new T.Vector3(0, .3, .7));
    const zum = cil(.06, .05, 0x111111, {}, 28); zum.position.set(.12, .045, -.58); parte(g, zum, "Zumbador", new T.Vector3(.5, .3, -.4));
    const bat = lipo(.16, .08, .3); bat.position.set(-.1, .07, -.62); bat.rotation.y = Math.PI / 2; parte(g, bat, "LiPo 2S 300 mAh", new T.Vector3(-.6, .3, -.4));
    g.add(cable([[-.02, .1, -.5], [0, .16, -.4], [0, .12, -.3]], 0xc62020, .006));
    g.add(cable([[.06, .06, .1], [.04, .14, -.05], [.03, .1, -.15]], 0xf2c200, .005));
    g.add(cable([[-.08, .06, .12], [-.05, .15, -.02], [-.03, .1, -.15]], 0x2d8f3a, .005));
    return g;
  }

  function cansat() {
    const g = new T.Group(); g.partes = [];
    const R = .33, H = 1.15;
    const est = new T.Group(); const petg = new T.MeshPhysicalMaterial({ color: C(NAR), roughness: .35, clearcoat: .5 });
    [H / 2 - .03, -H / 2 + .03, 0].forEach((y) => { const a = malla(new T.TorusGeometry(R - .02, .025, 10, 48), petg); a.rotation.x = Math.PI / 2; a.position.y = y; est.add(a); });
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const c = malla(new T.BoxGeometry(.05, H - .04, .04), petg); c.position.set(Math.cos(a) * (R - .02), 0, Math.sin(a) * (R - .02)); c.rotation.y = -a; est.add(c); }
    const tapa = malla(new T.CylinderGeometry(R, R, .04, 48), petg); tapa.position.y = -H / 2 - .02; est.add(tapa);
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
    para.position.y = 1.4; para.scale.setScalar(.9); parte(g, para, "Paracaídas", new T.Vector3(0, .6, 0));
    g.position.y = -.25;
    return g;
  }

  function estacion() {
    const g = new T.Group(); g.partes = [];
    const base = new T.Group(); const bx = caja(.9, .28, .6, 0x1b1d22, { roughness: .4 }); base.add(bx);
    const pant = placa(.3, .16, new T.MeshStandardMaterial({ map: tex("oled", () => lienzo(256, 128, (c, w, h) => { c.fillStyle = "#02040a"; c.fillRect(0, 0, w, h); c.fillStyle = "#7fd3ff"; c.font = "700 22px monospace"; c.fillText("RSSI -97", 16, 40); c.fillText("SNR  8.5", 16, 72); c.fillText("AZ 212 EL 34", 16, 104); })), emissive: C(0x223344), emissiveIntensity: .6 }), .01);
    pant.rotation.x = Math.PI / 2; pant.position.set(-.15, .02, .301); base.add(pant);
    const led = cil(.02, .02, 0x22ff66, { emissive: C(0x22ff66), emissiveIntensity: 2 }, 12); led.rotation.x = Math.PI / 2; led.position.set(.25, .05, .305); base.add(led);
    parte(g, base, "Caja con ESP32 y pantalla OLED", new T.Vector3(0, -.3, .3));
    const pan = new T.Group(); const s1 = caja(.22, .42, .42, 0x111111, { roughness: .35 }); s1.position.y = .35; pan.add(s1);
    const s1t = cil(.05, .06, 0xf2f2f2); s1t.position.y = .58; pan.add(s1t);
    const sop = caja(.6, .04, .3, 0x2a2d33, { metalness: .8, roughness: .35 }); sop.position.y = .63; pan.add(sop);
    [-.28, .28].forEach((x) => { const o = caja(.04, .5, .3, 0x2a2d33, { metalness: .8, roughness: .35 }); o.position.set(x, .86, 0); pan.add(o); });
    const s2 = caja(.42, .22, .42, 0x111111, { roughness: .35 }); s2.position.set(.12, .9, 0); s2.rotation.z = Math.PI / 2; pan.add(s2);
    parte(g, pan, "Pan-tilt con dos servos MG996R", new T.Vector3(0, 0, 0));
    const yagi = new T.Group(); const boom = caja(2.6, .07, .07, 0xc49a6c, { roughness: .75 }); yagi.add(boom);
    const largos = [.78, .7, .66, .63, .6, .58, .56];
    largos.forEach((l, i) => { const x = -1.15 + i * .38; const e = cil(.012, l * 1.15, 0xd8dbe0, { metalness: 1, roughness: .25 }, 10); e.rotation.x = Math.PI / 2; e.position.set(x, 0, 0); yagi.add(e);
      if (i === 1) { const d = cil(.03, .1, 0x111111, {}, 12); d.position.set(x, -.05, 0); yagi.add(d); } });
    yagi.add(cable([[-.77, -.07, 0], [-.6, -.25, 0], [-.1, -.3, 0], [.1, -.15, 0]], 0x111111, .012));
    yagi.position.set(0, 1.12, 0); yagi.rotation.z = .35; parte(g, yagi, "Antena Yagi de 7 elementos", new T.Vector3(0, .8, 0));
    g.position.y = -.5;
    return g;
  }

  function micromouse() {
    const g = new T.Group(); g.partes = [];
    const s = new T.Shape(); s.moveTo(-.46, .46); s.lineTo(.46, .46); s.lineTo(.46, -.2); s.quadraticCurveTo(.46, -.5, 0, -.52); s.quadraticCurveTo(-.46, -.5, -.46, -.2); s.closePath();
    const geo = new T.ExtrudeGeometry(s, { depth: .016, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 2 });
    { const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + .46) / .92, (pos.getY(i) + .52) / .98); }
    const pcb = new T.Mesh(geo, [matPlaca(31, "#0d0f12", "rgba(253,114,9,.35)"), new T.MeshStandardMaterial({ color: C(0x6b5b3a) })]); pcb.castShadow = true; pcb.rotation.x = Math.PI / 2; pcb.position.y = .2;
    parte(g, pcb, "PCB del robot", new T.Vector3(0, 0, 0));
    const tof = new T.Group();
    [[0, -.5, 0], [-.36, -.36, Math.PI / 4], [.36, -.36, -Math.PI / 4]].forEach(([x, z, a]) => { const t = new T.Group(); const p = placa(.13, .1, matPlaca(41, "#5a2a82", "rgba(220,170,255,.45)")); p.rotation.x = Math.PI / 2; t.add(p);
      const v = caja(.05, .03, .02, 0x111111); v.position.z = -.012; t.add(v); [-.012, .012].forEach((dx) => { const l = cil(.007, .01, 0x223377, { metalness: .5, roughness: .1 }, 10); l.rotation.x = Math.PI / 2; l.position.set(dx, 0, -.025); t.add(l); });
      t.position.set(x, .26, z); t.rotation.y = a; tof.add(t); });
    parte(g, tof, "3 sensores de distancia VL53L0X", new T.Vector3(0, .3, -.4));
    const mot = new T.Group(); [-1, 1].forEach((sx) => { const m = n20(sx, true); m.position.set(sx * .1, .12, .18); mot.add(m); });
    parte(g, mot, "Motores N20 con encoder", new T.Vector3(0, -.5, 0));
    const ru = new T.Group(); [-1, 1].forEach((sx) => { const r = ruedaGoma(.13, .08); r.position.set(sx * .37, .12, .18); ru.add(r); });
    parte(g, ru, "Ruedas", new T.Vector3(.6, 0, 0));
    const el = new T.Group(); const esp = caja(.18, .03, .26, 0xc5cad2, { metalness: .9, roughness: .3 }); esp.position.set(0, .23, -.08); el.add(esp);
    const drv = caja(.08, .015, .08, 0x111111); drv.position.set(.22, .215, .05); el.add(drv);
    parte(g, el, "ESP32 y driver", new T.Vector3(0, .5, 0));
    const bat = lipo(.16, .06, .26); bat.position.set(0, .25, .3); bat.rotation.y = Math.PI / 2; parte(g, bat, "LiPo 2S", new T.Vector3(0, .7, .3));
    g.position.y = -.12;
    return g;
  }

  function minisumo() {
    const g = new T.Group(); g.partes = [];
    const gris = new T.MeshStandardMaterial({ color: C(0x2a2d33), roughness: .7 });
    const ch = new T.Group(); const cuerpo = malla(new T.BoxGeometry(.9, .32, .78), gris); cuerpo.position.set(0, .22, .06); ch.add(cuerpo);
    const tapa = placa(.86, .74, matPlaca(51, "#0d0f12", "rgba(253,114,9,.35)")); tapa.position.set(0, .39, .06); ch.add(tapa);
    parte(g, ch, "Chasis impreso y PCB", new T.Vector3(0, 0, 0));
    const fs = new T.Shape(); fs.moveTo(0, .3); fs.lineTo(.035, .3); fs.lineTo(.26, .006); fs.lineTo(.26, 0); fs.lineTo(.22, 0); fs.closePath();
    const hoja = malla(new T.ExtrudeGeometry(fs, { depth: .98, bevelEnabled: false }), new T.MeshStandardMaterial({ color: C(0xe3e6ea), metalness: .75, roughness: .32 }));
    hoja.rotation.set(0, Math.PI / 2, 0); hoja.position.set(-.49, .005, -.33);
    parte(g, hoja, "Cuchilla de acero", new T.Vector3(0, -.1, -.5));
    const ru = new T.Group(); [-1, 1].forEach((sx) => { const r = ruedaGoma(.2, .16); r.position.set(sx * .45, .2, .18); ru.add(r); });
    parte(g, ru, "Ruedas de silicona", new T.Vector3(.6, 0, 0));
    const sen = new T.Group(); [-.22, .22].forEach((x) => { const v = caja(.1, .06, .02, 0x111111); v.position.set(x, .3, -.335); sen.add(v); const l = cil(.012, .01, 0x223377, { metalness: .5, roughness: .1 }, 10); l.rotation.x = Math.PI / 2; l.position.set(x, .3, -.35); sen.add(l); });
    parte(g, sen, "Sensores de rival VL53L0X", new T.Vector3(0, .3, -.5));
    const el = new T.Group(); const nano = placa(.18, .43, matPlaca(11)); nano.position.set(-.18, .42, .06); el.add(nano);
    const ir = new T.Group(); const pir = placa(.14, .14, matPlaca(52, "#0f3b26")); ir.add(pir); const rec = caja(.06, .07, .05, 0x111111); rec.position.y = .04; ir.add(rec); const dom = malla(new T.SphereGeometry(.025, 16, 10), new T.MeshStandardMaterial({ color: C(0x111111), roughness: .1 })); dom.position.set(0, .05, -.03); ir.add(dom);
    ir.position.set(.22, .42, -.2); el.add(ir);
    parte(g, el, "Arduino Nano y módulo de arranque IR", new T.Vector3(0, .5, 0));
    const bat = lipo(.32, .07, .2); bat.position.set(.18, .45, .25); parte(g, bat, "LiPo 2S 450 mAh", new T.Vector3(.3, .7, .3));
    g.position.y = -.2;
    return g;
  }

  function antweight({ spinner = false } = {}) {
    const g = new T.Group(); g.partes = [];
    const tpu = new T.MeshPhysicalMaterial({ color: C(spinner ? 0x1d1f24 : NAR), roughness: .55, clearcoat: .2 });
    const perfil = new T.Shape(); perfil.moveTo(-.48, 0); perfil.lineTo(.4, 0); perfil.lineTo(.48, .02); perfil.lineTo(.2, .26); perfil.lineTo(-.48, .26); perfil.closePath();
    const cuerpo = malla(new T.ExtrudeGeometry(perfil, { depth: .7, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 3 }), tpu);
    cuerpo.rotation.y = Math.PI / 2; cuerpo.position.set(-.35, .04, 0);
    const ch = new T.Group(); ch.add(cuerpo);
    const inter = cil(.04, .03, 0xd62f2f, {}, 16); inter.position.set(.2, .31, .3); ch.add(inter);
    parte(g, ch, "Chasis de TPU", new T.Vector3(0, 0, 0));
    const ru = new T.Group(); [-1, 1].forEach((sx) => { const r = ruedaGoma(.17, .12, spinner ? NAR : 0x1d1f24); r.position.set(sx * .47, .17, .2); ru.add(r); });
    parte(g, ru, "Ruedas de TPU", new T.Vector3(.5, 0, 0));
    const mal = placa(.2, .26, matPlaca(61, "#14161a")); mal.position.set(-.12, .32, .1); const ant = cable([[-.2, .33, .2], [-.25, .45, .3], [-.3, .5, .4]], 0x111111, .004); mal.add(ant);
    parte(g, mal, "Malenki Nano (receptor y variadores)", new T.Vector3(0, .5, 0));
    if (spinner) {
      const arma = new T.Group(); const mot = cil(.14, .12, 0x2a2d33, { metalness: .8, roughness: .3 }, 36); mot.position.y = .38; arma.add(mot);
      const cobre = cil(.12, .08, 0xb87333, { metalness: 1, roughness: .35 }, 36); cobre.position.y = .3; arma.add(cobre);
      const barra = caja(1.2, .05, .16, 0xe3e6ea, { metalness: .75, roughness: .3 }); barra.position.y = .47; arma.add(barra);
      [-.6, .6].forEach((x) => { const d = caja(.06, .05, .18, 0x9aa0a8, { metalness: 1, roughness: .3 }); d.position.set(x, .47, .02); arma.add(d); });
      arma.position.set(0, 0, -.15); parte(g, arma, "Arma: brushless y barra de acero", new T.Vector3(0, .6, 0));
      const bat = lipo(.26, .06, .14); bat.position.set(.14, .32, .25); parte(g, bat, "LiPo 2S 300 mAh", new T.Vector3(.4, .6, .3));
    } else {
      const el = new T.Group(); const brazo = new T.Shape(); brazo.moveTo(0, 0); brazo.lineTo(.62, -.04); brazo.lineTo(.62, .02); brazo.lineTo(.05, .08); brazo.closePath();
      const b = malla(new T.ExtrudeGeometry(brazo, { depth: .5, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2 }), new T.MeshStandardMaterial({ color: C(0xe3e6ea), metalness: .75, roughness: .32 }));
      b.rotation.y = Math.PI / 2; b.position.set(-.25, .32, .05); el.add(b);
      const m = n20(1); m.scale.setScalar(.8); m.position.set(0, .34, .1); el.add(m);
      parte(g, el, "Elevador con motor N20", new T.Vector3(0, .5, -.3));
      const bat = lipo(.22, .05, .12); bat.position.set(.15, .31, .3); parte(g, bat, "LiPo 2S 180 mAh", new T.Vector3(.4, .6, .3));
    }
    g.position.y = -.2;
    return g;
  }

  /* ================= Entorno (reflejos) ================= */
  function entorno(renderer, tono = "espacio") {
    // Mapa de entorno equirectangular pintado con canvas: cielo, horizonte, sol y un reflejo naranja
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const g = c.getContext("2d");
    const claro = tono === "claro";
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, claro ? "#d9dce3" : "#05060a"); gr.addColorStop(.48, claro ? "#f3f1ec" : "#3a3f4a");
    gr.addColorStop(.55, claro ? "#9a948a" : "#4b6a92"); gr.addColorStop(1, claro ? "#3a352f" : "#1a2230");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    const sol = g.createRadialGradient(380, 70, 0, 380, 70, 60); sol.addColorStop(0, "#ffffff"); sol.addColorStop(.15, "#fff4dc"); sol.addColorStop(1, "rgba(255,240,210,0)");
    g.fillStyle = sol; g.fillRect(300, 0, 170, 150);
    const nar = g.createRadialGradient(110, 120, 0, 110, 120, 70); nar.addColorStop(0, "rgba(253,114,9,.9)"); nar.addColorStop(1, "rgba(253,114,9,0)");
    g.fillStyle = nar; g.fillRect(30, 40, 170, 170);
    g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(200, 30, 60, 14); g.fillRect(40, 20, 30, 50);
    const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.encoding = T.sRGBEncoding;
    try {
      const pm = new T.PMREMGenerator(renderer);
      const rt = pm.fromEquirectangular(t); pm.dispose();
      return rt.texture;
    } catch (e) { return null; }
  }

  /* ================= Visor interactivo ================= */
  function visor(canvas, op = {}) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!op.captura });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = op.exposicion || 1.1;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const escena = new T.Scene();
    if (!op.sinEntorno) escena.environment = entorno(renderer, op.tono);
    const cam = new T.PerspectiveCamera(op.fov || 30, 1, .05, 100);
    const sol = new T.DirectionalLight(0xfff3e6, 2.6); sol.position.set(4, 6, 5); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); escena.add(sol);
    const relleno = new T.DirectionalLight(0x7aa7ff, .6); relleno.position.set(-5, 1, -3); escena.add(relleno);
    const borde = new T.DirectionalLight(NAR, op.borde ?? .9); borde.position.set(-3, 3, -6); escena.add(borde);
    escena.add(new T.AmbientLight(0xffffff, .15));
    const piv = new T.Group(); escena.add(piv);
    let modelo = null, despiece = 0, desp = 0;
    let rotY = op.rotY ?? .6, rotX = op.rotX ?? .15, vY = 0, auto = op.auto !== false, arrastrando = false, px = 0, py = 0;
    const dist0 = op.distancia || 5.5; let dist = dist0, tam = null;
    /* Distancia para que el modelo quepa entero, tenga la forma que tenga el visor */
    const ajustarDist = () => {
      if (!tam) return;
      const tv = Math.tan((op.fov || 30) * Math.PI / 360), th = tv * (cam.aspect || 1), ancho = Math.max(tam.x, tam.z);
      dist = Math.max(dist0 * .5, (tam.y / 2) / tv * 1.08, (ancho / 2) / th * 1.08) + ancho / 3;
    };
    const etiquetas = op.etiquetas || null;
    const poner = (m) => {
      if (modelo) piv.remove(modelo);
      modelo = m; piv.add(m);
      const caja = new T.Box3().setFromObject(m); tam = caja.getSize(new T.Vector3()); ajustarDist();
      const vistos = new Set();
      m.partes.forEach((p) => { p.userData.conEtiqueta = !!p.userData.nombre && !p.userData.sinEtiqueta && !vistos.has(p.userData.nombre); if (p.userData.nombre) vistos.add(p.userData.nombre); });
      m.updateMatrixWorld(true);
      m.partes.forEach((p) => { const c = new T.Box3().setFromObject(p).getCenter(new T.Vector3()); p.userData.centro = p.worldToLocal(c); });
      if (etiquetas) etiquetas.innerHTML = m.partes.filter((p) => p.userData.conEtiqueta).map((p, i) => `<span data-i="${i}">${p.userData.nombre}</span>`).join("");
    };
    const ajustar = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); ajustarDist(); };
    new ResizeObserver(ajustar).observe(canvas); ajustar();
    if (op.interactivo) {
      canvas.style.touchAction = "pan-y";
      canvas.addEventListener("pointerdown", (e) => { arrastrando = true; px = e.clientX; py = e.clientY; auto = false; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener("pointermove", (e) => { if (!arrastrando) return; vY = (e.clientX - px) * .008; rotY += vY; rotX = Math.max(-.6, Math.min(.9, rotX + (e.clientY - py) * .005)); px = e.clientX; py = e.clientY; });
      canvas.addEventListener("pointerup", () => { arrastrando = false; });
    }
    /* Al pasar el ratón: el modelo se gira hacia el cursor, se abre un poco y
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
        rotulo.textContent = p ? p.userData.nombre : "";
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
      const objetivoDesp = Math.max(despiece, sobre && !reducir ? (op.abrirAlPasar ?? .22) : 0);
      desp += (objetivoDesp - desp) * .08;
      tilt += ((sobre ? mxN * .35 : 0) - tilt) * .06; tiltX += ((sobre ? myN * .18 : 0) - tiltX) * .06;
      modelo.partes.forEach((p) => { p.position.copy(p.userData.base).addScaledVector(p.userData.dir, desp); });
      piv.rotation.set(rotX + tiltX, rotY + tilt, 0);
      if (op.flotar && !reducir) piv.position.y = Math.sin(t * .8) * .06;
      cam.position.set(0, (op.camY || .4), dist * (1 + desp * .55) + desp * 1.2); cam.lookAt(0, op.mirarY || 0, 0); if (op.alabeo) cam.rotateZ(op.alabeo);
      renderer.render(escena, cam);
      if (etiquetas && desp > .3) {
        const w = canvas.clientWidth, h = canvas.clientHeight; let i = 0;
        modelo.partes.forEach((p) => { if (!p.userData.conEtiqueta) return; const el = etiquetas.children[i++]; if (!el) return; v.copy(p.userData.centro || v.set(0, 0, 0)); p.localToWorld(v); v.project(cam); el.style.transform = `translate(${(v.x * .5 + .5) * w}px, ${(-v.y * .5 + .5) * h}px)`; el.style.opacity = Math.min(1, (desp - .3) * 2); });
      } else if (etiquetas) [...etiquetas.children].forEach((el) => (el.style.opacity = 0));
    };
    bucle();
    return { poner, renderer, escena, set despiece(x) { despiece = x; }, get despiece() { return despiece; }, set auto(a) { auto = a; } };
  }

  window.UM3D = { cubesat, cohete, robot, globo, protoboard, velocista, avionica, cansat, estacion, micromouse, minisumo, antweight, spinner: () => antweight({ spinner: true }), visor, entorno };
})();
