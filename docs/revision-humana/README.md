# Byte IA Academy — Paquete de firma y revisión humana

**Fecha de preparación:** 17 de diciembre de 2026
**Estado general: pendiente de firmas, salvo aprobaciones del
responsable.** El 17 dic 2026 Juan Jose Gonzalez Gasalla aprobó las
licencias como responsable, sin revisión jurídica externa, abrió la
puerta legal, asumió el catalán sin firma catalanohablante externa y
aprobó la clínica del chat sin revisión clínica externa y la
editorial pedagógica 42/42 sin revisión editorial externa y asumió
publicar sin prueba con lector de pantalla ni dispositivos físicos, sin
declarar conformidad WCAG.
El resto no consta firmado y no hay ningún PASS ficticio: cada firma
valdrá solo cuando la persona indicada la haga de verdad, con su
nombre y su fecha.

## Para qué sirve este paquete

Byte IA Academy es una web educativa con 42 misiones para alumnado de
11-13 años (1.º de ESO), en castellano y en catalán. Las pruebas
automáticas comprueban que el programa funciona, pero no pueden decir
si una licencia es correcta, si un texto en catalán suena natural, si
una respuesta de seguridad es adecuada para un menor o si la web se
puede usar con un lector de pantalla real. Eso solo lo puede revisar y
firmar una persona. Este paquete reúne esas revisiones en documentos
imprimibles, uno por tema, para enviarlos a quien corresponda y guardar
la firma como registro.

Este paquete actualiza el paquete anterior de un solo documento
(`byte-ia-paquete-revision-humana-2026-12-17.md`, entrega v3) y recoge
los pendientes humanos señalados en la auditoría integral v3 del
17 de diciembre de 2026 (hallazgos LIC-V3-06, C-03, C-04 y ACC-10,
entre otros).

**Nada está publicado ni desplegado.** La puerta legal está abierta:
`LICENCIA_PUBLICADA=true` (en `contenido/es/datos.json`) desde la
aprobación del responsable del 17 dic 2026, sin revisión jurídica
externa. Abrirla no despliega la web en internet.

## Índice

| Documento | Qué se firma | Quién debería firmarlo |
|---|---|---|
| [01-legal-y-atribucion-mision-18.md](01-legal-y-atribucion-mision-18.md) | Legal/licencias y atribución AI Fluency / método 4D de la misión 19 aprobadas por el responsable sin revisión ni verificación externa | — |
| [02-firma-catalan.md](02-firma-catalan.md) | Catalán aprobado por el responsable sin revisión catalanohablante externa (C-03) | — |
| [03-revision-clinica-chat.md](03-revision-clinica-chat.md) | Clínica del chat aprobada por el responsable sin revisión clínica externa (C-04) | — |
| [04-lector-pantalla-y-dispositivos.md](04-lector-pantalla-y-dispositivos.md) | Publicar sin prueba con lector de pantalla ni dispositivos físicos asumido por el responsable; no se declara conformidad WCAG (ACC-10) | — |
| [05-pendientes-humanos.md](05-pendientes-humanos.md) | Editorial 42/42 aprobada por el responsable sin revisión editorial externa; manual con persona no programadora y autorización de despliegue; claves docentes 21/22/23/24 revisadas y aprobadas por Juan Jose Gonzalez Gasalla el 17 dic 2026 | Según el apartado: docente, persona no programadora y persona responsable |

Cada documento dice lo mismo con el mismo orden: qué se revisa, dónde
está en el proyecto (rutas concretas), qué significa firmar, qué
bloquea si no se firma y la casilla de firma, nombre y fecha. Todas
las rutas son dentro de la carpeta del proyecto `byte-ia/`.

## Orden de envío recomendado

1. Legal, atribución de la misión 19, catalán, clínica del chat y
   editorial pedagógica 42/42 ya fueron aprobados por el responsable el
   17 dic 2026, sin revisión externa.
3. **Sobre la versión ya corregida:** la prueba del manual con una
   persona no programadora (documento 05). El documento 04 consta
   asumido por el responsable sin prueba física ni lector de pantalla.
4. **En cualquier momento:** la decisión sobre las tipografías `.woff`.
   Las claves docentes 21/22/23/24 ya fueron revisadas y aprobadas por
   Juan Jose Gonzalez Gasalla el 17 dic 2026 (documento 05), sin
   registrar sus valores en este repo.
5. **Lo último:** la autorización de despliegue (documento 05). Solo
   cuando lo anterior esté firmado o asumido por escrito conociendo lo
   que bloquea, y la revisión legal conste aprobada.

