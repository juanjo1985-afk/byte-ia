// Pruebas de js_motores.js y js_motores_juegos.js: navegación, panel final,
// fábricas de juegos, misión 9, mapa de la IA y completar todas las misiones.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina, esperar, botonCorrecto, botonIncorrecto, botonTarjeta, zonasConError, zonaSinError } from '../ayuda/cargar.js';

let aplicacion;
const porId = (id) => document.getElementById(id);
const botones = (raiz) => [...raiz.querySelectorAll('button')];

function activar(extra = {}) {
  const perfil = aplicacion.normalizarPerfil({ nombre: 'Ana', ...extra });
  aplicacion.almacen.perfiles = [perfil];
  aplicacion.estadoJuego = perfil;
  return perfil;
}

function completarEtapa(perfil, numeroEtapa) {
  aplicacion.listaEtapas[numeroEtapa - 1].misiones.forEach((n) => {
    perfil.completadas[n - 1] = true;
    perfil.estrellasPorMision[n - 1] = 3;
  });
}

function siguiente(contenedor) {
  const boton = contenedor.querySelector('.zona-siguiente button:last-of-type');
  expect(boton, 'boton siguiente').not.toBeNull();
  boton.click();
}

// Juega una mision entera por su reiniciador, sea del motor que sea.
// fallarPrimero: numero de primeras respuestas a fallar a proposito.
function jugarMision(numero, fallarPrimero = 0) {
  activar();
  aplicacion.reiniciadoresMision[numero](true);
  const contenedor = porId('juego-mision-' + numero);
  let fallos = fallarPrimero;
  for (let vuelta = 0; vuelta < 80; vuelta++) {
    if (contenedor.querySelector('.panel-final, .botones-panel-final')) { return contenedor; }
    const tarjetas = contenedor.querySelectorAll('[data-valor]');
    if (tarjetas.length && contenedor.querySelector('.nombre-tarjeta')) {
      const elegida = botonTarjeta(contenedor, fallos === 0);
      if (fallos > 0 && elegida) { fallos--; elegida.click(); continue; }
      elegida.click();
      siguiente(contenedor);
      continue;
    }
    const opciones = contenedor.querySelectorAll('.afirmacion:not(:disabled)');
    if (opciones.length && !contenedor.querySelector('[data-lab-opcion]')) {
      const elegida = fallos > 0
        ? botonIncorrecto(contenedor, '.afirmacion')
        : botonCorrecto(contenedor, '.afirmacion');
      if (fallos > 0) { fallos--; }
      elegida.click();
      const pista = botones(contenedor).find((b) => /pista/i.test(b.textContent));
      if (pista) { pista.click(); }
      siguiente(contenedor);
      continue;
    }
    if (contenedor.querySelector('.grupo-seleccion')) {
      const grupos = contenedor.querySelectorAll('.grupo-seleccion');
      const crear = botones(contenedor).find(
        (b) => !b.classList.contains('ficha') && !b.classList.contains('enlace-boton'));
      crear.click();
      const vago = contenedor.querySelector('.enlace-boton');
      vago.click();
      for (let combo = 0; combo < 3; combo++) {
        grupos.forEach((grupo, i) => {
          const fichas = grupo.querySelectorAll('.ficha');
          fichas[(combo + i) % fichas.length].click();
        });
        crear.click();
      }
      return contenedor;
    }
    if (contenedor.querySelector('#zona-conjuntos')) {
      botones(porId('zona-conjuntos')).forEach((b) => b.click());
      botones(porId('zona-conjuntos'))[0].click();
      if (fallos > 0) {
        botonIncorrecto(porId('opciones-sesgo')).click();
      }
      botonCorrecto(porId('opciones-sesgo')).click();
      botones(porId('zona-terminar-sesgo')).at(-1).click();
      return contenedor;
    }
    const zonasCaza = contenedor.querySelectorAll('.zona-caza');
    if (zonasCaza.length) {
      if (fallos > 0) {
        zonaSinError(contenedor).dispatchEvent(
          new window.MouseEvent('click', { bubbles: true }));
        fallos = 0;
      }
      zonasConError(contenedor).forEach((zona) => {
        zona.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
        zona.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      });
      const zonaNo = zonaSinError(contenedor);
      if (zonaNo) {
        zonaNo.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'x', bubbles: true }));
        zonaNo.dispatchEvent(new window.KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      }
      siguiente(contenedor);
      continue;
    }
    if (contenedor.querySelector('[data-lab-opcion]')) {
      const datos = aplicacion['laboratorioMision' + numero];
      for (let i = 0; i < datos.minimoPruebas; i++) {
        contenedor.querySelectorAll('[data-lab-opcion]')[i].click();
        contenedor.querySelector('[data-lab-probar]').click();
      }
      const correcta = datos.conclusion.opciones.findIndex((o) => o.correcta);
      if (fallos > 0) {
        const mala = datos.conclusion.opciones.findIndex((o) => !o.correcta);
        contenedor.querySelector(`[data-lab-conclusion="${mala}"]`).click();
      }
      contenedor.querySelector(`[data-lab-conclusion="${correcta}"]`).click();
      contenedor.querySelector('[data-lab-terminar]').click();
      return contenedor;
    }
    throw new Error('No se sabe jugar la mision ' + numero + ': ' + contenedor.innerHTML.slice(0, 200));
  }
  throw new Error('Mision ' + numero + ' no termina');
}

