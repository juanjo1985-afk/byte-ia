# -*- coding: utf-8 -*-
"""Prepara el paquete de despliegue de ensayo, SIN desplegar nada.

Uso:
    python3 herramientas/preparar_despliegue_ensayo.py --salida RUTA.zip
    python3 herramientas/preparar_despliegue_ensayo.py --salida RUTA.zip --probar-local

Genera ``dist-publico/`` con ``construir_dist.py``, lo copia a una carpeta
temporal y le añade las configuraciones de cabeceras de seguridad para
alojamientos estáticos (``_headers`` para Netlify/Cloudflare Pages,
``vercel.json`` para Vercel y ``.htaccess`` para Apache), el léeme de
despliegue con la lista de comprobación y un manifiesto SHA-256. El zip es
reproducible (orden y fechas fijos). No crea cuentas, no sube nada y no
elige proveedor ni dominio: eso lo decide Juanjo. GitHub Pages no admite
cabeceras propias; si se elige, la CSP de ``<meta>`` sigue protegiendo.
"""
import argparse
import hashlib
import http.server
import json
import shutil
import sys
import tempfile
import threading
import urllib.request
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import construir_dist  # noqa: E402

RAIZ = construir_dist.RAIZ

CABECERAS = [
    ("Content-Security-Policy",
     "default-src 'none'; script-src 'self' 'unsafe-inline'; "
     "style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; "
     "font-src 'self' data:; media-src 'self' data: blob:; object-src 'none'; "
     "frame-src 'none'; child-src 'none'; worker-src 'none'; base-uri 'self'; "
     "form-action 'none'; frame-ancestors 'none'"),
    ("X-Content-Type-Options", "nosniff"),
    ("X-Frame-Options", "DENY"),
    ("Referrer-Policy", "no-referrer"),
    ("Permissions-Policy", "camera=(), microphone=(self), geolocation=()"),
    ("Cross-Origin-Opener-Policy", "same-origin"),
    ("Cross-Origin-Resource-Policy", "same-origin"),
]

LEEME = """# Byte IA Academy — paquete de despliegue de ensayo

Preparado el 17 dic 2026. **No está desplegado**: este zip es solo el
paquete listo para subir cuando Juanjo elija proveedor y lo autorice.
Escenario decidido: familias en casa. Promesa: aprender IA jugando, sin
cuentas y sin que los datos salgan del dispositivo. Responsable de los
datos: cada familia en su dispositivo.

## Qué lleva

- La web pública exacta de `dist-publico/` (index, examen, materia de
  prueba, contenido JSON, licencias). Sin material privado del docente.
- `_headers`: cabeceras de seguridad para Netlify y Cloudflare Pages.
- `vercel.json`: las mismas cabeceras para Vercel.
- `.htaccess`: las mismas cabeceras para Apache con `mod_headers`.
- `MANIFIESTO-SHA256.txt`: huella de cada archivo del paquete.
- GitHub Pages no admite cabeceras propias: si se elige, protege solo la
  CSP que ya llevan las páginas en `<meta>` (sin `frame-ancestors`).

## Lista de comprobación antes de subir (decisión de Juanjo)

1. Proveedor: Netlify, Cloudflare Pages, Vercel, Apache propio u otro
   estático con cabeceras propias. Sin cuenta creada por nadie más.
2. Dominio: subdominio del proveedor para el ensayo o dominio propio.
3. Subir el contenido de este zip (no el zip dentro de otra carpeta):
   `index.html` debe quedar en la raíz del sitio.
4. Comprobar las cabeceras reales de la URL de ensayo: deben llegar
   Content-Security-Policy (con `frame-ancestors 'none'`),
   X-Content-Type-Options, X-Frame-Options, Referrer-Policy,
   Permissions-Policy, Cross-Origin-Opener-Policy y
   Cross-Origin-Resource-Policy, tal como van en `_headers`.
5. Abrir la web y jugar una misión y el examen; confirmar que no se
   pide ninguna cuenta. El catalán está desactivado hasta su revisión:
   ni `?idioma=ca` lo activa ni el diccionario viaja en el paquete.
6. Solo con HTTPS confirmado en el dominio definitivo, añadir HSTS
   (`Strict-Transport-Security`); nunca antes.
7. Si algo falla, retirar el despliegue de ensayo: los datos de cada
   familia viven en su dispositivo y no hay servidor que limpiar.
"""


def texto_headers():
    """Contenido de ``_headers`` (Netlify / Cloudflare Pages)."""
    lineas = ["/*"]
    lineas += ["  %s: %s" % par for par in CABECERAS]
    return "\n".join(lineas) + "\n"


def texto_vercel():
    """Contenido de ``vercel.json`` con las mismas cabeceras."""
    datos = {"headers": [{
        "source": "/(.*)",
        "headers": [{"key": k, "value": v} for k, v in CABECERAS],
    }]}
    return json.dumps(datos, indent=2, ensure_ascii=False) + "\n"


