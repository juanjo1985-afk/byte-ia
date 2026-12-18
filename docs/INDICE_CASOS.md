# Índice de casos de auditoría y su estado

Registro único para que ningún hallazgo se pierda entre rondas
(DOC4-07). Fecha de este registro: 18 de diciembre de 2026. La web está
publicada en GitHub Pages (`LICENCIA_PUBLICADA=true` tras aprobación del
responsable, sin revisión jurídica externa); «Publicar la web» #34 y la
Matriz 336 #3 pasaron en GitHub ese día.

## Los 24 BAJO de la auditoría integral v4 (caso 34)

| ID | Estado | Nota |
|---|---|---|
| CON4-09 | Cerrado | Ya no hay doble «Quiero saber más» en ninguna misión (comprobado por guarda). |
| CON4-10 | Cerrado en este lote | Correcta única más larga: 23,9 % antes de este lote y 22,9 % después (azar con 4 opciones: 25 %); distractores de las preguntas con más pista alargados en ES/CA y un distractor absurdo sustituido. Guarda con umbral. Lo editorial fino queda para la revisión docente. |
| CON4-11 | Cerrado en este lote | Agente de IA, Licencia de un modelo y Evaluación alineados con su primera aparición. Guarda que lo recalcula. |
| CON4-12 | Registrado para docente | Matices ámbar de la rúbrica de privacidad: explicitar el porqué es decisión didáctica docente, no se inventa. |
| CON4-13 | Registrado para docente | Cifras de laboratorios sin ancla: declararlas subjetivas en la medida es decisión docente. |
| CON4-14 | Registrado humano | Enlaces de recursos: reverificación en vivo periódica, tarea humana antes de publicar. |
| CON4-15 | Cerrado | Calcos catalanes corregidos en el cambio 1 del Bloque 5; catalán aprobado por el responsable el 17 dic 2026 sin revisión catalanohablante externa. |
| CON4-16 | Cerrado en este lote | «Familias AI» → «Familias de IA» en ES/CA. |
| CON4-17 | Riesgo asumido | Alt/leyenda de imágenes solo en 7 misiones: el responsable asumió publicar sin prueba con lector de pantalla ni dispositivos físicos (ACC-10); no se declara conformidad WCAG. |
| SEG4-02 | Cerrado en este lote | `PATRON_TELEFONO` ya se usa en el escaneo de `dist-publico/`, con teléfonos de ayuda y de ejemplo documentados. |
| SEG4-03 | Cerrado salvo ensayo | SHA de CI fijados y verificados (cambio 6); paquete de ensayo preparado el 17 dic 2026 con cabeceras por proveedor y prueba local; cabeceras reales pendientes del despliegue que Juanjo autorice. |
| TEC4-02 | Cerrado en este lote | Líneas `innerHTML = innerHTML` sin efecto eliminadas. |
| TEC4-04 | Registrado | Docstrings de relleno y claves `trozo-*` en textos: renombrarlas es evolución con su propio lote, no parche. |
| TEC4-05 | Evolución, no parche | Módulos ES a medio plazo; no se toca en este lote. |
| QA4-02 | Cerrado | Cada cifra cita comando, alcance y fecha (caso 18); el denominador del 100 % va junto a la cifra. |
| UX4-03 | Cerrado en este lote | Botones ES/CA con mínimo 44 px también en móvil. Guarda en CSS. |
| UX4-04 | Cerrado en este lote | Botón del glosario fuera de la teoría plegada. |
| UX4-05 | Cerrado | Aviso explícito al escribir un nombre de diploma de más de dos palabras (ya existía; queda registrado). |
| PRIV4-03 | Cerrado en este lote | Inventario completo de claves en la guía de privacidad para centros, con guarda que lo contrasta con el código. |
| LIC4-02 | Cerrado | Fuente del sistema asumida como diseño por decisión de Juanjo (Quick Win 1); sin 404 de fuentes. |
| LIC4-03 | Cerrado en este lote | `dist-publico/` sin README internos de `modulos/`; imagen docente ausente ya no muestra un 404 roto y, si el docente la coloca en `imagenes/`, entra en la lista exacta. La materia de prueba se publica a propósito como demostración enlazada desde el mapa. |
| MM4-05 | Cerrado en este lote | `diploma.titulo` ya se usa como título del diploma de materia; el glosario de materia es obligatorio según el validador y así consta en la guía. |
| DOC4-05 | Registrado | Anglicismos en nombres de documentos (QA/CHECKLIST): renombrar con enlaces es lote propio de documentación. |
| DOC4-07 | Cerrado en este lote | Este índice: los 48 casos v3 y los 24 BAJO v4 constan con estado. |

