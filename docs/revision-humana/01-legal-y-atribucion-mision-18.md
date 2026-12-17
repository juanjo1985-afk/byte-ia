# 01 — Legal y atribución de la misión 19 aprobados por el responsable

**Proyecto:** Byte IA Academy (web educativa, 42 misiones, alumnado de
11-13 años, castellano y catalán)
**Hallazgo de la auditoría integral v3:** LIC-V3-06 (bloqueante de
publicación)
**Fecha de preparación:** 17 de diciembre de 2026
**Estado: legal y atribución aprobados por el responsable.**
El 17 de diciembre de 2026, Juan Jose Gonzalez Gasalla aprobó las
licencias y avisos como responsable del proyecto y autorizó abrir la
puerta legal (`LICENCIA_PUBLICADA=true`). **No consta revisión jurídica
externa** y esta aprobación no debe citarse como firma de una persona
jurista. Nada está publicado ni desplegado. Ese mismo día firmó también
como responsable la atribución de la misión 19 (antigua 18), sin
verificación externa ni legal.

El resto del documento conserva el detalle preparado para la revisión y
los borradores de correo, útiles si se encarga esa verificación externa.

## Qué se revisa

### A. Licencias y avisos legales

- La licencia del código (MIT, en borrador) y la de los contenidos
  educativos (CC BY-NC-SA 4.0, en borrador), y si esa mezcla de
  licencias es la que se quiere y es coherente entre sí.
- Qué licencia cubre cada carpeta del proyecto y qué carpetas quedan
  «por decidir» (contenido, documentación, pruebas, módulos).
- Los avisos legales que vería el público, que hoy dicen «BORRADOR» y
  «no consta revisión jurídica».
- El inventario de activos (ilustraciones, iconos, sonidos,
  tipografías, nombres de herramientas de IA de terceros citados con
  fines educativos y sin logotipos) y si su origen y su licencia están
  bien declarados.
- La limitación de responsabilidad («tal cual», no sustituye la
  supervisión docente o familiar, el chat de Byte es un programa de
  reglas y no un modelo generativo).

### B. Privacidad

- Que los textos que explican la privacidad son correctos: no hay
  cuentas ni servidor propio, no se pide ningún dato personal, el
  progreso se guarda solo en el navegador del aparato y nada se envía
  a internet desde la web.
- La guía de privacidad para centros: qué se guarda, cuánto tiempo y
  qué decisiones debe tomar cada centro (responsable del tratamiento,
  canal de recogida de entregas, recursos externos con supervisión).
  Esta guía es orientativa y dice expresamente que no sustituye a la
  revisión legal: esta revisión es la que debe confirmarla o
  corregirla.

### C. La puerta de publicación

El proyecto tiene un interruptor llamado `LICENCIA_PUBLICADA`, que hoy
vale `false` (apagado). Mientras siga así:

- La web no muestra el aviso de licencia en el pie.
- La carpeta publicable `dist-publico/` no incluye `LICENSE`, `NOTICE`
  ni `AVISO_LEGAL.md`.
- La comprobación de publicación que exige revisión legal falla, y el
  flujo de publicación la ejecuta en la rama principal: **no se
  despliega**.

La revisión debe confirmar que este mecanismo es correcto y que los
pasos para abrir la puerta (abajo, en «Qué significa firmar») son los
adecuados. Nadie debe abrir la puerta sin esta firma.

### D. Atribución de la misión 19 (antigua 18) (AI Fluency / método 4D)

La misión 19 adapta el marco «AI Fluency» (método 4D: Delegación,
Descripción, Discernimiento y Diligencia) de Rick Dakan y Joseph
Feller, con copyright de 2025 de Rick Dakan, Joseph Feller y
Anthropic, bajo licencia CC BY-NC-SA 4.0 (atribución, uso no comercial
y compartir igual). La auditoría v3 comprobó que la atribución está
presente y es coherente en los textos, y el responsable firmó su verificación el 17 dic 2026, sin verificación
externa ni legal. Lo comprobado al firmar:

- Que la atribución que muestra la web es completa y correcta:
  autoría, copyright 2025, licencia CC BY-NC-SA 4.0 e indicación de
  que los textos están reescritos y adaptados a 11-13 años y de que
  los cambios son de Byte IA Academy.
- Que el uso que hace Byte de ese marco cumple la licencia (no
  comercial y compartir igual) y que la licencia elegida para el resto
  de contenidos es compatible con esa obligación.
- Que queda claro que Byte IA Academy es un proyecto independiente: no
  está creado, financiado ni respaldado por Anthropic y no es un curso
  ni un certificado oficial.
- Que nombrar a Anthropic y a Claude Academy solo para atribuir, sin
  logotipos, es correcto.

## Dónde está en el proyecto

Todas las rutas son dentro de la carpeta `byte-ia/`:

- `LICENSE` — licencia MIT del código.
- `NOTICE` — avisos de derechos por tipo de contenido; dice aprobada por
  el responsable y que no consta revisión jurídica externa.
- `AVISO_LEGAL.md` — aviso legal aprobado por el responsable, con la
  atribución de la misión 19 y la limitación de responsabilidad.
