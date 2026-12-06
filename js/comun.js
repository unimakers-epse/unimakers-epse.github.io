/* Cabecera, pie y animaciones comunes a todas las páginas.
   Los menús y el pie están aquí UNA sola vez: si cambias un enlace,
   cambia en toda la web. Los datos están en js/datos.js */
{
  const raiz = document.body.dataset.raiz || "";
  const pagina = document.body.dataset.pagina || "";
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const E = CLUB.enlaces;
  const contacto = E.correo ? "mailto:" + E.correo : E.instagram;

  const ICONOS = {
    flecha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.7V21h-4z"/></svg>',
    enlace: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/></svg>',
    correo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  };
  window.ICONOS = ICONOS;

  /* ---------- Cabecera ---------- */
  const enlacesMenu = [
    ["euroc", "proyectos/euroc.html", "EuRoC"],
    ["fys", "proyectos/fys.html", "Fly Your Satellite!"],
    ["robots", "proyectos/robots.html", "Robots"],
    ["competiciones", "competiciones.html", "Competiciones"],
    ["fisica", "fisica.html", "Para curiosos"],
    ["torque", "torque/index.html", "TORQUE"],
    ["patrocina", "patrocina.html", "Patrocina"],
  ];
  const cab = document.createElement("header");
  cab.className = "cabecera";
  cab.innerHTML = `
    <a class="marca marca-logo" href="${raiz}index.html" aria-label="Uni-Makers EPSE, inicio"><img src="${raiz}img/logo.png" alt="Uni-Makers EPSE · UMH"></a>
    <button class="menu-boton" aria-expanded="false" aria-controls="nav" aria-label="Menú"><span></span><span></span></button>
    <nav class="nav" id="nav">
      ${enlacesMenu.map(([id, href, txt]) => `<a href="${raiz}${href}"${id === pagina ? ' aria-current="page"' : ""}>${txt}</a>`).join("")}
      <a class="boton" href="${esc(E.inscripcion)}" target="_blank" rel="noopener">Únete</a>
    </nav>`;
  document.body.prepend(cab);
  const barra = document.createElement("div");
  barra.className = "barra-progreso";
  document.body.prepend(barra);

  const btn = cab.querySelector(".menu-boton");
  const nav = cab.querySelector(".nav");
  const menuMovil = matchMedia("(max-width: 1100px)");
  const ponerMenu = (abierto) => {
    nav.classList.toggle("abierto", abierto);
    btn.setAttribute("aria-expanded", String(abierto));
    document.documentElement.style.overflow = abierto ? "hidden" : "";
    document.body.style.overflow = abierto ? "hidden" : "";
  };
  btn.addEventListener("click", () => ponerMenu(!nav.classList.contains("abierto")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) ponerMenu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("abierto")) { ponerMenu(false); btn.focus(); } });
  // Si se agranda la ventana con el menú abierto, se cierra para no dejar la página bloqueada
  menuMovil.addEventListener("change", (e) => { if (!e.matches) ponerMenu(false); });
  addEventListener("pageshow", () => ponerMenu(false));

  /* ---------- Pie ---------- */
  const pie = document.createElement("footer");
  pie.className = "pie";
  pie.innerHTML = `
    <div class="pie-cta">
      <div class="rv">
        <p class="antetitulo">¿Construimos algo juntos?</p>
        <h2><a href="${esc(contacto)}"${E.correo ? "" : ' target="_blank" rel="noopener"'}>Hablemos</a></h2>
      </div>
      <div class="rv" style="--i:1">
        <p class="lead">Si eres estudiante de la EPSE, únete. Si eres una empresa, ayúdanos a llegar más lejos: tu marca va con nuestros robots y nuestros proyectos espaciales.</p>
        <div class="botones">
          <a class="boton" href="${raiz}patrocina.html">Patrocinar el club ${ICONOS.flecha}</a>
          <a class="boton hueco" href="${esc(E.inscripcion)}" target="_blank" rel="noopener">Quiero unirme</a>
        </div>
      </div>
    </div>
    <div class="pie-columnas">
      <div>
        <a class="marca marca-logo marca-pie" href="${raiz}index.html"><img src="${raiz}img/logo.png" alt="Uni-Makers EPSE · UMH"></a>
        <p class="suave" style="margin-top:1rem;max-width:22em">Club de mecatrónica de la Escuela Politécnica Superior de Elche. Universidad Miguel Hernández.</p>
        <div class="redes">
          <a href="${esc(E.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${ICONOS.instagram}</a>
          ${E.linkedin ? `<a href="${esc(E.linkedin)}" target="_blank" rel="noopener" aria-label="LinkedIn">${ICONOS.linkedin}</a>` : ""}
          <a href="${esc(E.linktree)}" target="_blank" rel="noopener" aria-label="Todos nuestros enlaces">${ICONOS.enlace}</a>
          ${E.correo ? `<a href="mailto:${esc(E.correo)}" aria-label="Correo">${ICONOS.correo}</a>` : ""}
        </div>
      </div>
      <div>
        <h4>Proyectos</h4>
        <ul>
          <li><a href="${raiz}proyectos/euroc.html">Cohete · EuRoC</a></li>
          <li><a href="${raiz}proyectos/fys.html">Satélite · Fly Your Satellite!</a></li>
          <li><a href="${raiz}proyectos/robots.html">Robots de competición</a></li>
          <li><a href="${raiz}proyectos/globo.html">Globo estratosférico</a></li>
        </ul>
      </div>
      <div>
        <h4>Club</h4>
        <ul>
          <li><a href="${raiz}index.html#mision">Quiénes somos</a></li>
          <li><a href="${raiz}competiciones.html">Competiciones</a></li>
          <li><a href="${raiz}tienda.html">Kits y tienda</a></li>
          <li><a href="${raiz}fisica.html">Para los más curiosos</a></li>
          <li><a href="${raiz}torque/index.html">TORQUE, demo jugable</a></li>
          <li><a href="${esc(E.inscripcion)}" target="_blank" rel="noopener">Inscripción</a></li>
        </ul>
      </div>
      <div>
        <h4>Contacto</h4>
        <ul>
          ${E.correo ? `<li><a href="mailto:${esc(E.correo)}">${esc(E.correo)}</a></li>` : `<li><a href="${esc(E.instagram)}" target="_blank" rel="noopener">Escríbenos por Instagram</a></li>`}
          <li><a href="${raiz}patrocina.html">Patrocinios</a></li>
          <li class="suave">EPSE · Avda. de la Universidad, s/n<br>03202 Elche (Alicante)</li>
        </ul>
      </div>
    </div>
    <div class="pie-legal">
      <span>© ${new Date().getFullYear()} Uni-Makers EPSE · Club de mecatrónica</span>
      ${document.getElementById("escena3d") ? `<span>La Tierra: NASA Blue Marble · luces a partir de <a href="https://www.geonames.org" rel="noopener">GeoNames</a> (CC BY 4.0)</span>` : ""}
      <span>Construye. Compite. Despega.</span>
    </div>
    <div class="pie-gigante" aria-hidden="true">Uni-Makers</div>`;
  document.body.append(pie);

  /* ---------- Competiciones (si la página tiene la tabla) ---------- */
  const tc = document.getElementById("tabla-competiciones");
  if (tc) {
    tc.innerHTML = COMPETICIONES.map((c, i) => `
      <tr class="rv" style="--i:${i}">
        <td><a href="${raiz}competiciones.html#${esc(c.id)}">${esc(c.nombre)}</a></td>
        <td data-l="Equipo">${esc(c.equipo)}</td>
        <td data-l="Fecha">${esc(c.fecha)}${c.pendiente ? '<span class="pendiente">Por confirmar</span>' : ""}</td>
        <td data-l="Dónde">${esc(c.lugar)}</td>
      </tr>`).join("");
  }
  const cinta = document.getElementById("cinta");
  if (cinta) {
    const nombres = ["Cybertech", "Robolid", "CombatBots", "EuRoC", "Fly Your Satellite!", "Minisumo", "Velocistas", "Micromouse", "Antweight", "ESP32", "OpenRocket"];
    const fila = nombres.map((n) => `<span>${esc(n)}</span>`).join("");
    cinta.innerHTML = `<div class="cinta-pista">${fila}${fila}</div>`;
  }

  /* ---------- Patrocinadores ---------- */
  const ls = document.getElementById("logos-sponsors");
  if (ls) {
    ls.innerHTML = PATROCINADORES.length
      ? PATROCINADORES.map((s) => `<a href="${esc(s.web || "#")}" target="_blank" rel="noopener" title="${esc(s.nombre)}">${s.logo ? `<img src="${raiz}${esc(s.logo)}" alt="${esc(s.nombre)}">` : esc(s.nombre)}</a>`).join("")
      : `<div class="hueco-sponsor" style="flex:1">Este hueco es para tu empresa.<br>Sé el primer patrocinador del club.</div>`;
  }

  /* ---------- Enlaces que dependen de datos.js ---------- */
  document.querySelectorAll("[data-enlace]").forEach((a) => {
    const k = a.dataset.enlace;
    if (k === "contacto") { a.href = contacto; if (!E.correo) { a.target = "_blank"; a.rel = "noopener"; } }
    else if (E[k]) a.href = E[k];
    else if (a.dataset.ocultarSinEnlace !== undefined) a.remove();
  });
  document.querySelectorAll("[data-flecha]").forEach((el) => el.insertAdjacentHTML("beforeend", ICONOS.flecha));

  /* ---------- Fichas: columnas según cuántas hay (sin huecos vacíos) ---------- */
  document.querySelectorAll(".fichas").forEach((f) => f.classList.add("n" + Math.min(4, f.children.length)));

  /* ---------- Animaciones al bajar ---------- */
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".dibujar").forEach((svg) => {
    svg.querySelectorAll("path, line, circle, rect, polyline, ellipse").forEach((p) => {
      try { p.style.setProperty("--l", Math.ceil(p.getTotalLength()) + 2); } catch (e) {}
    });
  });
  const contar = (el) => {
    const fin = parseFloat(el.dataset.contar);
    const dec = (el.dataset.contar.split(".")[1] || "").length;
    const pre = el.dataset.pre || "", suf = el.dataset.suf || "";
    if (reducir) { el.textContent = pre + fin.toLocaleString("es-ES", { minimumFractionDigits: dec }) + suf; return; }
    const t0 = performance.now(), dur = 1600;
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / dur), v = fin * (1 - Math.pow(1 - k, 4));
      el.textContent = pre + v.toLocaleString("es-ES", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  const obs = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-contar]").forEach(contar);
      if (e.target.matches("[data-contar]")) contar(e.target);
      obs.unobserve(e.target);
    });
  }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".rv, .dibujar, [data-contar]").forEach((el) => obs.observe(el));

  /* ---------- Títulos que no caben ----------
     Los títulos grandes van en mayúsculas y letra ancha, y una palabra larga
     («ESTRATOSFÉRICO», «PATROCINADORES») no se puede partir. Si una palabra no cabe
     en el ancho de su columna, se reduce el tamaño de ese título lo justo para que
     quepa, en cualquier pantalla. Se recalcula al cambiar el tamaño y al cargar las fuentes. */
  {
    const sel = "h1, h2, h3, .titulo-xl, .titulo-l, .cifra, .datos-clave strong";
    const titulos = [...new Set(document.querySelectorAll(sel))];
    const encajar = (el) => {
      el.style.fontSize = "";
      const ancho = el.clientWidth;
      if (!ancho) return;
      for (let i = 0; i < 10 && el.scrollWidth > ancho + 1; i++) {
        const fs = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = Math.max(11, fs * Math.max(.7, ancho / el.scrollWidth * .985)) + "px";
      }
    };
    const todos = () => titulos.forEach(encajar);
    let pend = 0;
    const ro = new ResizeObserver((entradas) => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; entradas.forEach((e) => encajar(e.target)); }); });
    titulos.forEach((t) => ro.observe(t));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(todos);
    addEventListener("load", todos);
    todos();
    window.encajarTitulos = (raizEl = document) => raizEl.querySelectorAll(sel).forEach(encajar);
  }

  /* ---------- Scroll: cabecera, barra de progreso, hoja de ruta, subnav ---------- */
  const ruta = document.querySelector(".ruta");
  const prog = ruta && ruta.querySelector(".progreso");
  const subLinks = [...document.querySelectorAll(".subnav a")];
  const secciones = subLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  let pend = false;
  const alScroll = () => {
    pend = false;
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    cab.classList.toggle("solida", y > 30);
    barra.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    if (prog) {
      const r = ruta.getBoundingClientRect();
      const k = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
      prog.style.height = k * (r.height - 16) + "px";
      ruta.querySelectorAll(".hito").forEach((hito) => {
        const hr = hito.getBoundingClientRect();
        if (hr.top < innerHeight * 0.6) hito.classList.add("visto");
      });
    }
    if (secciones.length) {
      let act = 0;
      secciones.forEach((s, i) => { if (s.getBoundingClientRect().top < 160) act = i; });
      subLinks.forEach((a, i) => a.classList.toggle("activo", i === act));
    }
  };
  addEventListener("scroll", () => { if (!pend) { pend = true; requestAnimationFrame(alScroll); } }, { passive: true });
  alScroll();

  /* ---------- Visores 3D: el simulador se carga al pulsar ---------- */
  document.querySelectorAll(".visor3d[data-src]").forEach((v) => {
    const b = v.querySelector("[data-cargar]");
    if (!b) return;
    b.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = v.dataset.src;
      f.title = v.dataset.titulo || "Modelo 3D interactivo";
      f.loading = "lazy";
      f.allow = "fullscreen";
      v.querySelector(".cargar").remove();
      v.append(f);
    });
  });
}