beforeAll(async () => {
  ({ aplicacion } = await cargarPagina('indice'));
});

describe('js_motores: navegacion y panel final', () => {
  it('botones segun diploma, examen, siguiente y ultima mision', () => {
    const perfil = activar();
    let fragmento = aplicacion.crearBotonesDeNavegacion(1);
    let acciones = [...fragmento.querySelectorAll('button')]
      .map((b) => b.getAttribute('data-accion'));
    expect(acciones).toContain('ir-mapa');
    expect(acciones).not.toContain('ir-diploma');
    expect(acciones).not.toContain('ir-examen');

    completarEtapa(perfil, 1);
    fragmento = aplicacion.crearBotonesDeNavegacion(1);
    acciones = [...fragmento.querySelectorAll('button')]
      .map((b) => b.getAttribute('data-accion'));
    expect(acciones).toContain('ir-examen');
    const botonExamen = fragmento.querySelector('[data-accion="ir-examen"]');
    expect(botonExamen.getAttribute('data-etapa')).toBe('1');

    perfil.examenes[1] = { aprobado: false, mejor: 0, ultimo: 0, intentos: 1, heredado: false, ultimoDia: aplicacion.fechaLocalIso() };
    fragmento = aplicacion.crearBotonesDeNavegacion(1);
    expect(fragmento.querySelector('[data-accion="ir-examen"]')).toBeNull();
    perfil.examenEnCurso = { etapa: 1, dia: aplicacion.fechaLocalIso(), indice: 0, respuestas: [] };
    fragmento = aplicacion.crearBotonesDeNavegacion(1);
    expect(fragmento.querySelector('[data-accion="ir-examen"]')).not.toBeNull();
    perfil.examenEnCurso = null;

    perfil.examenes[1] = { aprobado: true, mejor: 9, ultimo: 9, intentos: 1, heredado: false, ultimoDia: '2000-01-01' };
    fragmento = aplicacion.crearBotonesDeNavegacion(1);
    acciones = [...fragmento.querySelectorAll('button')]
      .map((b) => b.getAttribute('data-accion'));
    expect(acciones).toContain('ir-diploma');
    expect(acciones).toContain('ir-mision');
    expect(fragmento.querySelector('[data-accion="ir-examen"]')).toBeNull();
    [...fragmento.querySelectorAll('button')].forEach((b) => b.click());

    fragmento = aplicacion.crearBotonesDeNavegacion(aplicacion.TOTAL_MISIONES);
    expect(fragmento.querySelector('[data-numero="' + (aplicacion.TOTAL_MISIONES + 1) + '"]')).toBeNull();
  });

  it('panel final con repetir y sin repetir, texto por defecto y propio', () => {
    activar();
    const contenedor = document.createElement('div');
    document.body.appendChild(contenedor);
    let repetido = 0;
    aplicacion.pintarPanelFinal(contenedor, {
      numeroMision: 1, estrellas: 1, aciertos: 2, total: 5,
      mensaje: 'Sigue asi', alRepetir: () => { repetido++; }
    });
    expect(contenedor.textContent).toContain('2 de 5');
    expect(contenedor.textContent).toContain('Sigue asi');
    const botonRepetir = botones(contenedor).find((b) => /repetir/i.test(b.textContent));
    expect(botonRepetir).toBeTruthy();
    botonRepetir.click();
    expect(repetido).toBe(1);
    aplicacion.pintarPanelFinal(contenedor, {
      numeroMision: 1, estrellas: 3, aciertos: 5, total: 5,
      textoResultado: 'Perfecto del todo', mensaje: 'Bien', alRepetir: () => {}
    });
    expect(contenedor.textContent).toContain('Perfecto del todo');
    expect(botones(contenedor).some((b) => /repetir/i.test(b.textContent))).toBe(false);
    contenedor.remove();
  });
});