- `docs/REGISTRO_REVISION_LEGAL.md` — registro de la aprobación del
  responsable; dice «Estado: APROBADA» y deja constancia de que no hubo
  revisión jurídica externa y de que la atribución fue aprobada por el responsable sin verificación externa.
- `docs/REFERENCIA_AI_FLUENCY.md` — fuente consultada el 14 de
  diciembre de 2026, qué se adaptó y qué queda por verificar.
- `docs/guia/licencias-activos.md` — alcance de licencias por carpeta
  e inventario de activos, preparado para esta revisión.
- `docs/guia/privacidad-centros.md` — explicación de privacidad para
  centros educativos.
- `docs/guia/publicacion-y-puerta-legal.md` — cómo funciona la puerta
  legal y qué pasos la abren.
- `docs/CHECKLIST_PUBLICACION.md` — lista de comprobación previa al
  despliegue, con todas las casillas sin marcar.
- `contenido/es/datos.json` — ahí vive el interruptor
  `LICENCIA_PUBLICADA`, hoy en `true`; también el texto de la misión
  19 tal como lo ve el alumnado (su catalán está en
  `contenido/ca/traducciones.json`).
- `modulos/ai-criterio/datos/misiones/mision-19.json` — texto plano de
  la misión 19.
- `herramientas/publicar_licencia.py` — el programa que, solo tras la
  aprobación registrada, activa la licencia publicada. Ya se ejecutó tras
  la firma del responsable del 17 dic 2026.
- `herramientas/construir_dist.py` — el programa que fabrica
  `dist-publico/` con solo lo publicable; con la puerta abierta copia
  `LICENSE`, `NOTICE` y `AVISO_LEGAL.md`.
- `tipografias/LICENCIAS.txt` — registro de la decisión de usar las
  tipografías del sistema como diseño; no se distribuye ningún archivo
  de terceros (ver documento 05).

## Qué significa firmar

Firmar significa que una persona con criterio legal ha leído los
documentos anteriores, los da por buenos (o ha indicado los cambios
necesarios y esos cambios ya están hechos) y lo deja registrado. En
concreto, tras la firma hay que hacer, en este orden:

1. Rellenar la tabla de `docs/REGISTRO_REVISION_LEGAL.md` (fecha,
   persona revisora y rol, versión revisada, resultado y
   observaciones) y cambiar su primera línea a «Estado: APROBADA».
2. Ejecutar `python3 herramientas/publicar_licencia.py
   --revision-legal-hecha`.
3. Quitar la palabra «BORRADOR» de `NOTICE` y de `AVISO_LEGAL.md`.
4. Comprobar que `dist-publico/` pasa a incluir `LICENSE`, `NOTICE` y
   `AVISO_LEGAL.md` y que la web muestra el aviso de licencia.

La atribución de la misión 19 consta firmada expresamente por el
responsable el 17 dic 2026, como apartado separado de la aprobación
legal general y sin verificación externa ni legal.

Firmar esto **no** autoriza por sí solo a publicar la web: el
despliegue necesita además su autorización expresa (documento 05) y
el catalán ya consta asumido por el responsable sin revisión externa y
la clínica del chat consta asumida por el responsable sin revisión
externa y la editorial consta asumida por el responsable sin revisión
editorial externa.

## Qué queda bloqueado

La aprobación del responsable ya abrió la puerta legal y cerró la
atribución de la misión 19 como decisión asumida, pero no autoriza
desplegar. Nada está
publicado en internet.

## Registro de firma

**Estado: legal, atribución y editorial aprobados por el responsable, sin revisión externa.**

### Aprobación legal general y puerta de publicación

| Firma | Nombre y apellidos | Rol | Fecha |
|---|---|---|---|
| Decisión registrada en el chat del proyecto | Juan Jose Gonzalez Gasalla | Responsable del proyecto | 2026-12-17 |

Versión de los avisos aprobada: 2026-12-17

Resultado: aprobada por el responsable; puerta legal abierta.

Observaciones: sin revisión jurídica externa; no citar como firma de una persona jurista.

### Verificación de la atribución de la misión 19 firmada por el responsable

| Firma | Nombre y apellidos | Rol | Fecha |
|---|---|---|---|
| Decisión registrada en el chat del proyecto | Juan Jose Gonzalez Gasalla | Responsable del proyecto | 2026-12-17 |

Observaciones: aprobada como responsable, asumiendo la decisión; sin
verificación externa ni legal y sin citarla como verificación de una
persona jurista o externa.

### Aprobación editorial registrada

La aprobación editorial pedagógica 42/42 consta asumida por el
responsable, sin revisión editorial externa. La validación docente de
las misiones nuevas 5 y 6 consta validada por Juan Jose Gonzalez
Gasalla el 17 dic 2026.

| Firma | Nombre y apellidos | Rol | Fecha |
|---|---|---|---|
| Decisión registrada en el chat del proyecto | Juan Jose Gonzalez Gasalla | Responsable del proyecto | 2026-12-17 |

Observaciones: sin revisión editorial externa; no citar como revisión
editorial independiente.

---

