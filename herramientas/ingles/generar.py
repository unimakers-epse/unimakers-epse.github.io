#!/usr/bin/env python3
"""Genera la versión en inglés de la web (carpeta en/) a partir de las páginas en español.

Uso, desde la raíz de la web:   python3 herramientas/ingles/generar.py

Cada página tiene su diccionario en herramientas/ingles/<página>.json: texto en español → texto en
inglés, tal y como aparece entre etiquetas o en los atributos alt, aria-label, title, content...
Si cambias un texto en una página en español, añade la traducción al .json y vuelve a ejecutar
el script: avisa de cada texto que no encuentra en el diccionario (y lo deja en español).

El script también:
- cambia lang="es" por lang="en" y ajusta data-raiz, porque las páginas en inglés están una
  carpeta más abajo;
- reescribe las rutas: los enlaces a páginas traducidas apuntan a su versión en inglés y el resto
  (css, js, img, simuladores, demo de TORQUE) a los archivos de siempre;
- añade a las dos versiones los <link rel="alternate" hreflang> para los buscadores.
"""
import html
import json
import posixpath
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
DICC = Path(__file__).resolve().parent
WEB = "https://unimakers-epse.github.io/"
PAGINAS = ["index.html", "competiciones.html", "fisica.html", "patrocina.html", "tienda.html",
           "proyectos/euroc.html", "proyectos/fys.html", "proyectos/robots.html",
           "proyectos/globo.html", "torque/index.html"]
ATTRS_TEXTO = {"alt", "aria-label", "title", "placeholder", "data-titulo", "data-pista", "data-nota"}
ATTRS_RUTA = {"href", "src", "poster"}
LETRAS = re.compile("[A-Za-zÁÉÍÓÚáéíóúñÑ]")
TROZOS = re.compile(r"(<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)", re.S | re.I)
ATRIBUTO = re.compile(r'(\s)([\w:-]+)="([^"]*)"')


def url_publica(pg):
    return WEB + ("" if pg == "index.html" else pg.replace("/index.html", "/"))


def alternativas(pg):
    return (f'<link rel="alternate" hreflang="es" href="{url_publica(pg)}">\n'
            f'  <link rel="alternate" hreflang="en" href="{url_publica("en/" + pg)}">\n'
            f'  <link rel="alternate" hreflang="x-default" href="{url_publica(pg)}">')


def poner_alternativas(texto, pg):
    texto = re.sub(r'\s*<link rel="alternate" hreflang[^>]*>', "", texto)
    return re.sub(r'(<link rel="icon"[^>]*>)', lambda m: m.group(1) + "\n  " + alternativas(pg), texto, count=1)


def ruta(u, pg):
    """Ruta relativa de un enlace de la página pg, vista desde en/pg."""
    if not u or u.startswith(("#", "/", "data:", "mailto:", "tel:", "javascript:")) or re.match(r"^[a-z]+://", u):
        return u
    corte = re.search(r"[?#]", u)
    camino, resto = (u[:corte.start()], u[corte.start():]) if corte else (u, "")
    if not camino:
        return u
    destino = posixpath.normpath(posixpath.join(posixpath.dirname(pg), camino))
    desde = posixpath.dirname("en/" + pg) or "."
    if destino in PAGINAS:
        destino = "en/" + destino
    nueva = posixpath.relpath(destino, desde)
    if camino.endswith("/") and not nueva.endswith("/"):
        nueva += "/"
    return nueva + resto


def traducir(pg):
    dicc = json.loads((DICC / (pg.replace("/", "__").replace(".html", "") + ".json")).read_text("utf8"))
    faltan = []

    def texto(t):
        piezas = re.split(r"(&[#\w]+;)", t)
        for i, p in enumerate(piezas):
            if i % 2:
                continue
            limpio = p.strip()
            if not limpio or not LETRAS.search(limpio):
                continue
            if limpio in dicc:
                ini = p[:len(p) - len(p.lstrip())]
                fin = p[len(p.rstrip()):]
                piezas[i] = ini + html.escape(dicc[limpio], quote=False) + fin
            else:
                faltan.append(limpio)
        return "".join(piezas)

    def etiqueta(t):
        def atributo(m):
            esp, k, v = m.groups()
            if k in ATTRS_RUTA or (k == "content" and v.endswith((".jpg", ".png", ".webp"))):
                v = ruta(html.unescape(v), pg).replace("&", "&amp;")
            elif (k in ATTRS_TEXTO or k == "content") and LETRAS.search(v) and "width=" not in v and not v.startswith("#"):
                limpio = html.unescape(v)
                if limpio in dicc:
                    v = html.escape(dicc[limpio], quote=True)
                else:
                    faltan.append(limpio)
            elif k == "data-raiz":
                v = posixpath.relpath(".", posixpath.dirname("en/" + pg)) + "/"
            return f'{esp}{k}="{v}"'
        t = ATRIBUTO.sub(atributo, t)
        return t.replace('<html lang="es">', '<html lang="en">')

    origen = (RAIZ / pg).read_text("utf8")
    origen = poner_alternativas(origen, pg)
    (RAIZ / pg).write_text(origen, "utf8")  # la versión en español también lleva los hreflang

    salida = []
    for i, trozo in enumerate(TROZOS.split(origen)):
        if i % 2 == 0:
            salida.append(texto(trozo))
        elif trozo.startswith(("<script", "<style", "<!--", "<SCRIPT")):
            # scripts y estilos en línea: solo se ajustan las rutas de la etiqueta de apertura
            m = re.match(r"<[^>]+>", trozo)
            nueva = etiqueta(m.group(0)) + trozo[m.end():]
            # si existe js/<nombre>-en.js, la página en inglés lo carga justo después de js/<nombre>.js
            js = re.search(r'src="((?:\.\./)*js/)([\w-]+)\.js"', nueva)
            if js and (RAIZ / "js" / (js.group(2) + "-en.js")).exists():
                nueva += f'\n<script src="{js.group(1)}{js.group(2)}-en.js"></script>'
            salida.append(nueva)
        else:
            salida.append(etiqueta(trozo))
    destino = RAIZ / "en" / pg
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text("".join(salida), "utf8")
    return sorted(set(faltan))


def main():
    total = 0
    for pg in PAGINAS:
        faltan = traducir(pg)
        total += len(faltan)
        for f in faltan:
            print(f"  sin traducir en {pg}: {f}")
    print(f"Hecho: {len(PAGINAS)} páginas en en/." + (f" Faltan {total} textos." if total else ""))
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
