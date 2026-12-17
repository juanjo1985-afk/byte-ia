# -*- coding: utf-8 -*-
"""MM4-01/02: una materia injugable no puede salir «VÁLIDA».

Las mutaciones que la auditoría v4 vio pasar indebidamente sobre una
materia nueva real deben fallar ahora con mensaje claro, y el «OK» de
una materia solo se imprime si esa materia no tiene ningún fallo.
"""
import copy

import pytest

import validar_contenido
from test_v4 import _materia_valida


def _revisar(manifiesto, datos, identificador='x'):
    """Valida una materia sintética y devuelve el informe."""
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_materias(
        {'materias/%s/manifiesto.json' % identificador: manifiesto,
         'materias/%s/datos.json' % identificador: datos}, informe)
    return informe


@pytest.mark.parametrize('mutacion,fragmento', [
    # Las 9 mutaciones de la auditoría v4 (MM4-01).
    (lambda m, d: d['examen'].update(umbralAprobado=2), 'umbralAprobado'),
    (lambda m, d: d['examen'].update(umbralAprobado='mitad'), 'umbralAprobado'),
    (lambda m, d: (d.update(etapas=[]), d['misiones'][0].update(etapa=99)),
     'datos.etapas'),
    (lambda m, d: d.pop('glosario'), 'datos.glosario'),
    (lambda m, d: d.pop('diploma'), 'datos.diploma.titulo'),
    (lambda m, d: m.update(estrellasPorMision=99), 'estrellasPorMision debe ser 3'),
    (lambda m, d: m.update(idiomas=['fr']), 'idiomas debe ser ["es", "ca"]'),
    (lambda m, d: d['misiones'][0]['teoria'].append(
        {'tipo': 'video', 'texto': {'es': 'V', 'ca': 'V'}}), 'bloque de teoría'),
    (lambda m, d: d['examen'].update(
        preguntas=d['examen']['preguntas'][:1]), 'al menos 2'),
    # Imposibles del mismo caso: etapa vacía, huérfana y umbral cero.
    (lambda m, d: d['etapas'].append(
        {'numero': 2, 'nombre': {'es': 'E', 'ca': 'E'},
         'resumen': {'es': 'R', 'ca': 'R'}, 'misiones': []}), 'etapa está vacía'),
    (lambda m, d: d['etapas'][0].update(misiones=[1]), 'no está en ninguna etapa'),
    (lambda m, d: d['examen'].update(umbralAprobado=0), 'umbralAprobado'),
    # Resto de defectos semánticos de una materia nueva: cada uno debe
    # fallar con su mensaje, nunca pasar en silencio.
    (lambda m, d: m.update(version=0), 'manifiesto.version'),
    (lambda m, d: m.update(archivoDatos='otro.json'),
     'manifiesto.archivoDatos declara'),
    (lambda m, d: d['etapas'][0].update(numero=2),
     'las etapas deben numerarse'),
    (lambda m, d: d['etapas'].append('no-es-un-objeto'),
     'cada etapa debe ser un objeto'),
    (lambda m, d: d['etapas'][0].update(nombre={}),
     'nombre debe ser {es, ca} completo'),
    (lambda m, d: d['etapas'][0].update(misiones=[1, 1, 2]),
     'ya está en la etapa'),
    (lambda m, d: d['misiones'][0].update(actividad='tarjetas'),
     'actividad debe ser un objeto'),
    (lambda m, d: d['misiones'][0]['actividad'].update(opciones='a'),
     'tarjetas necesita 2+ opciones'),
    (lambda m, d: d['misiones'][1]['actividad']['rondas'][0].update(
        opciones='sí'), 'exactamente una correcta'),
    (lambda m, d: d['misiones'][1]['actividad']['rondas'][0]['opciones'][0]
     .update(correcta='sí'), 'opcion.correcta debe ser true o false'),
    (lambda m, d: d['misiones'][1]['actividad']['rondas'][0]['opciones'][1]
     .update(texto=d['misiones'][1]['actividad']['rondas'][0]
             ['opciones'][0]['texto']),
     'opciones repetidas en una ronda'),
    (lambda m, d: d.pop('examen'), 'falta datos.examen'),
    (lambda m, d: d['examen']['preguntas'][0].update(opciones='sí'),
     'cada pregunta de examen necesita'),
    (lambda m, d: d['examen']['preguntas'][0]['opciones'][0].update(
        correcta='sí'), 'opcion.correcta del examen debe ser'),
    (lambda m, d: d['examen']['preguntas'][0]['opciones'][1].update(
        texto=d['examen']['preguntas'][0]['opciones'][0]['texto']),
     'opciones repetidas en una pregunta de examen'),
    (lambda m, d: d['glosario'].append(dict(d['glosario'][0])),
     'términos repetidos en el glosario'),
])
def test_materia_injugable_falla_con_mensaje_claro(mutacion, fragmento, capsys):
    """Cada mutación injugable es fallo duro y sin «OK» de la materia."""
    manifiesto, datos = _materia_valida()
    manifiesto, datos = copy.deepcopy(manifiesto), copy.deepcopy(datos)
    mutacion(manifiesto, datos)
    informe = _revisar(manifiesto, datos)
    assert any(fragmento in fallo for fallo in informe.fallos), informe.fallos
    assert 'materia semánticamente válida' not in capsys.readouterr().out


def test_clave_almacen_duplicada_entre_materias_falla(capsys):
    """Dos materias con la misma clave se pisarían el progreso: fallo."""
    manifiesto_x, datos_x = _materia_valida()
    manifiesto_y, datos_y = copy.deepcopy(manifiesto_x), copy.deepcopy(datos_x)
    manifiesto_y['id'] = 'y'
    informe = validar_contenido.Informe()
    validar_contenido.comprobar_materias(
        {'materias/x/manifiesto.json': manifiesto_x,
         'materias/x/datos.json': datos_x,
         'materias/y/manifiesto.json': manifiesto_y,
         'materias/y/datos.json': datos_y}, informe)
    assert sum('ya la usa la materia' in fallo for fallo in informe.fallos) == 2
    assert 'materia semánticamente válida' not in capsys.readouterr().out


def test_materia_valida_sigue_pasando_con_ok(capsys):
    """La materia completa sigue válida y conserva su «OK»."""
    manifiesto, datos = _materia_valida()
    informe = _revisar(manifiesto, datos)
    assert informe.fallos == []
    assert 'materia semánticamente válida' in capsys.readouterr().out
