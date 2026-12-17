# Registro de revisión legal y de licencias

Estado: APROBADA
Versión de los avisos: 2026-12-17
Bandera en el contenido: `LICENCIA_PUBLICADA = true` (`contenido/es/datos.json`)

## Aprobación registrada

El 17 de diciembre de 2026, **Juan Jose Gonzalez Gasalla**, responsable del
proyecto, aprobó y firmó como responsable las licencias y avisos de esta
versión y autorizó abrir la puerta legal. Es una aprobación del responsable,
asumiendo la decisión: **no consta revisión jurídica externa y no debe
citarse como revisión o firma de una persona jurista**.

Con esta aprobación:

- La web muestra el aviso de licencia en el pie.
- `herramientas/construir_dist.py` copia `LICENSE`, `NOTICE` y
  `AVISO_LEGAL.md` a `dist-publico/`.
- `python3 pruebas/prueba_publicacion.py --exigir-revision-legal` comprueba
  que la bandera, este registro y los avisos son coherentes.
- Abrir la puerta **no despliega ni publica nada en internet**: el
  despliegue sigue necesitando autorización expresa y destino elegidos.

## Atribución de la misión 19 aprobada por el responsable

El 17 de diciembre de 2026, **Juan Jose Gonzalez Gasalla** firmó también
como responsable la verificación de la atribución de la misión 19
(antigua 18; método 4D / AI Fluency), asumiendo la decisión. **No consta
verificación externa ni legal de esa atribución** y no debe citarse como
verificación de una persona jurista o externa. La atribución presente en
la web, `NOTICE` y `AVISO_LEGAL.md` se mantiene.

| Fecha | Persona (rol) | Versión revisada | Resultado | Observaciones |
|---|---|---|---|---|
| 2026-12-17 | Juan Jose Gonzalez Gasalla (responsable del proyecto) | 2026-12-17 | Aprobada por el responsable; puerta legal abierta | Sin revisión jurídica externa. Atribución de la misión 19 aprobada por el responsable el mismo día, sin verificación externa/legal. |

## Inventario de fuentes y licencias

| Elemento | Licencia declarada | Titular / fuente | Estado |
|---|---|---|---|
| Código (`fuente/`, `herramientas/`, `pruebas/`) | MIT | Juanjo GG | Aprobado por el responsable el 2026-12-17; sin revisión jurídica externa |
| Contenidos del módulo `ai-criterio` | CC BY-NC-SA 4.0 | Juanjo GG | Aprobado por el responsable el 2026-12-17; sin revisión jurídica externa |
| Misión 19 (4D; antigua 18) | CC BY-NC-SA 4.0 | Rick Dakan, Joseph Feller y Anthropic | Fuente consultada el 2026-12-14 (ver `REFERENCIA_AI_FLUENCY.md`); aprobada por el responsable el 2026-12-17; sin verificación externa/legal |
| Tipografías | Del sistema, como diseño | Decisión de Juanjo del 2026-12-17 (caso 13) | No se distribuye ningún archivo de tipografía de terceros; ver `tipografias/LICENCIAS.txt` |

La mezcla de licencias aprobada por el responsable es: código MIT y
contenidos educativos CC BY-NC-SA 4.0.