describe('js_motores_juegos: mini-pregunta y reto aplicado', () => {
  it('mini-pregunta acierto, fallo, sin datos y ya pintada', () => {
    const clave = Object.keys(aplicacion.listaMiniPreguntas)[0];
    const contenedor = document.createElement('div');
    contenedor.setAttribute('data-mini', clave);
    document.body.appendChild(contenedor);
    aplicacion.pintarMiniPregunta(contenedor);
    expect(contenedor.querySelectorAll('.mini-bloque').length)
      .toBe(aplicacion.listaMiniPreguntas[clave].preguntas.length);
    const bloque = contenedor.querySelector('.mini-bloque');
    botonIncorrecto(bloque).click();
    expect(bloque.querySelector('.retroalimentacion').textContent).toContain('Casi.');
    botonCorrecto(bloque).click();
    expect(bloque.querySelector('.retroalimentacion').textContent).toContain('Correcto.');
    const hijos = contenedor.childElementCount;
    aplicacion.pintarMiniPregunta(contenedor);
    expect(contenedor.childElementCount).toBe(hijos);
    const sinDatos = document.createElement('div');
    sinDatos.setAttribute('data-mini', 'no-existe');
    aplicacion.pintarMiniPregunta(sinDatos);
    expect(sinDatos.childElementCount).toBe(0);
    contenedor.remove();
  });

  it('reto aplicado vacio, incompleto y completo; toggle lo pinta', () => {
    const detalles = document.createElement('details');
    detalles.className = 'quiero-saber-mas';
    detalles.innerHTML = '<summary>Mas</summary>' +
      '<div class="mini-pregunta" data-mini="' + Object.keys(aplicacion.listaMiniPreguntas)[0] + '"></div>' +
      '<div class="reto-aplicado" data-reto="m23"></div>';
    document.body.appendChild(detalles);
    detalles.open = true;
    detalles.dispatchEvent(new window.Event('toggle', { bubbles: true }));
    expect(detalles.querySelector('.mini-bloque')).not.toBeNull();
    const reto = detalles.querySelector('.reto-aplicado');
    expect(reto.querySelector('textarea')).not.toBeNull();
    const boton = reto.querySelector('button');
    boton.click();
    expect(reto.querySelector('.retroalimentacion').textContent.length).toBeGreaterThan(5);
    reto.querySelector('textarea').value = 'Mi respuesta pensada';
    boton.click();
    expect(reto.querySelector('.retroalimentacion').textContent).toContain('«');
    reto.querySelectorAll('input[type="checkbox"]').forEach((c) => { c.checked = true; });
    boton.click();
    expect(reto.querySelector('.retroalimentacion').className).toContain('bien');
    const sinDatos = document.createElement('div');
    sinDatos.setAttribute('data-reto', 'no-existe');
    aplicacion.pintarRetoAplicado(sinDatos);
    expect(sinDatos.childElementCount).toBe(0);
    aplicacion.pintarRetoAplicado(reto);
    detalles.remove();
  });
});

