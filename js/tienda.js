/* Tienda: tarjetas de los kits y ficha detallada con el modelo 3D de cada uno. */
{
  const rejilla = document.getElementById("rejilla-kits");
  const dlg = document.getElementById("ficha-kit");
  if (rejilla && typeof KITS !== "undefined") {
    const raiz = document.body.dataset.raiz || "";
    const nivel = (n) => (typeof NIVEL_EN !== "undefined" && document.documentElement.lang === "en" ? NIVEL_EN[n] || n : n);
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    rejilla.innerHTML = KITS.map((k, i) => `
      <button type="button" class="tarjeta-kit rv" style="--i:${i % 3}" data-i="${i}" data-nivel="${k.nivel}">
        <span class="tk-escena"><img src="${raiz}img/kits/${k.id}.webp" alt="" loading="lazy"></span>
        <span class="tk-nivel">${nivel(k.nivel)}</span>
        <span class="tk-nombre">${esc(k.nombre)}</span>
        <span class="tk-intro">${esc(k.intro)}</span>
        <span class="tk-datos">${k.specs.slice(0, 3).map(([a, b]) => `<span><b>${esc(a)}</b>${esc(b)}</span>`).join("")}</span>
        <span class="tk-ver">${tr("Ver qué lleva", "See what's inside")} <i>${k.caja.length} ${tr("piezas", "parts")}</i></span>
      </button>`).join("");
    // las tarjetas se crean después de que comun.js prepare las animaciones
    requestAnimationFrame(() => rejilla.querySelectorAll(".rv").forEach((e) => e.classList.add("in")));

    document.querySelectorAll(".filtro-kits button").forEach((b) => b.addEventListener("click", () => {
      document.querySelectorAll(".filtro-kits button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      rejilla.querySelectorAll(".tarjeta-kit").forEach((t) => { t.hidden = !!b.dataset.nivel && t.dataset.nivel !== b.dataset.nivel; });
    }));

    let visor = null, actual = 0;
    const lienzo = dlg.querySelector("canvas"), rango = dlg.querySelector("[data-despiece]");
    const $ = (s) => dlg.querySelector(s);
    const lista = (el, items) => { el.innerHTML = items.map((t) => `<li>${t}</li>`).join(""); };
    const abrir = (i) => {
      actual = (i + KITS.length) % KITS.length;
      const k = KITS[actual];
      $(".fk-nivel").textContent = "Kit · " + nivel(k.nivel);
      $("#fk-nombre").textContent = k.nombre;
      $(".fk-intro").textContent = k.intro;
      lista($(".fk-caja"), k.caja.map(([n, u]) => `<span class="ud">${u > 1 ? "×" + u : "×1"}</span>${esc(n)}`));
      $(".fk-specs").innerHTML = k.specs.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("");
      lista($(".fk-aprende"), k.aprende.map(esc));
      $(".fk-energia").textContent = k.energia || tr("Sin consumos especiales.", "No special power needs.");
      $(".fk-herr").textContent = k.herramientas;
      $(".fk-seg").textContent = k.seguridad;
      lista($(".fk-amp"), k.ampliaciones.map(esc));
      $(".fk-tut").innerHTML = `<strong>Tutorial:</strong> ${esc(k.tutorial)}. ${tr("La caja trae una guía impresa con un código QR al tutorial y al código de ejemplo.", "The box includes a printed guide with a QR code to the tutorial and the example code.")}`;
      $(".fk-texto").scrollTop = 0;
      let webgl = false; try { webgl = !!window.THREE && !!document.createElement("canvas").getContext("webgl"); } catch (e) {}
      const caja = $(".fk-visor");
      if (webgl) {
        if (!visor) visor = UM3D.visor(lienzo, { interactivo: true, distancia: 1, rotX: .45, rotY: 2.4, velocidad: .25 });
        visor.poner(UM3D[k.modelo]()); rango.value = 0; visor.despiece = 0;
        caja.style.backgroundImage = "";
      } else { caja.classList.add("sin-3d"); caja.style.backgroundImage = `url(${raiz}img/kits/${k.id}.webp)`; }
      if (!dlg.open) dlg.showModal();
    };
    rango.addEventListener("input", () => { if (visor) visor.despiece = +rango.value; });
    rejilla.addEventListener("click", (e) => { const t = e.target.closest(".tarjeta-kit"); if (t) abrir(+t.dataset.i); });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-cerrar]")) dlg.close();
      const ir = e.target.closest("[data-ir]"); if (ir) abrir(actual + +ir.dataset.ir);
    });
    dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") abrir(actual + 1); if (e.key === "ArrowLeft") abrir(actual - 1); });
    dlg.addEventListener("close", () => { document.documentElement.style.overflow = ""; });
    dlg.addEventListener("show", () => {});
    new MutationObserver(() => { document.documentElement.style.overflow = dlg.open ? "hidden" : ""; }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
    const h = location.hash.match(/^#kit-(\w+)/); if (h) { const i = KITS.findIndex((k) => k.id === h[1]); if (i >= 0) abrir(i); }
  }
}
