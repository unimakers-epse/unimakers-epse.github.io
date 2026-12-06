/* =====================================================================
   DATOS COMPARTIDOS DE LA WEB · Uni-Makers EPSE
   ---------------------------------------------------------------------
   Aquí están los enlaces, las competiciones y los patrocinadores.
   Lo que cambies aquí se actualiza en TODAS las páginas.
   - El texto va entre comillas "así" y cada elemento acaba en coma.
   - pendiente: true  -> la web muestra «Por confirmar».
   ===================================================================== */

/* Idioma: las páginas de en/ llevan <html lang="en">. tr("español", "English") elige el texto. */
const EN = document.documentElement.lang === "en";
const tr = (es, en) => (EN ? en : es);

const CLUB = {
  nombre: "Uni-Makers EPSE",
  miembros: 31,
  equipos: 6,
  temporada: "2026/27",

  enlaces: {
    inscripcion: "https://linktr.ee/Uni_MakersEPSE", // lleva al formulario de inscripción
    linktree: "https://linktr.ee/Uni_MakersEPSE",
    instagram: "https://www.instagram.com/unimakers_epse/",
    // PENDIENTE: cuando creéis la página de empresa en LinkedIn, pegad aquí su enlace.
    linkedin: "",
    // PENDIENTE: correo del club o de patrocinios. Vacío = los botones llevan a Instagram.
    correo: "",
    // PENDIENTE: dossier de patrocinio en PDF (por ejemplo "docs/dossier-patrocinio.pdf").
    dossier: "",
  },
};

/* ---------- COMPETICIONES Y CONVOCATORIAS ----------
   Fechas comprobadas en las webs oficiales el 5 de diciembre de 2026.
   pendiente: true -> todavía no hay fecha oficial para la edición que nos toca. */
const COMPETICIONES = [
  { id: "robolid", nombre: "Robolid 2027", lugar: "Ágora de IndUVa, Valladolid", equipo: "Minisumo, velocistas, combate", fecha: "12 y 13 de marzo de 2027", corta: "12-13 mar 2027",
    en: { equipo: "Minisumo, line followers, combat", fecha: "12–13 March 2027", corta: "12–13 Mar 2027" }, pendiente: false },
  { id: "cybertech", nombre: "Cybertech", lugar: "ETSII-UPM, Madrid", equipo: "Sumo, velocistas, laberinto", fecha: "Primavera de 2027 (la de 2025 fue del 7 al 11 de abril)", corta: "Primavera 2027",
    en: { equipo: "Sumo, line followers, maze", fecha: "Spring 2027 (the 2025 edition ran 7–11 April)", corta: "Spring 2027" }, pendiente: true },
  { id: "combatbots", nombre: "CombatBots España", lugar: "Madrid, Barcelona, Barakaldo", equipo: "Combate", fecha: "Varios torneos al año", corta: "Varios al año",
    en: { equipo: "Combat", fecha: "Several tournaments a year", corta: "Several a year" }, pendiente: true },
  { id: "euroc", nombre: "EuRoC", lugar: "Constância, Portugal", equipo: "Cohete", fecha: "Edición 2027 sin anunciar (en 2026 la solicitud cerró el 20 de mayo y se lanzó en octubre)", corta: "2027 sin anunciar",
    en: { equipo: "Rocket", fecha: "2027 edition not yet announced (in 2026 applications closed on 20 May and launches took place in October)", corta: "2027 not announced" }, pendiente: true },
  { id: "fys", nombre: "Fly Your Satellite! Design Booster (ESA)", lugar: "Agencia Espacial Europea", equipo: "Satélite", fecha: "Sin convocatoria anunciada para 2027. La edición de 2026 dura hasta junio de 2028; si sigue el ritmo, la próxima sería hacia 2028", corta: "Próxima sin anunciar",
    en: { lugar: "European Space Agency", equipo: "Satellite", fecha: "No call announced for 2027. The 2026 edition runs until June 2028; at that pace, the next one would be around 2028", corta: "Next one not announced" }, pendiente: true },
];

/* ---------- PATROCINADORES ----------
   Solo empresas que hayan dicho que sí y den permiso para mostrar su logo.
   Ejemplo: { nombre: "Empresa S.L.", logo: "img/patrocinadores/empresa.png", web: "https://empresa.es" } */
const PATROCINADORES = [];

/* Texto de una competición en el idioma de la página (si falta en inglés, sale el español) */
const dato = (c, k) => (EN && c.en && c.en[k]) || c[k];
