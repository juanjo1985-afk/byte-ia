// Pruebas de examen_docente.js: carga de entregas, corrección automática y
// resumen.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina, contenidoReal, esperar } from '../ayuda/cargar.js';

let aplicacion;
let registro;
const porId = (id) => document.getElementById(id);

// Claves FALSAS de prueba (las reales viven fuera del repo): test=A, vf=V y
// dos criterios por escrita para ejercitar sugerencias contar/alguno.
function clavesFalsas() {
  const claves = {};
  contenidoReal('es/examen').PREGUNTAS_DEL_EXAMEN.forEach((p) => {
    if (p.tipo === 'test') { claves[p.numero] = { correcta: 'A' }; }
    else if (p.tipo === 'vf') { claves[p.numero] = { correcta: 'V' }; }
    else {
      claves[p.numero] = {
        modelo: 'Respuesta modelo de prueba',
        criterios: [
          { id: 'c1', texto: 'Menciona privacidad', campo: p.campos[0].id,
            niveles: [0, 0.25, 0.5], grupos: ['privacidad', 'contrasena'], modo: 'contar' },
          { id: 'c2', texto: 'Pone un ejemplo', campo: p.campos[0].id,
            niveles: [0, 0.5], grupos: ['ejemplo'], modo: 'alguno' }
        ]
      };
    }
  });
  return claves;
}

function entregaDe(nombre, respuestasExtra = {}) {
  const respuestas = {};
  aplicacion.PREGUNTAS_DEL_EXAMEN.forEach((p) => {
    if (p.tipo === 'test') { respuestas[p.numero] = 'A'; }
    else if (p.tipo === 'vf') { respuestas[p.numero] = 'V'; }
    else {
      respuestas[p.numero] = {};
      p.campos.forEach((c) => { respuestas[p.numero][c.id] = 'La privacidad y la contrasena, por ejemplo'; });
    }
  });
  Object.assign(respuestas, respuestasExtra);
  return aplicacion.construirEntrega({ nombre, curso: '4B' }, respuestas, 1000, 61000);
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('docente', {
    claves: clavesFalsas(),
    domDocente() {
      document.body.innerHTML += `
        <section id="pantalla-lista">
          <h2 id="titulo-lista" tabindex="-1">Alumnado</h2>
          <input type="file" id="campo-archivos" multiple>
          <textarea id="campo-pegado"></textarea>
          <button id="boton-cargar-pegado" type="button">Cargar pegado</button>
          <button id="boton-csv" type="button">CSV</button>
          <button id="boton-borrar-todo" type="button">Borrar todo</button>
          <div id="mensajes-carga"></div>
          <p id="sin-alumnos">Sin alumnos</p>
          <table id="tabla-alumnos"><tbody id="cuerpo-alumnos"></tbody></table>
        </section>
        <section id="pantalla-correccion" hidden></section>
        <dialog id="dialogo-borrar">
          <button id="boton-no-borrar" type="button">No</button>
          <button id="boton-si-borrar" type="button">Si</button>
        </dialog>`;
    }
  }));
});

