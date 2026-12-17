# Manual de administración por tareas

Este es el manual único para quien usa o mantiene Byte IA Academy sin
programar: docente, administración del centro o persona encargada de la web.
Cada tarea dice qué se puede hacer, qué archivos se tocan y cómo comprobar que
ha salido bien. Los detalles técnicos viven en las demás guías; aquí manda la
tarea, no la carpeta. Cuando una tarea pide ejecutar una orden con
`python3 …` y no sabes qué es eso, empieza por
[La terminal y Python, paso a paso](terminal-y-python.md).

> **Antes de nada, dos avisos que valen para todo:**
>
> 1. `index.html` y `examen.html` **no se editan a mano**: se fabrican con
>    `python3 herramientas/ensamblar.py --publico` desde `contenido/` y
>    `fuente/`. Editarlos directamente se pierde al regenerar.
> 2. **La puerta legal está abierta** por aprobación del responsable del
>    17 dic 2026, sin revisión jurídica externa (`LICENCIA_PUBLICADA` vale
>    `true`; ver `docs/REGISTRO_REVISION_LEGAL.md`). Eso no publica nada:
>    desplegar en internet sigue siendo un paso aparte y autorizado.

## Tarea 1. Usarlo en clase

1. Abre `index.html` con doble clic (funciona sin internet, salvo enlaces
   externos y voces por internet elegidas expresamente).
2. Cada alumno o alumna crea un perfil con **apodo** (sin apellidos ni datos
   personales). El progreso se guarda solo en ese navegador y ese aparato.
3. Para proyectar: abre el mapa, entra en la misión y usa «Escuchar la
   teoría» si hace falta. La voz por defecto es la del propio dispositivo;
   una voz «por internet» solo se usa si un adulto la elige en el selector,
   porque entonces el texto leído sale del aparato.
4. Selector **ES | CA** arriba para cambiar de idioma; se recuerda en el
   aparato.
5. Examen de las misiones 1 a 15: abre `examen.html`, reparte el archivo o
   el enlace local, y recoge las entregas que genera cada alumno.

Comprobación: se ve el mapa con 15 etapas y el perfil guarda estrellas al
recargar la página.

## Tarea 2. Cambiar un texto, una explicación o una pregunta

Esto sí es autónomo con cuidado:

1. Haz una copia de seguridad fechada de la carpeta (ver Tarea 6).
2. Edita el texto en `contenido/es/` (casi todo vive en `datos.json`; las
   frases de Byte en `frases.json`; los textos de botones y avisos en
   `textos.json`). No cambies las claves, solo los textos entre comillas.
3. Si el texto también debe verse en catalán, añade o actualiza su entrada en
   `contenido/ca/traducciones.json`: la clave es el texto castellano exacto y
   el valor, el texto en catalán. Sin entrada, en catalán se verá en
   castellano (no se rompe nada, pero queda sin traducir).
4. Comprueba: `python3 herramientas/validar_contenido.py` debe terminar en
   «VÁLIDO». Si marca un texto visible sin traducción al catalán, es un fallo
   a corregir, no un aviso ignorable.
5. Regenera la web: `python3 herramientas/ensamblar.py --publico` y abre
   `index.html` para ver el cambio en castellano y en catalán.

## Tarea 3. Añadir una misión nueva de IA

Es asistida: los textos los puede preparar cualquiera, pero conectar una
actividad nueva necesita a una persona que programe un trozo pequeño. La
[guía para añadir temario nuevo](../GUIA_NUEVO_TEMARIO.md) lo explica con un
ejemplo completo y copiable, y marca qué parte es de cada quién.

Una **materia nueva entera** (por ejemplo, Matemáticas) sí es hoy tarea de
solo textos: se crea `contenido/materias/<id>/` con `manifiesto.json` y
`datos.json`, se ensambla y aparece enlazada desde el mapa, con misiones de
tarjetas o elecciones, examen y diploma. La materia de prueba es el ejemplo
copiable; procedimiento y límites en [Añadir una materia nueva](materias.md).

## Tarea 4. Corregir el examen (docente)

1. Las claves viven **fuera** de esta copia, en `docente/claves/examen_claves.js`
   del ordenador del docente. Nunca se publican ni se comparten con el
   alumnado.
2. Con las claves en su sitio, genera la página privada:
   `python3 herramientas/ensamblar.py` (sin `--publico`). Crea
   `docente/corregir.html` a partir de `fuente/plantilla_correccion.html`,
   que no lleva claves dentro.
3. Abre `docente/corregir.html`, carga las entregas del alumnado (archivos o
   pegando su contenido), corrige con la rúbrica y descarga el resumen CSV.
4. Si el ordenador es compartido, pulsa «Borrar todas las entregas» al
   terminar: las correcciones se guardan en ese navegador.

Comprobación: sin el archivo de claves, el ensamblador avisa y solo genera
las páginas públicas; con claves sintéticas de prueba genera la corrección y
las páginas públicas siguen sin contener las claves.