describe('js_motores_juegos: fabricas directas', () => {
  it('tarjetas con alTerminar propio, comentarios y respondida', () => {
    activar();
    const contenedor = document.createElement('div');
    contenedor.id = 'juego-prueba-tarjetas';
    document.body.appendChild(contenedor);
    const respuestas = [];
    let fin = null;
    const juego = aplicacion.crearJuegoDeTarjetas({
      idContenedor: 'juego-prueba-tarjetas', numeroMision: 1,
      tarjetas: [
        { dibujo: 'x', nombre: 'Uno', categoria: 'a', explicacion: 'Bien uno', pista: 'Pista uno', comentarios: { b: 'Comentario b' } },
        { dibujo: 'y', nombre: 'Dos', categoria: 'b', explicacion: 'Bien dos', pista: 'Pista dos' }
      ],
      opciones: [
        { valor: 'a', texto: 'A', clase: 'opcion-a' },
        { valor: 'b', texto: 'B', clase: 'opcion-b' }
      ],
      mensajeFinal: 'Fin',
      pintarZonaExtra: aplicacion.crearZonaAprendizaje('Aprendiendo'),
      alResponder: (info) => { respuestas.push(info); aplicacion.actualizarZonaAprendizaje(info); },
      alTerminar: (info) => { fin = info; }
    });
    juego.reiniciar();
    contenedor.querySelector('[data-valor="b"]').click();
    expect(contenedor.querySelector('.retroalimentacion').textContent).toContain('Comentario b');
    contenedor.querySelector('[data-valor="a"]').click();
    expect(contenedor.querySelector('.texto-aprendizaje').textContent).toBe('50 %');
    contenedor.querySelector('[data-valor="a"]').click();
    siguiente(contenedor);
    contenedor.querySelector('[data-valor="a"]').click();
    expect(contenedor.querySelector('.retroalimentacion').textContent).toContain('Pista dos');
    contenedor.querySelector('[data-valor="b"]').click();
    siguiente(contenedor);
    expect(fin).toMatchObject({ aciertos: 0, total: 2 });
    expect(respuestas.length).toBeGreaterThanOrEqual(4);
    aplicacion.actualizarZonaAprendizaje({ correcta: false, indice: 0, total: 2, contenedor });
    contenedor.remove();
  });

  it('semaforo dibujo y encender luz existente e inexistente', () => {
    const html = aplicacion.dibujarSemaforo(['rojo', 'ambar', 'verde']);
    expect(html).toContain('data-luz="ambar"');
    const contenedor = document.createElement('div');
    contenedor.innerHTML = html;
    document.body.appendChild(contenedor);
    aplicacion.encenderLuzSemaforo({ contenedor, valor: 'verde' });
    expect(contenedor.querySelector('[data-luz="verde"]').getAttribute('opacity')).toBe('1');
    aplicacion.encenderLuzSemaforo({ contenedor, valor: 'azul' });
    contenedor.remove();
  });

  it('taller resultado personajes comic y respuesta por formato', () => {
    const zona = document.createElement('div');
    const comic = aplicacion.listaEstilos.find((e) => e.id === 'comic') || aplicacion.listaEstilos[0];
    aplicacion.pintarResultadoPersonajes({
      personaje: aplicacion.listaPersonajes[0], accion: aplicacion.listaAcciones[0], estilo: comic
    }, zona);
    expect(zona.textContent).toContain(aplicacion.listaPersonajes[0].texto);
    aplicacion.pintarVagoPersonajes(zona);
    expect(zona.textContent.length).toBeGreaterThan(20);
    expect(aplicacion.textoInstruccionRespuesta({})).toContain('[rol]');
    const rol = aplicacion.listaRoles[0];
    const nivel = aplicacion.listaNiveles[0];
    aplicacion.listaFormatos.forEach((formato) => {
      const respuesta = aplicacion.construirRespuesta(rol, nivel, formato);
      expect(respuesta).toContain(rol.inicio);
      expect(respuesta).toContain(rol.cierre);
    });
    aplicacion.pintarResultadoRespuesta({ rol, nivel, formato: aplicacion.listaFormatos[0] }, zona);
    expect(zona.querySelector('.respuesta-ia').textContent).toContain(rol.inicio);
    aplicacion.pintarVagoRespuesta(zona);
    expect(zona.textContent.length).toBeGreaterThan(20);
  });

  it('elecciones retoma actividad en curso y desde cero la ignora', () => {
    const perfil = activar();
    aplicacion.reiniciadoresMision[3](true);
    const contenedor = porId('juego-mision-3');
    botonCorrecto(contenedor, '.afirmacion').click();
    botonCorrecto(contenedor, '.afirmacion').click();
    siguiente(contenedor);
    expect(perfil.actividadEnCurso).toMatchObject({ mision: 3, indice: 1 });
    aplicacion.reiniciadoresMision[3]();
    expect(contenedor.textContent).toContain('2 de');
    aplicacion.reiniciadoresMision[3](true);
    expect(contenedor.textContent).toContain('1 de');
  });
});