## Borrador de correo para la persona jurista

Listo para copiar, completar lo que va entre corchetes y enviar.
Adjuntar este documento y, si se puede, la carpeta del proyecto o los
archivos citados en «Dónde está en el proyecto».

> **Asunto:** Revisión legal de Byte IA Academy (licencias, privacidad
> y atribución) antes de publicar
>
> Hola, [nombre]:
>
> Te escribo para pedirte una revisión legal de un proyecto educativo
> que todavía no está publicado. Se llama Byte IA Academy: es una web
> con 42 misiones para alumnado de 11-13 años (1.º de ESO), en
> castellano y catalán, para aprender qué es la inteligencia
> artificial y cómo usarla con criterio. No hay cuentas ni servidor:
> el progreso se guarda solo en el navegador de cada aparato y nada se
> envía a internet desde la web.
>
> La publicación está bloqueada a propósito hasta que exista esta
> revisión: en el proyecto hay un interruptor (`LICENCIA_PUBLICADA`)
> en `false` que impide desplegar la web y mostrar la licencia como
> publicada. Nadie lo activará sin tu visto bueno registrado.
>
> Lo que necesitaría que revisaras, con el detalle y las rutas
> concretas en el documento adjunto
> (`01-legal-y-atribucion-mision-18.md`), es:
>
> 1. Las licencias en borrador: código MIT (`LICENSE`) y contenidos
>    CC BY-NC-SA 4.0 (`NOTICE`, `AVISO_LEGAL.md`), si la mezcla es
>    coherente y qué licencia cubre cada carpeta.
> 2. El inventario de activos y licencias por carpeta
>    (`docs/guia/licencias-activos.md`), incluidos los nombres de
>    herramientas de IA de terceros citados con fines educativos.
> 3. Los textos de privacidad (`docs/guia/privacidad-centros.md`),
>    pensados para centros educativos.
> 4. La atribución de la misión 18, que adapta el marco «AI Fluency»
>    (método 4D) de Rick Dakan y Joseph Feller, copyright 2025 de
>    Dakan, Feller y Anthropic, bajo CC BY-NC-SA 4.0. La fuente
>    consultada y qué se adaptó están en
>    `docs/REFERENCIA_AI_FLUENCY.md`. Necesito una verificación firmada
>    de que la atribución y el uso cumplen la licencia y de que queda
>    claro que el proyecto es independiente y no es un curso ni un
>    certificado de Anthropic.
> 5. Que el mecanismo de la puerta de publicación y los pasos para
>    abrirla (`docs/REGISTRO_REVISION_LEGAL.md`) son correctos.
>
> El resultado que necesito es tu firma en el documento adjunto (o los
> cambios que pidas, para hacerlos y volver a pasártelo), indicando la
> versión de los avisos revisada. Con esa firma registraré la revisión
> en el proyecto y solo entonces se activará la licencia publicada.
> Publicar la web en internet sería un paso posterior y separado.
>
> Si te viene mejor, te preparo una copia de solo los archivos citados
> en vez de la carpeta entera. Dime también tus honorarios y el plazo
> que estimas, por favor.
>
> Muchas gracias.
>
> Juanjo
> [teléfono / correo de contacto]

## Borrador de correo para editorial

Listo para copiar, completar lo que va entre corchetes y enviar.
Adjuntar este documento.

> **Asunto:** Aprobación editorial de Byte IA Academy y de la
> atribución de la misión 18
>
> Hola, [nombre]:
>
> Te escribo por Byte IA Academy, una web educativa con 42 misiones
> para alumnado de 11-13 años (1.º de ESO), en castellano y catalán,
> sobre inteligencia artificial y uso con criterio. Todavía no está
> publicada: la puerta legal sigue cerrada hasta que conste la
> revisión jurídica.
>
> Necesito dejar registrada una aprobación editorial, en especial de
> la misión 18. Esa misión adapta el marco «AI Fluency» (método 4D) de
> Rick Dakan y Joseph Feller, con copyright de 2025 de Dakan, Feller y
> Anthropic, bajo licencia CC BY-NC-SA 4.0. Los textos están
> reescritos y adaptados a 11-13 años, y la web indica los cambios y
> que el proyecto es independiente, no un curso ni un certificado de
> Anthropic.
>
> Lo que te pido es:
>
> 1. Revisar la atribución tal como la ve el alumnado en la misión 18
>    y en los avisos (`AVISO_LEGAL.md`, `NOTICE`), con el detalle de la
>    fuente en `docs/REFERENCIA_AI_FLUENCY.md`.
> 2. Confirmar editorialmente que la adaptación, el tono y la
>    atribución son adecuados para publicar, o indicarme los cambios
>    necesarios.
> 3. Firmar el apartado «Aprobación editorial registrada» del
>    documento adjunto (`01-legal-y-atribucion-mision-18.md`), con tu
>    nombre, rol y fecha.
>
> Esta aprobación editorial no sustituye a la revisión jurídica, que
> va por separado; ambas deben constar antes de abrir la puerta de
> publicación.
>
> Muchas gracias.
>
> Juanjo
> [teléfono / correo de contacto]
