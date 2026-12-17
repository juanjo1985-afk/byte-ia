// Pruebas v4 de la materia genérica: glosario, escuchar, texto grande,
// examen con umbral y sin responder, diploma con nombre y fecha.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;
let registro;
const botonPorTexto = (texto) => [...document.querySelectorAll('button')]
  .find((b) => b.textContent.trim() === texto);

beforeAll(async () => {
  localStorage.clear();
  history.replaceState(null, '', '/');
  ({ aplicacion, registro } = await cargarPagina('materia'));
});

describe('v4 materia de primera clase (MM-03/UX3-07)', () => {
  it('mapa con glosario y texto grande', () => {
    expect(document.body.textContent).toContain('Glosario');
    expect(document.body.textContent).toContain('Número par');
    botonPorTexto('Texto grande').click();
    expect(document.body.classList.contains('texto-grande-materia')).toBe(true);
    botonPorTexto('Texto grande').click();
  });

  it('misión con bloque lista y escuchar teoría', () => {
    document.querySelector('.tarjeta-mision-materia button').click();
    expect(document.body.textContent).toContain('Pares: 2, 4, 6, 8');
    globalThis.SpeechSynthesisUtterance = class { constructor(texto) { this.texto = texto; } };
    botonPorTexto('Escuchar la teoría').click();
    expect(registro.hablado.length).toBeGreaterThan(0);
    botonPorTexto('Par').click();
    botonPorTexto('Impar').click();
    botonPorTexto('Par').click();
    botonPorTexto('Volver a las misiones').click();
    document.querySelectorAll('.tarjeta-mision-materia button')[1].click();
    botonPorTexto('5').click();
    botonPorTexto('8').click();
    botonPorTexto('Volver a las misiones').click();
  });

  it('examen: sin responder avisa, umbral aprueba sin 100 % y diploma persiste', () => {
    botonPorTexto('Examen de la materia').click();
    botonPorTexto('Entregar examen').click();
    expect(document.querySelector('.aviso-materia').textContent)
      .toContain('sin responder: 2');
    const preguntas = document.querySelectorAll('.pregunta-materia-examen');
    preguntas[0].querySelectorAll('label')[1].click(); // correcta
    preguntas[1].querySelectorAll('label')[1].click(); // incorrecta: 1 de 2 = umbral
    const campo = document.querySelector('.examen-materia input[type="text"]');
    campo.value = 'Ana';
    botonPorTexto('Entregar examen').click();
    expect(document.querySelector('.aviso-materia').textContent).toContain('aprobado');
    expect(aplicacion.progresoMateria.examenAprobado).toBe(true);
    expect(aplicacion.progresoMateria.nombreDiploma).toBe('Ana');
    expect(aplicacion.progresoMateria.fechaDiploma).toBeTruthy();
    // Segundo intento peor: el diploma no desaparece.
    preguntas[0].querySelectorAll('label')[0].click();
    botonPorTexto('Entregar examen').click();
    expect(aplicacion.progresoMateria.examenAprobado).toBe(true);
    botonPorTexto('Volver a las misiones').click();
    expect(document.body.textContent).toContain('Ana');
    expect(document.body.textContent).toContain('Fecha:');
  });

  it('umbral por defecto si la materia no lo declara', () => {
    delete aplicacion.datosMateria.examen.umbralAprobado;
    botonPorTexto('Examen de la materia').click();
    const preguntas = document.querySelectorAll('.pregunta-materia-examen');
    preguntas[0].querySelectorAll('label')[1].click();
    preguntas[1].querySelectorAll('label')[0].click();
    botonPorTexto('Entregar examen').click();
    expect(document.querySelector('.aviso-materia').textContent).toContain('aprobado');
  });

  it('ramas: sin glosario, diploma sin nombre/fecha y sin voz', () => {
    const glosario = aplicacion.datosMateria.glosario;
    delete aplicacion.datosMateria.glosario;
    aplicacion.progresoMateria.nombreDiploma = '';
    aplicacion.progresoMateria.fechaDiploma = '';
    aplicacion.mostrarVistaMateria(aplicacion.vistaMapaMateria());
    aplicacion.datosMateria.glosario = glosario;
    const diploma = aplicacion.datosMateria.diploma;
    delete aplicacion.datosMateria.diploma;
    aplicacion.mostrarVistaMateria(aplicacion.vistaMapaMateria());
    expect(document.body.textContent).toContain('Diploma');
    aplicacion.datosMateria.diploma = diploma;
    const voz = window.speechSynthesis;
    delete window.speechSynthesis;
    aplicacion.mostrarVistaMateria(
      aplicacion.vistaMisionMateria(aplicacion.datosMateria.misiones[0]));
    botonPorTexto('Escuchar la teoría').click();
    window.speechSynthesis = voz;
  });

  it('textos obligatorios del motor desde el JSON de la materia', () => {
    expect(aplicacion.interfazMateria('glosario')).toBe('Glosario');
    expect(aplicacion.interfazMateria('sinResponder', { n: 3 }))
      .toContain('sin responder: 3');
  });
});
