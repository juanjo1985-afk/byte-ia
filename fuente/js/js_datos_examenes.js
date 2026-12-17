    /* =====================================================================
       1c. EXÁMENES DE BLOQUE: preguntas
           Cada etapa tiene un examen. Para abrir la etapa siguiente hay que aprobar el de la anterior.
           Cada intento saca PREGUNTAS_POR_EXAMEN preguntas de este banco, repartidas entre las misiones de la etapa.
       ===================================================================== */

    // Preguntas de cada examen y aciertos necesarios para aprobar: con 6 de 8 (el 75 %) se supera el punto de control.
    // Para exigir más basta cambiar el segundo número (8 sería acertarlas todas).
    const PREGUNTAS_POR_EXAMEN = contenidoJSON('es/examenes-bloque').PREGUNTAS_POR_EXAMEN;
    const ACIERTOS_PARA_APROBAR = contenidoJSON('es/examenes-bloque').ACIERTOS_PARA_APROBAR;

    /* La respuesta correcta NO viaja en claro en el contenido público
       (contenido/es/examenes-bloque.json se incrusta en index.html): cada
       pregunta lleva «huella», una huella de comprobación del texto
       correcto, y las opciones van barajadas en el propio JSON (semilla
       fija 20261217, posición de la correcta repartida entre las cuatro).
       Para corregir se calcula la huella del texto elegido y se compara.

       La huella es FNV-1a de 32 bits en dos pasadas (la cadena y la cadena
       al revés) sobre «sal|misión|enunciado|texto» normalizado (NFC,
       minúsculas, espacios colapsados) y codificado en UTF-8; la misma
       función vive en herramientas/validar_contenido.py
       (huella_respuesta_correcta), que exige la huella, rechaza
       «correcta» en el banco y comprueba que exactamente una opción
       coincide. Para añadir una pregunta nueva, su huella se calcula con
       huellaDeLaRespuestaCorrecta(misión, enunciado, textoCorrecto) aquí
       en la consola, o con esa función de Python.

       Límite honesto: esto es ofuscación, no un secreto. Es un sitio
       estático y la corrección ocurre en el navegador, así que quien
       inspeccione el código puede probar las cuatro opciones contra la
       huella y deducir cuál es la buena. Lo que se evita es que la
       respuesta se lea de un vistazo en el JSON o siga un patrón fijo
       (antes «correcta» era siempre 0 y la buena era siempre la primera
       opción). La explicación de cada pregunta se sigue mostrando tras
       responder, como repaso. */
    const SAL_HUELLA_EXAMEN_BLOQUE = 'byte-ia-examen-bloque-v1';

    // Normaliza un texto para la huella: NFC, minúsculas y espacios colapsados (las tildes se conservan)
    function normalizarParaHuella(texto) {
      return String(texto).normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
    }

    // Bytes UTF-8 de un texto, sin depender de TextEncoder
    function bytesUtf8(texto) {
      const bytes = [];
      for (const caracter of texto) {
        const codigo = caracter.codePointAt(0);
        if (codigo < 0x80) { bytes.push(codigo); }
        else if (codigo < 0x800) { bytes.push(0xC0 | (codigo >> 6), 0x80 | (codigo & 0x3F)); }
        else if (codigo < 0x10000) { bytes.push(0xE0 | (codigo >> 12), 0x80 | ((codigo >> 6) & 0x3F), 0x80 | (codigo & 0x3F)); }
        else { bytes.push(0xF0 | (codigo >> 18), 0x80 | ((codigo >> 12) & 0x3F), 0x80 | ((codigo >> 6) & 0x3F), 0x80 | (codigo & 0x3F)); }
      }
      return bytes;
    }

    // FNV-1a de 32 bits de una lista de bytes, como ocho dígitos hexadecimales
    function fnv1aHex(bytes) {
      let valor = 2166136261;
      bytes.forEach(function (byte) {
        valor ^= byte;
        valor = Math.imul(valor, 16777619);
      });
      return (valor >>> 0).toString(16).padStart(8, '0');
    }

    // Huella de comprobación de la respuesta correcta de una pregunta (ver el comentario de arriba)
    function huellaDeLaRespuestaCorrecta(mision, enunciado, texto) {
      const cadena = SAL_HUELLA_EXAMEN_BLOQUE + '|' + mision + '|' + normalizarParaHuella(enunciado) + '|' + normalizarParaHuella(texto);
      const bytes = bytesUtf8(cadena);
      return fnv1aHex(bytes) + fnv1aHex(bytes.slice().reverse());
    }

    // Indica si un texto es la respuesta correcta de una pregunta del banco (compara huellas, nunca un índice en claro).
    // El texto es el castellano fuente: en catalán se traduce solo lo que se ve, así que la huella no depende del idioma.
    function esLaRespuestaCorrecta(pregunta, texto) {
      return Boolean(pregunta) && typeof pregunta.huella === 'string'
        && huellaDeLaRespuestaCorrecta(pregunta.mision, pregunta.enunciado, texto) === pregunta.huella;
    }

    // Crea una pregunta de test. «textoCorrecto» es el texto de la respuesta buena: en la pregunta solo queda su huella.
    // «imagen» es la ruta de una de las ilustraciones de las misiones, si la pregunta se apoya en una.
    function preguntaDeTest(mision, enunciado, opciones, textoCorrecto, explicacion, imagen) {
      return { mision: mision, tipo: 'test', enunciado: enunciado, opciones: opciones, huella: huellaDeLaRespuestaCorrecta(mision, enunciado, textoCorrecto), explicacion: explicacion, imagen: imagen || '' };
    }

    // Crea una pregunta de verdadero o falso; «esVerdadero» dice si la afirmación es cierta (en la pregunta solo queda la huella de «Verdadero» o «Falso»)
    function preguntaVerdaderoFalso(mision, enunciado, esVerdadero, explicacion) {
      return { mision: mision, tipo: 'vf', enunciado: enunciado, huella: huellaDeLaRespuestaCorrecta(mision, enunciado, esVerdadero ? 'Verdadero' : 'Falso'), explicacion: explicacion, imagen: '' };
    }

    // El banco de preguntas de cada etapa. Todo lo que se pregunta está en la teoría de la misión a la que pertenece la pregunta.
    const EXAMENES_DE_BLOQUE = contenidoJSON('es/examenes-bloque').EXAMENES_DE_BLOQUE;


    /* Adjunta el banco de exámenes de bloque al módulo activo (ai-criterio u otro). */
    if (typeof ByteModulos !== 'undefined' && ByteModulos.activo) {
      var moduloExamenes = ByteModulos.activo();
      if (moduloExamenes) {
        moduloExamenes.examenes = {
          preguntasPorExamen: (typeof PREGUNTAS_POR_EXAMEN !== 'undefined' ? PREGUNTAS_POR_EXAMEN : 8),
          aciertosParaAprobar: (typeof ACIERTOS_PARA_APROBAR !== 'undefined' ? ACIERTOS_PARA_APROBAR : 6),
          bloques: (typeof EXAMENES_DE_BLOQUE !== 'undefined' ? EXAMENES_DE_BLOQUE : {})
        };
      }
    }
