# Limpiar el historial de Git (decisión: reescribir el historial del mismo repositorio)

**Qué se quiere conseguir.** Que `examen_claves.js`, `corregir.html`, la rúbrica y la prueba del examen (que llevan las respuestas) desaparezcan del repositorio **y de todo su historial**.

**Aviso.** No he podido probar estos pasos en tu repositorio. Reescribir el historial es irreversible para el repositorio publicado y obliga a forzar la subida. Haz la copia de seguridad del paso 1 y no sigas si algo no cuadra.

**Aunque lo hagas bien, las claves se dan por conocidas:** hay que renovar las preguntas y las claves del examen.

## Antes de empezar
- Tienes que ser administrador del repositorio. Si la rama `main` tiene protección, hay que permitir temporalmente la subida forzada.
- Avisa a quien tenga una copia del repositorio: tendrá que volver a clonarlo.
- Necesitas Git y Python. Instala la herramienta: `pip install git-filter-repo` (o con el gestor de tu sistema).

## Pasos

1. **Copia de seguridad completa** (guárdala fuera del proyecto y no la subas a ningún sitio público):
   ```
   git clone --mirror https://github.com/juanjo1985-afk/byte-ia.git byte-ia-copia-seguridad.git
   ```
2. **Clon nuevo para limpiar** (la herramienta lo exige):
   ```
   git clone https://github.com/juanjo1985-afk/byte-ia.git byte-ia-limpio
   cd byte-ia-limpio
   ```
3. **Borrar del historial** los cuatro archivos, estén donde estén y se llamaran como se llamaran las carpetas:
   ```
   git filter-repo --invert-paths --path-glob '*examen_claves.js' --path-glob '*corregir.html' --path-glob '*rubrica-evaluacion.md' --path-glob '*prueba_examen.py'
   ```
4. **Comprobar que ya no están** (no debe mostrar nada):
   ```
   git log --all --name-only --pretty=format: | sort -u | grep -E "examen_claves|corregir.html|rubrica|prueba_examen"
   ```
5. **Volver a conectar el repositorio remoto** (la herramienta lo desconecta):
   ```
   git remote add origin https://github.com/juanjo1985-afk/byte-ia.git
   ```
6. **Poner el contenido nuevo.** Copia encima de `byte-ia-limpio` el contenido de `byte-ia-academy_cambios.zip` (sin la carpeta `docente/`, que no viene en ese zip), y luego:
   ```
   git add -A
   git commit -m "Paquete público sin material del docente"
   ```
7. **Comprobar antes de subir** (esta prueba mira los archivos versionados y el historial):
   ```
   python3 pruebas/prueba_publicacion.py
   ```
   Debe terminar con todas las comprobaciones superadas. Si falla, no subas nada.
8. **Subir forzando:**
   ```
   git push origin --force --all
   git push origin --force --tags
   ```
9. **Comprobar la web publicada.** Lanza el QA contra tu dirección pública (el control C-04 comprueba que `corregir.html` y las claves devuelven un error):
   ```
   python pruebas/qa_chrome_debug.py --cdp http://localhost:9222 --url https://juanjo1985-afk.github.io/byte-ia/ --misiones todas --jugado --capturas pruebas/salida/capturas
   ```

## Después
- **Forks y copias:** quien haya copiado el repositorio conserva el historial antiguo. Mira en GitHub la lista de forks del repositorio.
- **Commits en caché:** según tengo entendido, GitHub puede seguir mostrando commits antiguos por su dirección directa hasta que su soporte los purgue. Consulta la guía oficial de GitHub «Removing sensitive data from a repository» y, si hace falta, pide la purga.
- **Solicitudes de cambios (pull requests) e incidencias** que enseñen los archivos: revísalas y ciérralas o bórralas.
- **Material del docente:** guárdalo solo en `docente/` de tu ordenador y comparte `byte-ia-docente-privado.zip` solo con quien corresponda.
