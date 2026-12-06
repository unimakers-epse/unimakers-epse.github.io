/* Monta los modelos 3D propios (js/modelos.js) en las páginas de proyecto.
   <div class="visor-modelo" data-modelo="cohete" data-visor='{"distancia":11}'>
     <canvas></canvas> <div class="etiquetas"></div>
     <input type="range" data-despiece>               -> abriría el modelo por piezas (la web ya no lo usa)
     <div class="selector" data-campo="motor"> <button data-valor="solido">…  -> cambia una opción y rehace el modelo
   </div>
   Los modelos son ilustraciones, no el diseño final. */
{
  let webgl = false;
  try { webgl = !!window.THREE && !!window.UM3D && !!document.createElement("canvas").getContext("webgl"); } catch (e) {}
  document.querySelectorAll("[data-modelo]").forEach((caja) => {
    const lienzo = caja.querySelector("canvas");
    if (!webgl || !lienzo) { caja.classList.add("sin-3d"); return; }
    const op = JSON.parse(caja.dataset.visor || "{}");
    const opciones = JSON.parse(caja.dataset.opciones || "{}");
    const v = UM3D.visor(lienzo, { interactivo: caja.classList.contains("visor-modelo"), etiquetas: caja.querySelector(".etiquetas"), ...op });
    const crear = () => {
      const o = { ...opciones };
      if (o.u) o.u = +o.u;
      v.poner(UM3D[caja.dataset.modelo](o));
    };
    crear();
    const rango = caja.querySelector("[data-despiece]");
    if (rango) rango.addEventListener("input", () => { v.despiece = +rango.value; });
    caja.querySelectorAll(".selector[data-campo]").forEach((sel) => {
      sel.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-valor]");
        if (!b) return;
        sel.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
        opciones[sel.dataset.campo] = b.dataset.valor;
        crear();
        const nota = caja.querySelector("[data-nota-" + sel.dataset.campo + "]");
        if (nota) nota.textContent = b.dataset.nota || "";
      });
    });
  });
}