## Los 48 casos de la auditoría v3 (decisión uno a uno, 17 dic 2026)

Aplicados en la v4 todos salvo PRIV-V3-05, aparcado por decisión de
Juanjo. Con opción propia registrada: C-02 (verificar y fechar
herramientas), SEG-V3-03 (actividades formativas en claro),
SEG-V3-04 (huella declarada ofuscación), MM-03 (materia nueva de
primera clase), UX3-05 (guardar posición) y UX-02r (cajón docente sin
PIN documentado). LIC-V3-06, C-03 y C-04 constan aprobados por el
responsable el 17 dic 2026 sin revisión externa (C-04, sin revisión clínica externa); ACC-10 consta asumido por el responsable sin prueba con lector de pantalla ni dispositivos físicos, sin declarar conformidad WCAG.
Ninguna revisión externa ni prueba física se da por hecha.

Orden de la ronda: LIC-V3-06, C-01, C-02, C-03, C-04, TEC-V3-01,
TEC-V3-02, SEG-V3-03, PRIV-V3-05, MM-01, MM-02, UX3-01, ACC-10,
SEG-V3-04, TEC-V3-07, QA-V3-11, C-05, C-06, C-07, C-08, C-09, C-10,
C-11, C-12, C-13, C-14, C-15, C-16, C-17, C-18, MM-03, TEC-V3-09,
TEC-V3-12, UX3-02, UX3-03, UX3-04, UX3-05, UX3-06, UX3-07, ACC-07r,
UX-02r, TEC-V3-08, SEG-V3-10, C-19, C-20, C-21, C-22, DOC-03.

Nota: C-12 (objetivos medibles, tiempos realistas y validación
docente 41/41 registrada) consta aplicado en la v4; tras partir la
misión 5, las misiones nuevas 5 y 6 fueron validadas por Juan Jose
Gonzalez Gasalla el 17 dic 2026 y la revisión editorial pasa a 42/42. UX3-03 sigue sin
definición en el paquete: no se cierra sin recuperar su enunciado.

## Evolución 30–33 (Comité Bloque 4): saltada por decisión de Juanjo

El 17 de diciembre de 2026 Juanjo decidió saltar, una a una, las
cuatro apuestas de evolución. **Saltada no es cerrada**: no se ha
aplicado ninguna y ninguna se da por resuelta; quedan registradas
para retomarlas solo si Juanjo lo pide.

| Caso | Estado | Nota |
|---|---|---|
| 30 · Más actividades solo con JSON | Saltado por Juanjo (17 dic 2026) | Las materias nuevas siguen con tarjetas y elecciones. |
| 31 · Documentación en catalán | Saltado por Juanjo (17 dic 2026) | La documentación para centros y docente sigue solo en castellano. |
| 32 · Interfaz gráfica de administración | Saltado por Juanjo (17 dic 2026) | Validar, ensamblar y empaquetar sigue siendo por terminal, con la guía de terminal y Python. |
| 33 · Materia completa no IA de producción | Saltado por Juanjo (17 dic 2026) | Sin materia nueva de producción ni docente de esa materia. |

## Auditoría de fases 0-7 (18 dic 2026): 27 casos decididos uno a uno

Juanjo decidió los 27 casos y autorizó aplicarlos por lotes con pruebas.
Se aplicaron y subieron el 18 dic 2026 («Publicar la web» #34 verde,
414 Python + 543 JS con cobertura al 100 % en su alcance). Segunda
revisión ese mismo día: 19 cerrados, 6 parciales, 2 no demostrados;
después se cerraron los huecos automatizables (suite TS completa
reejecutada y diccionario fuera de lo publicado). Estado real:

