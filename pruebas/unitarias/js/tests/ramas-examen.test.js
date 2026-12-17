// Pruebas de ramas del examen del alumnado y del docente que no cubren los
// archivos principales.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina, contenidoReal, esperar } from '../ayuda/cargar.js';

// Ramas que faltaban en el examen: singulares, sin curso, entrega completa
// o a falta de una, copia que falla, otro examen al dia siguiente y, en la
// correccion docente, respuestas incorrectas, vacias y nota completa.
const porId = (id) => document.getElementById(id);

describe('ramas examen alumno', () => {
  let aplicacion;

  beforeAll(async () => {
    localStorage.clear();
    ({ aplicacion } = await cargarPagina('examen'));
  });

  it('bloque con una sola pregunta se dice en singular', () => {
    const originales = aplicacion.PREGUNTAS_DEL_EXAMEN.slice();
    const ordenOriginal = aplicacion.PREGUNTAS_EN_ORDEN.slice();
    aplicacion.PREGUNTAS_DEL_EXAMEN.length = 0;
    aplicacion.PREGUNTAS_DEL_EXAMEN.push(originales[0]);
    aplicacion.PREGUNTAS_EN_ORDEN.length = 0;
    aplicacion.PREGUNTAS_EN_ORDEN.push(originales[0]);
    try {
      aplicacion.prepararRespuestas();
      aplicacion.pintarExamen();
      expect(porId('formulario-examen').textContent).toContain('1 pregunta');
    } finally {
      aplicacion.PREGUNTAS_DEL_EXAMEN.length = 0;
      aplicacion.PREGUNTAS_DEL_EXAMEN.push(...originales);
      aplicacion.PREGUNTAS_EN_ORDEN.length = 0;
      aplicacion.PREGUNTAS_EN_ORDEN.push(...ordenOriginal);
      aplicacion.prepararRespuestas();
      aplicacion.pintarExamen();
    }
  });

  it('abrir el examen sin curso y pedir entrega sin faltar ninguna o una', () => {
    aplicacion.estado.nombre = 'Ana';
    aplicacion.estado.curso = '';
    aplicacion.estado.respuestas = {};
    aplicacion.PREGUNTAS_DEL_EXAMEN.forEach((pregunta) => {
      aplicacion.estado.respuestas[pregunta.numero] = pregunta.tipo === 'escrita'
        ? Object.fromEntries(pregunta.campos.map((campo) => [campo.id, 'Texto']))
        : 'A';
    });
    aplicacion.abrirExamen();
    expect(porId('nombre-alumno').textContent).toBe('Ana');
    aplicacion.pedirEntrega();
    expect(porId('texto-dialogo-entrega').textContent.length).toBeGreaterThan(5);
    const primera = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo !== 'escrita');
    aplicacion.estado.respuestas[primera.numero] = '';
    aplicacion.pedirEntrega();
    expect(porId('texto-dialogo-entrega').textContent).toContain('1 pregunta');
    aplicacion.detenerCronometro();
  });

  it('copiar la entrega sin portapapeles ensena la caja y avisa', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    porId('contenido-entrega').value = '{"entrega":true}';
    porId('contenido-entrega').hidden = true;
    aplicacion.copiarEntrega();
    await esperar(10);
    expect(porId('estado-copia').textContent).not.toBe('Copiado.');
    expect(porId('estado-copia').textContent.length).toBeGreaterThan(3);
    expect(porId('contenido-entrega').hidden).toBe(false);
  });

  it('al dia siguiente el boton de otro examen abre la confirmacion', () => {
    aplicacion.estado.entrega = { fin: Date.now() - 86400000 };
    porId('boton-otro').click();
    expect(porId('dialogo-reiniciar').hasAttribute('open')).toBe(true);
    porId('dialogo-reiniciar').removeAttribute('open');
    aplicacion.estado.entrega = { fin: Date.now() };
    porId('boton-otro').click();
    expect(porId('dialogo-reiniciar').hasAttribute('open')).toBe(false);
    aplicacion.estado.entrega = null;
  });

  it('un cambio que no viene de un campo no refresca nada ni rompe', () => {
    const div = document.createElement('div');
    document.body.appendChild(div);
    expect(() => div.dispatchEvent(new window.Event('change', { bubbles: true })))
      .not.toThrow();
    div.remove();
  });
});