describe('js_motores: mision 9 y mapa IA', () => {
  it('mision 10 con fallo previo y panel final', () => {
    const contenedor = jugarMision(10, 1);
    expect(contenedor.textContent).toMatch(/intento/i);
    expect(aplicacion.estadoJuego.completadas[9]).toBe(true);
  });

  it('mapa IA filtros por categoria y permiso, sin zona no rompe', () => {
    if (!porId('zona-mapa-ia')) {
      const zona = document.createElement('div');
      zona.id = 'zona-mapa-ia';
      document.body.appendChild(zona);
    }
    aplicacion.pintarMapaIA();
    const zona = porId('zona-mapa-ia');
    expect(zona.querySelectorAll('.tarjeta-herramienta').length).toBeGreaterThan(0);
    const fichasCategoria = zona.querySelectorAll('[data-categoria]');
    expect(fichasCategoria).toHaveLength(aplicacion.listaCategoriasIA.length);
    fichasCategoria[1].click();
    expect(fichasCategoria[1].getAttribute('aria-pressed')).toBe('true');
    const fichasPermiso = zona.querySelectorAll('[data-permiso]');
    fichasPermiso.forEach((ficha) => {
      ficha.click();
      expect(ficha.getAttribute('aria-pressed')).toBe('true');
    });
    expect(zona.textContent).toContain(aplicacion.FECHA_REVISION_HERRAMIENTAS);
    zona.remove();
    expect(() => aplicacion.pintarMapaIA()).not.toThrow();
  });
});

describe('js_motores: vistas y reconstruccion', () => {
  it('construir vista con imagen, sin imagen y datos propios', () => {
    const conImagen = aplicacion.listaMisiones.find((m) => m.imagen);
    const vista = aplicacion.construirVistaMision(conImagen);
    expect(vista.id).toBe('vista-mision-' + conImagen.numero);
    expect(vista.querySelector('img').getAttribute('src')).toBe(conImagen.imagen.ruta);
    const sinImagen = aplicacion.listaMisiones.find((m) => !m.imagen);
    expect(aplicacion.construirVistaMision(sinImagen).querySelector('figure')).toBeNull();
    const propia = aplicacion.construirVistaMision({
      numero: 99, etapa: 1, titulo: 'Propia', tituloActividad: 'Hazlo',
      explicacion: '<p>Teoria</p>', teoriaAbierta: true,
      etiquetaTeoria: 'Lee esto', introduccionActividad: 'Empieza aqui'
    });
    expect(propia.querySelector('details').hasAttribute('open')).toBe(true);
    expect(propia.textContent).toContain('Lee esto');
    expect(propia.textContent).toContain('Empieza aqui');
  });

  it('imagen docente que falla oculta su figura; sin figura no rompe', () => {
    const zona = porId('zona-vistas-mision');
    const imagen = zona.querySelector('img[data-imagen-docente]');
    const figura = imagen.closest('figure');
    figura.hidden = false;
    imagen.dispatchEvent(new Event('error'));
    expect(figura.hidden).toBe(true);
    const suelta = zona.querySelectorAll('img[data-imagen-docente]')[1];
    suelta.closest('figure').replaceWith(suelta);
    expect(() => suelta.dispatchEvent(new Event('error'))).not.toThrow();
  });

  it('imagen docente ya fallada al construir las vistas oculta su figura', () => {
    const zona = porId('zona-vistas-mision');
    const antes = zona.children.length;
    const prototipo = HTMLImageElement.prototype;
    const descriptorComplete = Object.getOwnPropertyDescriptor(prototipo, 'complete');
    const descriptorNatural = Object.getOwnPropertyDescriptor(prototipo, 'naturalWidth');
    Object.defineProperty(prototipo, 'complete', { configurable: true, get: () => true });
    Object.defineProperty(prototipo, 'naturalWidth', { configurable: true, get: () => 0 });
    try {
      aplicacion.construirVistasDeMision();
    } finally {
      if (descriptorComplete) { Object.defineProperty(prototipo, 'complete', descriptorComplete); }
      if (descriptorNatural) { Object.defineProperty(prototipo, 'naturalWidth', descriptorNatural); }
    }
    const nuevas = [...zona.children].slice(antes);
    const figuras = nuevas.flatMap((vista) => [...vista.querySelectorAll('figure')]);
    expect(figuras.length).toBeGreaterThan(0);
    expect(figuras.every((figura) => figura.hidden)).toBe(true);
    nuevas.forEach((vista) => vista.remove());
  });

  it('reconstruir actividades deja las 41 vistas y reiniciadores', () => {
    activar();
    aplicacion.reconstruirActividades();
    expect(document.querySelectorAll('#zona-vistas-mision > section')).toHaveLength(42);
    expect(Object.keys(aplicacion.reiniciadoresMision)).toHaveLength(42);
    expect(porId('juego-mision-1').textContent.length).toBeGreaterThan(10);
  });
});

