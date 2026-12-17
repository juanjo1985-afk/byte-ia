    /* =====================================================================
       16. IMÁGENES DE RESPALDO (sin enlaces rotos)
       ===================================================================== */

    // Divide un texto en líneas cortas para dibujarlo dentro del SVG de respaldo
    function dividirEnLineas(texto, maximoCaracteres) {
      const palabras = texto.split(' ');
      const lineas = [];
      let lineaActual = '';
      palabras.forEach(function (palabra) {
        if ((lineaActual + ' ' + palabra).trim().length > maximoCaracteres) {
          lineas.push(lineaActual.trim());
          lineaActual = palabra;
        } else {
          lineaActual = (lineaActual + ' ' + palabra).trim();
        }
      });
      if (lineaActual) { lineas.push(lineaActual); }
      return lineas;
    }

    // Escapa los caracteres &, < y > de un texto para poder meterlo en un SVG sin que se interprete como código.
    function escaparTexto(texto) {
      return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // Colores de las ilustraciones. Cada dibujo lleva su propio fondo oscuro, así que se ve igual en el tema claro y en el oscuro.
    const COLORES_DE_ILUSTRACION = contenidoJSON('es/imagenes-video').COLORES_DE_ILUSTRACION;

    // Texto para una ilustración: centrado en «x», con el tamaño y el color dados. Las tildes y los signos se escriben tal cual; solo se escapan &, < y >.
    function textoDeIlustracion(x, y, contenido, tamano, color, negrita, ancla) {
      return '<text x="' + x + '" y="' + y + textoContenido('text-anchor') + (ancla || 'middle') + textoContenido('font-family-arial-helvetica-sans-serif-font') + tamano + '" ' +
        (negrita ? textoContenido('font-weight-700') : '') + 'fill="' + color + '">' + escaparTexto(contenido) + '</text>';
    }

    // Ilustración de la misión 1: a la izquierda un programa tradicional (una receta con pasos fijos) y a la derecha machine learning (un robot que aprende con ejemplos)
    function dibujarIlustracionComparacion() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push(textoContenido('rect-width-640-height-300-fill') + c.fondo + '"/>');
      // Panel izquierdo: la receta
      partes.push(textoContenido('rect-x-18-y-16-width-290') + c.panel + '" stroke="' + c.cian + textoContenido('stroke-width-3'));
      partes.push(textoDeIlustracion(163, 48, textoContenido('programa-tradicional'), 21, c.cian, true));
      partes.push(textoContenido('rect-x-50-y-62-width-226') + c.papel + '"/>');
      partes.push(textoDeIlustracion(163, 88, 'RECETA', 17, '#7A4B00', true));
      [textoContenido('pon-el-agua'), textoContenido('echa-la-pasta'), textoContenido('espera-10-minutos')].forEach(function (paso, i) {
        const y = 118 + i * 34;
        partes.push(textoContenido('circle-cx-76-cy') + (y - 5) + textoContenido('r-13-fill') + c.magenta + '"/>');
        partes.push(textoDeIlustracion(76, y, String(i + 1), 16, '#FFFFFF', true));
        partes.push(textoDeIlustracion(98, y, paso, 17, c.tinta, false, 'start'));
      });
      partes.push(textoDeIlustracion(163, 254, textoContenido('reglas-fijas-paso-a-paso'), 18, c.texto, false));
      // Centro: «contra»
      partes.push(textoContenido('circle-cx-320-cy-150-r-24') + c.magenta + '"/>');
      partes.push(textoDeIlustracion(320, 158, 'VS', 21, '#FFFFFF', true));
      // Panel derecho: el robot que aprende con ejemplos
      partes.push(textoContenido('rect-x-332-y-16-width-290') + c.panel + '" stroke="' + c.lima + textoContenido('stroke-width-3'));
      partes.push(textoDeIlustracion(477, 48, textoContenido('machine-learning'), 21, c.lima, true));
      ['🐱', '🐱', '🐶'].forEach(function (animal, i) {
        const x = 361 + i * 85;
        partes.push('<rect x="' + x + textoContenido('y-62-width-62-height-62-rx') + c.papel + '"/>');
        partes.push('<text x="' + (x + 31) + textoContenido('y-106-text-anchor-middle-font-size') + animal + '</text>');
        partes.push('<circle cx="' + (x + 54) + textoContenido('cy-70-r-9-fill') + c.verde + '"/>');
        partes.push('<path d="M' + (x + 50) + textoContenido('trozo-70-l3-3-l6-7-fill-none-stroke-0b3d24-stroke-widt'));
      });
      partes.push(textoContenido('path-d-m477-130-v22-m-8') + c.texto + textoContenido('stroke-width-4-stroke-linecap-round-stroke'));
      // Robot: antena, cabeza con ojos y sonrisa, y cuerpo
      partes.push(textoContenido('line-x1-477-y1-160-x2-477') + c.lima + textoContenido('stroke-width-4-circle-cx-477-cy') + c.amarillo + '"/>');
      partes.push(textoContenido('rect-x-447-y-170-width-60') + c.lima + '"/>');
      partes.push(textoContenido('circle-cx-465-cy-188-r-6') + c.tinta + textoContenido('circle-cx-489-cy-188-r-6') + c.tinta + '"/>');
      partes.push(textoContenido('path-d-m465-200-q12-8-24') + c.tinta + textoContenido('stroke-width-3-stroke-linecap-round'));
      partes.push(textoContenido('trozo-rect-x-456-y-214-width-42-height-18-rx-6-fill-8f'));
      partes.push(textoDeIlustracion(477, 258, textoContenido('aprende-mirando-ejemplos'), 18, c.texto, false));
      return textoContenido('trozo-svg-xmlns-http-www-w3-org-2000-svg-viewbox-0-0-6') + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 2: una instrucción escrita («un dragón cocinero bailando») que la IA convierte en una imagen
    function dibujarIlustracionInstruccion() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push(textoContenido('rect-width-640-height-300-fill') + c.fondo + '"/>');
      // Tarjeta de la instrucción
      partes.push(textoDeIlustracion(150, 34, textoContenido('1-tu-escribes-la-instruccion'), 18, c.cian, true));
      partes.push(textoContenido('trozo-rect-x-24-y-52-width-252-height-168-rx-16-fill-f'));
      partes.push(textoDeIlustracion(44, 82, textoContenido('instruccion-prompt'), 15, '#4A4A66', false, 'start'));
      partes.push(textoDeIlustracion(44, 124, textoContenido('un-dragon'), 25, c.tinta, true, 'start'));
      partes.push(textoDeIlustracion(44, 156, 'cocinero', 25, c.tinta, true, 'start'));
      partes.push(textoDeIlustracion(44, 188, 'bailando»', 25, c.tinta, true, 'start'));
      partes.push(textoContenido('rect-x-160-y-170-width-3') + c.magenta + '"/>');
      // Flecha con la IA en medio
      partes.push(textoContenido('path-d-m284-136-h72-stroke') + c.lima + textoContenido('stroke-width-6-stroke-linecap-round-path') + c.lima + textoContenido('stroke-width-6-stroke-linecap-round-stroke'));
      partes.push(textoContenido('rect-x-296-y-86-width-52') + c.magenta + '"/>');
      partes.push(textoDeIlustracion(322, 108, 'IA', 20, '#FFFFFF', true));
      // La imagen que crea: un dragón con gorro de cocinero bailando
      partes.push(textoDeIlustracion(496, 34, textoContenido('2-la-ia-crea-la-imagen'), 18, c.lima, true));
      partes.push(textoContenido('trozo-clippath-id-marco-rect-x-372-y-48-width-248-heig'));
      partes.push(textoContenido('trozo-g-clip-path-url-marco-rect-x-372-y-48-width-248'));
      partes.push(textoContenido('trozo-path-d-m452-176-q-40-4-52-36-fill-none-stroke-4c'));
      partes.push(textoContenido('trozo-path-d-m470-150-l-34-36-l60-16-z-fill-2fb44a'));
      partes.push(textoContenido('trozo-line-x1-478-y1-196-x2-468-y2-224-stroke-4cd964-s'));
      partes.push(textoContenido('trozo-ellipse-cx-496-cy-170-rx-50-ry-34-fill-4cd964-el'));
      partes.push(textoContenido('trozo-circle-cx-540-cy-140-r-24-fill-4cd964-ellipse-cx'));
      partes.push(textoContenido('trozo-circle-cx-546-cy-133-r-5-fill-ffffff-circle-cx-5'));
      partes.push(textoContenido('trozo-circle-cx-524-cy-104-r-10-fill-ffffff-circle-cx'));
      partes.push(textoContenido('trozo-rect-x-402-y-196-width-46-height-28-rx-7-fill-6b'));
      partes.push(textoContenido('trozo-path-d-m414-188-q-6-12-0-22-m426-188-q-6-12-0-22'));
      partes.push(textoContenido('text-x-590-y-116-font-size') + c.magenta + textoContenido('text-x-392-y-100-font-size') + c.magenta + '">♫</text></g>');
      partes.push(textoDeIlustracion(322, 276, textoContenido('cuantas-mas-pistas-claras-mas-se-parece'), 16, c.texto, false));
      return textoContenido('trozo-svg-xmlns-http-www-w3-org-2000-svg-viewbox-0-0-6') + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 3: un robot muy seguro de sí mismo que da un dato inventado
    function dibujarIlustracionAlucinacion() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push(textoContenido('rect-width-640-height-300-fill') + c.fondo + '"/>');
      // Robot con gafas de sol y gesto de seguridad
      partes.push(textoContenido('line-x1-110-y1-64-x2-110') + c.lima + textoContenido('stroke-width-5-circle-cx-110-cy') + c.amarillo + '"/>');
      partes.push(textoContenido('rect-x-52-y-84-width-116') + c.lima + '"/>');
      partes.push(textoContenido('trozo-rect-x-64-y-110-width-40-height-24-rx-8-fill-141'));
      partes.push(textoContenido('path-d-m80-154-q30-24-60') + c.tinta + textoContenido('stroke-width-5-stroke-linecap-round'));
      partes.push(textoContenido('circle-cx-168-cy-206-r-13') + c.lima + textoContenido('rect-x-164-y-190-width-9') + c.lima + '"/>');
      // Pregunta de la persona
      partes.push(textoContenido('rect-x-236-y-20-width-384') + c.cian + '"/>');
      partes.push(textoDeIlustracion(428, 50, textoContenido('cuantos-huesos-tiene-un-gato'), 21, '#0B2A33', true));
      // Respuesta del robot, dicha con total seguridad
      partes.push(textoContenido('trozo-path-d-m196-130-l36-10-v34-z-fill-f4f4fa-rect-x'));
      partes.push(textoDeIlustracion(423, 128, textoContenido('tiene-exactamente'), 27, c.tinta, true));
      partes.push(textoDeIlustracion(423, 168, '412 huesos.', 33, '#B3243A', true));
      // Sello de «inventado»
      partes.push(textoContenido('rect-x-318-y-204-width-244') + c.rojo + textoContenido('stroke-width-5'));
      partes.push(textoContenido('trozo-g-transform-rotate-6-440-224') + textoDeIlustracion(440, 233, textoContenido('dato-inventado'), 24, c.rojo, true) + '</g>');
      partes.push(textoDeIlustracion(400, 280, textoContenido('lo-dice-muy-seguro-pero-no-cita'), 16, c.texto, false));
      return textoContenido('trozo-svg-xmlns-http-www-w3-org-2000-svg-viewbox-0-0-6') + partes.join('') + '</svg>';
    }

    // Dibuja un retrato sencillo dentro de un marco. Si «falso» es verdadero, el retrato lleva los fallos típicos de una imagen hecha con IA:
    // seis dedos, pendientes distintos y letras raras en la camiseta.
    function dibujarRetrato(x, falso, identificador) {
      const c = COLORES_DE_ILUSTRACION;
      const cx = x + 140;
      const p = [];
      p.push(textoContenido('clippath-id') + identificador + '"><rect x="' + x + textoContenido('y-46-width-280-height-196-rx'));
      p.push(textoContenido('g-clip-path-url') + identificador + ')"><rect x="' + x + textoContenido('y-46-width-280-height-196-fill'));
      p.push('<ellipse cx="' + cx + textoContenido('cy-236-rx-78-ry-44-fill') + (cx - 12) + textoContenido('y-170-width-24-height-26-fill'));
      p.push('<ellipse cx="' + cx + textoContenido('cy-140-rx-37-ry-43-fill'));
      p.push('<path d="M' + (cx - 40) + ' 132 Q' + (cx - 40) + ' 84 ' + cx + ' 86 Q' + (cx + 40) + ' 84 ' + (cx + 40) + ' 132 Q' + (cx + 22) + ' 108 ' + (cx - 4) + ' 110 Q' + (cx - 26) + ' 112 ' + (cx - 40) + textoContenido('trozo-132-z-fill-3a2a20'));
      p.push('<circle cx="' + (cx - 15) + textoContenido('cy-142-r-4-fill-222222-circle') + (cx + 15) + textoContenido('cy-142-r-4-fill-222222'));
      p.push('<path d="M' + (cx - 14) + ' 160 Q' + cx + ' 173 ' + (cx + 14) + textoContenido('trozo-160-fill-none-stroke-7a2e2e-stroke-width-3-strok'));
      // Pendientes: iguales en la imagen real y distintos en la falsa
      p.push('<circle cx="' + (cx - 38) + textoContenido('cy-160-r-5-fill') + c.amarillo + '"/>');
      p.push(falso ? '<rect x="' + (cx + 31) + textoContenido('y-154-width-14-height-14-fill') + c.rojo + textoContenido('transform-rotate-20') + (cx + 38) + ' 161)"/>' : '<circle cx="' + (cx + 38) + textoContenido('cy-160-r-5-fill') + c.amarillo + '"/>');
      // Letras de la camiseta
      p.push('<text x="' + cx + textoContenido('y-226-text-anchor-middle-font-family') + (falso ? 'HQL4Ã' : 'HOLA') + '</text>');
      // Mano que saluda: cinco dedos en la real y seis en la falsa
      const dedos = falso ? 6 : 5;
      p.push('<circle cx="' + (cx + 88) + textoContenido('cy-196-r-15-fill-f2c29b'));
      for (let i = 0; i < dedos; i++) {
        const angulo = (-60 + (120 / (dedos - 1)) * i) * Math.PI / 180;
        p.push('<line x1="' + (cx + 88) + textoContenido('y1-190-x2') + Math.round(cx + 88 + Math.sin(angulo) * 34) + '" y2="' + Math.round(190 - Math.cos(angulo) * 34) + textoContenido('stroke-f2c29b-stroke-width-7-stroke-linecap'));
      }
      p.push('</g>');
      return p.join('');
    }

    // Ilustración de la misión 4: una imagen real al lado de otra ultrafalsa, con los fallos señalados
    function dibujarIlustracionUltrafalso() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push(textoContenido('rect-width-640-height-300-fill') + c.fondo + '"/>');
      partes.push(textoDeIlustracion(164, 32, 'REAL', 21, c.verde, true));
      partes.push(textoDeIlustracion(476, 32, textoContenido('falsa-hecha-con-ia'), 21, c.rojo, true));
      partes.push(dibujarRetrato(24, false, 'marcoReal'));
      partes.push(dibujarRetrato(336, true, 'marcoFalso'));
      partes.push(textoContenido('rect-x-24-y-46-width-280') + c.verde + textoContenido('stroke-width-4-rect-x-336-y') + c.rojo + textoContenido('stroke-width-4'));
      // Señales de los fallos en la imagen falsa: 1 dedos, 2 pendientes, 3 letras
      const marcas = [[564, 160, 40, 36], [438, 160, 11, 11], [514, 160, 11, 11], [476, 226, 36, 14]];
      marcas.forEach(function (marca) {
        partes.push('<ellipse cx="' + marca[0] + '" cy="' + marca[1] + '" rx="' + marca[2] + '" ry="' + marca[3] + textoContenido('fill-none-stroke') + c.amarillo + textoContenido('stroke-width-3-5-stroke-dasharray-6'));
      });
      [[600, 118, '1'], [536, 142, '2'], [520, 212, '3']].forEach(function (insignia) {
        partes.push('<circle cx="' + insignia[0] + '" cy="' + insignia[1] + textoContenido('r-11-fill') + c.amarillo + '"/>' + textoDeIlustracion(insignia[0], insignia[1] + 5, insignia[2], 15, '#14142B', true));
      });
      partes.push(textoDeIlustracion(320, 272, textoContenido('dedos-de-mas-pendientes-distintos-letras-raras'), 17, c.texto, false));
      partes.push(textoDeIlustracion(320, 292, textoContenido('pero-ojo-cada-vez-fallan-menos-mira'), 14, '#B4B8E0', false));
      return textoContenido('trozo-svg-xmlns-http-www-w3-org-2000-svg-viewbox-0-0-6') + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 5: una red neuronal (capas de círculos unidos por líneas) con la entrada a la izquierda, la salida a la derecha y los parámetros en las líneas
    function dibujarIlustracionRedNeuronal() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push(textoContenido('rect-width-640-height-300-fill') + c.fondo + '"/>');
      partes.push(textoDeIlustracion(320, 30, textoContenido('una-red-neuronal'), 21, c.cian, true));
      const capas = [{ x: 175, ys: [95, 150, 205] }, { x: 275, ys: [75, 125, 175, 225] }, { x: 375, ys: [75, 125, 175, 225] }, { x: 475, ys: [115, 185] }];
      // Líneas: cada neurona se une con todas las de la capa siguiente. El grosor cambia de una a otra para que se vea que cada línea lleva su propio número.
      for (let i = 0; i < capas.length - 1; i++) {
        capas[i].ys.forEach(function (y1, a) {
          capas[i + 1].ys.forEach(function (y2, b) {
            const grosor = 1 + ((a * 3 + b * 5 + i) % 4) * 0.7;
            partes.push('<line x1="' + capas[i].x + '" y1="' + y1 + '" x2="' + capas[i + 1].x + '" y2="' + y2 + '" stroke="' + c.cian + textoContenido('stroke-opacity-0-5-stroke-width') + grosor + '"/>');
          });
        });
      }
      // Etiquetas con el valor de algunos parámetros (los números internos que se ajustan al entrenar)
      [[225, 85, '0,8'], [225, 138, '-0,3'], [325, 150, '1,2'], [425, 205, '0,5']].forEach(function (marca) {
        partes.push('<rect x="' + (marca[0] - 19) + '" y="' + (marca[1] - 11) + textoContenido('width-38-height-22-rx-11-fill') + c.amarillo + '"/>' + textoDeIlustracion(marca[0], marca[1] + 5, marca[2], 14, '#14142B', true));
      });
      capas.forEach(function (capa, i) {
        capa.ys.forEach(function (y, posicion) {
          const resaltada = (i === 3 && posicion === 0);
          partes.push('<circle cx="' + capa.x + '" cy="' + y + textoContenido('r-14-fill') + (resaltada ? c.lima : c.panel) + '" stroke="' + (resaltada ? c.lima : c.texto) + textoContenido('stroke-width-2-5'));
        });
      });
      ['enlace', '«gratis»', 'prisa'].forEach(function (pista, i) { partes.push(textoDeIlustracion(153, capas[0].ys[i] + 5, pista, 16, c.texto, false, 'end')); });
      partes.push(textoDeIlustracion(497, 121, 'Spam 92 %', 18, c.lima, true, 'start'));
      partes.push(textoDeIlustracion(497, 191, textoContenido('no-spam-8'), 16, c.texto, false, 'start'));
      partes.push(textoDeIlustracion(175, 258, 'Entrada', 15, '#B4B8E0', false));
      partes.push(textoDeIlustracion(325, 258, textoContenido('capas-ocultas'), 15, '#B4B8E0', false));
      partes.push(textoDeIlustracion(475, 258, 'Salida', 15, '#B4B8E0', false));
      partes.push(textoDeIlustracion(320, 285, textoContenido('cada-linea-tiene-un-numero-un-parametro'), 16, c.texto, false));
      return textoContenido('trozo-svg-xmlns-http-www-w3-org-2000-svg-viewbox-0-0-6') + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 8: una frase dividida en tokens (fichas de colores) y la predicción del siguiente token con sus probabilidades
    function dibujarIlustracionTokens() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push(textoContenido('rect-width-640-height-300-fill') + c.fondo + '"/>');
      partes.push(textoDeIlustracion(320, 32, textoContenido('un-modelo-de-lenguaje-lee-tokens'), 21, c.cian, true));
      const fichas = ['El', 'gato', 'dur', 'mió', 'en', 'el', '?'];
      const colores = [c.cian, c.lima, c.amarillo, c.magenta, c.verde, c.cian, null];
      const anchos = fichas.map(function (ficha) { return 22 + 13 * ficha.length; });
      const total = anchos.reduce(function (suma, ancho) { return suma + ancho; }, 0) + 8 * (fichas.length - 1);
      let x = (640 - total) / 2;
      fichas.forEach(function (ficha, i) {
        if (colores[i]) { partes.push('<rect x="' + x + textoContenido('y-56-width') + anchos[i] + textoContenido('height-42-rx-10-fill') + colores[i] + '"/>' + textoDeIlustracion(x + anchos[i] / 2, 84, ficha, 24, '#14142B', true)); }
        else { partes.push('<rect x="' + x + textoContenido('y-56-width') + anchos[i] + textoContenido('height-42-rx-10-fill-none-stroke') + c.texto + textoContenido('stroke-width-3-stroke-dasharray-7-5') + textoDeIlustracion(x + anchos[i] / 2, 86, ficha, 26, c.texto, true)); }
        x += anchos[i] + 8;
      });
      partes.push(textoDeIlustracion(320, 124, textoContenido('cada-ficha-es-un-token-una-palabra'), 16, c.texto, false));
      partes.push(textoDeIlustracion(320, 160, textoContenido('cual-es-el-siguiente-token'), 19, c.amarillo, true));
      [['sofá', 55, c.lima], ['suelo', 25, c.cian], ['jardín', 12, c.cian]].forEach(function (opcion, i) {
        const y = 176 + i * 34;
        partes.push(textoDeIlustracion(196, y + 18, opcion[0], 19, c.texto, true, 'end'));
        partes.push(textoContenido('rect-x-208-y') + y + '" width="' + Math.round(opcion[1] * 3.4) + textoContenido('height-26-rx-8-fill') + opcion[2] + '"/>');
        partes.push(textoDeIlustracion(208 + Math.round(opcion[1] * 3.4) + 10, y + 19, opcion[1] + ' %', 18, c.texto, true, 'start'));
      });
      partes.push(textoDeIlustracion(320, 292, textoContenido('no-consulta-una-base-de-verdades-predice'), 16, c.texto, false));
      return textoContenido('trozo-svg-xmlns-http-www-w3-org-2000-svg-viewbox-0-0-6') + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 9: un mensaje de phishing con sus tres señales de alerta marcadas
    function dibujarIlustracionSuplantacion() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push(textoContenido('rect-width-640-height-300-fill') + c.fondo + '"/>');
      // El mensaje, dentro de la pantalla de un móvil
      partes.push(textoContenido('trozo-rect-x-24-y-16-width-300-height-230-rx-18-fill-f'));
      partes.push(textoContenido('trozo-circle-cx-54-cy-46-r-16-fill-9aa0c0'));
      partes.push(textoDeIlustracion(78, 44, textoContenido('servicio-de-cuentas'), 16, c.tinta, true, 'start'));
      partes.push(textoDeIlustracion(78, 62, textoContenido('mensaje-ahora'), 13, '#4A4A66', false, 'start'));
      partes.push(textoContenido('trozo-rect-x-38-y-80-width-272-height-150-rx-14-fill-d'));
      partes.push(textoDeIlustracion(52, 106, textoContenido('urgente-tu-cuenta'), 18, '#B3243A', true, 'start'));
      partes.push(textoDeIlustracion(52, 128, textoContenido('se-bloquea-hoy'), 18, '#B3243A', true, 'start'));
      partes.push(textoDeIlustracion(52, 156, textoContenido('escribe-aqui-tu'), 17, c.tinta, false, 'start'));
      partes.push(textoDeIlustracion(52, 178, textoContenido('contrasena-para-evitarlo'), 17, c.tinta, false, 'start'));
      partes.push(textoDeIlustracion(52, 210, 'cuenta-segura.xyz/entra', 16, '#1A4FD0', true, 'start'));
      partes.push(textoContenido('trozo-line-x1-52-y1-215-x2-246-y2-215-stroke-1a4fd0-st'));
      // Marcas de las tres señales sobre el mensaje
      [[46, 90, 208, 46, '1'], [46, 163, 240, 20, '2'], [46, 196, 214, 24, '3']].forEach(function (marca) {
        partes.push('<rect x="' + marca[0] + '" y="' + marca[1] + '" width="' + marca[2] + '" height="' + marca[3] + textoContenido('rx-8-fill-none-stroke') + c.amarillo + textoContenido('stroke-width-3-5-stroke-dasharray-6'));
        partes.push('<circle cx="' + (marca[0] + marca[2] + 2) + '" cy="' + (marca[1] + marca[3] / 2) + textoContenido('r-11-fill') + c.amarillo + '"/>' + textoDeIlustracion(marca[0] + marca[2] + 2, marca[1] + marca[3] / 2 + 5, marca[4], 15, '#14142B', true));
      });
      // Las señales explicadas
      partes.push(textoDeIlustracion(484, 44, textoContenido('senales-de-phishing'), 21, c.rojo, true));
      [[textoContenido('prisa-o-amenaza'), '1'], [textoContenido('te-pide-la-contrasena'), '2'], [textoContenido('enlace-raro'), '3']].forEach(function (senal, i) {
        const y = 92 + i * 52;
        partes.push(textoContenido('circle-cx-372-cy') + y + textoContenido('r-15-fill') + c.amarillo + '"/>' + textoDeIlustracion(372, y + 6, senal[1], 17, '#14142B', true));
        partes.push(textoDeIlustracion(398, y + 6, senal[0], 19, c.texto, true, 'start'));
      });
      partes.push(textoContenido('trozo-rect-x-24-y-258-width-592-height-34-rx-10-fill-1'));
      partes.push(textoDeIlustracion(320, 281, textoContenido('no-pinches-pregunta-a-un-adulto-y'), 18, '#FFFFFF', true));
      return textoContenido('trozo-svg-xmlns-http-www-w3-org-2000-svg-viewbox-0-0-6') + partes.join('') + '</svg>';
    }

    // Ilustraciones que se usan cuando el docente no ha subido su propia imagen: cada ruta de la carpeta «imagenes» tiene su dibujo
    const ILUSTRACIONES_DE_RESPALDO = {
      'imagenes/mision1-comparacion.png': dibujarIlustracionComparacion,
      'imagenes/mision2-ejemplo-instruccion.png': dibujarIlustracionInstruccion,
      'imagenes/mision3-alucinacion.png': dibujarIlustracionAlucinacion,
      'imagenes/mision4-ultrafalso.png': dibujarIlustracionUltrafalso,
      'imagenes/mision6-red-neuronal.png': dibujarIlustracionRedNeuronal,
      'imagenes/mision8-tokens.png': dibujarIlustracionTokens,
      'imagenes/mision9-phishing.png': dibujarIlustracionSuplantacion
    };

    // Si una imagen no carga (porque el docente no ha subido la suya), se sustituye por la ilustración de esa imagen; si no hay ilustración, por un recuadro con su descripción
    function usarImagenDeRespaldo(imagen) {
      if (imagen.getAttribute('data-respaldo-usado') === 'si') { return; }
      imagen.setAttribute('data-respaldo-usado', 'si');

      const ilustracion = ILUSTRACIONES_DE_RESPALDO[imagen.getAttribute('data-imagen-docente')];
      if (ilustracion) {
        imagen.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ilustracion());
        return;
      }

      const descripcion = imagen.getAttribute('alt') || 'Ilustración';
      const lineas = dividirEnLineas(descripcion, 30);
      const altoLinea = 34;
      const inicioY = 150 - ((lineas.length - 1) * altoLinea) / 2 + 12;

      const temaOscuro = (document.documentElement.getAttribute('data-tema') !== 'claro');
      const colorFondo = temaOscuro ? '#1B2257' : '#DCE8FF';
      const colorTexto = temaOscuro ? '#E8EDFF' : '#17267A';
      let textosSvg = '';
      lineas.forEach(function (linea, posicion) {
        textosSvg += textoContenido('text-x-320-y') + (inicioY + posicion * altoLinea) + textoContenido('text-anchor-middle') +
          textoContenido('font-family-arial-sans-serif-font-size') + colorTexto + '">' + escaparTexto(linea) + '</text>';
      });

      const svg =
        textoContenido('trozo-svg-xmlns-http-www-w3-org-2000-svg-viewbox-0-0-6') +
          textoContenido('rect-width-640-height-300-fill') + colorFondo + '"/>' +
          textoContenido('rect-x-10-y-10-width-620') + colorTexto + textoContenido('stroke-width-4-stroke-dasharray-14-10') +
          textoContenido('trozo-text-x-320-y-64-text-anchor-middle-font-size-44') +
          textosSvg +
        '</svg>';

      imagen.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    // Crea una imagen (por ejemplo, para una pregunta de examen) que usa la ilustración de respaldo si el docente no ha subido la suya a «imagenes»
    function crearImagenDeIlustracion(ruta, descripcion) {
      const imagen = document.createElement('img');
      imagen.alt = descripcion;
      imagen.width = 640;
      imagen.height = 300;
      imagen.setAttribute('data-imagen-docente', ruta);
      imagen.addEventListener('error', function () { usarImagenDeRespaldo(imagen); });
      imagen.src = ruta;
      return imagen;
    }

    // Prepara las imágenes: si la imagen de la carpeta «imagenes» no existe, se dibuja un respaldo con su descripción
    function prepararImagenes() {
      document.querySelectorAll('img[data-imagen-docente]').forEach(function (imagen) {
        imagen.addEventListener('error', function () { usarImagenDeRespaldo(imagen); });

        // Si la imagen ya falló antes de llegar aquí, se aplica el respaldo ahora mismo
        if (imagen.complete && imagen.naturalWidth === 0) { usarImagenDeRespaldo(imagen); }
      });
    }

    /* =====================================================================
       17. VENTANA DEL VÍDEO Y EXPLICACIÓN EN DIAPOSITIVAS
       ===================================================================== */

    const ventanaVideo = document.getElementById('ventana-video');
    const zonaHistoria = document.getElementById('historia-animada');
    const listaDiapositivas = document.querySelectorAll('.diapositiva');
    const botonAnterior = document.getElementById('boton-diapositiva-anterior');
    const botonSiguienteDiapositiva = document.getElementById('boton-diapositiva-siguiente');
    const botonReproducirHistoria = document.getElementById('boton-reproducir-historia');
    const indicadorDiapositiva = document.getElementById('indicador-diapositiva');

    let indiceDiapositiva = 0;
    let temporizadorHistoria = null;

    // Abre la ventana de la explicación animada. La explicación oficial son las diapositivas: no se pide ningún archivo de vídeo
    // (así no hay peticiones fallidas). Para añadir un vídeo en el futuro, ver la guía docente.
    function abrirVentanaVideo() {
      if (typeof ventanaVideo.showModal === 'function') {
        ventanaVideo.showModal();
      } else {
        ventanaVideo.setAttribute('open', '');
      }
      zonaHistoria.hidden = false;
      mostrarDiapositiva(0);
    }

    // Cierra la ventana de la explicación animada.
    function cerrarVentanaVideo() {
      if (typeof ventanaVideo.close === 'function') {
        ventanaVideo.close();
      } else {
        ventanaVideo.removeAttribute('open');
      }
      alCerrarVentana();
    }

    // Al cerrarse la ventana, detiene el avance de las diapositivas.
    function alCerrarVentana() {
      detenerHistoria();
    }

    // Muestra la diapositiva indicada (el índice se limita a las que existen) y marca como activa solo esa.
    function mostrarDiapositiva(nuevoIndice) {
      indiceDiapositiva = Math.max(0, Math.min(listaDiapositivas.length - 1, nuevoIndice));
      listaDiapositivas.forEach(function (diapositiva, posicion) {
        diapositiva.classList.toggle('activa', posicion === indiceDiapositiva);
      });
      botonAnterior.disabled = (indiceDiapositiva === 0);
      botonSiguienteDiapositiva.disabled = (indiceDiapositiva === listaDiapositivas.length - 1);
      indicadorDiapositiva.textContent = 'Diapositiva ' + (indiceDiapositiva + 1) + ' de ' + listaDiapositivas.length;
    }

    // Detiene el avance automático de las diapositivas.
    function detenerHistoria() {
      if (temporizadorHistoria !== null) {
        window.clearInterval(temporizadorHistoria);
        temporizadorHistoria = null;
      }
      botonReproducirHistoria.textContent = textoContenido('reproducir-historia');
    }

    // Pausa o reanuda el avance automático de las diapositivas.
    function alternarReproduccionHistoria() {
      if (temporizadorHistoria !== null) {
        detenerHistoria();
        return;
      }
      if (indiceDiapositiva === listaDiapositivas.length - 1) { mostrarDiapositiva(0); }
      botonReproducirHistoria.textContent = textoContenido('pausar-historia');
      temporizadorHistoria = window.setInterval(function () {
        if (indiceDiapositiva >= listaDiapositivas.length - 1) {
          detenerHistoria();
          botonReproducirHistoria.textContent = textoContenido('ver-otra-vez');
          return;
        }
        mostrarDiapositiva(indiceDiapositiva + 1);
      }, 7000);
    }

