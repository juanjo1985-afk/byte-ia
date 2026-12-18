# -*- coding: utf-8 -*-
"""Limpieza del repositorio (auditoría fases 0-7, casos 21-27)."""
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def test_traducciones_ca_en_uso_no_sobra():
    """traducciones-ca.js lo generan y cargan plantillas y dist (caso 21)."""
    assert (RAIZ / 'traducciones-ca.js').is_file()
    plantilla = (RAIZ / 'fuente/plantilla.html').read_text(encoding='utf-8')
    assert "guion.src = 'traducciones-ca.js'" in plantilla


def test_residuales_fuera_e_historico_dentro():
    """Sin PRUEBAS_EJECUTADAS; cambios e informes en histórico (22-24)."""
    assert not (RAIZ / 'PRUEBAS_EJECUTADAS.txt').exists()
    assert (RAIZ / 'CAMBIOS.md').is_file()
    for nombre in ('CAMBIOS_Y_PENDIENTES.md', 'CAMBIOS_ESTA_REVISION.md',
                   'INFORME_REFACTOR_BLOQUE1.md', 'INFORME_MIGRACION_41_MISIONES.md'):
        assert (RAIZ / 'docs/historico' / nombre).is_file(), nombre
    assert not list((RAIZ / 'docs').glob('INFORME_*.md'))


def test_leeme_unificado_fuente_unica():
    """docs/leeme.md es copia generada de LEEME.md, sin deriva (caso 25)."""
    leeme = (RAIZ / 'LEEME.md').read_text(encoding='utf-8')
    esperado = ('<!-- Generado desde LEEME.md (raíz), fuente única; no editar '
                'a mano: regenerar con la guarda de test_leeme_unificado.py. -->\n\n'
                + leeme.replace('](docs/', '](').replace('`docs/', '`'))
    assert (RAIZ / 'docs/leeme.md').read_text(encoding='utf-8') == esperado
    assert 'desactivado hasta su revisión' in leeme


def test_modulos_producto_y_csp_cerrada():
    """modulos/ documentado como producto y CSP sin relajar (26-27)."""
    assert 'es producto' in (RAIZ / 'modulos/README.md').read_text(encoding='utf-8')
    assert 'No relajar la CSP' in (RAIZ / 'README.md').read_text(encoding='utf-8')
    plantilla = (RAIZ / 'fuente/plantilla.html').read_text(encoding='utf-8')
    assert "default-src 'none'" in plantilla
