# -*- coding: utf-8 -*-
"""Suite breve de las piezas nuevas (JSON misiones + activador). Sin Playwright."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

def main():
    """Definición «main» de prueba qa modulo nuevo: cumple su papel en la suite y se describe en el código que la usa."""
    import prueba_modulo_json_misiones as a
    import prueba_activador_teoria as b
    code = 0
    code |= a.main()
    code |= b.main()
    print('\n=== SUITE QA MÓDULO NUEVO ===')
    print('Código de salida:', code)
    return code

if __name__ == '__main__':
    raise SystemExit(main())
