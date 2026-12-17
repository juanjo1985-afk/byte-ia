# Evidencia QA fechada — Bloque 5, Quick Wins, estructurales y cierre v5 (17 dic 2026)

Regla de este documento (caso 18): **ninguna cifra sin origen**. Cada
resultado lleva comando o suite, alcance, fecha y commit al que pertenece.
Una cifra de una ronda anterior se marca «evidencia previa» con su fecha;
no se presenta como resultado del código actual. Nada publicado ni
desplegado; `LICENCIA_PUBLICADA=false` en `contenido/es/datos.json`.

Entorno de la reejecución de cierre de este Quick Win (17 dic 2026):
Linux local, Python 3.12.3, Node v24.22.1, pytest 8.3.4 (fijado en
`requisitos-dev.txt`, entorno virtual local de pruebas). Las suites de
navegador citadas por cambio se ejecutaron el mismo día en local con
Playwright/Chromium según consta en cada commit; aquí se archiva su
resultado, no se reejecutan todas en este lote documental.

## Ronda archivada: cambios 1-8 del Bloque 5 y Quick Win 1

| Cambio | Commit | QA ejecutada (17 dic 2026) |
|---|---|---|
| 1 · Catalán de seguridad (CON4-01/15) | `ec43ffa` | Patrón «per a i» = 0 en fuente y generado; idioma 21/21; seguridad chat 113/113; contenido VÁLIDO 0 fallos/4 avisos; prueba nueva 2/2 |
| 2 · Herramientas externas (CON4-02/03) | `572c77b` | Prueba nueva 3/3; idioma 21/21; seguridad chat 113/113; contenido VÁLIDO 0/4; paridad ES/CA en 23 fichas |
| 3 · Accesibilidad 2.5.3 (ACC4-01) | `e5d6a4b` | axe `label-content-name-mismatch` ES/CA: 16 nodos → 0; accesibilidad 33/33; idioma 21/21; chat 113/113; contenido VÁLIDO 0/4 |
| 4 · Pregunta misión 14 (caso 12) | `c0bce1d` | Cobertura examen 1-14; contenido VÁLIDO 0/3; contenido JSON 37/37; cobertura examen 2/2; Vitest examen 45/45; idioma 21/21 |
| 5 · innerHTML escapado (SEG4-01) | `3378309` | Carga maliciosa neutralizada; Vitest afectado 44/44; guarda innerHTML 2/2 sobre 75 asignaciones; idioma 21/21; chat 113/113; contenido VÁLIDO 0/3 |
| 6 · CI por SHA y cabeceras (caso 24) | `b46a639` | 11 referencias `uses:` por SHA verificado en fuente oficial; YAML válido; CSP cabecera = meta + `frame-ancestors`; contenido VÁLIDO 0/3; prueba CSP 4 pasa/0 falla (parte de navegador omitida en ese entorno) |
| 7 · Validador de materias (MM4-01/02) | `aef7156` | Mutaciones + materia válida 54/54; validador VÁLIDO 0/3; suite Python 335/336 (fallo previo del cambio 4, corregido en el cambio 8) |
| 8 · Vuelta atrás sin `.git` (DOC4-01) | `502cfe6` | Vuelta atrás probada en copia limpia sin `.git`; validador VÁLIDO en ambas versiones; suite Python 337/337; zip reproducible byte a byte |
| QW1 · Tipografías del sistema (caso 13) | `c60911e` | 0 `@font-face` y 0 `.woff` en lo servido; prueba nueva 3/3; idioma 21/21; chat 113/113; contenido VÁLIDO 0/3; suite Python 340/340 |

Hashes completos de los cambios 1-7 en `docs/VOLVER_ATRAS.md`.

## Reejecución de cierre de este Quick Win (17 dic 2026, sobre `c60911e`)