## Semáforo: qué bloquea publicar

🔴 **Bloquea publicar en internet:**

- **Autorización de despliegue (documento 05).** Aunque todo lo demás
  estuviera firmado, nadie ha autorizado todavía poner la web en
  internet.

🟠 **Bloquea ofrecerlo como definitivo, aunque no impida técnicamente
el despliegue:**

- **02 Catalán (C-03).** Aprobado por el responsable el 17 dic 2026 sin
  firma catalanohablante externa: no consta garantía lingüística
  independiente y así debe citarse.
- **03 Clínica del chat (C-04).** Aprobada por el responsable el 17 dic
  2026 sin revisión clínica externa: no consta garantía clínica
  independiente y así debe citarse. Es el apartado más delicado del
  proyecto.
- **Editorial 42/42 (documento 05).** Aprobada por el responsable el
  17 dic 2026 sin revisión editorial externa: no consta garantía
  pedagógica independiente y así debe citarse. La validación docente
  de las misiones 5 y 6 consta validada por Juan Jose Gonzalez
  Gasalla el 17 dic 2026.

🟡 **Bloquea afirmar algo concreto, no publicar:**

- **04 Lector de pantalla y dispositivos (ACC-10).** Asumido por el
  responsable el 17 dic 2026 sin prueba con lector de pantalla ni
  dispositivos físicos. No se declara conformidad WCAG ni que funciona
  en los aparatos reales del alumnado. Sí constan comprobaciones
  automáticas; eso no sustituye a la prueba real.
- **Manual con persona no programadora (documento 05).** Sin esta
  prueba no se puede afirmar que el manual sirve a quien no programa.
- **Tipografías (documento 05).** Decididas las del sistema como diseño
  el 17 dic 2026; no se distribuye ningún archivo de terceros.
- **Claves docentes 21/22/23/24 (documento 05).** Revisadas y
  aprobadas por Juan Jose Gonzalez Gasalla el 17 dic 2026, una a una;
  constan solo en el archivo privado del docente, fuera de este repo,
  y su puntuación quedó comprobada sin escribir sus valores aquí.

🟢 **Ya consta decidido por Juanjo (no es firma de terceros):**

- Público objetivo 11-13 años, fijado por Juanjo el 17 de diciembre de
  2026.
- Escenario, promesa y responsable de datos, decididos por Juanjo el
  17 de diciembre de 2026: familias en casa; aprender IA jugando, sin
  cuentas y sin que los datos salgan del dispositivo; cada familia es
  responsable de los datos guardados en su dispositivo, sin servidor
  propio con datos de menores. Las firmas del proyecto constan a nombre
  de Juan Jose Gonzalez Gasalla como responsable del proyecto, que no
  recibe esos datos.
- Contenido en archivos JSON como fuente única, aceptado por Juanjo el
  17 de diciembre de 2026.
- **Validación docente 41/41 registrada por Juanjo el 17 de diciembre
  de 2026.** Esto consta como decisión suya; no se marca como firma de
  una tercera persona. La editorial 42/42 consta aprobada por el
  responsable sin revisión editorial externa.

## Cómo usar y guardar las firmas

1. Imprimir o enviar cada documento a la persona indicada, junto con
   la web o la carpeta del proyecto para que pueda abrir las rutas
   citadas.
2. Si la persona pide cambios, hacerlos primero y que firme sobre la
   versión corregida, o que anote los cambios como condición en el
   propio documento.
3. Guardar el documento firmado y anotar el resultado también en el
   proyecto: para lo legal, en `docs/REGISTRO_REVISION_LEGAL.md`; para
   el resto, en `docs/ESTADO_Y_PENDIENTES_V4.md` y
   `docs/guia/pendientes-humanos.md`. Así el estado no depende solo de
   un papel.
4. No cambiar ningún estado a «aprobado» sin la firma delante. Si algo
   se asume sin firmar, dejarlo escrito como asumido, con nombre y
   fecha, no como firmado.

**Estado de este índice: pendiente de firmas** salvo las aprobaciones y
la asunción del responsable registradas el 17 de diciembre de 2026
(legal, atribución, catalán, clínica y editorial, todas sin revisión
externa; y lector/dispositivos sin prueba física, sin declarar WCAG).

| Firma (persona responsable del paquete) | Nombre y apellidos | Fecha |
|---|---|---|
| | | |

Observaciones: _______________________________________________________