describe('todas las misiones se pueden completar', () => {
  it('misiones de tarjetas y elecciones con fallos al principio', () => {
    [1, 3, 4, 5, 6, 8, 9, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 28, 30, 33, 34, 36, 38, 41, 42]
      .forEach((numero) => {
        const contenedor = jugarMision(numero, numero === 3 ? 2 : 1);
        expect(contenedor.querySelector('.botones-panel-final'), 'mision ' + numero).not.toBeNull();
        expect(aplicacion.estadoJuego.completadas[numero - 1]).toBe(true);
      });
  });

  it('talleres 2 y 7 llegan a tres combinaciones', () => {
    [2, 7].forEach((numero) => {
      const contenedor = jugarMision(numero);
      expect(aplicacion.estadoJuego.estrellasPorMision[numero - 1]).toBe(3);
      expect(contenedor.querySelector('.fila-botones').hidden).toBe(false);
    });
  });

  it('caza 14 y laboratorios con conclusion fallada una vez', () => {
    const caza = jugarMision(14, 1);
    expect(caza.querySelector('.botones-panel-final')).not.toBeNull();
    [25, 27, 29, 31, 32, 35, 37, 39, 40].forEach((numero) => {
      const contenedor = jugarMision(numero, 1);
      expect(contenedor.querySelector('.botones-panel-final'), 'lab ' + numero).not.toBeNull();
      expect(aplicacion.estadoJuego.completadas[numero - 1]).toBe(true);
    });
  });

  it('laboratorio sin medida y nota de una prueba restante', async () => {
    activar();
    const contenedor = document.createElement('div');
    contenedor.id = 'juego-prueba-lab';
    document.body.appendChild(contenedor);
    const lab = aplicacion.crearLaboratorio({
      idContenedor: 'juego-prueba-lab', numeroMision: 24,
      aviso: 'Aviso', minimoPruebas: 2, mensajeFinal: 'Fin',
      variable: {
        etiqueta: 'Que pruebas',
        opciones: [
          { id: 'a', texto: 'Opcion A', resultado: { texto: 'Salio A', medida: '', barras: [] } },
          { id: 'b', texto: 'Opcion B', resultado: { texto: 'Salio B', medida: '50 %', barras: [{ etiqueta: 'X', valor: 50 }] } }
        ]
      },
      conclusion: {
        pregunta: 'Conclusion',
        opciones: [
          { texto: 'Bien', correcta: true, comentario: 'Eso es' },
          { texto: 'Mal', correcta: false, comentario: 'No' }
        ]
      }
    });
    lab.reiniciar();
    expect(contenedor.querySelector('[data-lab-probar]').disabled).toBe(true);
    contenedor.querySelector('[data-lab-opcion="a"]').click();
    contenedor.querySelector('[data-lab-probar]').click();
    await esperar(30);
    expect(contenedor.textContent).toContain('Salio A');
    contenedor.querySelector('[data-lab-opcion="b"]').click();
    contenedor.querySelector('[data-lab-probar]').click();
    await esperar(30);
    expect(contenedor.querySelector('.barra-laboratorio')).not.toBeNull();
    contenedor.querySelector('[data-lab-conclusion="0"]').click();
    contenedor.querySelector('[data-lab-terminar]').click();
    expect(contenedor.querySelector('.botones-panel-final')).not.toBeNull();
    contenedor.remove();
  });
});
