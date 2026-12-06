/* Portada: la Tierra vista desde órbita baja, con un CubeSat delante.
   three.js r128 + js/modelos.js. Texturas de la Tierra en img/tierra/ (generadas
   por el club, no son fotos reales). Día/noche, océanos que brillan con el sol,
   nubes con sombra, luces de ciudades y atmósfera. Se mueve con el ratón y al bajar. */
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
    render.toneMappingExposure = 1.15;
    const escena = new T.Scene();
    escena.background = new T.Color(0x020305);
    escena.environment = UM3D.entorno(render);
    const cam = new T.PerspectiveCamera(36, 1, 0.1, 2000);
    cam.position.set(0, 0, 9);

    const SOL = new T.Vector3(-0.55, 0.42, 0.72).normalize();
    const carga = new T.TextureLoader();
    const tx = (n, srgb = true) => { const t = carga.load(raiz + "img/tierra/" + n + ".jpg"); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };

    /* ---- Tierra ---- */
    const R = 10;
    const uT = {
      dia: { value: tx("dia") }, noche: { value: tx("noche") }, nubes: { value: tx("nubes", false) }, esp: { value: tx("esp", false) },
      sol: { value: SOL.clone() }, giroNubes: { value: 0 },
    };
    const matTierra = new T.ShaderMaterial({
      uniforms: uT,
      vertexShader: `
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
          vec4 w = modelMatrix * vec4(position,1.); vV = normalize(cameraPosition - w.xyz);
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform sampler2D dia, noche, nubes, esp; uniform vec3 sol; uniform float giroNubes;
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
        void main(){
          vec3 n = normalize(vN);
          float l = dot(n, sol);
          float dia_ = smoothstep(-.12, .22, l);
          vec3 cd = lin(texture2D(dia, vUv).rgb);
          vec3 cn = lin(texture2D(noche, vUv).rgb);
          vec2 un = vUv + vec2(giroNubes, 0.);
          float nb = texture2D(nubes, un).r;
          float sombra = texture2D(nubes, un + vec2(.0025, -.0018)).r;
          float m = texture2D(esp, vUv).r;
          // suelo con sombra de nubes
          vec3 suelo = cd * (1. - sombra * .45);
          float difusa = max(l, 0.);
          // brillo especular del océano
          vec3 h = normalize(sol + normalize(vV));
          float spec = pow(max(dot(n, h), 0.), 60.) * m * 1.6 + pow(max(dot(n, h), 0.), 8.) * m * .08;
          vec3 col = suelo * (difusa * 1.35 + .015) + vec3(1., .93, .8) * spec * difusa;
          // franja del terminador, más cálida
          float term = smoothstep(-.05, .1, l) * (1. - smoothstep(.1, .35, l));
          col *= mix(vec3(1.), vec3(1.25, .78, .55), term * .8);
          // nubes iluminadas
          col = mix(col, vec3(1.) * (difusa * 1.25 + .01) * mix(vec3(1.), vec3(1.2, .8, .6), term), nb * .92);
          // luces de ciudades en el lado de noche, tapadas por nubes
          col += cn * vec3(1., .62, .3) * 2.2 * (1. - dia_) * (1. - nb * .85);
          // borde azul (fresnel)
          float fr = pow(1. - max(dot(n, normalize(vV)), 0.), 3.);
          col += vec3(.18, .42, 1.) * fr * (smoothstep(-.3, .4, l)) * .9;
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const tierra = new T.Mesh(new T.SphereGeometry(R, 128, 96), matTierra);
    tierra.rotation.set(0.35, -1.9, 0.12);
    const grupoTierra = new T.Group();
    grupoTierra.add(tierra);

    /* ---- Atmósfera ---- */
    const atm = new T.Mesh(new T.SphereGeometry(R * 1.035, 96, 64), new T.ShaderMaterial({
      uniforms: { sol: { value: SOL } },
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.);
          vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 sol; varying vec3 vN; varying vec3 vV;
        void main(){ vec3 n = normalize(vN);
          float borde = pow(1. - abs(dot(n, normalize(vV))), 2.2);
          float luz = smoothstep(-.35, .5, dot(n, sol));
          vec3 c = mix(vec3(.95,.45,.2), vec3(.3,.6,1.), smoothstep(-.1,.4,dot(n,sol)));
          gl_FragColor = vec4(c * borde * luz * 1.6, borde * luz); }`,
      side: T.BackSide, blending: T.AdditiveBlending, transparent: true, depthWrite: false,
    }));
    grupoTierra.add(atm);
    escena.add(grupoTierra);

    /* ---- Estrellas con banda de la Vía Láctea ---- */
    {
      const N = innerWidth < 700 ? 3000 : 6000;
      const pos = new Float32Array(N * 3), tam = new Float32Array(N), col = new Float32Array(N * 3);
      const banda = new T.Vector3(.3, 1, .2).normalize();
      for (let i = 0; i < N; i++) {
        let v = new T.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
        if (i < N * .45) { v.addScaledVector(banda, -v.dot(banda) * (.85 + Math.random() * .15)).normalize(); }
        v.multiplyScalar(600);
        pos.set([v.x, v.y, v.z], i * 3);
        tam[i] = Math.pow(Math.random(), 6) * 3.2 + .6;
        const k = Math.random();
        col.set(k < .15 ? [1, .82, .65] : k < .3 ? [.75, .85, 1] : [1, 1, 1], i * 3);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(pos, 3));
      g.setAttribute("tam", new T.BufferAttribute(tam, 1));
      g.setAttribute("color", new T.BufferAttribute(col, 3));
      const est = new T.Points(g, new T.ShaderMaterial({
        uniforms: { px: { value: render.getPixelRatio() } },
        vertexShader: `attribute float tam; attribute vec3 color; varying vec3 vC; varying float vA; uniform float px;
          void main(){ vC = color; vA = clamp(tam / 2.5, .25, 1.); vec4 mv = modelViewMatrix * vec4(position,1.);
            gl_PointSize = tam * px; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vC; varying float vA;
          void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(vC, a * vA); }`,
        transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      }));
      escena.add(est);
    }

    /* ---- Destello del sol ---- */
    {
      const c = document.createElement("canvas"); c.width = c.height = 256;
      const g = c.getContext("2d");
      const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.06, "rgba(255,246,225,.9)"); gr.addColorStop(.2, "rgba(255,200,140,.25)"); gr.addColorStop(1, "rgba(255,160,80,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,230,200,.25)"; g.fillRect(0, 126, 256, 4); g.fillRect(126, 0, 4, 256);
      const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
      s.position.copy(SOL).multiplyScalar(500); s.scale.setScalar(110);
      escena.add(s);
    }

    /* ---- CubeSat (ilustración, no es el diseño final) ---- */
    const sat = UM3D.cubesat({ u: 1 });
    const grupoSat = new T.Group(); grupoSat.add(sat);
    sat.scale.setScalar(.62);
    escena.add(grupoSat);

    const luzSol = new T.DirectionalLight(0xfff1de, 3.2); luzSol.position.copy(SOL).multiplyScalar(20); escena.add(luzSol);
    const albedo = new T.DirectionalLight(0x4f86d6, .9); albedo.position.set(.5, -1, .2); escena.add(albedo);
    escena.add(new T.AmbientLight(0x223044, .35));

    /* ---- Tamaño y posición según pantalla ---- */
    let movil = false;
    const ajustar = () => {
      const w = lienzo.clientWidth, h = lienzo.clientHeight;
      render.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      movil = w < 760;
      grupoTierra.position.set(movil ? 2 : 6.5, movil ? -12.6 : -11.2, -6);
    };
    addEventListener("resize", ajustar); ajustar();

    let mx = 0, my = 0, sx = 0, sy = 0;
    addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });

    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(lienzo);

    const reloj = new T.Clock();
    const bucle = () => {
      requestAnimationFrame(bucle);
      if (!visible) return;
      const dt = Math.min(.05, reloj.getDelta()), t = reloj.elapsedTime;
      const k = Math.min(1, scrollY / innerHeight);
      sx += (mx - sx) * .04; sy += (my - sy) * .04;
      if (!reducir) {
        tierra.rotation.y += dt * .006;
        uT.giroNubes.value += dt * .0009;
        sat.rotation.y += dt * .22; sat.rotation.x = .35 + Math.sin(t * .3) * .08; sat.rotation.z = .25 + Math.sin(t * .21) * .05;
      }
      // El satélite se aleja y sube un poco al bajar (el acompañante toma el relevo)
      const bx = movil ? .8 : 2.6, by = movil ? 1.5 : .35;
      grupoSat.position.set(bx + k * 1.6, by + k * 2.2 + Math.sin(t * .6) * .05, -k * 3);
      cam.position.set(sx * .8, -sy * .5 + k * .8, 9);
      cam.lookAt(0, k * 1.5, 0);
      grupoTierra.rotation.x = k * .08;
      render.render(escena, cam);
    };
    bucle();
  }
}