describe('ramas examen docente', () => {
  let aplicacion;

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
              niveles: [0, 0.25, 0.5], grupos: ['privacidad'], modo: 'contar' },
            { id: 'c2', texto: 'Pone un ejemplo', campo: p.campos[0].id,
              niveles: [0, 0.5], grupos: ['ejemplo'], modo: 'alguno' }
          ]
        };
      }
    });
    return claves;
  }

  function domDocente() {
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

  beforeAll(async () => {
    localStorage.clear();
    ({ aplicacion } = await cargarPagina('docente', { claves: clavesFalsas(), domDocente }));
  });

  it('respuestas incorrectas, vacias, sin curso y escritas en blanco', () => {
    const respuestas = {};
    let primeraTest = true;
    aplicacion.PREGUNTAS_DEL_EXAMEN.forEach((p) => {
      if (p.tipo === 'test') {
        respuestas[p.numero] = primeraTest ? '' : 'B';
        primeraTest = false;
      } else if (p.tipo === 'vf') {
        respuestas[p.numero] = 'F';
      } else {
        respuestas[p.numero] = Object.fromEntries(p.campos.map((c) => [c.id, '']));
      }
    });
    const entrega = aplicacion.construirEntrega({ nombre: 'Luis', curso: '' }, respuestas, 1000, 61000);
    expect(aplicacion.incorporarEntrega(entrega, 'luis.json').correcto).toBe(true);
    const alumno = aplicacion.estado.alumnos.find((a) => a.entrega.nombre === 'Luis');
    aplicacion.abrirCorreccion(alumno.entrega.id);
    expect(porId('titulo-correccion').textContent).toBe('Luis');
    expect(porId('pantalla-correccion').querySelectorAll('td.fallo').length)
      .toBeGreaterThan(0);
    expect(porId('pantalla-correccion').querySelectorAll('.respuesta-alumno.vacia').length)
      .toBeGreaterThan(0);
    const resumen = aplicacion.calcularResumen(alumno);
    expect(resumen.objetiva).toBe(0);
    expect(resumen.completo).toBe(false);
    const informe = aplicacion.construirInforme(alumno);
    expect(informe.textContent).toContain('Luis');
    expect(informe.textContent).not.toContain('Luis (');
  });

  it('con todos los criterios confirmados la nota es completa', () => {
    const alumno = aplicacion.estado.alumnos.find((a) => a.entrega.nombre === 'Luis');
    aplicacion.PREGUNTAS_DEL_EXAMEN
      .filter((p) => p.tipo === 'escrita')
      .forEach((p) => {
        alumno.correccion[p.numero + ':c1'] = 0.5;
        alumno.correccion[p.numero + ':c2'] = 0.5;
      });
    expect(aplicacion.calcularResumen(alumno).completo).toBe(true);
    aplicacion.actualizarResumen(alumno);
    expect(porId('barra-resumen').textContent).toContain('Nota');
    expect(porId('zona-informe').textContent).toContain('Nota:');
  });

  it('un cambio que no viene de un campo no rompe; sin MutationObserver arranca', async () => {
    const div = document.createElement('div');
    document.body.appendChild(div);
    expect(() => div.dispatchEvent(new window.Event('change', { bubbles: true })))
      .not.toThrow();
    div.remove();

    const observador = window.MutationObserver;
    delete window.MutationObserver;
    try {
      const { aplicacion: sinObservador } = await cargarPagina('docente', {
        claves: clavesFalsas(), domDocente
      });
      expect(sinObservador.estado.alumnos).toBeDefined();
    } finally {
      window.MutationObserver = observador;
    }
  });
});
