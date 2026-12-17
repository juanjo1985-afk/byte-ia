# -*- coding: utf-8 -*-
"""Guarda del paquete de despliegue de ensayo (pendiente 11, preparado).

El paquete se prepara pero NO se despliega: sin cuentas, sin push y sin
proveedor elegido. La prueba genera el paquete en temporal, comprueba las
configuraciones de cabeceras por proveedor, que no viaja material privado
y que un servidor local sirve las cabeceras reales y las páginas ES/CA.
"""
import json
import sys
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(RAIZ / "herramientas"))
import preparar_despliegue_ensayo as ensayo  # noqa: E402


def test_paquete_configs_y_sin_privado(tmp_path):
    """Configs por proveedor coherentes y ningún archivo privado."""
    carpeta = ensayo.preparar_carpeta(tmp_path / "paquete")
    headers = (carpeta / "_headers").read_text(encoding="utf-8")
    for clave, valor in ensayo.CABECERAS:
        assert "%s: %s" % (clave, valor) in headers
    vercel = json.loads((carpeta / "vercel.json").read_text(encoding="utf-8"))
    assert [(h["key"], h["value"]) for h in vercel["headers"][0]["headers"]] \
        == ensayo.CABECERAS
    htaccess = (carpeta / ".htaccess").read_text(encoding="utf-8")
    for clave, _ in ensayo.CABECERAS:
        assert clave in htaccess
    nombres = [str(p.relative_to(carpeta))
               for p in carpeta.rglob("*") if p.is_file()]
    assert "index.html" in nombres and "LEEME-DESPLIEGUE.md" in nombres
    assert not any("docente" in n or "claves" in n or "corregir" in n
                   for n in nombres)
    salida = ensayo.empaquetar(carpeta, tmp_path / "ensayo.zip")
    with zipfile.ZipFile(salida) as z:
        assert "_headers" in z.namelist()
        assert "MANIFIESTO-SHA256.txt" in z.namelist()


def test_servidor_local_cabeceras_y_es_ca(tmp_path):
    """En local llegan las cabeceras reales y las páginas ES/CA."""
    carpeta = ensayo.preparar_carpeta(tmp_path / "paquete")
    resultados = ensayo.probar_local(carpeta)
    for ruta, r in resultados.items():
        assert r["estado"] == 200, ruta
        for clave, valor in ensayo.CABECERAS:
            assert r["cabeceras"][clave] == valor, (ruta, clave)
    assert "Byte" in resultados["/index.html"]["cuerpo"]
    assert "traducciones-ca" in resultados["/index.html?idioma=ca"]["cuerpo"] \
        or "idioma" in resultados["/index.html?idioma=ca"]["cuerpo"]
    assert len(resultados["/traducciones-ca.js"]["cuerpo"]) > 100000
