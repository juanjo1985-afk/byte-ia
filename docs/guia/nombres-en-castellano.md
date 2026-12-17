# Nombres en castellano y excepciones

El código se escribe en castellano: nombres de componentes, funciones,
variables y constantes, clases CSS, identificadores y comentarios. Cada
función lleva su comentario o docstring explicando qué hace, y las líneas
complejas (expresiones regulares, aritmética de bits, algoritmos) llevan el
suyo. Los comprobadores de [Pruebas](pruebas.md#documentacion-del-codigo)
vigilan que no falte ninguno.

## Excepciones (lo que no se traduce)

No todo puede o debe pasar al castellano. Se mantienen tal cual:

- **API del navegador y de las librerías**: los nombres que impone la
  plataforma (`addEventListener`, `textContent`, `localStorage`, `fetch`,
  `type`, `files`…).
- **Siglas y formatos**: HTML, JSON, SVG, URL, CSV y similares.
- **Claves de los JSON de `contenido/`**: son el contrato entre contenido y
  motor; cambiarlas es una migración, no un renombrado.
- **Atributos `data-*`, claves de `localStorage` y nombres de CSS** que ya
  forman parte del contrato con las páginas generadas, las pruebas o los
  datos guardados en el dispositivo del alumnado.
- **Vocabulario del temario**: términos que se enseñan como tales
  (`prompt`, `spam`, `phishing`…) y palabras ya aceptadas en castellano
  (`chat`, `avatar`, `audio`, `vídeo`).
- **API de las herramientas de prueba**: Vitest y pytest, incluidos sus
  *fixtures* y nombres de archivo de prueba documentados.

Si aparece una excepción nueva, se documenta aquí y en el código, no se
deja como anglicismo suelto.

## Por qué

El proyecto lo mantiene una persona y lo lee alumnado y profesorado: que el
código se lea en castellano baja el coste de revisarlo, de corregirlo y de
enseñar con él. Las excepciones de arriba son justo los nombres que, si se
tradujeran, romperían el contrato con el navegador, con los datos o con el
temario.