def texto_htaccess():
    """Contenido de ``.htaccess`` (Apache con mod_headers)."""
    lineas = ["<IfModule mod_headers.c>"]
    lineas += ['  Header always set %s "%s"' % par for par in CABECERAS]
    lineas.append("</IfModule>")
    return "\n".join(lineas) + "\n"


def preparar_carpeta(destino):
    """Genera dist-publico y copia el paquete completo a ``destino``."""
    construir_dist.construir()
    destino = Path(destino)
    if destino.exists():
        shutil.rmtree(destino)
    shutil.copytree(construir_dist.DESTINO, destino)
    (destino / "_headers").write_text(texto_headers(), encoding="utf-8")
    (destino / "vercel.json").write_text(texto_vercel(), encoding="utf-8")
    (destino / ".htaccess").write_text(texto_htaccess(), encoding="utf-8")
    (destino / "LEEME-DESPLIEGUE.md").write_text(LEEME, encoding="utf-8")
    lineas = []
    for archivo in sorted(p for p in destino.rglob("*") if p.is_file()):
        huella = hashlib.sha256(archivo.read_bytes()).hexdigest()
        lineas.append("%s  %s" % (huella, archivo.relative_to(destino)))
    (destino / "MANIFIESTO-SHA256.txt").write_text(
        "\n".join(lineas) + "\n", encoding="utf-8")
    return destino


def empaquetar(carpeta, salida):
    """Zip reproducible del paquete: orden fijo y fecha fija."""
    carpeta = Path(carpeta)
    salida = Path(salida)
    salida.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(salida, "w", zipfile.ZIP_DEFLATED) as z:
        for archivo in sorted(p for p in carpeta.rglob("*") if p.is_file()):
            info = zipfile.ZipInfo(str(archivo.relative_to(carpeta)),
                                   date_time=(2026, 12, 17, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, archivo.read_bytes())
    return salida


class ManejadorConCabeceras(http.server.SimpleHTTPRequestHandler):
    """Sirve la carpeta añadiendo las cabeceras de ``_headers``."""

    def end_headers(self):
        """Añade las cabeceras de seguridad antes de cerrar la respuesta."""
        for clave, valor in CABECERAS:
            self.send_header(clave, valor)
        super().end_headers()

    def log_message(self, *args):
        """Silencia el registro de peticiones del servidor local de prueba."""


def probar_local(carpeta):
    """Sirve el paquete en local y comprueba cabeceras y páginas."""
    carpeta = str(carpeta)

    def fabrica(*args, **kwargs):
        """Crea el manejador HTTP fijando la carpeta servida en la prueba."""
        return ManejadorConCabeceras(*args, directory=carpeta, **kwargs)

    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), fabrica)
    hilo = threading.Thread(target=servidor.serve_forever, daemon=True)
    hilo.start()
    base = "http://127.0.0.1:%d" % servidor.server_address[1]
    resultados = {}
    try:
        rutas = ["/index.html", "/index.html?idioma=ca", "/examen.html"]
        if construir_dist.ensamblar.CATALAN_ACTIVO:
            rutas.append("/traducciones-ca.js")
        for ruta in rutas:
            with urllib.request.urlopen(base + ruta, timeout=10) as r:
                cuerpo = r.read().decode("utf-8", "replace")
                resultados[ruta] = {
                    "estado": r.status,
                    "cabeceras": {k: r.headers.get(k) for k, _ in CABECERAS},
                    "cuerpo": cuerpo,
                }
    finally:
        servidor.shutdown()
        servidor.server_close()
    return resultados


def main(argv=None):
    """Punto de entrada: prepara el zip y, si se pide, lo prueba en local."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--salida", required=True, help="ruta del zip")
    parser.add_argument("--probar-local", action="store_true",
                        help="servir en local y comprobar cabeceras")
    args = parser.parse_args(argv)
    with tempfile.TemporaryDirectory() as tmp:
        carpeta = preparar_carpeta(Path(tmp) / "paquete")
        salida = empaquetar(carpeta, args.salida)
        archivos = sorted(p for p in carpeta.rglob("*") if p.is_file())
        print("Paquete de ensayo: %s (%d archivos, %d bytes)"
              % (salida, len(archivos), salida.stat().st_size))
        print("SHA-256: %s"
              % hashlib.sha256(salida.read_bytes()).hexdigest())
        if args.probar_local:
            for ruta, r in probar_local(carpeta).items():
                ok = all(r["cabeceras"][k] == v for k, v in CABECERAS)
                print("%s -> %s, cabeceras %s"
                      % (ruta, r["estado"], "OK" if ok else "FALTAN"))
    print("Nada desplegado: falta elegir proveedor/dominio y autorizarlo.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