describe('examen_docente: carga de entregas', () => {
  it('arranca sin alumnos y con botones desactivados', () => {
    expect(aplicacion.estado.alumnos).toEqual([]);
    expect(porId('sin-alumnos').hidden).toBe(false);
    expect(porId('boton-csv').disabled).toBe(true);
  });

  it('incorpora entregas validas, rechaza duplicadas e invalidas', () => {
    const resultadoCorrecto = aplicacion.incorporarEntrega(entregaDe('Ana'), 'ana.json');
    expect(resultadoCorrecto.correcto).toBe(true);
    expect(resultadoCorrecto.texto).toContain('Ana');
    const duplicada = aplicacion.incorporarEntrega(entregaDe('Ana'), 'ana2.json');
    expect(duplicada.correcto).toBe(false);
    expect(aplicacion.incorporarEntrega({ formato: 'otro' }, 'mal.json').correcto).toBe(false);
    expect(aplicacion.incorporarTexto('{no json', 'roto.json').correcto).toBe(false);
    expect(aplicacion.incorporarTexto(JSON.stringify(entregaDe('Luis')), 'luis.json').correcto).toBe(true);
    expect(aplicacion.estado.alumnos).toHaveLength(2);
    expect(aplicacion.buscarAlumno(aplicacion.estado.alumnos[0].entrega.id).entrega.nombre).toBe('Ana');
    expect(aplicacion.buscarAlumno('no-existe')).toBeNull();
  });

  it('cargar pegado limpia la caja solo si va bien', () => {
    porId('campo-pegado').value = JSON.stringify(entregaDe('Marta'));
    porId('boton-cargar-pegado').click();
    expect(porId('campo-pegado').value).toBe('');
    expect(aplicacion.estado.alumnos.map((a) => a.entrega.nombre)).toContain('Marta');
    porId('campo-pegado').value = 'basura';
    porId('boton-cargar-pegado').click();
    expect(porId('campo-pegado').value).toBe('basura');
    expect(porId('mensajes-carga').textContent.length).toBeGreaterThan(5);
    expect(document.querySelectorAll('#cuerpo-alumnos tr')).toHaveLength(3);
  });

  it('leerArchivo rechaza archivos enormes y lee los normales', async () => {
    const enorme = new File(['x'], 'enorme.json');
    Object.defineProperty(enorme, 'size', { value: aplicacion.MAXIMO_BYTES_ARCHIVO + 1 });
    expect((await aplicacion.leerArchivo(enorme)).correcto).toBe(false);
    const normal = new File([JSON.stringify(entregaDe('Pablo'))], 'pablo.json', { type: 'application/json' });
    expect((await aplicacion.leerArchivo(normal)).correcto).toBe(true);
    await aplicacion.cargarArchivos([]);
    const otro = new File([JSON.stringify(entregaDe('Lucia'))], 'lucia.json');
    await aplicacion.cargarArchivos([otro]);
    expect(aplicacion.estado.alumnos.map((a) => a.entrega.nombre)).toContain('Lucia');
    expect(porId('mensajes-carga').textContent).toContain('Lucia');
  });

  it('guardar y leer estado revalida y sanea correcciones', () => {
    const ana = aplicacion.estado.alumnos.find((a) => a.entrega.nombre === 'Ana');
    const escrita = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'escrita');
    ana.correccion = { [escrita.numero + ':c1']: 0.5, [escrita.numero + ':c2']: 99, '999:c1': 1 };
    ana.comentario = 'Bien';
    aplicacion.guardarEstado();
    const leidos = aplicacion.leerEstado();
    const anaLeida = leidos.find((a) => a.entrega.nombre === 'Ana');
    expect(anaLeida.correccion).toEqual({ [escrita.numero + ':c1']: 0.5 });
    expect(anaLeida.comentario).toBe('Bien');
    expect(aplicacion.sanearCorreccion(null)).toEqual({});
    expect(aplicacion.todosLosCriterios().length).toBeGreaterThan(0);
    expect(aplicacion.claveDeCriterio({ numero: 15 }, { id: 'c1' })).toBe('15:c1');
  });
});

