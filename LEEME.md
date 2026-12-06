# Web de Uni-Makers EPSE (versión 5)

Web estática (HTML, CSS y JavaScript) del club de mecatrónica de la EPSE. No necesita servidor ni base de datos y se sube gratis a internet.

**Regla de esta versión: no hay datos inventados.** No aparecen pesos, alturas, órbitas, tamaños, tipo de motor, precios ni presupuestos que el club no haya decidido. Las fechas de competiciones solo salen si la organización las ha publicado (revisadas el 5/12/2026). Si algo cambia, se cambia aquí.

## Qué hay en la carpeta

```
web-club/
├── index.html            portada: Tierra 3D, de la protoboard a la órbita, proyectos, fechas, patrocinio, kits
├── competiciones.html    cómo es cada competición, con fechas y enlaces oficiales
├── fisica.html          «Para los más curiosos»: la física de cohetes, motores, órbitas, satélites, PID y combate, con laboratorios interactivos
├── patrocina.html        para empresas: por qué, dónde va el logo, formas de ayudar (sin importes)
├── tienda.html           los kits: al pulsar uno se abre su ficha con modelo 3D desmontable, piezas, ficha técnica y tutorial (sin precios)
├── proyectos/
│   ├── euroc.html        Cohete · EuRoC: categorías, reglas, perfil de vuelo, modelo 3D (sólido o híbrido)
│   ├── fys.html          Satélite · Fly Your Satellite!: el programa, sus fases (Design Booster 2026-2028) y requisitos
│   ├── robots.html       las categorías y «De la salida a la meta»: el velocista baja por la pantalla y explica las competiciones
│   └── globo.html        pico balloon (idea en estudio)
├── simuladores/arena.html  la arena de combate del club
├── torque/index.html     TORQUE, el juego del club: la demo jugable, sus controles y qué trae frente al juego completo
├── torque/demo/index.html  la demo del juego (un solo archivo; se genera desde el proyecto de TORQUE, no se edita a mano)
├── simuladores/robots3d.js  los robots, la arena y la luz de la vista 3D (todo generado por código: chasis, ruedas, armas, electrónica, chapa del suelo)
├── js/datos.js           ★ ENLACES, COMPETICIONES y PATROCINADORES ★
├── js/comun.js           menú, pie y animaciones (compartido)
├── js/modelos.js         modelos 3D propios: CubeSat, cohete (sólido o híbrido), velocista, minisumo, kits y protoboard (al pasar el ratón se abren y dicen el nombre de cada pieza)
├── js/escena.js          la Tierra y el CubeSat de la portada
├── js/guia.js            la pista de cobre con el siguelíneas que baja por los márgenes de la portada al hacer scroll
├── js/carrera.js         el recorrido del velocista en robots.html
├── js/kits.js            ★ datos de los kits de la tienda (piezas, ficha, tutorial) ★
├── js/tienda.js          fichas y filtros de la tienda
├── js/fisica.js          laboratorios de fisica.html (Tsiolkovski, BATES, vuelo, órbita, enlace, PID)
├── js/visor-proyecto.js  visores 3D de las páginas de proyecto (girar, abrir por piezas, cambiar opciones)
├── js/torque-demo.js     carga la demo de TORQUE dentro de su página al pulsar «Jugar» (en el móvil la abre a pantalla completa)
├── js/vendor/three.min.js  librería 3D (three.js r128)
├── css/estilos.css       colores y diseño (variables al principio)
├── img/modelos/          imágenes de los modelos 3D en WebP (se generan con herramientas/render.html)
├── img/kits/             imágenes de los kits de la tienda (WebP, mismo método)
├── img/torque/           capturas de TORQUE hechas con el propio juego (portada, combate, robots, taller, demo y la imagen para compartir)
├── img/tierra/           texturas de la Tierra: NASA Blue Marble (dominio público), luces de ciudades a partir de GeoNames (CC BY 4.0) y nubes generadas por ordenador
├── herramientas/render.html  herramienta interna para regenerar las imágenes de img/modelos, img/kits y la vista cenital del velocista
├── en/                   ★ versión en inglés (mismas páginas). Se GENERA con herramientas/ingles/generar.py: no se edita a mano ★
├── herramientas/ingles/  generar.py y un diccionario .json por página (texto en español → texto en inglés)
├── js/kits-en.js         textos en inglés de los kits (solo lo cargan las páginas en inglés)
└── js/modelos-en.js      nombres en inglés de las piezas de los modelos 3D
```

