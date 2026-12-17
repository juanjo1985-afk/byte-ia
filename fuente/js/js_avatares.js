    /* =====================================================================
       2b. AVATARES: aspectos y piezas que se desbloquean al subir de nivel (en SVG y en lienzo)
       ===================================================================== */

    let contadorAvatares = 0;

    // Busca una pieza por su identificador dentro de una lista (cabezas, caras, colores o efectos); devuelve null si no existe.
    function buscarPieza(lista, identificador) {
      return lista.find(function (pieza) { return pieza.id === identificador; }) || null;
    }

    // Convierte «cabeza.cara.color.efecto» en sus cuatro piezas; si algo no existe devuelve null
    function interpretarAvatar(valor) {
      if (typeof valor !== 'string') { return null; }
      const trozos = valor.split('.');
      if (trozos.length !== 4) { return null; }
      const partes = {
        cabeza: buscarPieza(cabezasAvatar, trozos[0]),
        cara: buscarPieza(carasAvatar, trozos[1]),
        color: buscarPieza(coloresAvatar, trozos[2]),
        efecto: buscarPieza(efectosAvatar, trozos[3])
      };
      return (partes.cabeza && partes.cara && partes.color && partes.efecto) ? partes : null;
    }

    // Un valor guardado puede ser un avatar actual, un personaje antiguo o un emoticono de una versión anterior
    function resolverIdentificadorAvatar(valor) {
      if (interpretarAvatar(valor)) { return valor; }
      // Compatibilidad: los avatares guardados antes de traducir los nombres llevaban el efecto «glitch», que ahora se llama «interferencia»
      if (typeof valor === 'string' && /\.glitch$/.test(valor)) {
        const traducido = valor.replace(/\.glitch$/, '.interferencia');
        if (interpretarAvatar(traducido)) { return traducido; }
      }
      if (typeof valor === 'string') {
        const personaje = Object.prototype.hasOwnProperty.call(valoresAvatarAntiguos, valor) ? valoresAvatarAntiguos[valor] : valor;
        if (Object.prototype.hasOwnProperty.call(personajesAvatarAntiguos, personaje)) { return personajesAvatarAntiguos[personaje]; }
      }
      return AVATAR_INICIAL;
    }

    // Nivel mínimo para llevar un avatar: el de su pieza más difícil de conseguir
    function nivelNecesarioDeAvatar(valor) {
      const partes = interpretarAvatar(valor);
      if (!partes) { return 1; }
      return Math.max(partes.cabeza.nivel, partes.cara.nivel, partes.color.nivel, partes.efecto.nivel);
    }

    // Nombre del nivel (NPC, Aprendiz, Pro, Crack, Leyenda, Maestro, Sabio o Mito) a partir de su número, que se limita a los niveles que existen.
    function nombreDeNivel(numero) {
      return listaNivelesJugador[Math.max(0, Math.min(listaNivelesJugador.length - 1, numero - 1))].nombre;
    }

    // Convierte un avatar en una lista de figuras sobre un cuadrado de 100 × 100
    function figurasDeAvatar(identificador) {
      const partes = interpretarAvatar(identificador) || interpretarAvatar(AVATAR_INICIAL);
      const k = partes.color.valor;
      const vacio = '#07070D';
      const casco = '#2B2B44';
      const figuras = [{ t: 'rect', x: 0, y: 0, w: 100, h: 100, f: '#1B1B2A' }];
      // Devuelve la figura de una estrella de cuatro puntas centrada en (cx, cy) con radio r, en el color del avatar.
      const estrella = function (cx, cy, r) {
        const c = r * 0.3;
        return { t: 'poly', p: [[cx, cy - r], [cx + c, cy - c], [cx + r, cy], [cx + c, cy + c], [cx, cy + r], [cx - c, cy + c], [cx - r, cy], [cx - c, cy - c]], f: k };
      };
      // Añade a las figuras la capucha del avatar y el hueco oscuro de la cara.
      const capucha = function () {
        figuras.push({ t: 'path', d: textoContenido('m22-70-q18-18-50-17-q82'), f: casco, s: k, sw: 3 });
        figuras.push({ t: 'ellipse', cx: 50, cy: 47, rx: 17, ry: 20, f: vacio });
      };

      // Efectos de fondo
      if (partes.efecto.id === 'interferencia') {
        figuras.push({ t: 'rect', x: 0, y: 30, w: 100, h: 3, f: '#FF3D81', o: 0.7 });
        figuras.push({ t: 'rect', x: 0, y: 62, w: 100, h: 2, f: '#35E0FF', o: 0.7 });
      }
      if (partes.efecto.id === 'aura') {
        figuras.push({ t: 'circle', cx: 50, cy: 46, r: 42, f: k, o: 0.18 });
        figuras.push({ t: 'circle', cx: 50, cy: 46, r: 36, s: k, sw: 1.5, o: 0.55 });
      }

      // Hombros
      figuras.push({ t: 'path', d: textoContenido('m10-100-q12-68-50-66-q88'), f: k });
      figuras.push({ t: 'rect', x: 44, y: 64, w: 12, h: 8, f: vacio });

      // Cabeza
      if (partes.cabeza.id === 'capucha') { capucha(); }
      if (partes.cabeza.id === 'casco') {
        figuras.push({ t: 'ellipse', cx: 50, cy: 44, rx: 28, ry: 29, f: casco, s: k, sw: 3 });
        figuras.push({ t: 'rect', x: 47, y: 14, w: 6, h: 14, f: k });
        figuras.push({ t: 'rect', x: 29, y: 36, w: 42, h: 20, rx: 10, f: vacio });
      }
      if (partes.cabeza.id === 'cresta') {
        figuras.push({ t: 'poly', p: [[34, 24], [42, 4], [50, 20], [58, 4], [66, 24]], f: k });
        figuras.push({ t: 'ellipse', cx: 50, cy: 46, rx: 26, ry: 27, f: casco, s: k, sw: 3 });
        figuras.push({ t: 'rect', x: 30, y: 38, w: 40, h: 18, rx: 9, f: vacio });
      }
      if (partes.cabeza.id === 'orejas') {
        figuras.push({ t: 'poly', p: [[27, 36], [30, 6], [47, 24]], f: casco, s: k, sw: 3 });
        figuras.push({ t: 'poly', p: [[73, 36], [70, 6], [53, 24]], f: casco, s: k, sw: 3 });
        figuras.push({ t: 'poly', p: [[33, 28], [34, 15], [42, 24]], f: k });
        figuras.push({ t: 'poly', p: [[67, 28], [66, 15], [58, 24]], f: k });
        capucha();
      }
      if (partes.cabeza.id === 'corona') {
        capucha();
        figuras.push({ t: 'poly', p: [[30, 24], [34, 6], [43, 16], [50, 2], [57, 16], [66, 6], [70, 24]], f: k, s: vacio, sw: 1.5 });
      }

      // Cara
      if (partes.cara.id === 'visor') {
        figuras.push({ t: 'rect', x: 31, y: 42, w: 38, h: 9, rx: 4.5, f: k });
      }
      if (partes.cara.id === 'gafas') {
        figuras.push({ t: 'circle', cx: 40, cy: 47, r: 8, f: vacio, s: k, sw: 3 });
        figuras.push({ t: 'circle', cx: 60, cy: 47, r: 8, f: vacio, s: k, sw: 3 });
        figuras.push({ t: 'rect', x: 47, y: 45, w: 6, h: 3, f: k });
      }
      if (partes.cara.id === 'mascara') {
        figuras.push({ t: 'rect', x: 30, y: 52, w: 40, h: 15, rx: 6, f: k });
        figuras.push({ t: 'rect', x: 38, y: 57, w: 3, h: 6, f: vacio });
        figuras.push({ t: 'rect', x: 48.5, y: 57, w: 3, h: 6, f: vacio });
        figuras.push({ t: 'rect', x: 59, y: 57, w: 3, h: 6, f: vacio });
        figuras.push({ t: 'rect', x: 34, y: 42, w: 32, h: 4, rx: 2, f: k, o: 0.5 });
      }
      if (partes.cara.id === 'ojos') {
        figuras.push({ t: 'poly', p: [[32, 44], [45, 48], [43, 55], [32, 52]], f: k });
        figuras.push({ t: 'poly', p: [[68, 44], [55, 48], [57, 55], [68, 52]], f: k });
      }
      if (partes.cara.id === 'pantalla') {
        figuras.push({ t: 'rect', x: 32, y: 37, w: 36, h: 19, rx: 3, f: vacio, s: k, sw: 2 });
        figuras.push({ t: 'rect', x: 38, y: 41, w: 5, h: 5, f: k });
        figuras.push({ t: 'rect', x: 57, y: 41, w: 5, h: 5, f: k });
        figuras.push({ t: 'rect', x: 40, y: 49, w: 4, h: 3, f: k });
        figuras.push({ t: 'rect', x: 44, y: 51, w: 12, h: 3, f: k });
        figuras.push({ t: 'rect', x: 56, y: 49, w: 4, h: 3, f: k });
      }

      // Efectos por delante
      if (partes.efecto.id === 'chispas') {
        figuras.push(estrella(14, 28, 7));
        figuras.push(estrella(87, 40, 5));
        figuras.push(estrella(80, 13, 6));
        figuras.push(estrella(17, 60, 4));
      }
      return figuras;
    }

    // Construye los atributos SVG (relleno, trazo y opacidad) de una figura del avatar.
    function atributosDeFigura(figura) {
      let texto = ' fill="' + (figura.f || 'none') + '"';
      if (figura.s) { texto += ' stroke="' + figura.s + textoContenido('stroke-width') + figura.sw + textoContenido('stroke-linejoin-round-stroke-linecap-round'); }
      if (figura.o !== undefined) { texto += ' opacity="' + figura.o + '"'; }
      return texto;
    }

    // Convierte una figura del avatar en su etiqueta SVG (rect, circle, ellipse, polygon o path).
    function figuraEnSvg(figura) {
      const atributos = atributosDeFigura(figura);
      if (figura.t === 'rect') {
        return '<rect x="' + figura.x + '" y="' + figura.y + '" width="' + figura.w + '" height="' + figura.h + '"' + (figura.rx ? ' rx="' + figura.rx + '"' : '') + atributos + '/>';
      }
      if (figura.t === 'circle') { return '<circle cx="' + figura.cx + '" cy="' + figura.cy + '" r="' + figura.r + '"' + atributos + '/>'; }
      if (figura.t === 'ellipse') { return '<ellipse cx="' + figura.cx + '" cy="' + figura.cy + '" rx="' + figura.rx + '" ry="' + figura.ry + '"' + atributos + '/>'; }
      if (figura.t === 'poly') { return textoContenido('polygon-points') + figura.p.map(function (par) { return par.join(','); }).join(' ') + '"' + atributos + '/>'; }
      return '<path d="' + figura.d + '"' + atributos + '/>';
    }

    // Devuelve el avatar como código SVG (redondo, listo para meter en la página)
    function avatarSvg(identificador) {
      contadorAvatares++;
      const idRecorte = 'avatar-recorte-' + contadorAvatares;
      const dibujo = figurasDeAvatar(identificador).map(figuraEnSvg).join('');
      return textoContenido('trozo-svg-viewbox-0-0-100-100-xmlns-http-www-w3-org-20') +
        textoContenido('clippath-id-2') + idRecorte + textoContenido('trozo-circle-cx-50-cy-50-r-50-clippath-defs') +
        textoContenido('g-clip-path-url') + idRecorte + ')">' + dibujo + '</g></svg>';
    }

    // Dibuja una figura del avatar en un lienzo 2D: crea su trazado con Path2D y la rellena y/o la contornea.
    function figuraEnLienzo(contexto, figura) {
      const ruta = new Path2D();
      if (figura.t === 'rect') {
        const r = figura.rx || 0;
        if (r) {
          ruta.moveTo(figura.x + r, figura.y);
          ruta.arcTo(figura.x + figura.w, figura.y, figura.x + figura.w, figura.y + figura.h, r);
          ruta.arcTo(figura.x + figura.w, figura.y + figura.h, figura.x, figura.y + figura.h, r);
          ruta.arcTo(figura.x, figura.y + figura.h, figura.x, figura.y, r);
          ruta.arcTo(figura.x, figura.y, figura.x + figura.w, figura.y, r);
          ruta.closePath();
        } else {
          ruta.rect(figura.x, figura.y, figura.w, figura.h);
        }
      } else if (figura.t === 'circle') {
        ruta.arc(figura.cx, figura.cy, figura.r, 0, Math.PI * 2);
      } else if (figura.t === 'ellipse') {
        ruta.ellipse(figura.cx, figura.cy, figura.rx, figura.ry, 0, 0, Math.PI * 2);
      } else if (figura.t === 'poly') {
        figura.p.forEach(function (par, posicion) {
          if (posicion === 0) { ruta.moveTo(par[0], par[1]); } else { ruta.lineTo(par[0], par[1]); }
        });
        ruta.closePath();
      } else {
        ruta.addPath(new Path2D(figura.d));
      }
      contexto.save();
      contexto.globalAlpha = figura.o !== undefined ? figura.o : 1;
      contexto.lineJoin = 'round';
      contexto.lineCap = 'round';
      if (figura.f) { contexto.fillStyle = figura.f; contexto.fill(ruta); }
      if (figura.s) { contexto.strokeStyle = figura.s; contexto.lineWidth = figura.sw; contexto.stroke(ruta); }
      contexto.restore();
    }

    // Dibuja el mismo avatar en un lienzo (para la tarjeta de compartir)
    function dibujarAvatarEnLienzo(contexto, identificador, x, y, tamano) {
      contexto.save();
      contexto.beginPath();
      contexto.arc(x + tamano / 2, y + tamano / 2, tamano / 2, 0, Math.PI * 2);
      contexto.clip();
      contexto.translate(x, y);
      contexto.scale(tamano / 100, tamano / 100);
      figurasDeAvatar(identificador).forEach(function (figura) { figuraEnLienzo(contexto, figura); });
      contexto.restore();
    }

