# Catalán desactivado hasta su revisión (18 dic 2026)

Decisión de Juanjo en la auditoría de fases 0-7, caso 1: **desactivar CA
hasta revisar**. Sustituye, para el producto publicado, la firma como
responsable del 17 dic 2026; esa firma sigue registrada y no se borra.

## Qué significa

- La web publicada se ve solo en castellano: el botón CA no aparece y ni
  `?idioma=ca` ni un idioma guardado activan el catalán.
- **No se borra nada**: el contenido catalán (`contenido/ca/`), el
  diccionario (`traducciones-ca.js`) y las pruebas CA se conservan en el
  repo. El diccionario, eso sí, **no se publica** mientras el catalán esté
  desactivado: `construir_dist.py` lo deja fuera de `dist-publico/` (con
  guarda) y las copias de QA lo inyectan solo en su carpeta temporal.
- Las suites en navegador (matriz 336 incluida) reactivan el catalán solo
  en la copia temporal que sirven (`pruebas/comun_navegador.py`), para que
  el contenido siga probado mientras está desactivado.
- `?idioma=` sigue mandando siempre sobre lo guardado (caso 6): con CA
  desactivado, `?idioma=es` deja castellano y `?idioma=ca` no activa nada.

## Cómo reactivar

1. Revisión humana del catalán y decisión de Juanjo de reactivarlo.
2. Poner `CATALAN_ACTIVO = True` en `herramientas/ensamblar.py` (único
   interruptor; las plantillas y los bloques JS llevan el marcador
   `/*__CATALAN_ACTIVO__*/true` que el ensamblador sustituye).
3. Reensamblar: `python3 herramientas/ensamblar.py --publico` y regenerar
   `dist-publico/` con `python3 herramientas/construir_dist.py`: al estar
   el interruptor en `True`, el diccionario vuelve solo a lo publicado.
4. Ejecutar la prueba de idioma, las misiones CA y la matriz 336, y
   actualizar este documento y el índice de casos.
