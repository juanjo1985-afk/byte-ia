// Pruebas de examen_alumno.js: inicio del examen, validación y entrega.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina, esperar } from '../ayuda/cargar.js';

let aplicacion;
let registro;
const porId = (id) => document.getElementById(id);

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('examen'));
});

describe('examen_alumno: inicio y validacion', () => {
  it('sin nombre o con datos personales no empieza', () => {
    porId('campo-nombre').value = '   ';
    porId('campo-curso').value = '';
    porId('formulario-inicio').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(porId('error-inicio').hidden).toBe(false);
    expect(porId('error-inicio').textContent.length).toBeGreaterThan(5);
    porId('campo-nombre').value = 'Ana García López';
    porId('formulario-inicio').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(porId('error-inicio').textContent).toMatch(/apellidos/i);
    porId('campo-nombre').value = 'Ana';
    porId('campo-curso').value = '612345678';
    porId('formulario-inicio').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(porId('error-inicio').hidden).toBe(false);
  });

  it('empieza, pinta las 23 preguntas y el cronometro', () => {
    porId('campo-nombre').value = 'Ana';
    porId('campo-curso').value = '4B';
    porId('casilla-cronometro').checked = true;
    porId('formulario-inicio').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(porId('pantalla-examen').hidden).toBe(false);
    expect(porId('pantalla-inicio').hidden).toBe(true);
    expect(porId('nombre-alumno').textContent).toContain('Ana (4B)');
    expect(document.querySelectorAll('#formulario-examen fieldset')).toHaveLength(aplicacion.PREGUNTAS_DEL_EXAMEN.length);
    expect(porId('progreso').textContent).toBe('Contestadas: 0 de ' + aplicacion.PREGUNTAS_DEL_EXAMEN.length);
    expect(porId('cronometro').textContent).toMatch(/^\d+:\d{2}$/);
    expect(aplicacion.preguntasSinContestar()).toHaveLength(aplicacion.PREGUNTAS_DEL_EXAMEN.length);
  });

  it('responder test, vf y escrita actualiza progreso y borrador', async () => {
    const test = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'test');
    const radio = document.querySelector(`input[name="pregunta-${test.numero}"][value="B"]`);
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
    expect(aplicacion.estado.respuestas[test.numero]).toBe('B');
    expect(radio.closest('label').classList.contains('marcada')).toBe(true);
    const vf = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'vf');
    const radioVf = document.querySelector(`input[name="pregunta-${vf.numero}"][value="V"]`);
    radioVf.checked = true;
    radioVf.dispatchEvent(new Event('change', { bubbles: true }));
    expect(aplicacion.estaContestada(vf)).toBe(true);
    const escrita = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'escrita');
    const caja = porId(`pregunta-${escrita.numero}-${escrita.campos[0].id}`);
    caja.value = 'Mi respuesta';
    caja.dispatchEvent(new Event('input', { bubbles: true }));
    expect(aplicacion.estaContestada(escrita)).toBe(true);
    expect(porId('progreso').textContent).toContain('Contestadas: 3 de');
    await esperar(600); // guardado programado a los 500 ms
    const borrador = JSON.parse(localStorage.getItem(aplicacion.CLAVE_BORRADOR));
    expect(borrador.nombre).toBe('Ana');
    expect(borrador.respuestas[test.numero]).toBe('B');
    // Foco visible marca la etiqueta
    radio.dispatchEvent(new Event('focusin', { bubbles: true }));
    radio.dispatchEvent(new Event('focusout', { bubbles: true }));
  });

  it('cronometro avisa a los 5 minutos y al llegar a cero', () => {
    const minutos = aplicacion.DATOS_DEL_EXAMEN.minutos;
    aplicacion.estado.inicio = Date.now() - (minutos * 60 - 200) * 1000;
    aplicacion.estado.avisado5 = false;
    aplicacion.estado.avisado0 = false;
    aplicacion.actualizarCronometro();
    expect(porId('aviso-tiempo').hidden).toBe(false);
    expect(aplicacion.estado.avisado5).toBe(true);
    aplicacion.actualizarCronometro(); // no repite
    aplicacion.estado.inicio = Date.now() - (minutos * 60 + 10) * 1000;
    aplicacion.actualizarCronometro();
    expect(porId('cronometro').textContent).toBe('0:00');
    expect(aplicacion.estado.avisado0).toBe(true);
    aplicacion.estado.inicio = Date.now();
    aplicacion.detenerCronometro();
    expect(aplicacion.estado.temporizador).toBeNull();
  });

  it('pedir entrega avisa de las que faltan y se puede seguir', () => {
    porId('boton-entregar').click();
    expect(porId('dialogo-entrega').hasAttribute('open')).toBe(true);
    expect(porId('texto-dialogo-entrega').textContent).toMatch(/faltan|Faltan|\d+/);
    porId('boton-seguir').click();
    expect(porId('dialogo-entrega').hasAttribute('open')).toBe(false);
  });

  it('entregar guarda la entrega, pinta el final y permite descargar/copiar', async () => {
    porId('boton-entregar').click();
    porId('boton-confirmar-entrega').click();
    expect(porId('pantalla-final').hidden).toBe(false);
    expect(porId('resumen-final').textContent).toContain('Ana');
    expect(porId('resumen-final').textContent).toContain('3 de ' + aplicacion.PREGUNTAS_DEL_EXAMEN.length);
    const entrega = JSON.parse(porId('contenido-entrega').value);
    expect(entrega.alumno.nombre).toBe('Ana');
    expect(localStorage.getItem(aplicacion.CLAVE_BORRADOR)).toBeNull();
    expect(JSON.parse(localStorage.getItem(aplicacion.CLAVE_ENTREGA)).alumno.nombre).toBe('Ana');
    porId('boton-descargar').click();
    expect(registro.descargas.at(-1).download).toBe('examen-ia-ana.json');
    porId('boton-copiar').click();
    await esperar(10);
    expect(porId('estado-copia').textContent).toBe('Copiado.');
    // Un examen al dia: hoy no puede empezar otro
    expect(aplicacion.puedeEmpezarOtroExamen()).toBe(false);
    expect(porId('boton-otro').disabled).toBe(true);
    porId('boton-otro').click();
    aplicacion.empezarOtroExamen();
    expect(porId('pantalla-final').hidden).toBe(false);
    // Si la entrega fue ayer, si puede
    aplicacion.estado.entrega.fin = Date.now() - 86400000;
    expect(aplicacion.puedeEmpezarOtroExamen()).toBe(true);
    porId('boton-otro').disabled = false;
    porId('boton-otro').click();
    expect(porId('dialogo-reiniciar').hasAttribute('open')).toBe(true);
    porId('boton-no-reiniciar').click();
    expect(porId('dialogo-reiniciar').hasAttribute('open')).toBe(false);
    porId('boton-otro').click();
    porId('boton-si-reiniciar').click();
    expect(porId('pantalla-inicio').hidden).toBe(false);
    expect(aplicacion.estado.entrega).toBeNull();
    expect(localStorage.getItem(aplicacion.CLAVE_ENTREGA)).toBeNull();
  });

  it('borrador: leer valido sanea, continuar y descartar', () => {
    expect(aplicacion.leerBorradorValido()).toBeNull();
    localStorage.setItem(aplicacion.CLAVE_BORRADOR, JSON.stringify({ nombre: '', inicio: 1, respuestas: {} }));
    expect(aplicacion.leerBorradorValido()).toBeNull();
    const test = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'test');
    localStorage.setItem(aplicacion.CLAVE_BORRADOR, JSON.stringify({
      nombre: '  Luis ', curso: '4A', inicio: Date.now() - 60000, cronometro: false,
      respuestas: { [test.numero]: 'Z', 999: 'A' }
    }));
    const borrador = aplicacion.leerBorradorValido();
    expect(borrador.nombre).toBe('Luis');
    expect(borrador.cronometro).toBe(false);
    expect(borrador.respuestas[test.numero]).toBe('');
    porId('aviso-borrador').hidden = false;
    porId('boton-continuar').click();
    expect(porId('pantalla-examen').hidden).toBe(false);
    expect(porId('zona-cronometro').hidden).toBe(true);
    aplicacion.detenerCronometro();
    porId('boton-descartar').click();
    expect(localStorage.getItem(aplicacion.CLAVE_BORRADOR)).toBeNull();
    expect(porId('aviso-borrador').hidden).toBe(true);
    // Continuar sin borrador oculta el aviso
    porId('aviso-borrador').hidden = false;
    aplicacion.continuarExamen();
    expect(porId('aviso-borrador').hidden).toBe(true);
  });

  it('titulos de pregunta y pantallas', () => {
    const pregunta = aplicacion.PREGUNTAS_DEL_EXAMEN[0];
    expect(aplicacion.crearTituloDePregunta(pregunta)).toMatch(/^1\. /);
    aplicacion.mostrarPantalla('pantalla-inicio');
    expect(porId('pantalla-inicio').hidden).toBe(false);
    aplicacion.mostrarPantalla('pantalla-final');
    expect(porId('pantalla-final').hidden).toBe(false);
    expect(aplicacion.respuestaVacia({ tipo: 'test' })).toBe('');
    expect(aplicacion.respuestaVacia({ tipo: 'escrita', campos: [{ id: 'a' }, { id: 'b' }] }))
      .toEqual({ a: '', b: '' });
    window.dispatchEvent(new Event('pagehide'));
    vi.restoreAllMocks();
  });
});
