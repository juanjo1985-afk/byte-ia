# -*- coding: utf-8 -*-
"""Caso 34: paquete BAJO por subpaquetes, cada uno con su guarda.

Distractores y pista de longitud (CON4-10), glosario alineado con la
primera aparición (CON4-11), residuos de dist y 404 de imágenes
(LIC4-03, SEG4-02), objetivos táctiles de 44 px (UX4-03), inventario
de claves de privacidad (PRIV4-03) e índice de casos (DOC4-07): si un
subpaquete se rompe al editar, su guarda salta.
"""
import json
import re
import unicodedata
from pathlib import Path

import construir_dist
import validar_contenido

RAIZ = Path(__file__).resolve().parents[3]


def _preguntas_bloque():
    """Todas las preguntas de los exámenes de bloque."""
    banco = json.loads((RAIZ / "contenido/es/examenes-bloque.json")
                       .read_text(encoding="utf-8"))
    return [pregunta for bloque in banco["EXAMENES_DE_BLOQUE"].values()
            for pregunta in bloque]


def test_pista_de_longitud_no_regala_la_correcta():
    """CON4-10: la correcta única más larga no supera el 30 % (azar: 25 %)."""
    preguntas = _preguntas_bloque()
    mas_larga = 0
    for pregunta in preguntas:
        correcta = [opcion for opcion in pregunta["opciones"]
                    if validar_contenido.huella_respuesta_correcta(
                        pregunta["mision"], pregunta["enunciado"], opcion)
                    == pregunta["huella"]]
        assert len(correcta) == 1
        longitudes = [len(opcion) for opcion in pregunta["opciones"]]
        if len(correcta[0]) == max(longitudes) \
                and longitudes.count(len(correcta[0])) == 1:
            mas_larga += 1
    assert mas_larga / len(preguntas) <= 0.30, (
        "la correcta es la única más larga en %d de %d preguntas: "
        "la longitud regala la respuesta" % (mas_larga, len(preguntas)))


def _normalizar(texto):
    """Minúsculas sin acentos, para buscar términos en las misiones."""
    return "".join(letra for letra in unicodedata.normalize(
        "NFD", texto.lower()) if unicodedata.category(letra) != "Mn")


def test_glosario_no_declara_mision_tardia():
    """CON4-11: ningún término se declara después de su primera aparición."""
    datos = json.loads((RAIZ / "contenido/es/datos.json")
                       .read_text(encoding="utf-8"))
    textos = {mision["numero"]: _normalizar(json.dumps(mision,
                                                       ensure_ascii=False))
              for mision in datos["listaMisiones"]}
    tardios = []
    for termino in datos["listaGlosario"]:
        alias = [_normalizar(a) for a in termino.get("alias", [])]
        alias.append(_normalizar(termino["termino"].split("(")[0].strip()))
        primera = next((numero for numero in sorted(textos)
                        if any(len(a) > 2 and re.search(
                            r"\b" + re.escape(a) + r"\b", textos[numero])
                            for a in alias)), None)
        if primera and primera < termino["mision"]:
            tardios.append((termino["termino"], termino["mision"], primera))
    assert not tardios, "términos declarados tarde: %r" % (tardios,)


def test_dist_sin_readme_internos_y_con_imagenes_del_docente():
    """LIC4-03: la lista exacta no publica README internos de modulos/."""
    exactos = construir_dist.archivos_exactos()
    assert not [ruta for ruta in exactos if ruta.endswith("README.md")], \
        "un README interno se colaría en dist-publico/"
    carpeta = RAIZ / "imagenes"
    if carpeta.is_dir():
        for archivo in carpeta.iterdir():
            if archivo.suffix.lower() in (".png", ".jpg", ".jpeg",
                                           ".webp", ".svg"):
                assert "imagenes/" + archivo.name in exactos


def test_escaneo_dist_usa_el_patron_de_telefono():
    """SEG4-02: un teléfono no documentado salta; los de ayuda, no."""
    assert construir_dist.escanear_contenido(
        "index.html", "llama al 612 345 678") == []
    assert construir_dist.escanear_contenido(
        "index.html", "ANAR 900 20 20 10") == []
    problemas = construir_dist.escanear_contenido(
        "index.html", "mi móvil es 699 111 222")
    assert any("teléfono" in problema for problema in problemas)


def test_objetivos_tactiles_minimo_44px():
    """UX4-03: ES/CA no bajan de 44 px ni en pantallas estrechas."""
    css = (RAIZ / "fuente/estilos.css").read_text(encoding="utf-8")
    assert "min-width: 36px" not in css
    bloque = re.search(r"\.boton-idioma \{([^}]*)\}", css).group(1)
    assert "min-width: 44px" in bloque and "min-height: 44px" in bloque


def test_inventario_claves_privacidad_completo():
    """PRIV4-03: toda clave guardada en el navegador consta en la guía."""
    guia = (RAIZ / "docs/guia/privacidad-centros.md").read_text(
        encoding="utf-8")
    claves = set()
    for archivo in (RAIZ / "fuente/js").glob("*.js"):
        for linea in archivo.read_text(encoding="utf-8").splitlines():
            if any(marca in linea for marca in
                   ("localStorage", "sessionStorage", "CLAVE_")):
                claves |= set(re.findall(
                    r"'((?:byte|chispa)-[a-z0-9-]+)'", linea))
    datos = json.loads((RAIZ / "contenido/es/datos.json")
                       .read_text(encoding="utf-8"))
    for campo in ("CLAVE_ALMACEN", "CLAVE_ALMACEN_V2", "CLAVE_ALMACEN_V1",
                  "CLAVE_TEMA"):
        claves.add(datos[campo])
    manifiesto = json.loads(
        (RAIZ / "contenido/materias/prueba/manifiesto.json")
        .read_text(encoding="utf-8"))
    claves.add(manifiesto["claveAlmacen"])
    # No son claves de almacenamiento: nombre del producto y sal de huella.
    claves -= {"byte-ia-academy", "byte-ia-examen-bloque-v1"}
    ausentes = sorted(clave for clave in claves if clave not in guia)
    assert not ausentes, "claves sin inventariar en la guía: %r" % ausentes
    assert "byte-modulo-<id>-perfiles" in guia
    assert "-corrupto-<fecha>" in guia


def test_indice_de_casos_sin_bajo_perdido():
    """DOC4-07: los 24 BAJO v4 y los 48 casos v3 constan con estado."""
    indice = (RAIZ / "docs/INDICE_CASOS.md").read_text(encoding="utf-8")
    bajos = (["CON4-%02d" % n for n in range(9, 18)]
             + ["SEG4-02", "SEG4-03", "TEC4-02", "TEC4-04", "TEC4-05",
                "QA4-02", "UX4-03", "UX4-04", "UX4-05", "PRIV4-03",
                "LIC4-02", "LIC4-03", "MM4-05", "DOC4-05", "DOC4-07"])
    assert len(bajos) == 24
    for identificador in bajos:
        assert identificador in indice, identificador
    for identificador in ("PRIV-V3-05", "C-12", "LIC-V3-06", "DOC-03"):
        assert identificador in indice, identificador
