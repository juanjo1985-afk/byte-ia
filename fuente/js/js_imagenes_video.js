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
    const COLORES_DE_ILUSTRACION = { fondo: '#1B2257', panel: '#232C6B', texto: '#E8EDFF', lima: '#B8FF3C', cian: '#35E0FF', magenta: '#FF3D81', amarillo: '#FFD23F', rojo: '#FF5468', verde: '#5FE39A', papel: '#FFF6D6', tinta: '#2A2A44' };

    // Texto para una ilustración: centrado en «x», con el tamaño y el color dados. Las tildes y los signos se escriben tal cual; solo se escapan &, < y >.
    function textoDeIlustracion(x, y, contenido, tamano, color, negrita, ancla) {
      return '<text x="' + x + '" y="' + y + '" text-anchor="' + (ancla || 'middle') + '" font-family="Arial, Helvetica, sans-serif" font-size="' + tamano + '" ' +
        (negrita ? 'font-weight="700" ' : '') + 'fill="' + color + '">' + escaparTexto(contenido) + '</text>';
    }

    // Ilustración de la misión 1: a la izquierda un programa tradicional (una receta con pasos fijos) y a la derecha machine learning (un robot que aprende con ejemplos)
    function dibujarIlustracionComparacion() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push('<rect width="640" height="300" fill="' + c.fondo + '"/>');
      // Panel izquierdo: la receta
      partes.push('<rect x="18" y="16" width="290" height="268" rx="18" fill="' + c.panel + '" stroke="' + c.cian + '" stroke-width="3"/>');
      partes.push(textoDeIlustracion(163, 48, 'Programa tradicional', 21, c.cian, true));
      partes.push('<rect x="50" y="62" width="226" height="156" rx="10" fill="' + c.papel + '"/>');
      partes.push(textoDeIlustracion(163, 88, 'RECETA', 17, '#7A4B00', true));
      ['Pon el agua', 'Echa la pasta', 'Espera 10 minutos'].forEach(function (paso, i) {
        const y = 118 + i * 34;
        partes.push('<circle cx="76" cy="' + (y - 5) + '" r="13" fill="' + c.magenta + '"/>');
        partes.push(textoDeIlustracion(76, y, String(i + 1), 16, '#FFFFFF', true));
        partes.push(textoDeIlustracion(98, y, paso, 17, c.tinta, false, 'start'));
      });
      partes.push(textoDeIlustracion(163, 254, 'Reglas fijas, paso a paso', 18, c.texto, false));
      // Centro: «contra»
      partes.push('<circle cx="320" cy="150" r="24" fill="' + c.magenta + '"/>');
      partes.push(textoDeIlustracion(320, 158, 'VS', 21, '#FFFFFF', true));
      // Panel derecho: el robot que aprende con ejemplos
      partes.push('<rect x="332" y="16" width="290" height="268" rx="18" fill="' + c.panel + '" stroke="' + c.lima + '" stroke-width="3"/>');
      partes.push(textoDeIlustracion(477, 48, 'Machine learning', 21, c.lima, true));
      ['🐱', '🐱', '🐶'].forEach(function (animal, i) {
        const x = 361 + i * 85;
        partes.push('<rect x="' + x + '" y="62" width="62" height="62" rx="10" fill="' + c.papel + '"/>');
        partes.push('<text x="' + (x + 31) + '" y="106" text-anchor="middle" font-size="36">' + animal + '</text>');
        partes.push('<circle cx="' + (x + 54) + '" cy="70" r="9" fill="' + c.verde + '"/>');
        partes.push('<path d="M' + (x + 50) + ' 70 l3 3 l6 -7" fill="none" stroke="#0B3D24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>');
      });
      partes.push('<path d="M477 130 v22 m-8 -8 l8 8 l8 -8" fill="none" stroke="' + c.texto + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>');
      // Robot: antena, cabeza con ojos y sonrisa, y cuerpo
      partes.push('<line x1="477" y1="160" x2="477" y2="170" stroke="' + c.lima + '" stroke-width="4"/><circle cx="477" cy="160" r="5" fill="' + c.amarillo + '"/>');
      partes.push('<rect x="447" y="170" width="60" height="42" rx="10" fill="' + c.lima + '"/>');
      partes.push('<circle cx="465" cy="188" r="6" fill="' + c.tinta + '"/><circle cx="489" cy="188" r="6" fill="' + c.tinta + '"/>');
      partes.push('<path d="M465 200 q12 8 24 0" fill="none" stroke="' + c.tinta + '" stroke-width="3" stroke-linecap="round"/>');
      partes.push('<rect x="456" y="214" width="42" height="18" rx="6" fill="#8FD61F"/>');
      partes.push(textoDeIlustracion(477, 258, 'Aprende mirando ejemplos', 18, c.texto, false));
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">' + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 2: una instrucción escrita («un dragón cocinero bailando») que la IA convierte en una imagen
    function dibujarIlustracionInstruccion() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push('<rect width="640" height="300" fill="' + c.fondo + '"/>');
      // Tarjeta de la instrucción
      partes.push(textoDeIlustracion(150, 34, '1. Tú escribes la instrucción', 18, c.cian, true));
      partes.push('<rect x="24" y="52" width="252" height="168" rx="16" fill="#F4F4FA"/>');
      partes.push(textoDeIlustracion(44, 82, 'Instrucción (prompt):', 15, '#4A4A66', false, 'start'));
      partes.push(textoDeIlustracion(44, 124, '«Un dragón', 25, c.tinta, true, 'start'));
      partes.push(textoDeIlustracion(44, 156, 'cocinero', 25, c.tinta, true, 'start'));
      partes.push(textoDeIlustracion(44, 188, 'bailando»', 25, c.tinta, true, 'start'));
      partes.push('<rect x="160" y="170" width="3" height="22" fill="' + c.magenta + '"/>');
      // Flecha con la IA en medio
      partes.push('<path d="M284 136 h72" stroke="' + c.lima + '" stroke-width="6" stroke-linecap="round"/><path d="M344 120 l18 16 l-18 16" fill="none" stroke="' + c.lima + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>');
      partes.push('<rect x="296" y="86" width="52" height="30" rx="15" fill="' + c.magenta + '"/>');
      partes.push(textoDeIlustracion(322, 108, 'IA', 20, '#FFFFFF', true));
      // La imagen que crea: un dragón con gorro de cocinero bailando
      partes.push(textoDeIlustracion(496, 34, '2. La IA crea la imagen', 18, c.lima, true));
      partes.push('<clipPath id="marco"><rect x="372" y="48" width="248" height="190" rx="14"/></clipPath>');
      partes.push('<g clip-path="url(#marco)"><rect x="372" y="48" width="248" height="190" fill="#8FD3FF"/><rect x="372" y="200" width="248" height="40" fill="#6BCB77"/>');
      partes.push('<path d="M452 176 q-40 -4 -52 -36" fill="none" stroke="#4CD964" stroke-width="14" stroke-linecap="round"/>');
      partes.push('<path d="M470 150 l-34 -36 l60 16 z" fill="#2FB44A"/>');
      partes.push('<line x1="478" y1="196" x2="468" y2="224" stroke="#4CD964" stroke-width="11" stroke-linecap="round"/><line x1="514" y1="196" x2="526" y2="222" stroke="#4CD964" stroke-width="11" stroke-linecap="round"/>');
      partes.push('<ellipse cx="496" cy="170" rx="50" ry="34" fill="#4CD964"/><ellipse cx="496" cy="180" rx="32" ry="20" fill="#B9F5B0"/>');
      partes.push('<circle cx="540" cy="140" r="24" fill="#4CD964"/><ellipse cx="558" cy="148" rx="14" ry="10" fill="#4CD964"/>');
      partes.push('<circle cx="546" cy="133" r="5" fill="#FFFFFF"/><circle cx="547" cy="134" r="2.5" fill="#222222"/><path d="M548 152 q8 6 14 -2" fill="none" stroke="#1B6B2E" stroke-width="2.5" stroke-linecap="round"/>');
      partes.push('<circle cx="524" cy="104" r="10" fill="#FFFFFF"/><circle cx="541" cy="98" r="12" fill="#FFFFFF"/><circle cx="558" cy="104" r="10" fill="#FFFFFF"/><rect x="522" y="104" width="38" height="16" fill="#FFFFFF"/><rect x="522" y="115" width="38" height="5" fill="#D9D9E6"/>');
      partes.push('<rect x="402" y="196" width="46" height="28" rx="7" fill="#6B7280"/><ellipse cx="425" cy="196" rx="23" ry="6" fill="#4B5563"/>');
      partes.push('<path d="M414 188 q-6 -12 0 -22 M426 188 q-6 -12 0 -22 M438 188 q-6 -12 0 -22" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.8"/>');
      partes.push('<text x="590" y="116" font-size="26" fill="' + c.magenta + '">♪</text><text x="392" y="100" font-size="22" fill="' + c.magenta + '">♫</text></g>');
      partes.push(textoDeIlustracion(322, 276, 'Cuantas más pistas claras, más se parece a lo que imaginas', 16, c.texto, false));
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">' + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 3: un robot muy seguro de sí mismo que da un dato inventado
    function dibujarIlustracionAlucinacion() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push('<rect width="640" height="300" fill="' + c.fondo + '"/>');
      // Robot con gafas de sol y gesto de seguridad
      partes.push('<line x1="110" y1="64" x2="110" y2="84" stroke="' + c.lima + '" stroke-width="5"/><circle cx="110" cy="62" r="7" fill="' + c.amarillo + '"/>');
      partes.push('<rect x="52" y="84" width="116" height="96" rx="22" fill="' + c.lima + '"/>');
      partes.push('<rect x="64" y="110" width="40" height="24" rx="8" fill="#14142B"/><rect x="116" y="110" width="40" height="24" rx="8" fill="#14142B"/><rect x="102" y="118" width="16" height="5" fill="#14142B"/>');
      partes.push('<path d="M80 154 q30 24 60 0" fill="none" stroke="' + c.tinta + '" stroke-width="5" stroke-linecap="round"/>');
      partes.push('<rect x="64" y="184" width="92" height="64" rx="14" fill="#8FD61F"/><circle cx="168" cy="206" r="13" fill="' + c.lima + '"/><rect x="164" y="190" width="9" height="20" rx="4" fill="' + c.lima + '"/>');
      // Pregunta de la persona
      partes.push('<rect x="236" y="20" width="384" height="46" rx="16" fill="' + c.cian + '"/>');
      partes.push(textoDeIlustracion(428, 50, '¿Cuántos huesos tiene un gato?', 21, '#0B2A33', true));
      // Respuesta del robot, dicha con total seguridad
      partes.push('<path d="M196 130 l36 -10 v34 z" fill="#F4F4FA"/><rect x="226" y="84" width="394" height="108" rx="18" fill="#F4F4FA"/>');
      partes.push(textoDeIlustracion(423, 128, 'Tiene exactamente', 27, c.tinta, true));
      partes.push(textoDeIlustracion(423, 168, '412 huesos.', 33, '#B3243A', true));
      // Sello de «inventado»
      partes.push('<g transform="rotate(-6 440 224)"><rect x="318" y="204" width="244" height="40" rx="8" fill="none" stroke="' + c.rojo + '" stroke-width="5"/></g>');
      partes.push('<g transform="rotate(-6 440 224)">' + textoDeIlustracion(440, 233, 'DATO INVENTADO', 24, c.rojo, true) + '</g>');
      partes.push(textoDeIlustracion(400, 280, 'Lo dice muy seguro, pero no cita ninguna fuente: ¡comprueba!', 16, c.texto, false));
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">' + partes.join('') + '</svg>';
    }

    // Dibuja un retrato sencillo dentro de un marco. Si «falso» es verdadero, el retrato lleva los fallos típicos de una imagen hecha con IA:
    // seis dedos, pendientes distintos y letras raras en la camiseta.
    function dibujarRetrato(x, falso, identificador) {
      const c = COLORES_DE_ILUSTRACION;
      const cx = x + 140;
      const p = [];
      p.push('<clipPath id="' + identificador + '"><rect x="' + x + '" y="46" width="280" height="196" rx="12"/></clipPath>');
      p.push('<g clip-path="url(#' + identificador + ')"><rect x="' + x + '" y="46" width="280" height="196" fill="#CFE8FF"/>');
      p.push('<ellipse cx="' + cx + '" cy="236" rx="78" ry="44" fill="#3B6FE0"/><rect x="' + (cx - 12) + '" y="170" width="24" height="26" fill="#F2C29B"/>');
      p.push('<ellipse cx="' + cx + '" cy="140" rx="37" ry="43" fill="#F2C29B"/>');
      p.push('<path d="M' + (cx - 40) + ' 132 Q' + (cx - 40) + ' 84 ' + cx + ' 86 Q' + (cx + 40) + ' 84 ' + (cx + 40) + ' 132 Q' + (cx + 22) + ' 108 ' + (cx - 4) + ' 110 Q' + (cx - 26) + ' 112 ' + (cx - 40) + ' 132 Z" fill="#3A2A20"/>');
      p.push('<circle cx="' + (cx - 15) + '" cy="142" r="4" fill="#222222"/><circle cx="' + (cx + 15) + '" cy="142" r="4" fill="#222222"/>');
      p.push('<path d="M' + (cx - 14) + ' 160 Q' + cx + ' 173 ' + (cx + 14) + ' 160" fill="none" stroke="#7A2E2E" stroke-width="3" stroke-linecap="round"/>');
      // Pendientes: iguales en la imagen real y distintos en la falsa
      p.push('<circle cx="' + (cx - 38) + '" cy="160" r="5" fill="' + c.amarillo + '"/>');
      p.push(falso ? '<rect x="' + (cx + 31) + '" y="154" width="14" height="14" fill="' + c.rojo + '" transform="rotate(20 ' + (cx + 38) + ' 161)"/>' : '<circle cx="' + (cx + 38) + '" cy="160" r="5" fill="' + c.amarillo + '"/>');
      // Letras de la camiseta
      p.push('<text x="' + cx + '" y="226" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="#FFFFFF">' + (falso ? 'HQL4Ã' : 'HOLA') + '</text>');
      // Mano que saluda: cinco dedos en la real y seis en la falsa
      const dedos = falso ? 6 : 5;
      p.push('<circle cx="' + (cx + 88) + '" cy="196" r="15" fill="#F2C29B"/>');
      for (let i = 0; i < dedos; i++) {
        const angulo = (-60 + (120 / (dedos - 1)) * i) * Math.PI / 180;
        p.push('<line x1="' + (cx + 88) + '" y1="190" x2="' + Math.round(cx + 88 + Math.sin(angulo) * 34) + '" y2="' + Math.round(190 - Math.cos(angulo) * 34) + '" stroke="#F2C29B" stroke-width="7" stroke-linecap="round"/>');
      }
      p.push('</g>');
      return p.join('');
    }

    // Ilustración de la misión 4: una imagen real al lado de otra falsa (deepfake), con los fallos señalados
    function dibujarIlustracionUltrafalso() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push('<rect width="640" height="300" fill="' + c.fondo + '"/>');
      partes.push(textoDeIlustracion(164, 32, 'REAL', 21, c.verde, true));
      partes.push(textoDeIlustracion(476, 32, 'FALSA (hecha con IA)', 21, c.rojo, true));
      partes.push(dibujarRetrato(24, false, 'marcoReal'));
      partes.push(dibujarRetrato(336, true, 'marcoFalso'));
      partes.push('<rect x="24" y="46" width="280" height="196" rx="12" fill="none" stroke="' + c.verde + '" stroke-width="4"/><rect x="336" y="46" width="280" height="196" rx="12" fill="none" stroke="' + c.rojo + '" stroke-width="4"/>');
      // Señales de los fallos en la imagen falsa: 1 dedos, 2 pendientes, 3 letras
      const marcas = [[564, 160, 40, 36], [438, 160, 11, 11], [514, 160, 11, 11], [476, 226, 36, 14]];
      marcas.forEach(function (marca) {
        partes.push('<ellipse cx="' + marca[0] + '" cy="' + marca[1] + '" rx="' + marca[2] + '" ry="' + marca[3] + '" fill="none" stroke="' + c.amarillo + '" stroke-width="3.5" stroke-dasharray="6 4"/>');
      });
      [[600, 118, '1'], [536, 142, '2'], [520, 212, '3']].forEach(function (insignia) {
        partes.push('<circle cx="' + insignia[0] + '" cy="' + insignia[1] + '" r="11" fill="' + c.amarillo + '"/>' + textoDeIlustracion(insignia[0], insignia[1] + 5, insignia[2], 15, '#14142B', true));
      });
      partes.push(textoDeIlustracion(320, 272, '1 dedos de más  ·  2 pendientes distintos  ·  3 letras raras', 17, c.texto, false));
      partes.push(textoDeIlustracion(320, 292, 'Pero ojo: cada vez fallan menos. Mira siempre de dónde viene la imagen.', 14, '#B4B8E0', false));
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">' + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 5: una red neuronal (capas de círculos unidos por líneas) con la entrada a la izquierda, la salida a la derecha y los parámetros en las líneas
    function dibujarIlustracionRedNeuronal() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push('<rect width="640" height="300" fill="' + c.fondo + '"/>');
      partes.push(textoDeIlustracion(320, 30, 'Una red neuronal', 21, c.cian, true));
      const capas = [{ x: 175, ys: [95, 150, 205] }, { x: 275, ys: [75, 125, 175, 225] }, { x: 375, ys: [75, 125, 175, 225] }, { x: 475, ys: [115, 185] }];
      // Líneas: cada neurona se une con todas las de la capa siguiente. El grosor cambia de una a otra para que se vea que cada línea lleva su propio número.
      for (let i = 0; i < capas.length - 1; i++) {
        capas[i].ys.forEach(function (y1, a) {
          capas[i + 1].ys.forEach(function (y2, b) {
            const grosor = 1 + ((a * 3 + b * 5 + i) % 4) * 0.7;
            partes.push('<line x1="' + capas[i].x + '" y1="' + y1 + '" x2="' + capas[i + 1].x + '" y2="' + y2 + '" stroke="' + c.cian + '" stroke-opacity="0.5" stroke-width="' + grosor + '"/>');
          });
        });
      }
      // Etiquetas con el valor de algunos parámetros (los números internos que se ajustan al entrenar)
      [[225, 85, '0,8'], [225, 138, '-0,3'], [325, 150, '1,2'], [425, 205, '0,5']].forEach(function (marca) {
        partes.push('<rect x="' + (marca[0] - 19) + '" y="' + (marca[1] - 11) + '" width="38" height="22" rx="11" fill="' + c.amarillo + '"/>' + textoDeIlustracion(marca[0], marca[1] + 5, marca[2], 14, '#14142B', true));
      });
      capas.forEach(function (capa, i) {
        capa.ys.forEach(function (y, posicion) {
          const resaltada = (i === 3 && posicion === 0);
          partes.push('<circle cx="' + capa.x + '" cy="' + y + '" r="14" fill="' + (resaltada ? c.lima : c.panel) + '" stroke="' + (resaltada ? c.lima : c.texto) + '" stroke-width="2.5"/>');
        });
      });
      ['enlace', '«gratis»', 'prisa'].forEach(function (pista, i) { partes.push(textoDeIlustracion(153, capas[0].ys[i] + 5, pista, 16, c.texto, false, 'end')); });
      partes.push(textoDeIlustracion(497, 121, 'Spam 92 %', 18, c.lima, true, 'start'));
      partes.push(textoDeIlustracion(497, 191, 'No spam 8 %', 16, c.texto, false, 'start'));
      partes.push(textoDeIlustracion(175, 258, 'Entrada', 15, '#B4B8E0', false));
      partes.push(textoDeIlustracion(325, 258, 'Capas ocultas', 15, '#B4B8E0', false));
      partes.push(textoDeIlustracion(475, 258, 'Salida', 15, '#B4B8E0', false));
      partes.push(textoDeIlustracion(320, 285, 'Cada línea tiene un número: un parámetro. Entrenar es ir ajustándolos.', 16, c.texto, false));
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">' + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 7: una frase dividida en tokens (fichas de colores) y la predicción del siguiente token con sus probabilidades
    function dibujarIlustracionTokens() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push('<rect width="640" height="300" fill="' + c.fondo + '"/>');
      partes.push(textoDeIlustracion(320, 32, 'Un modelo de lenguaje lee tokens', 21, c.cian, true));
      const fichas = ['El', 'gato', 'dur', 'mió', 'en', 'el', '?'];
      const colores = [c.cian, c.lima, c.amarillo, c.magenta, c.verde, c.cian, null];
      const anchos = fichas.map(function (ficha) { return 22 + 13 * ficha.length; });
      const total = anchos.reduce(function (suma, ancho) { return suma + ancho; }, 0) + 8 * (fichas.length - 1);
      let x = (640 - total) / 2;
      fichas.forEach(function (ficha, i) {
        if (colores[i]) { partes.push('<rect x="' + x + '" y="56" width="' + anchos[i] + '" height="42" rx="10" fill="' + colores[i] + '"/>' + textoDeIlustracion(x + anchos[i] / 2, 84, ficha, 24, '#14142B', true)); }
        else { partes.push('<rect x="' + x + '" y="56" width="' + anchos[i] + '" height="42" rx="10" fill="none" stroke="' + c.texto + '" stroke-width="3" stroke-dasharray="7 5"/>' + textoDeIlustracion(x + anchos[i] / 2, 86, ficha, 26, c.texto, true)); }
        x += anchos[i] + 8;
      });
      partes.push(textoDeIlustracion(320, 124, 'Cada ficha es un token: una palabra, parte de una palabra o un signo', 16, c.texto, false));
      partes.push(textoDeIlustracion(320, 160, '¿Cuál es el siguiente token?', 19, c.amarillo, true));
      [['sofá', 55, c.lima], ['suelo', 25, c.cian], ['jardín', 12, c.cian]].forEach(function (opcion, i) {
        const y = 176 + i * 34;
        partes.push(textoDeIlustracion(196, y + 18, opcion[0], 19, c.texto, true, 'end'));
        partes.push('<rect x="208" y="' + y + '" width="' + Math.round(opcion[1] * 3.4) + '" height="26" rx="8" fill="' + opcion[2] + '"/>');
        partes.push(textoDeIlustracion(208 + Math.round(opcion[1] * 3.4) + 10, y + 19, opcion[1] + ' %', 18, c.texto, true, 'start'));
      });
      partes.push(textoDeIlustracion(320, 292, 'No consulta una base de verdades: predice qué token suele ir después.', 16, c.texto, false));
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">' + partes.join('') + '</svg>';
    }

    // Ilustración de la misión 8: un mensaje de phishing con sus tres señales de alerta marcadas
    function dibujarIlustracionPhishing() {
      const c = COLORES_DE_ILUSTRACION;
      const partes = [];
      partes.push('<rect width="640" height="300" fill="' + c.fondo + '"/>');
      // El mensaje, dentro de la pantalla de un móvil
      partes.push('<rect x="24" y="16" width="300" height="230" rx="18" fill="#F4F4FA"/>');
      partes.push('<circle cx="54" cy="46" r="16" fill="#9AA0C0"/>');
      partes.push(textoDeIlustracion(78, 44, 'Servicio de cuentas', 16, c.tinta, true, 'start'));
      partes.push(textoDeIlustracion(78, 62, 'Mensaje · ahora', 13, '#4A4A66', false, 'start'));
      partes.push('<rect x="38" y="80" width="272" height="150" rx="14" fill="#DDE3FF"/>');
      partes.push(textoDeIlustracion(52, 106, '¡URGENTE! Tu cuenta', 18, '#B3243A', true, 'start'));
      partes.push(textoDeIlustracion(52, 128, 'se bloquea hoy.', 18, '#B3243A', true, 'start'));
      partes.push(textoDeIlustracion(52, 156, 'Escribe aquí tu', 17, c.tinta, false, 'start'));
      partes.push(textoDeIlustracion(52, 178, 'contraseña para evitarlo:', 17, c.tinta, false, 'start'));
      partes.push(textoDeIlustracion(52, 210, 'cuenta-segura.xyz/entra', 16, '#1A4FD0', true, 'start'));
      partes.push('<line x1="52" y1="215" x2="246" y2="215" stroke="#1A4FD0" stroke-width="2"/>');
      // Marcas de las tres señales sobre el mensaje
      [[46, 90, 208, 46, '1'], [46, 163, 240, 20, '2'], [46, 196, 214, 24, '3']].forEach(function (marca) {
        partes.push('<rect x="' + marca[0] + '" y="' + marca[1] + '" width="' + marca[2] + '" height="' + marca[3] + '" rx="8" fill="none" stroke="' + c.amarillo + '" stroke-width="3.5" stroke-dasharray="6 4"/>');
        partes.push('<circle cx="' + (marca[0] + marca[2] + 2) + '" cy="' + (marca[1] + marca[3] / 2) + '" r="11" fill="' + c.amarillo + '"/>' + textoDeIlustracion(marca[0] + marca[2] + 2, marca[1] + marca[3] / 2 + 5, marca[4], 15, '#14142B', true));
      });
      // Las señales explicadas
      partes.push(textoDeIlustracion(484, 44, 'Señales de phishing', 21, c.rojo, true));
      [['Prisa o amenaza', '1'], ['Te pide la contraseña', '2'], ['Enlace raro', '3']].forEach(function (senal, i) {
        const y = 92 + i * 52;
        partes.push('<circle cx="372" cy="' + y + '" r="15" fill="' + c.amarillo + '"/>' + textoDeIlustracion(372, y + 6, senal[1], 17, '#14142B', true));
        partes.push(textoDeIlustracion(398, y + 6, senal[0], 19, c.texto, true, 'start'));
      });
      partes.push('<rect x="24" y="258" width="592" height="34" rx="10" fill="#1F8A4C"/>');
      partes.push(textoDeIlustracion(320, 281, 'No pinches. Pregunta a un adulto y entra tú por la web oficial.', 18, '#FFFFFF', true));
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">' + partes.join('') + '</svg>';
    }

    // Ilustraciones que se usan cuando el docente no ha subido su propia imagen: cada ruta de la carpeta «imagenes» tiene su dibujo
    const ILUSTRACIONES_DE_RESPALDO = {
      'imagenes/mision1-comparacion.png': dibujarIlustracionComparacion,
      'imagenes/mision2-ejemplo-instruccion.png': dibujarIlustracionInstruccion,
      'imagenes/mision3-alucinacion.png': dibujarIlustracionAlucinacion,
      'imagenes/mision4-ultrafalso.png': dibujarIlustracionUltrafalso,
      'imagenes/mision5-red-neuronal.png': dibujarIlustracionRedNeuronal,
      'imagenes/mision7-tokens.png': dibujarIlustracionTokens,
      'imagenes/mision8-phishing.png': dibujarIlustracionPhishing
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
        textosSvg += '<text x="320" y="' + (inicioY + posicion * altoLinea) + '" text-anchor="middle" ' +
          'font-family="Arial, sans-serif" font-size="26" font-weight="700" fill="' + colorTexto + '">' + escaparTexto(linea) + '</text>';
      });

      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">' +
          '<rect width="640" height="300" fill="' + colorFondo + '"/>' +
          '<rect x="10" y="10" width="620" height="280" rx="24" fill="none" stroke="' + colorTexto + '" stroke-width="4" stroke-dasharray="14 10"/>' +
          '<text x="320" y="64" text-anchor="middle" font-size="44">🤖</text>' +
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
    const reproductorVideo = document.getElementById('reproductor-video');
    const fuenteVideo = document.getElementById('fuente-video');
    const zonaReproductor = document.getElementById('zona-reproductor');
    const zonaHistoria = document.getElementById('historia-animada');
    const listaDiapositivas = document.querySelectorAll('.diapositiva');
    const botonAnterior = document.getElementById('boton-diapositiva-anterior');
    const botonSiguienteDiapositiva = document.getElementById('boton-diapositiva-siguiente');
    const botonReproducirHistoria = document.getElementById('boton-reproducir-historia');
    const indicadorDiapositiva = document.getElementById('indicador-diapositiva');

    let indiceDiapositiva = 0;
    let temporizadorHistoria = null;
    let videoNoDisponible = false;
    let videoYaIntentado = false;
    let temporizadorComprobacionVideo = null;

    // Cuando no hay vídeo, oculta el reproductor y muestra en su lugar la explicación en diapositivas.
    function activarHistoriaDeRespaldo() {
      if (videoNoDisponible) { return; }
      videoNoDisponible = true;
      zonaReproductor.hidden = true;
      zonaHistoria.hidden = false;
      mostrarDiapositiva(0);
    }

    // Abre la ventana de la explicación animada e intenta reproducir el vídeo; si no se puede, usa las diapositivas.
    function abrirVentanaVideo() {
      if (typeof ventanaVideo.showModal === 'function') {
        ventanaVideo.showModal();
      } else {
        ventanaVideo.setAttribute('open', '');
      }

      if (videoNoDisponible) {
        mostrarDiapositiva(0);
        return;
      }

      // Se intenta cargar el vídeo local; si falla, se activa la historia animada
      if (!videoYaIntentado) {
        videoYaIntentado = true;
        fuenteVideo.addEventListener('error', activarHistoriaDeRespaldo);
        reproductorVideo.addEventListener('error', activarHistoriaDeRespaldo);
        reproductorVideo.load();
        temporizadorComprobacionVideo = window.setTimeout(function () {
          // 3 = no se ha encontrado ninguna fuente de vídeo válida
          if (reproductorVideo.readyState === 0 && reproductorVideo.networkState === 3) {
            activarHistoriaDeRespaldo();
          }
        }, 2500);
      }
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

    // Al cerrarse la ventana, pausa el vídeo y detiene el avance de las diapositivas.
    function alCerrarVentana() {
      reproductorVideo.pause();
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
      botonReproducirHistoria.textContent = '▶ Reproducir historia';
    }

    // Pausa o reanuda el avance automático de las diapositivas.
    function alternarReproduccionHistoria() {
      if (temporizadorHistoria !== null) {
        detenerHistoria();
        return;
      }
      if (indiceDiapositiva === listaDiapositivas.length - 1) { mostrarDiapositiva(0); }
      botonReproducirHistoria.textContent = '⏸ Pausar historia';
      temporizadorHistoria = window.setInterval(function () {
        if (indiceDiapositiva >= listaDiapositivas.length - 1) {
          detenerHistoria();
          botonReproducirHistoria.textContent = '↺ Ver otra vez';
          return;
        }
        mostrarDiapositiva(indiceDiapositiva + 1);
      }, 7000);
    }