describe('examen_docente: correccion y resumen', () => {
  it('sugerirNivel cuenta grupos, modo alguno y texto vacio', () => {
    const contar = { niveles: [0, 0.25, 0.5], grupos: ['privacidad', 'contrasena'], modo: 'contar' };
    expect(aplicacion.sugerirNivel(contar, '')).toBe(0);
    expect(aplicacion.sugerirNivel(contar, 'nada que ver')).toBe(0);
    expect(aplicacion.sugerirNivel(contar, 'la privacidad importa')).toBe(0.25);
    expect(aplicacion.sugerirNivel(contar, 'privacidad y contraseña')).toBe(0.5);
    const alguno = { niveles: [0, 0.5], grupos: ['ejemplo'], modo: 'alguno' };
    expect(aplicacion.sugerirNivel(alguno, 'por ejemplo esto')).toBe(0.5);
    expect(aplicacion.sugerirNivel(alguno, 'sin eso')).toBe(0);
  });

  it('describirRespuesta y describirEstado', () => {
    const test = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'test');
    const vf = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'vf');
    expect(aplicacion.describirRespuesta(test, '')).toBe('—');
    expect(aplicacion.describirRespuesta(test, 'A')).toContain('A) ');
    expect(aplicacion.describirRespuesta(vf, 'V')).toBe('Verdadero');
    expect(aplicacion.describirRespuesta(vf, 'F')).toBe('Falso');
    expect(aplicacion.describirEstado({ completo: true, criteriosTotal: 4, criteriosConfirmados: 4 })).toBe('Completa');
    expect(aplicacion.describirEstado({ completo: false, criteriosTotal: 4, criteriosConfirmados: 3 })).toContain('1 criterio');
    expect(aplicacion.describirEstado({ completo: false, criteriosTotal: 4, criteriosConfirmados: 1 })).toContain('3 criterios');
  });

  it('calcularResumen suma objetiva, escritas confirmadas y sugerencias', () => {
    const ana = aplicacion.estado.alumnos.find((a) => a.entrega.nombre === 'Ana');
    const resumen = aplicacion.calcularResumen(ana);
    // Todas las objetivas bien con las claves falsas
    const objetivaEsperada = aplicacion.PREGUNTAS_DEL_EXAMEN
      .filter((p) => p.tipo !== 'escrita')
      .reduce((s, p) => s + p.puntos, 0);
    expect(resumen.objetiva).toBeCloseTo(objetivaEsperada);
    expect(resumen.notaConSugerencias).toBeGreaterThan(resumen.nota);
    expect(resumen.completo).toBe(false);
    expect(Object.keys(resumen.bloques)).toHaveLength(aplicacion.BLOQUES_DEL_EXAMEN.length);
    // Confirmar todo: completa
    aplicacion.todosLosCriterios().forEach(({ pregunta, criterio }) => {
      ana.correccion[aplicacion.claveDeCriterio(pregunta, criterio)] = criterio.niveles.at(-1);
    });
    const completo = aplicacion.calcularResumen(ana);
    expect(completo.completo).toBe(true);
    expect(completo.nota).toBe(completo.notaConSugerencias);
    ana.correccion = {};
  });

  it('sin clave de una pregunta objetiva no se rompe: puntua 0 y la tabla lo dice', () => {
    const ana = aplicacion.estado.alumnos.find((a) => a.entrega.nombre === 'Ana');
    const test = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.mision === 4);
    const guardada = globalThis.CLAVES_DEL_EXAMEN[test.numero];
    delete globalThis.CLAVES_DEL_EXAMEN[test.numero];
    try {
      const resumen = aplicacion.calcularResumen(ana);
      const fila = resumen.porPregunta.find((f) => f.numero === test.numero);
      expect(fila.puntos).toBe(0);
      const tabla = aplicacion.crearTablaObjetiva(ana);
      expect(tabla.textContent).toContain('falta la clave');
    } finally {
      globalThis.CLAVES_DEL_EXAMEN[test.numero] = guardada;
    }
  });

  it('abrir correccion, elegir nivel, aceptar sugerencias, comentario e imprimir', async () => {
    const ana = aplicacion.estado.alumnos.find((a) => a.entrega.nombre === 'Ana');
    aplicacion.abrirCorreccion('no-existe');
    aplicacion.abrirCorreccion(ana.entrega.id);
    expect(porId('pantalla-correccion').hidden).toBe(false);
    expect(porId('pantalla-lista').hidden).toBe(true);
    expect(porId('titulo-correccion').textContent).toContain('Ana');
    expect(porId('barra-resumen').textContent).toContain('de ' + aplicacion.DATOS_DEL_EXAMEN.puntos);
    expect(document.querySelectorAll('.criterio').length).toBe(aplicacion.todosLosCriterios().length);
    // Elegir un nivel a mano
    const escrita = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'escrita');
    const radio = document.querySelector(`input[name="criterio-${escrita.numero}-c1"][value="0.25"]`);
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
    expect(ana.correccion[escrita.numero + ':c1']).toBe(0.25);
    expect(porId(`estado-criterio-${escrita.numero}-c1`).textContent).toContain('Confirmado');
    // Boton de sugerencia de otro criterio
    porId(`sugerencia-criterio-${escrita.numero}-c2`).click();
    expect(ana.correccion[escrita.numero + ':c2']).toBe(0.5);
    // Aceptar sugerencias de la pregunta (los ya confirmados no cambian)
    const botonesAceptar = [...document.querySelectorAll('#pantalla-correccion button')]
      .filter((b) => b.textContent.length > 3);
    expect(botonesAceptar.length).toBeGreaterThan(0);
    aplicacion.aceptarSugerencias(ana, escrita);
    expect(ana.correccion[escrita.numero + ':c1']).toBe(0.25);
    // Comentario
    const comentario = porId('campo-comentario');
    comentario.value = 'Muy bien';
    comentario.dispatchEvent(new Event('input', { bubbles: true }));
    expect(ana.comentario).toBe('Muy bien');
    expect(porId('zona-informe').textContent).toContain('Muy bien');
    // Imprimir
    const imprimir = [...document.querySelectorAll('#pantalla-correccion button')]
      .find((b) => b.className.includes('principal'));
    imprimir.click();
    expect(registro.impreso).toBe(true);
    await esperar(5);
  });

  it('navegar entre alumnos y volver a la lista', () => {
    aplicacion.irAlVecino(1);
    expect(aplicacion.estado.activo).not.toBe('');
    const activo = aplicacion.estado.activo;
    aplicacion.irAlVecino(-1);
    expect(aplicacion.estado.activo).not.toBe(activo);
    aplicacion.irAlVecino(-99); // sin destino: se queda
    aplicacion.volverALista();
    expect(porId('pantalla-lista').hidden).toBe(false);
    expect(aplicacion.estado.activo).toBe('');
  });

  it('descargar resumen CSV con filas por alumno', async () => {
    porId('boton-csv').click();
    const descarga = registro.descargas.at(-1);
    expect(descarga.download).toBe('resumen-examen-ia.csv');
    const texto = await registro.blobsPorUrl.get(descarga.href).text();
    expect(texto).toContain('"Ana"');
    expect(texto).toContain('"Nombre";"Curso"');
  });

  it('borrar todo pide confirmacion y vacia la lista', () => {
    porId('boton-borrar-todo').click();
    expect(porId('dialogo-borrar').hasAttribute('open')).toBe(true);
    porId('boton-no-borrar').click();
    expect(aplicacion.estado.alumnos.length).toBeGreaterThan(0);
    porId('boton-borrar-todo').click();
    porId('boton-si-borrar').click();
    expect(aplicacion.estado.alumnos).toEqual([]);
    expect(localStorage.getItem(aplicacion.CLAVE_CORRECCION)).toBeNull();
    expect(porId('sin-alumnos').hidden).toBe(false);
  });

  it('limite de alumnos', () => {
    const falsos = Array.from({ length: aplicacion.MAXIMO_ALUMNOS }, (_, i) => ({
      entrega: { id: 'id' + i, nombre: 'Alumno' + i, curso: '', respuestas: {} },
      correccion: {}, comentario: ''
    }));
    aplicacion.estado.alumnos = falsos;
    const resultado = aplicacion.incorporarEntrega(entregaDe('Extra'), 'extra.json');
    expect(resultado.correcto).toBe(false);
    expect(resultado.texto).toContain(String(aplicacion.MAXIMO_ALUMNOS));
    aplicacion.estado.alumnos = [];
    aplicacion.pintarLista();
  });
});
