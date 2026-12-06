/* Portada: la Tierra vista desde órbita baja, con un CubeSat delante.
   three.js r128 + js/modelos.js.
   Texturas en img/tierra/:
     dia     NASA Blue Marble Next Generation (dominio público), con relieve y fondo marino
     esp     máscara de océanos (GSHHG) para el brillo del sol en el agua
     noche   luces de ciudades estimadas con las ciudades reales de GeoNames (CC BY 4.0)
     nubes   generadas por ordenador (no son las nubes de un día concreto)
   En pantallas grandes se cargan primero las de 2048 px y después las de 4096 px.
   Elche aparece en la zona iluminada al cargar la página. */
{
  const lienzo = document.getElementById("escena3d");
  const raiz = document.body.dataset.raiz || "";
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ok = false;
  try { ok = !!window.THREE && !!window.UM3D && !!(lienzo.getContext("webgl2") || lienzo.getContext("webgl")); } catch (e) {}
  if (!ok) {
    lienzo.style.background = "radial-gradient(ellipse at 70% 120%, #1d4f8f 0, #0b1a33 30%, #07080b 60%)";
  } else {
    const T = THREE;
    const render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: "high-performance" });
    render.setPixelRatio(Math.min(devicePixelRatio, 2));
    render.outputEncoding = T.sRGBEncoding;
    render.toneMapping = T.ACESFilmicToneMapping;
    render.toneMappingExposure = 1.1;
    const escena = new T.Scene();
    escena.background = new T.Color(0x010204);
    escena.environment = UM3D.entorno(render, "espacio");
    const cam = new T.PerspectiveCamera(36, 1, 0.1, 2000);
    cam.position.set(0, 0, 9);

    const SOL = new T.Vector3(-0.55, 0.42, 0.72).normalize();
    const carga = new T.TextureLoader();
    const maxTex = render.capabilities.maxTextureSize;
    const grande = innerWidth >= 900 && maxTex >= 4096 && !(navigator.connection && navigator.connection.saveData);
    const tx = (n, uniforme) => carga.load(raiz + "img/tierra/" + n + ".jpg", (t) => {
      t.anisotropy = Math.min(8, render.capabilities.getMaxAnisotropy());
      t.wrapS = T.RepeatWrapping; // las nubes se desplazan y dan la vuelta al mundo
      if (uniforme) { const viejo = uniforme.value; uniforme.value = t; if (viejo && viejo !== t) viejo.dispose(); }
    });

    /* ---- Tierra ---- */
    const R = 10;
    const uT = {
      dia: { value: null }, noche: { value: null }, nubes: { value: null }, esp: { value: null },
      sol: { value: SOL.clone() }, solObj: { value: SOL.clone() }, giroNubes: { value: .83 }, // .83: cielo despejado sobre España al cargar
    };
    ["dia", "noche", "nubes", "esp"].forEach((n) => { uT[n].value = tx(n); });
    // Para que no se vea negra mientras cargan
    const VERT = `
      varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vNo;
      void main(){ vUv = uv; vNo = normal; vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`;
    const matTierra = new T.ShaderMaterial({
      uniforms: uT,
      vertexShader: VERT,
      fragmentShader: `
        uniform sampler2D dia, noche, nubes, esp; uniform vec3 sol, solObj; uniform float giroNubes;
        varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vNo;
        vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
        void main(){
          vec3 n = normalize(vN);
          vec3 v = normalize(cameraPosition - vP);
          float mu = dot(n, sol);
          float muV = max(dot(n, v), 0.);
          vec3 suelo = lin(texture2D(dia, vUv).rgb);
          float agua = texture2D(esp, vUv).r;

          // Luz del sol: se enrojece cerca del terminador porque atraviesa más aire
          vec3 colSol = mix(vec3(1.0, .42, .16), vec3(1.0, .97, .92), smoothstep(-.02, .32, mu));
          float dif = smoothstep(-.06, .12, mu) * clamp(mu + .06, 0., 1.);

          // Sombra de las nubes: se busca la nube que tapa el sol en este punto
          vec3 no = normalize(vNo);
          vec3 este = normalize(vec3(no.z, 0., -no.x) + 1e-5);
          vec3 norte = normalize(vec3(0., 1., 0.) - no * no.y + 1e-5);
          vec3 Lt = solObj - no * dot(no, solObj);
          float h = .004 / max(dot(no, solObj), .12);
          vec2 dUv = vec2(dot(Lt, este) / (6.2832 * max(length(no.xz), .08)), dot(Lt, norte) / 3.1416) * h;
          vec2 uvN = vUv + vec2(giroNubes, 0.);
          float sombra = texture2D(nubes, uvN + dUv).r;
          float encima = texture2D(nubes, uvN).r;

          vec3 col = suelo * colSol * dif * 1.5 * (1. - sombra * .6);

          // Brillo del sol en el océano (GGX) y reflejo del cielo a ras
          vec3 hv = normalize(sol + v);
          float nh = max(dot(n, hv), 0.), vh = max(dot(v, hv), 0.);
          float a2 = .09 * .09;
          float D = a2 / (3.1416 * pow(nh * nh * (a2 - 1.) + 1., 2.));
          float F = .02 + .98 * pow(1. - vh, 5.);
          float spec = D * F * max(mu, 0.) / max(4. * muV * max(mu, .001), .02) * max(mu, 0.);
          col += agua * colSol * spec * 1.6 * (1. - sombra * .85);
          float frO = .02 + .98 * pow(1. - muV, 5.);
          col += agua * vec3(.10, .22, .48) * frO * smoothstep(-.1, .3, mu) * .5;

          // Luces de ciudades en la cara de noche (las nubes las apagan)
          float luces = texture2D(noche, vUv).r;
          float nocheK = 1. - smoothstep(-.18, .04, mu);
          col += vec3(1.0, .66, .32) * pow(luces, 1.6) * 3.0 * nocheK * (1. - encima * .8);

          // Atmósfera vista a través: neblina azul hacia el borde, naranja en el terminador
          float camino = 1. / max(muV, .045);
          float bruma = 1. - exp(-.055 * camino);
          float luzAire = smoothstep(-.22, .35, mu);
          vec3 aire = mix(vec3(1.0, .42, .2), vec3(.25, .5, 1.0), smoothstep(-.05, .3, mu)) * luzAire;
          col = mix(col, aire * .55, bruma * .75) + aire * bruma * .22;

          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const tierra = new T.Mesh(new T.SphereGeometry(R, 192, 128), matTierra);
    const orienta = new T.Group(); orienta.add(tierra);
    const grupoTierra = new T.Group(); grupoTierra.add(orienta);

    /* ---- Nubes: una capa un poco por encima del suelo ---- */
    const matNubes = new T.ShaderMaterial({
      uniforms: uT,
      vertexShader: VERT,
      fragmentShader: `
        uniform sampler2D nubes; uniform vec3 sol; uniform float giroNubes;
        varying vec2 vUv; varying vec3 vN; varying vec3 vP;
        void main(){
          vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vP);
          float mu = dot(n, sol), muV = max(dot(n, v), 0.);
          float c = texture2D(nubes, vUv + vec2(giroNubes, 0.)).r;
          c = smoothstep(.04, .9, c);
          vec3 colSol = mix(vec3(1.0, .45, .2), vec3(1.0, .98, .95), smoothstep(-.02, .3, mu));
          float luz = smoothstep(-.12, .2, mu) * (clamp(mu, 0., 1.) * .75 + .25);
          float camino = 1. / max(muV, .06);
          float a = c * clamp(.82 + .1 * camino, 0., 1.);
          vec3 col = colSol * luz * 1.25 + vec3(.004, .008, .016);
          // las nubes del borde también quedan detrás de la neblina azul
          float bruma = 1. - exp(-.05 * camino);
          col = mix(col, vec3(.3, .55, 1.) * luz * .7, bruma * .5);
          gl_FragColor = vec4(col, a);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
      transparent: true, depthWrite: false,
    });
    const capaNubes = new T.Mesh(new T.SphereGeometry(R * 1.006, 160, 112), matNubes);
    tierra.add(capaNubes);

    /* ---- Atmósfera alrededor del borde ---- */
    const RA = R * 1.045;
    const uA = { sol: { value: SOL }, centro: { value: new T.Vector3() }, R: { value: R }, RA: { value: RA } };
    const atm = new T.Mesh(new T.SphereGeometry(RA, 128, 96), new T.ShaderMaterial({
      uniforms: uA,
      vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 sol, centro; uniform float R, RA; varying vec3 vP;
        void main(){
          vec3 o = cameraPosition; vec3 d = normalize(vP - o);
          float tc = dot(centro - o, d);
          vec3 pt = o + d * tc;                       // punto del rayo más cercano al planeta
          float b = length(pt - centro);              // a qué altura pasa el rayo
          float alt = clamp((b - R) / (RA - R), 0., 1.);
          float dens = exp(-alt * 5.5) * (1. - smoothstep(.75, 1., alt));
          vec3 nT = normalize(pt - centro);
          float mu = dot(nT, sol);
          float luz = smoothstep(-.28, .25, mu);
          vec3 c = mix(vec3(1.0, .38, .14), vec3(.32, .58, 1.0), smoothstep(-.08, .3, mu));
          c = mix(c, vec3(.75, .88, 1.), exp(-alt * 14.) * .45 * smoothstep(0., .4, mu));
          float k = dens * luz;
          gl_FragColor = vec4(c * k * 1.9, k);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
      side: T.BackSide, blending: T.AdditiveBlending, transparent: true, depthWrite: false,
    }));
    grupoTierra.add(atm);
    escena.add(grupoTierra);

    /* ---- Estrellas con banda de la Vía Láctea ---- */
    {
      const N = innerWidth < 700 ? 3500 : 8000;
      const pos = new Float32Array(N * 3), tam = new Float32Array(N), col = new Float32Array(N * 3);
      const banda = new T.Vector3(.3, 1, .2).normalize();
      for (let i = 0; i < N; i++) {
        let v = new T.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
        if (i < N * .5) { v.addScaledVector(banda, -v.dot(banda) * (.86 + Math.random() * .14)).normalize(); }
        v.multiplyScalar(600);
        pos.set([v.x, v.y, v.z], i * 3);
        tam[i] = Math.pow(Math.random(), 7) * 3.4 + .55;
        const k = Math.random();
        col.set(k < .12 ? [1, .8, .62] : k < .3 ? [.72, .82, 1] : [1, .98, .95], i * 3);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(pos, 3));
      g.setAttribute("tam", new T.BufferAttribute(tam, 1));
      g.setAttribute("color", new T.BufferAttribute(col, 3));
      const est = new T.Points(g, new T.ShaderMaterial({
        uniforms: { px: { value: render.getPixelRatio() } },
        vertexShader: `attribute float tam; attribute vec3 color; varying vec3 vC; varying float vA; uniform float px;
          void main(){ vC = color; vA = clamp(tam / 2.5, .2, 1.); vec4 mv = modelViewMatrix * vec4(position,1.);
            gl_PointSize = tam * px; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vC; varying float vA;
          void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(vC, a * a * vA); }`,
        transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      }));
      escena.add(est);
    }

    /* ---- Destello del sol ---- */
    {
      const c = document.createElement("canvas"); c.width = c.height = 512;
      const g = c.getContext("2d");
      const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.035, "rgba(255,250,238,.95)"); gr.addColorStop(.09, "rgba(255,226,180,.35)");
      gr.addColorStop(.3, "rgba(255,170,100,.08)"); gr.addColorStop(1, "rgba(255,150,80,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 6; i++) { // rayos finos de difracción
        g.save(); g.translate(256, 256); g.rotate(i * Math.PI / 6 + .2);
        const r = g.createLinearGradient(-256, 0, 256, 0);
        r.addColorStop(0, "rgba(255,230,200,0)"); r.addColorStop(.5, `rgba(255,236,210,${i % 3 ? .12 : .28})`); r.addColorStop(1, "rgba(255,230,200,0)");
        g.fillStyle = r; g.fillRect(-256, -1.2, 512, 2.4); g.restore();
      }
      const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
      s.position.copy(SOL).multiplyScalar(500); s.scale.setScalar(150);
      escena.add(s);
    }

    /* ---- CubeSat (ilustración, no es el diseño final) ---- */
    const sat = UM3D.acabado(UM3D.cubesat({ u: 1 }));
    const grupoSat = new T.Group(); grupoSat.add(sat);
    sat.scale.setScalar(.62);
    escena.add(grupoSat);

    const luzSol = new T.DirectionalLight(0xfff4e6, 3.4); luzSol.position.copy(SOL).multiplyScalar(20); escena.add(luzSol);
    const albedo = new T.DirectionalLight(0x5b8fd8, .75); albedo.position.set(.5, -1, .2); escena.add(albedo); // luz que refleja la Tierra
    escena.add(new T.AmbientLight(0x1b2638, .25));

    /* ---- Orientar la Tierra para que Elche quede en la zona iluminada ---- */
    const ELCHE = { lat: 38.27, lon: -0.70 };
    const enObjeto = ({ lat, lon }) => { const f = (lon + 180) * Math.PI / 180, t = (90 - lat) * Math.PI / 180; return new T.Vector3(-Math.cos(f) * Math.sin(t), Math.cos(t), Math.sin(f) * Math.sin(t)); };
    const triada = (n) => { const N = new T.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(); const E = new T.Vector3().crossVectors(N, n).normalize(); return new T.Matrix4().makeBasis(E, N, n); };
    const rc = new T.Raycaster(), impacto = new T.Vector3();
    // ndcX: columna de la pantalla (-1 izquierda, 1 derecha). f: 0 en el borde del planeta, 1 abajo del todo
    const orientar = (ndcX, f) => {
      cam.position.set(0, 0, 9); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
      const c = grupoTierra.position, esfera = new T.Sphere(c, R), v2 = new T.Vector2();
      const toca = (y) => { rc.setFromCamera(v2.set(ndcX, y), cam); return rc.ray.intersectSphere(esfera, impacto); };
      let bajo = -1, alto = 1;
      if (toca(bajo)) { for (let i = 0; i < 24; i++) { const m = (bajo + alto) / 2; if (toca(m)) bajo = m; else alto = m; } }
      const yObj = bajo - f * (bajo + 1);
      const nW = toca(yObj) ? impacto.clone().sub(c).normalize() : cam.position.clone().sub(c).normalize();
      const m = triada(nW).multiply(triada(enObjeto(ELCHE)).transpose());
      orienta.quaternion.setFromRotationMatrix(m);
      tierra.rotation.set(0, 0, 0);
    };

    /* ---- Tamaño y posición según pantalla ---- */
    let movil = false;
    const ajustar = () => {
      const w = lienzo.clientWidth, h = lienzo.clientHeight;
      render.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      movil = w < 760;
      grupoTierra.position.set(movil ? 1.2 : 6.5, movil ? -11.7 : -11.2, -6);
      grupoTierra.rotation.set(0, 0, 0); grupoTierra.updateMatrixWorld();
      if (movil) orientar(.1, .3); else orientar(.5, .45);
    };
    addEventListener("resize", ajustar); ajustar();

    // Texturas de 4096 px cuando la página ya se ve
    if (grande) {
      const mejorar = () => ["dia", "noche", "nubes"].forEach((n) => tx(n + "-4k", uT[n]));
      if ("requestIdleCallback" in window) requestIdleCallback(mejorar, { timeout: 2500 }); else setTimeout(mejorar, 1200);
    }

    let mx = 0, my = 0, sx = 0, sy = 0;
    addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });

    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(lienzo);

    const q = new T.Quaternion();
    const reloj = new T.Clock();
    const bucle = () => {
      requestAnimationFrame(bucle);
      if (!visible) return;
      const dt = Math.min(.05, reloj.getDelta()), t = reloj.elapsedTime;
      const k = Math.min(1, scrollY / innerHeight);
      sx += (mx - sx) * .04; sy += (my - sy) * .04;
      if (!reducir) {
        tierra.rotation.y += dt * .0035;
        uT.giroNubes.value += dt * .0006;
        sat.rotation.y += dt * .22; sat.rotation.x = .35 + Math.sin(t * .3) * .08; sat.rotation.z = .25 + Math.sin(t * .21) * .05;
      }
      // El satélite se aleja y sube un poco al bajar (el acompañante toma el relevo)
      const bx = movil ? .8 : 2.6, by = movil ? 1.5 : .35;
      grupoSat.position.set(bx + k * 1.6, by + k * 2.2 + Math.sin(t * .6) * .05, -k * 3);
      cam.position.set(sx * .8, -sy * .5 + k * .8, 9);
      cam.lookAt(0, k * 1.5, 0);
      grupoTierra.rotation.x = k * .08;
      grupoTierra.updateMatrixWorld();
      tierra.getWorldQuaternion(q).invert();
      uT.solObj.value.copy(SOL).applyQuaternion(q);
      uA.centro.value.setFromMatrixPosition(grupoTierra.matrixWorld);
      render.render(escena, cam);
    };
    bucle();
  }
}
