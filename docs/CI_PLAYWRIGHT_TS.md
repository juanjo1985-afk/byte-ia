# Suite Playwright TS en CI: paquete manual pendiente de subir

Estado a 18 dic 2026: la suite Playwright TypeScript
(`pruebas/playwright-ts/`, 6 viewports, auditoría de capturas y panel de
cobertura) **todavía no corre en GitHub Actions**. «Publicar la web» en
verde no la cubre. La conexión de GitHub de Muse no tiene permiso de
workflows, así que el cambio de `.github/workflows/publicar.yml` se sube
a mano, como se hizo con los dos workflows el 17 dic 2026.

## Qué cambia el paquete

- Nuevo trabajo `playwright-ts` en «Publicar la web»: instala Chromium,
  comprueba tipos (`tsc --noEmit`), ejecuta la suite completa en los
  6 viewports, la auditoría de capturas (`screenshots:audit`, que genera
  también el panel de cobertura) y sube como artefacto
  `playwright-ts-cobertura` el panel, el manifiesto, la matriz CSV/JSON,
  el informe HTML y los resultados.
- El panel de cobertura se añade además al resumen de la ejecución
  (`$GITHUB_STEP_SUMMARY`).
- `publicar` pasa a necesitar `construir` **y** `playwright-ts`: si la
  suite TS falla, no se despliega.
- Acciones fijadas por SHA, como el resto del workflow; no se relaja
  ninguna exigencia (consola estricta con avisos incluida).

## Requisito previo

Las 3 referencias PNG de regresión visual deben estar antes en el repo,
en `pruebas/playwright-ts/tests/regresion-visual.spec.ts-snapshots/`
(`perfiles-`, `mapa-` y `mision-1-desktop-laptop-linux.png`). Sin ellas,
el trabajo `playwright-ts` fallará en la regresión visual: es lo
correcto, no hay que bajar la exigencia.

## Cómo subirlo (manual)

1. Subir primero los 3 PNG a su carpeta en `main`.
2. Sustituir `.github/workflows/publicar.yml` por el del paquete
   (`byte-ia-workflow-playwright-ts-2026-12-18.zip`, entregado a Juanjo;
   URL directa de subida:
   `https://github.com/juanjo1985-afk/byte-ia/upload/main/.github/workflows`).
3. Comprobar en Actions que «Publicar la web» ejecuta los tres trabajos
   (`construir`, `playwright-ts`, `publicar`) y que el artefacto
   `playwright-ts-cobertura` aparece.
4. Actualizar este documento y `docs/INDICE_CASOS.md` (casos 3, 16–20)
   con el resultado real. Hasta entonces, esos casos constan parciales
   en lo que toca a CI.