Los modelos 3D son **ilustraciones** para explicar cómo es un cohete, un CubeSat o un minisumo. En la web se dice siempre que no son el diseño final. Los robots de la arena 3D también son ilustraciones: se montan con las medidas del simulador (arma, alcance, blindaje y ruedas que elijas en el taller), no copian ningún robot real.

**Créditos de las imágenes de la Tierra:** NASA Earth Observatory, *Blue Marble: Next Generation* (dominio público). Las luces nocturnas se calculan con las ciudades y poblaciones de [GeoNames](https://www.geonames.org) (licencia CC BY 4.0). Las nubes no son de un día concreto.

## Cómo actualizar

- **Enlaces (inscripción, Instagram, LinkedIn, correo, dossier):** `js/datos.js`, objeto `CLUB.enlaces`. Si `linkedin` o `correo` están vacíos, no se muestran; si `correo` está vacío, los botones de contacto llevan a Instagram.
- **Competiciones y fechas:** `COMPETICIONES` en `js/datos.js` (tabla de la portada) y los textos de `competiciones.html`. Poned `pendiente: false` cuando la fecha sea oficial.
- **Decisiones de los proyectos:** cuando decidáis motor, altura, tamaño o misión, cambiad las secciones «Por decidir» de `proyectos/euroc.html` y `proyectos/fys.html`.
- **Patrocinadores:** logo en `img/patrocinadores/` y entrada en `PATROCINADORES`.
- **Kits:** `KITS` en `js/kits.js`. Cada kit tiene su modelo 3D en `js/modelos.js`.
- **TORQUE:** la banda de la portada (`index.html#torque`) y su página `torque/index.html`. Cuando salga en Steam, cambiad «Próximamente» por el enlace a la tienda en los dos sitios.
- **Demo de TORQUE:** en el proyecto del juego, `python3 build.py` genera `dist/demo/index.html`; copiadlo encima de `torque/demo/index.html` y subid el cambio. La demo guarda su progreso aparte del juego completo. Si añadís o quitáis robots, arenas o pistas de la demo (`DEMO_SET` en `src/01_core.js`), cambiad también los textos de `torque/index.html`.
- **Versión en inglés:** cada vez que cambiéis un texto de una página en español, añadid su traducción en `herramientas/ingles/<página>.json` y ejecutad `python3 herramientas/ingles/generar.py` desde la raíz: rehace la carpeta `en/` y avisa de cada texto que falte por traducir. Los textos del menú, el pie y la tabla de fechas están en `js/comun.js` y `js/datos.js` (función `tr("español", "english")` y campo `en` de cada competición); los de los kits, en `js/kits-en.js`. El simulador de la arena y el juego TORQUE están solo en español.
- **Guía de fondo:** recorre las `<section>` de la portada por los márgenes; solo aparece en pantallas anchas.

## Pendiente de decidir por el club

1. Correo de contacto, página de LinkedIn y dossier PDF (`js/datos.js`).
2. Formas e importes de patrocinio y fórmula legal con la UMH (convenio, factura, donación).
3. Cohete: categoría (3.000 o 9.000 m), motor (sólido o híbrido) y si lleva experimento propio.
4. Satélite: misión y tamaño (1U, 2U…).
5. Fechas de 2027 de Cybertech, CombatBots y EuRoC. Fly Your Satellite! no tiene convocatoria anunciada para 2027 (la edición actual dura hasta junio de 2028).
6. Kits y merch: precios, fecha y cómo se compra. Las propuestas de diseño están en la carpeta `diseños-merch` del proyecto, fuera de la web.

Nunca subáis teléfonos personales, contraseñas (como la del WiFi de `meteo_esp32c3.ino`) ni datos de miembros sin permiso. Los talleres no aparecen en la web a propósito.

---

# Cómo subir la web a internet

Hay dos opciones gratuitas. Para un club de estudiantes, la recomendada es **GitHub Pages**, porque varias personas pueden editarla y queda un historial de cambios. Si solo queréis verla online hoy mismo, **Netlify** es la más rápida.

## Opción A · GitHub Pages (recomendada)

Resultado: `https://NOMBRE-DE-USUARIO.github.io/` o `https://NOMBRE-DE-USUARIO.github.io/NOMBRE-DEL-REPO/`

1. Cread una cuenta gratuita en [github.com](https://github.com). Mejor una cuenta u organización del club (por ejemplo `unimakers-epse`) que una personal, para que no dependa de una sola persona.
2. Pulsad **New repository** (botón verde «New»).
   - Nombre: `unimakers-epse.github.io` (cambiando `unimakers-epse` por el nombre exacto de la cuenta) para que la web quede en la dirección corta. Con otro nombre, por ejemplo `web`, también funciona, pero la dirección será `.../web/`.
   - Marcad **Public** (GitHub Pages gratis necesita repositorio público).
   - Pulsad **Create repository**.
3. En el repositorio vacío, pulsad **uploading an existing file** (o *Add file → Upload files*).
4. Arrastrad **el contenido** de la carpeta `web-club` (los `.html` y las carpetas `css`, `js`, `img`, `proyectos`, `simuladores`, `torque`, `en` y `herramientas`), no la carpeta entera: `index.html` tiene que quedar en la raíz.
5. Abajo, pulsad **Commit changes**.
6. Id a **Settings → Pages**. En *Build and deployment*, *Source*: **Deploy from a branch**; *Branch*: **main** y carpeta **/ (root)**. Pulsad **Save**.
7. Esperad uno o dos minutos y recargad esa página: arriba aparecerá *Your site is live at…* con la dirección.

**Para actualizar**: abrid el archivo en GitHub (por ejemplo `js/datos.js`), pulsad el lápiz ✏️, cambiad lo que sea y pulsad *Commit changes*. En un minuto está online. Para dar permiso a otros miembros: *Settings → Collaborators → Add people*.

## Opción B · Netlify (la más rápida)

1. Entrad en [app.netlify.com/drop](https://app.netlify.com/drop).
2. Arrastrad la carpeta **`web-club`** entera a la página.
3. En unos segundos os da una dirección tipo `https://nombre-raro-123.netlify.app`.
4. Cread una cuenta gratuita (o iniciad sesión) para que la web no se borre y para cambiarle el nombre en *Site configuration → Change site name* (por ejemplo `unimakers-epse.netlify.app`).

**Para actualizar**: en el panel del sitio, pestaña *Deploys*, volved a arrastrar la carpeta.

## Dominio propio (opcional)

Las opciones gratis y baratas están explicadas en el documento «Patrocinadores en LinkedIn y dominio para la web». Resumen: empezad con la dirección gratuita de GitHub o Netlify y, si queréis una propia, un `.es` cuesta unos 8 € al año.

1. Compradlo en un registrador (OVHcloud, Dondominio, Namecheap, Cloudflare…).
2. En GitHub: *Settings → Pages → Custom domain*, escribid el dominio y seguid las instrucciones de DNS (registros `A` y `CNAME`). En Netlify: *Domain management → Add a domain*.
3. Activad **Enforce HTTPS** cuando aparezca la opción.

## Alojamiento de la UMH

Otra opción es pedir a la escuela un espacio dentro de la web de la UMH o de la EPSE (por ejemplo una dirección tipo `epse.umh.es/...`). Da más visibilidad institucional, pero depende de sus plazos y normas. Se puede preguntar a dirección o al servicio de informática junto con la petición del aula-taller. Como la web es estática, sirve tal cual en cualquier servidor.

## Y después

- Cambiad el enlace de «la web» del **Linktree** y de la bio de **Instagram** a la nueva dirección.
- Si dejáis de usar Google Sites, poned allí un aviso con la dirección nueva.
