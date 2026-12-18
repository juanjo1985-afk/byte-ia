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
    # Con el catalán desactivado el diccionario no viaja en el paquete.
    assert "/traducciones-ca.js" not in resultados


def _dist_sintetico(tmp_path, monkeypatch):
    """Sustituye construir_dist por un dist mínimo en temporal.

    Aquí se prueba preparar_carpeta/main, no el constructor real (eso ya
    lo cubren las pruebas de arriba con el paquete verdadero).
    """
    destino = tmp_path / "dist-publico"
    destino.mkdir()
    for nombre in ("index.html", "examen.html", "traducciones-ca.js"):
        (destino / nombre).write_text("Byte " + nombre, encoding="utf-8")
    monkeypatch.setattr(ensayo.construir_dist, "DESTINO", destino)
    monkeypatch.setattr(ensayo.construir_dist, "construir", lambda: None)
    return destino


def test_preparar_carpeta_borra_destino_anterior(tmp_path, monkeypatch):
    """Si el destino ya existe, se borra antes de copiar el paquete."""
    _dist_sintetico(tmp_path, monkeypatch)
    carpeta = tmp_path / "paquete"
    carpeta.mkdir()
    (carpeta / "viejo.txt").write_text("viejo", encoding="utf-8")
    ensayo.preparar_carpeta(carpeta)
    assert not (carpeta / "viejo.txt").exists()
    assert (carpeta / "index.html").is_file()
    assert (carpeta / "_headers").is_file()


def test_main_sin_probar_local(tmp_path, monkeypatch, capsys):
    """main genera el zip, informa y no despliega nada."""
    _dist_sintetico(tmp_path, monkeypatch)
    salida = tmp_path / "ensayo.zip"
    assert ensayo.main(["--salida", str(salida)]) == 0
    texto = capsys.readouterr().out
    assert "Paquete de ensayo:" in texto
    assert "SHA-256:" in texto
    assert "Nada desplegado" in texto
    with zipfile.ZipFile(salida) as z:
        assert "index.html" in z.namelist()


def test_main_con_probar_local(tmp_path, monkeypatch, capsys):
    """main --probar-local sirve el paquete y confirma las cabeceras."""
    _dist_sintetico(tmp_path, monkeypatch)
    salida = tmp_path / "ensayo.zip"
    assert ensayo.main(["--salida", str(salida), "--probar-local"]) == 0
    texto = capsys.readouterr().out
    assert "/index.html -> 200, cabeceras OK" in texto
    assert "/traducciones-ca.js" not in texto
    assert "cabeceras FALTAN" not in texto


def test_como_programa(tmp_path, monkeypatch, capsys):
    """Ejecutado como programa, sale con 0 y genera el zip pedido."""
    import pytest

    from ayudas import ejecutar_como_principal

    _dist_sintetico(tmp_path, monkeypatch)
    salida = tmp_path / "ensayo.zip"
    with pytest.raises(SystemExit) as salida_codigo:
        ejecutar_como_principal(
            "preparar_despliegue_ensayo", tmp_path,
            ["preparar_despliegue_ensayo.py", "--salida", str(salida)],
            monkeypatch)
    assert salida_codigo.value.code == 0
    assert salida.is_file()
    assert "Nada desplegado" in capsys.readouterr().out


def test_probar_local_con_catalan_activo_incluye_diccionario(tmp_path, monkeypatch):
    """Al reactivar CA, la prueba local vuelve a pedir el diccionario."""
    _dist_sintetico(tmp_path, monkeypatch)
    monkeypatch.setattr(ensayo.construir_dist.ensamblar, "CATALAN_ACTIVO", True)
    carpeta = ensayo.preparar_carpeta(tmp_path / "paquete")
    resultados = ensayo.probar_local(carpeta)
    assert resultados["/traducciones-ca.js"]["estado"] == 200