| Comando | Alcance | Resultado |
|---|---|---|
| `python3 herramientas/validar_contenido.py` | Todo `contenido/` (esquemas, materias, examen 23 preguntas cobertura 1-14) | VÁLIDO, 0 fallos, 3 avisos |
| `python -m pytest pruebas/unitarias/python -q` | Suite unitaria Python completa (antes de añadir la guarda de este documento) | 340 superadas |
| `npm test` en `pruebas/unitarias/js/` | Suite Vitest completa sobre `fuente/js/` | **510/511**: 1 fallo previo, no de este lote — `tests/diploma-avatares-chispa.test.js` busca por `aria-label` una skin cuyo `aria-label` redundante se quitó en el cambio 3 (ACC4-01); reejecutado aislado: 17/18 con el mismo fallo. Queda registrado para corregirlo en su lote; no se maquilla la cifra |

La guarda `pruebas/unitarias/python/test_evidencia_qa.py` fija que este
documento existe, cita los nueve commits de la ronda, fija la matriz
336 reejecutada en el cierre v5 y que la portada documental enlaza aquí;
con ella, la suite Python completa de cierre da **343 superadas**
(mismo comando, 17 dic 2026).

## Cierre v5 (17 dic 2026, sobre `ced93c4` más los arreglos de este cierre)

Evolución 30–33 **saltada por decisión de Juanjo el 17 dic 2026, no
cerrada** (registro en `docs/INDICE_CASOS.md`). Nada publicado ni
desplegado; `LICENCIA_PUBLICADA=false`.

La matriz se intentó primero con las 8 series en paralelo y el
navegador cayó por recursos en este entorno (dos intentos); se
reejecutó en **8 series secuenciales** (perfil × idioma), que es la
misma comprobación combinación a combinación. En el camino salieron
dos fallos reales, corregidos con guarda: la ficha de la misión 5
conservaba la imagen de la red neuronal (pasó a la 6 al partirla) y
faltaban los títulos compuestos catalanes de las misiones 5 y 6.
También se actualizó `prueba_modulo_json_misiones.py`, que seguía
esperando 41 misiones, y el texto de reserva de materia antigua
quedó en su categoría justificada de `prueba_sin_contenido_js.py`.

| Comando | Alcance | Resultado (17 dic 2026) |
|---|---|---|
| `pruebas/prueba_matriz_336.py` en 8 series `--perfiles P --idiomas I --sin-flujos` | 42 misiones × 2 idiomas × 4 perfiles | **336/336 OK**, 1771 s sumados, 336 capturas, ninguna en blanco (mínimo 18.496 bytes) |
| Flujos extra por perfil (`--perfiles P --misiones 1`) | chat, diploma, avatar, idioma, examen, JSON/almacén corruptos + humo Firefox/WebKit | flujos **8/8**, motores **2/2** |
| `herramientas/validar_contenido.py` | Todo `contenido/` | VÁLIDO, 0 fallos, 3 avisos |
| `python -m pytest pruebas/unitarias/python -q` | Suite Python completa | **363 superadas** |
| `npm test` en `pruebas/unitarias/js/` | Vitest completa, 39 archivos | **531/531** |
| `mkdocs build --strict` | Documentación | en verde |
| QA estático | contenido JSON 37/37; sin contenido en JS 0 hallazgos (33 archivos, autoprueba 33/33); innerHTML 2/2; módulo JSON misiones 395/395; activador teoría 18/18; módulo nuevo 413/413; publicación 15/15 + 1 aviso legal | en verde |
| QA navegador Playwright | idioma 26/26; seguridad chat 113/113; CSP 18/18; accesibilidad 66/66; misiones CA 127/127; JSON navegador 373/373 | en verde |
| `herramientas/construir_dist.py` | dist-publico lista exacta | 70 archivos, sin privados |

La emulación Playwright no equivale a dispositivo físico ni a lector
de pantalla: eso sigue pendiente humano, como las firmas legal,
catalán, clínica y editorial, la validación docente de las misiones
5 y 6, las claves docentes 21–24 y las herramientas «para tu
docente».

## Cifras históricas

Las cifras de rondas anteriores (v3, v4, remediación del 16 dic) viven
fechadas en `docs/ESTADO_Y_PENDIENTES_V4.md` y
`docs/RESULTADOS_MULTIDISPOSITIVO.md`. Donde una guía cita una cifra
antigua, debe decir de qué fecha es; si no, manda este documento.
