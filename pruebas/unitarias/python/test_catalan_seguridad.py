# -*- coding: utf-8 -*-
"""Prueba del caso 1 del Bloque 4: catalán de seguridad (CON4-01/15).

El patrón «per a i» es una traducción literal errónea del imperativo
castellano «para y…»: en catalán debe decir «atura't i…» (o «s'atura i…»
en tercera persona). Esta prueba falla si el patrón reaparece en el
diccionario catalán, incluido el aviso de adulto de confianza.
"""
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
PATRON_ERRONEO = re.compile(r'\bper a i\b', re.IGNORECASE)


def _traducciones_ca():
    """Lee el diccionario catalán real del proyecto."""
    ruta = RAIZ / 'contenido' / 'ca' / 'traducciones.json'
    return json.loads(ruta.read_text(encoding='utf-8'))


def test_sin_per_a_i_en_el_catalan():
    """Ningún texto catalán contiene el patrón erróneo «per a i»."""
    ofensores = [clave for clave, valor in _traducciones_ca().items()
                 if PATRON_ERRONEO.search(valor)]
    assert ofensores == []


def test_aviso_adulto_de_confianza_correcto_en_catalan():
    """El aviso de la misión 4 dice «atura't i explica-l'hi…» en catalán."""
    clave = ('Si una IA te dice algo que te incomoda o te asusta, '
             'para y cuéntaselo a un adulto de confianza.')
    assert _traducciones_ca()[clave] == (
        "Si una IA et diu alguna cosa que t'incomoda o t'espanta, "
        "atura't i explica-l'hi a un adult de confiança.")
