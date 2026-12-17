# Resultados multidispositivo — matriz de 328 combinaciones (16 dic 2026)

Definición exacta del Prompt Maestro V4, sección 10: **41 misiones × 2 idiomas
(es, ca) × 4 perfiles = 328 combinaciones básicas**, ejecutadas con
`pruebas/prueba_matriz_328.py` (Playwright).

## Perfiles

| Perfil | Motor | Viewports (alternos misión a misión) | Táctil |
|---|---|---|---|
| Portátil | Chromium 153 | 1366×768 / 1920×1080 | No |
| Huawei Mate 9 aproximado | Chromium 153 | 360×640 / 640×360 CSS px, densidad 3 | Sí |
| iPhone 14 (perfil Playwright) | WebKit 26.6 | 390×844 / 844×390, densidad 3 | Sí |
| Samsung Galaxy Tab 10" aproximada | Chromium 153 | 800×1280 / 1280×800 CSS px, densidad 2 | Sí |

En móvil/tableta se alterna orientación vertical/horizontal; en portátil, los dos
tamaños. Firefox 155 y WebKit de portátil (1920×1080) se prueban en los flujos extra.

## Resultado ejecutado

- **328/328 combinaciones OK** en una única ejecución completa (932 s), con captura
  por combinación en `pruebas/salida/matriz-328/capturas/` (328 JPG) y detalle en
  `resultados.json` / `resultados.csv` / `indice.html` de esa carpeta.
- Por combinación: carga y navegación, título en el idioma, teoría presente,
  ilustración de respaldo cuando la misión lleva imagen, actividad presente, error
  con feedback cuando hay respuesta incorrecta pulsable, aciertos hasta completar,
  progreso (completada y estrellas), recarga con persistencia de progreso e idioma,
  captura, consola sin errores de página, red sin peticiones externas ni fallos
  inesperados y sin desborde horizontal.
- **Flujos extra 8/8** (perfil × idioma): chat, diploma, editor de avatar, cambio de
  idioma con el selector, examen en `examen.html`, JSON corrupto con aviso visible
  y almacenamiento corrupto con recuperación.
- **Humo de portátil 2/2**: Firefox y WebKit, misión 1 en es y ca.

Red conocida y documentada (no cuenta como fallo): 404 de las tipografías `.woff`
ausentes, del `indice.json` que el cargador resuelve con el contenido incrustado y
de las imágenes opcionales del docente en `imagenes/` (la web pinta la ilustración
SVG de respaldo, verificado en la matriz).

## Fallos encontrados y corregidos en esta pasada

1. **JSON corrupto = pantalla casi en blanco** con error sin tratar. Corregido en
   `fuente/js/js_contenido.js`: aviso visible bilingüe (`role=alert`) cuando un
   bloque de contenido falta o no parsea. La auditoría sin-contenido admite esa
   excepción justificada (`error-arranque`: el aviso no puede venir del JSON que
   no cargó) y su autoprueba pasa 31/31.
2. Primera ejecución completa: 325/328 por espera corta de la ilustración de
   respaldo en WebKit bajo carga paralela (la imagen es lazy y va dentro de la
   teoría plegada en pantallas pequeñas). La prueba ahora abre la teoría, lleva la
   imagen a la vista y espera activamente; la segunda ejecución completa dio
   328/328 sin tocar la app.

## Qué sigue sin cubrir

La emulación **no** equivale a dispositivo físico: quedan pendientes, por separado,
las pruebas en Huawei/iPhone/tableta/portátil reales (D-01…D-03 del xlsx), lector
de pantalla real (U-01), axe-core (U-02) y cobertura 100 %. Sin PASS ficticio.

## Cómo ejecutar

```bash
pip install -r requisitos.txt
python -m playwright install --with-deps chromium firefox webkit
python3 herramientas/ensamblar.py --publico
python3 pruebas/prueba_matriz_328.py            # completa, ~15 min
python3 pruebas/prueba_matriz_328.py --perfiles iphone14 --misiones 1,9   # muestra
```

En CI: workflow manual `.github/workflows/matriz-328.yml` (Actions → Run workflow);
no corre en cada push por duración. Sube resultados y capturas como artefacto.


## Reejecución fase final de remediación (16 dic 2026, noche)

**328/328 OK en 1244 s** con capturas nuevas (las anteriores se borraron
antes de ejecutar), flujos extra 8/8 y humo Firefox/WebKit 2/2, sobre el
código ya remediado (Fases A+B). Análisis de imagen VIS-01 de las 328
capturas: 0 en blanco; mínimo 12167 bytes, desviación
mínima 12.5, fracción casi blanca máxima
0.3909 (criterio: desviación <5, >98 % casi
blanco o ≤8000 bytes). La primera pasada completa dio 283/328 y destapó tres cosas, corregidas
antes de esta pasada: desborde horizontal en iPhone horizontal (844x390)
por el grupo de voz de la barra de escucha en WebKit (ahora va a su propia
fila hasta 900 px), 5 capturas en blanco por repintado tardío con series
en paralelo (la matriz ahora espera fotogramas y reintenta la captura) y
el humo WebKit contando el 404 de la imagen opcional del docente como
error de consola (ahora se clasifica igual que en el resto de la matriz).
Antes, un intento falló al arrancar WebKit por faltar
`libmanette-0.2.so.0` tras un reinicio del entorno; se instalaron las
dependencias del sistema. El responsable asumió publicar sin prueba con lector de pantalla ni dispositivos físicos; no se declara conformidad WCAG.
