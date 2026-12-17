# -*- coding: utf-8 -*-
"""Prueba del cambio 2 del Bloque 5: herramientas externas (CON4-02/03).

Ninguna ficha cuenta como verificada sin fuente oficial y fecha. Las
sin verificar declaran su limitación de lectura; la etiqueta «Para tu
docente» solo aparece donde Juanjo la decidió. Las fichas agrupadas
antiguas no vuelven.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def _herramientas():
    """Lee las fichas reales de herramientas del contenido castellano."""
    ruta = RAIZ / 'contenido' / 'es' / 'datos.json'
    return json.loads(ruta.read_text(encoding='utf-8'))['listaHerramientasIA']


def test_verificada_exige_fuente_oficial_y_fecha():
    """Toda ficha verificada registra fuente oficial y fecha visible."""
    for herramienta in _herramientas():
        if herramienta.get('verificada'):
            assert herramienta.get('fuenteOficial'), herramienta['nombre']
            assert herramienta.get('fechaVerificacion'), herramienta['nombre']
            assert herramienta.get('fechaVerificacionVisible'), herramienta['nombre']


def test_sin_verificar_declara_su_limitacion():
    """Sin verificar: limitación explícita y etiqueta coherente con el aviso."""
    for herramienta in _herramientas():
        if not herramienta.get('verificada'):
            assert 'no se marca verificada' in herramienta.get(
                'comprobacion', ''), herramienta['nombre']
            aviso_docente = herramienta.get('edadAlumno', '').startswith(
                'Para tu docente:')
            assert bool(herramienta.get('etiquetaDocente')) == aviso_docente, \
                herramienta['nombre']


def test_decisiones_herramientas_juanjo_2026_12_17():
    """Etiquetas decididas por Juanjo el 17 dic 2026, ES y CA al mismo contenido."""
    por_nombre = {h['nombre']: h for h in _herramientas()}
    assert 'Le Chat' not in por_nombre
    for nombre in ('Meta AI', 'Grok', 'DeepSeek', 'Vibe (antes Le Chat)', 'Suno'):
        ficha = por_nombre[nombre]
        assert ficha['edadAlumno'].startswith('13 años o más con permiso'), nombre
        assert not ficha['etiquetaDocente'], nombre
        assert ficha['fechaVerificacion'] == '2026-12-17', nombre
        assert ficha['fuenteOficial'], nombre
    assert 'decisión de Juanjo' in por_nombre['DeepSeek']['comprobacion']
    assert 'no un permiso claro' in por_nombre['DeepSeek']['comprobacion']
    for nombre in ('Meta AI', 'Suno', 'ElevenLabs'):
        assert not por_nombre[nombre]['verificada'], nombre
    for nombre in ('Grok', 'DeepSeek', 'Vibe (antes Le Chat)', 'Adobe Firefly'):
        assert por_nombre[nombre]['verificada'], nombre
    firefly = por_nombre['Adobe Firefly']
    assert firefly['etiquetaDocente'] and 'solo uso básico' in firefly['edad']
    assert '18 años o más' in firefly['edad']
    eleven = por_nombre['ElevenLabs']
    assert eleven['etiquetaDocente'] and '18 años o más' in eleven['edad']
    assert 'Espacio Económico Europeo no se leyó' in eleven['comprobacion']
    ruta_ca = RAIZ / 'contenido' / 'ca' / 'traducciones.json'
    ca = json.loads(ruta_ca.read_text(encoding='utf-8'))
    for nombre in ('Meta AI', 'Grok', 'DeepSeek', 'Vibe (antes Le Chat)',
                   'Adobe Firefly', 'Suno', 'ElevenLabs'):
        ficha = por_nombre[nombre]
        for campo in ('nombre', 'sirve', 'edad', 'comprobacion', 'edadAlumno'):
            assert ca.get(ficha[campo]), (nombre, campo)
    assert ca['Vibe (antes Le Chat)'] == 'Vibe (abans Le Chat)'


def test_sin_fichas_agrupadas_obsoletas():
    """No quedan «Otras que verás por ahí» ni «Veo y Sora» como fichas."""
    nombres = [h['nombre'] for h in _herramientas()]
    assert 'Otras que verás por ahí' not in nombres
    assert 'Veo y Sora' not in nombres
    assert 'Sora (retirada)' in nombres
    assert 'Gemini Notebook' in nombres