| Caso | Decisión | Estado |
|---|---|---|
| 1 · Catalán sin revisión humana | Desactivar CA hasta revisar | Cerrado: producto en castellano, contenido/pruebas CA conservados, diccionario fuera de `dist-publico/` mientras CA esté desactivado (guarda), reactivación en `docs/CATALAN_DESACTIVADO.md` |
| 2 · Desborde CA+móvil | Cerrado si la matriz reejecutada pasa | Cerrado: Matriz 336 #3 verde en GitHub (antes 315/336) y 336/336 en local |
| 3 · Consola/red | Estricto también con avisos, allowlist única | Parcial: aplicado Python+TS y suite TS completa verde en local; la parte TS aún no corre en CI (paquete manual en `docs/CI_PLAYWRIGHT_TS.md`) |
| 4 · Almacenamiento lleno | Prueba de cuota y aviso más visible | Aplicado |
| 5 · Idioma y recarga | Añade esa prueba | Aplicado en prueba de idioma |
| 6 · `?idioma=` | Que funcione siempre | Aplicado y probado (manda sobre lo guardado) |
| 7 · «Guardando» | Añade aviso | Aplicado en perfil y ajustes |
| 8 · Errores en catalán | Completa errores en catalán | Aplicado |
| 9 · Examen ya hecho hoy | Aclara ese estado | Aplicado |
| 10 · Contador chat | Añade 0/120 | Aplicado |
| 11 · Táctil/teclado virtual | Revisa | Probado en accesibilidad (44 px, ventana encogida) |
| 12 · Foco y Escape | Pruebas de teclado y Escape | Aplicado: 7 diálogos y chat |
| 13 · Lector de pantalla | Guion humano NVDA/VoiceOver | Guion en `docs/GUION_LECTOR_PANTALLA.md`; ejecución humana pendiente, sin declarar WCAG |
| 14 · Movimiento reducido | Verifica | Probado |
| 15 · Contraste | Revisa claro y oscuro | Probado >= 4.5 |
| 16 · Sin conexión | Prueba completa | Parcial: prueba completa verde en local en los 6 viewports; aún no corre en CI (paquete manual) |
| 17 · Huecos de capturas | Cierra huecos | Cerrado en local: suite TS completa 6 viewports reejecutada el 18 dic (49 pasadas, 5 omitidas de regresión visual fuera de portátil) y auditoría de capturas 100 % (2.340 combinaciones esperadas, 2.412 capturas, 0 desbordes); en CI, pendiente del paquete manual |
| 18 · Regresión visual | Subconjunto estable | Parcial: verde en local con referencias; las 3 PNG aún no están en GitHub (subida manual) y la suite TS no corre en CI |
| 19 · Oscuro en capturas | Todas | Cerrado en local: oscuro obligatorio y demostrado en la auditoría de capturas del 18 dic en los 6 viewports; en CI, pendiente del paquete manual |
| 20 · Panel de cobertura CI | Panel | Parcial: panel generado por `screenshots:audit`; publicarlo en CI va en el paquete manual de workflow, sin subir aún |
| 21 · `traducciones-ca.js` | Verifica y elimina si sobra | Verificado: está en uso y se conserva en el repo; con CA desactivado no se publica (fuera de `dist-publico/`, con guarda) |
| 22 · `PRUEBAS_EJECUTADAS.txt` | Eliminar | Eliminado |
| 23 · Historial de cambios | Condensar y archivar | `CAMBIOS.md` + detalle en `docs/historico/` |
| 24 · Informes antiguos | Mover a histórico | En `docs/historico/` |
| 25 · Tres léeme | Unificar en una sola fuente | `LEEME.md` fuente única; `docs/leeme.md` copia generada con guarda |
| 26 · `modulos/` | Documentar como producto | Documentado en `modulos/README.md` |
| 27 · CSP | No relajar | Registrado en README; prueba CSP vigila |

Pendientes reales tras cerrar los huecos automatizables: subir a mano las
3 PNG de regresión visual y el workflow del paquete manual
(`docs/CI_PLAYWRIGHT_TS.md`) para que la suite TS y el panel corran en
CI, y la ejecución humana del guion NVDA/VoiceOver (caso 13). Nada de
eso se da por hecho.