## Tarea 5. Publicar una versión (puerta legal abierta; despliegue aparte)

La aprobación del responsable consta en `docs/REGISTRO_REVISION_LEGAL.md`
y la licencia está activa. **No despliegues sin autorización expresa y
destino elegidos.** Cuando se autorice, el procedimiento será:

1. Guardar copia fechada de la versión anterior (Tarea 6).
2. `python3 herramientas/validar_contenido.py` → «VÁLIDO».
3. `python3 herramientas/construir_dist.py` → genera `dist-publico/` solo con
   lo publicable y falla si algo privado se cuela. Se publica **esa carpeta**,
   nunca la raíz del repositorio.
4. Comprobar en local la copia de `dist-publico/` (abrir su `index.html` y
   jugar una misión en cada idioma).
5. Desplegar por el flujo de GitHub Actions ya preparado y verificar la web
   publicada (mapa, una misión, examen y selector de idioma).

No ejecutes `publicar_licencia.py --revision-legal-hecha` sin aprobación
registrada: activar la licencia es una decisión humana, no un paso técnico.
En este proyecto ya se ejecutó tras la firma del responsable del 17 dic 2026.

## Tarea 6. Guardar copia y recuperar una versión

1. Antes de cada cambio, copia la carpeta completa del proyecto con fecha en
   el nombre (por ejemplo, `byte-ia-2026-12-16-antes-de-cambiar-textos/`).
   Si trabajas con Git, etiqueta además la versión entregada al centro.
2. Para recuperar: cierra la web, sustituye la carpeta por la copia fechada,
   regenera con `python3 herramientas/ensamblar.py --publico` y abre
   `index.html` para comprobar mapa y una misión.
3. El progreso del alumnado vive en cada navegador, no en la carpeta: recuperar
   una versión de la web no borra perfiles, pero tampoco los restaura. Para
   eso está la copia de perfiles que se descarga desde la propia web.

Sin copia previa no hay recuperación: este paso no es opcional antes de
publicar o de un cambio grande. El procedimiento completo desde el zip de
entrega, sin Git y con las huellas de cada versión, está en
[volver atrás sin Git](../VOLVER_ATRAS.md).

## Tarea 7. Borrar datos de un aparato compartido

1. Perfiles: cajón «Docentes: perfiles y desbloqueo» → borrar perfiles
   (pide confirmación). Sin PIN: es una barrera de cortesía, no de
   seguridad; en aparatos compartidos, el control real es del centro.
2. Examen: el borrador y la entrega caducan a los 30 días; la entrega se
   puede borrar antes con «Borrar entrega de este dispositivo».
3. Corrección docente: «Borrar todas las entregas» al terminar.
4. Detalle y decisiones del centro: [Privacidad para centros](privacidad-centros.md).

## Tarea 8. Empaquetar una entrega

`python3 herramientas/empaquetar.py` crea un zip desde una lista permitida:
sin `site/`, sin `dist-publico/`, sin `node_modules/`, sin capturas y sin
nada del docente. No copies la carpeta a mano para entregar: el árbol de
trabajo puede llevar generados que no deben salir.

## Problemas frecuentes

| Síntoma | Causa probable | Comprobación |
|---|---|---|
| Una misión no aparece | Texto editado en `index.html` a mano, o JSON con error | Regenera con `ensamblar.py --publico`; valida con `validar_contenido.py` |
| La web se ve en blanco | JSON de contenido corrupto | La propia web muestra un aviso bilingüe; restaura la copia fechada del JSON |
| Un texto sale en castellano en catalán | Falta su entrada en `contenido/ca/traducciones.json` o la clave no coincide exactamente (ojo con espacios al final) | Busca el texto castellano exacto como clave y vuelve a validar |
| No se escucha la teoría | No hay voz del dispositivo en ese idioma | Un adulto puede elegir una voz «por internet» en el selector, sabiendo que el texto sale del aparato |
| El examen no funciona | Se abrió la corrección docente en vez de `examen.html`, o al revés | Alumnado: `examen.html`. Docente: `docente/corregir.html` generada en local |
| La versión pública no se actualiza | Se publicó la raíz en vez de `dist-publico/`, o no se autorizó/desplegó la versión | Revisa Tarea 5 y el registro legal |
| Una imagen no carga | Imagen opcional del docente ausente en `imagenes/` | La web pinta la ilustración de respaldo; sube el PNG si quieres la foto |
| El progreso no se guarda | Navegador en modo privado o almacenamiento lleno | Prueba en ventana normal; descarga copia de perfiles |

## Qué sigue necesitando personas (no lo hace este manual)

El resto de pendientes humanos. Las misiones 5 y 6 constan validadas
por Juan Jose Gonzalez Gasalla el 17 dic 2026. El catalán, la clínica del chat y la editorial 42/42 constan
aprobados por el responsable sin revisión externa, y publicar sin
prueba con lector de pantalla ni dispositivos físicos consta asumido
por el responsable, sin declarar conformidad WCAG. Ninguna comprobación automática
sustituye esas pruebas humanas.
