# Checklist de publicación segura — Byte IA Academy

## Antes del despliegue

- [x] Aprobación de LICENSE, NOTICE y AVISO_LEGAL.md por Juan Jose Gonzalez Gasalla, responsable del proyecto, el 17 dic 2026 (sin revisión jurídica externa)
- [ ] Atribución Misión 19 verificada por persona ajena a Anthropic
- [x] Tipografías del sistema como diseño; sin archivos de terceros (ver `tipografias/LICENCIAS.txt`)
- [x] Escenario, promesa y responsable de datos decididos por Juanjo el 17 dic 2026: familias en casa; aprender IA jugando, sin cuentas y sin que los datos salgan del dispositivo; cada familia responde de los datos de su dispositivo, sin servidor propio con datos de menores
- [x] `python3 herramientas/publicar_licencia.py --revision-legal-hecha` ejecutado tras la aprobación registrada
- [ ] `python3 herramientas/construir_dist.py` (debe terminar sin PROBLEMAS)
- [ ] Comprobar que `dist-publico/` **no** contiene: qa-completo.html, CAMBIOS_*, INFORME_*, pruebas/, fuente/, docente/, docs.lnk
- [ ] Publicar **solo** el contenido de `dist-publico/` en GitHub Pages (o el hosting elegido)
- [ ] Workflow CI: que ejecute construir_dist + prueba_publicacion, no suba la raíz del repo

## No publicar

- qa-completo.html (eval / diagnóstico)
- INFORME_QA_*, docs/EVIDENCIA_QA_2026-12-17.md, CAMBIOS_Y_PENDIENTES.md
- Carpeta docente/ y claves de examen
- Accesos directos Windows (docs.lnk)

## LICENCIA_PUBLICADA

Vale `true` desde la aprobación del responsable del 17 dic 2026. Abrir la
puerta no autoriza por sí solo el despliegue.
