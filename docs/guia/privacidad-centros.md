# Privacidad: qué se guarda, dónde y quién responde

Escenario decidido por Juanjo el 17 dic 2026: **familias en casa**.
Promesa: **aprender IA jugando, sin cuentas y sin que los datos salgan
del dispositivo**. La responsable de los datos es **cada familia en su
dispositivo**: no hay servidor propio ni datos de menores fuera del
aparato. Juan Jose Gonzalez Gasalla consta como responsable del
proyecto y de sus firmas, pero no recibe esos datos. Documento
orientativo; no sustituye una revisión legal externa, que no consta.

## Qué se guarda y dónde

| Dato | Dónde | Cuánto | Cómo se borra |
|---|---|---|---|
| Perfiles y progreso (apodo, estrellas) | `localStorage` del navegador del aparato | Hasta que se borre | «Docentes: perfiles y desbloqueo» → borrar perfiles; o borrar datos del navegador |
| Copia de perfiles exportada | Archivo descargado donde se guarde | Lo decide quien la guarda | Borrar el archivo; exportar y borrar piden confirmación reforzada (dos avisos, sin PIN) y cancelar no hace nada |
| Dispositivo compartido | Pantalla de perfiles | Aviso visible sin tapar la entrada | La siguiente persona con el mismo navegador puede ver los apodos y entrar en los perfiles y su progreso: usar apodo y borrar al terminar si la familia lo decide |
| Borrador del examen | `localStorage` del navegador | Caduca a los 30 días | Botón de descartar borrador; caducidad automática |
| Entrega del examen | `localStorage` del navegador | Caduca a los 30 días | «Borrar entrega de este dispositivo» en la pantalla final |
| Archivo de entrega descargado | Donde lo guarde el alumno o la alumna | Lo decide quien lo recoge | Borrar el archivo; recogerlo solo por el canal que indique el docente |
| Copia de datos dañados apartada para diagnóstico | `localStorage` del navegador | Caduca sola a los 30 días | Se borra también al borrar los perfiles o el borrador/entrega del examen |
| Correcciones y CSV docente | Navegador del docente | Hasta borrarlas | «Borrar todas las entregas» en la corrección |

No hay cuentas ni servidor propio: nada de esto se envía a internet desde
la web. Los enlaces externos se abren con aviso previo y solo `https`.

## Inventario completo de claves guardadas en el navegador (PRIV4-03)

Todo vive en `localStorage` del aparato, salvo la vista de idioma, que
vive en `sessionStorage` y muere al cerrar la pestaña. Nada se envía a
internet desde la web.

| Clave | Qué guarda | Cuándo se borra |
|---|---|---|
| `chispa-ia-perfiles-v3` | Perfiles y progreso actuales (apodo, estrellas, ajustes) | Al borrar perfiles o los datos del navegador |
| `chispa-ia-perfiles-v2` | Perfiles antiguos, solo para migrar | Al migrar o borrar perfiles |
| `chispa-ia-progreso` | Progreso de un solo usuario, solo para migrar | Al migrar o borrar perfiles |
| `chispa-ia-tema` | Tema claro/oscuro elegido | Al borrar los datos del navegador |
| `chispa-ia-comodidad` | Ajustes de comodidad de lectura | Al borrar los datos del navegador |
| `byte-ia-idioma` | Idioma elegido (ES/CA) | Al borrar los datos del navegador |
| `byte-ia-fuente-teoria` | Fuente de teoría elegida (HTML/JSON) | Al borrar los datos del navegador |
| `byte-ia-escucha` | Ajustes de escucha de la teoría | Al borrar los datos del navegador |
| `byte-ia-escucha-voz` | Voz elegida para la escucha | Al borrar los datos del navegador |
| `byte-ia-examen-borrador` | Borrador del examen final | Caduca a los 30 días o al descartarlo |
| `byte-ia-examen-entrega` | Entrega del examen final | Caduca a los 30 días o con su botón de borrado |
| `byte-ia-correccion` | Correcciones en el navegador del docente | Con «Borrar todas las entregas» |
| `byte-materia-prueba-progreso` | Progreso de la materia de prueba | Al borrar los datos del navegador |
| `byte-modulo-<id>-perfiles` | Perfiles de un módulo añadido | Al borrar los datos del navegador |
| `<clave>-corrupto-<fecha>` | Copia apartada de datos dañados, para diagnóstico | Caduca sola a los 30 días; también al borrar perfiles o el borrador/entrega |
| `byte-ia-vista-idioma` | Vista a restaurar al cambiar de idioma (`sessionStorage`) | Al cerrar la pestaña |

## Decisiones de cada familia

- Cada familia decide cuánto conserva perfiles y archivos descargados en
  su dispositivo y cuándo los borra; el borrador y la entrega del examen
  caducan solos a los 30 días.
- Si en el futuro un centro lo usa en aula, ese centro deberá decidir su
  propio responsable y canal oficial de recogida de entregas antes de
  hacerlo; ese no es el escenario decidido para la primera versión.
- Qué recursos externos se ofrecen y con qué supervisión: los de academias
  de adultos están en la ficha de docentes, no en el mapa del alumnado, y
  cada enlace debe reverificarse (edad, cuenta, coste, cámara) antes de
  publicar y periódicamente.
- Nombre del diploma: se aplica el escudo de privacidad (máximo dos
  palabras, sin correos ni teléfonos); antes de descargar o compartir el
  diploma o la entrega, la web avisa de que llevan nombre y respuestas.

## Enlaces externos verificados

Cada recurso de `listaRecursos` lleva `verificacion` con la fecha de la
última revisión documental (remediación 2026-12-16) y `publico`
(`docente` o `alumnado-con-adulto`). La verificación en vivo de cada
destino antes de publicar es tarea humana periódica; no consta hecha en
esta fase.
