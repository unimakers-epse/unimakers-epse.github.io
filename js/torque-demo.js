/* Página de la demo de TORQUE (torque/index.html).
   El juego no se descarga hasta que se pulsa «Jugar a la demo»: entonces se carga dentro
   de la página, en un iframe. En móviles abre la demo sola (torque/demo/index.html),
   que ocupa toda la pantalla. Para actualizar la demo, mira LEEME.md. */
{
  const marco = document.getElementById("jugar");
  const arranque = document.getElementById("demo-arranque");
  const URL_DEMO = arranque.getAttribute("href"); // relativa a la página (la versión en inglés está en en/torque/)
  const botonPantalla = document.getElementById("demo-pantalla");
  // Pantallas donde el juego dentro de la página quedaría demasiado pequeño
  const pantallaPequena = () => matchMedia("(max-width: 760px), (pointer: coarse) and (max-height: 600px)").matches;
  let juego = null;

  const enfocar = () => { try { juego.focus(); juego.contentWindow.focus(); } catch (e) { /* sin foco: basta con hacer clic */ } };
  const cargar = () => {
    if (juego) return juego;
    juego = document.createElement("iframe");
    juego.src = URL_DEMO;
    juego.title = document.documentElement.lang === "en" ? "TORQUE demo" : "Demo de TORQUE";
    juego.allow = "fullscreen; gamepad; autoplay";
    juego.allowFullscreen = true;
    juego.addEventListener("load", enfocar);
    marco.replaceChildren(juego);
    marco.classList.add("jugando");
    enfocar();
    return juego;
  };

  const jugar = (e) => {
    e.preventDefault();
    if (pantallaPequena()) { location.href = URL_DEMO; return; } // en el móvil, la demo sola a pantalla completa
    cargar();
    marco.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  };
  // El cartel y los botones «Jugar» arrancan el juego con un solo clic
  arranque.addEventListener("click", jugar);
  document.querySelectorAll('a[href="#jugar"]').forEach((a) => a.addEventListener("click", jugar));
  // Desde el botón de la portada (torque/index.html#jugar) el juego ya llega cargado
  if (location.hash === "#jugar" && !pantallaPequena()) cargar();

  botonPantalla.addEventListener("click", () => {
    const f = cargar();
    const pedir = f.requestFullscreen || f.webkitRequestFullscreen;
    const abrirSola = () => { location.href = URL_DEMO; };
    if (!pedir) return abrirSola(); // iPhone: no deja poner un iframe a pantalla completa
    try {
      const r = pedir.call(f);
      if (r && r.then) r.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); }, abrirSola);
    } catch (e) { abrirSola(); }
  });

  // Al salir de pantalla completa, el foco vuelve al juego para seguir con el teclado
  document.addEventListener("fullscreenchange", () => { if (juego && !document.fullscreenElement) enfocar(); });
}
