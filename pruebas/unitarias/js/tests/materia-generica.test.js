// Pruebas del motor genérico de materias (UX-08) con la materia de prueba:
// solo JSON + manifiesto, sin tocar fuente/js para añadirla.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;

function botonPorTexto(texto) {
  return [...document.querySelectorAll('button')]
    .find((b) => b.textContent.trim() === texto);
}

beforeAll(async () => {
  localStorage.clear();
  history.replaceState(null, '', '/');
  ({ aplicacion } = await cargarPagina('materia'));
});

describe('materia genérica: arranque y mapa', () => {
  it('título y mapa desde el manifiesto, misión 2 bloqueada', () => {
    expect(document.title).toContain('Materia de prueba');
    expect(document.querySelectorAll('.tarjeta-mision-materia')).toHaveLength(2);
    expect(document.body.textContent).toContain('Bloqueada');
    expect(document.body.textContent).toContain('Completa las dos misiones');
  });

  it('estrellas según aciertos a la primera', () => {
    expect(aplicacion.estrellasMateria(3, 3)).toBe(3);
    expect(aplicacion.estrellasMateria(2, 3)).toBe(2);
    expect(aplicacion.estrellasMateria(0, 3)).toBe(1);
  });

  it('idioma por dirección, guardado o castellano', () => {
    expect(aplicacion.idiomaMateria()).toBe('es');
  });
});

describe('materia genérica: misiones y examen', () => {
  it('tarjetas con un fallo: completa y guarda progreso', () => {
    document.querySelector('.tarjeta-mision-materia button').click();
    botonPorTexto('Impar').click(); // fallo en el 4
    expect(document.querySelector('.aviso-materia').textContent).toContain('otra vez');
    botonPorTexto('Par').click();
    botonPorTexto('Impar').click();
    botonPorTexto('Par').click();
    expect(document.querySelector('.aviso-materia').textContent).toContain('completada');
    const guardado = JSON.parse(localStorage.getItem('byte-materia-prueba-progreso'));
    expect(guardado.estrellas[0]).toBeGreaterThan(0);
    botonPorTexto('Volver a las misiones').click();
  });

  it('elecciones y examen aprobado muestran el diploma', () => {
    document.querySelectorAll('.tarjeta-mision-materia button')[1].click();
    botonPorTexto('5').click();
    botonPorTexto('8').click();
    expect(document.querySelector('.aviso-materia').textContent).toContain('completada');
    botonPorTexto('Volver a las misiones').click();
    botonPorTexto('Examen de la materia').click();
    const preguntas = document.querySelectorAll('.pregunta-materia-examen');
    preguntas[0].querySelectorAll('label')[1].click(); // 6
    preguntas[1].querySelectorAll('label')[0].click(); // 5
    botonPorTexto('Entregar examen').click();
    expect(document.querySelector('.aviso-materia').textContent).toContain('2 de 2');
    botonPorTexto('Volver a las misiones').click();
    expect(document.body.textContent).toContain('Diploma');
    expect(botonPorTexto('Imprimir diploma')).toBeTruthy();
  });

  it('progreso válido queda intacto, sin aviso ni copia apartada', () => {
    const valido = { estrellas: [3, 1], examenAprobado: false, nombreDiploma: 'Ana', fechaDiploma: '17/12/2026' };
    localStorage.setItem('byte-materia-prueba-progreso', JSON.stringify(valido));
    aplicacion.avisoProgresoRecuperadoMateria = false;
    expect(aplicacion.cargarProgresoMateria()).toEqual(valido);
    expect(aplicacion.avisoProgresoRecuperadoMateria).toBe(false);
    expect(localStorage.getItem('byte-materia-prueba-progreso')).toBe(JSON.stringify(valido));
    expect(Object.keys(localStorage).some((c) => c.includes('-corrupto-'))).toBe(false);
  });

  it('datos parciales o raros se sanean conservando lo válido y avisando', () => {
    aplicacion.avisoProgresoRecuperadoMateria = false;
    localStorage.setItem('byte-materia-prueba-progreso', JSON.stringify({
      estrellas: [99, '2', 3], examenAprobado: 'sí', nombreDiploma: 42, extra: true
    }));
    expect(aplicacion.cargarProgresoMateria()).toEqual({
      estrellas: [3, 2], examenAprobado: false, nombreDiploma: '', fechaDiploma: ''
    });
    expect(aplicacion.avisoProgresoRecuperadoMateria).toBe(true);
    const copia = Object.keys(localStorage).find((c) => c.includes('-corrupto-'));
    expect(JSON.parse(localStorage.getItem(copia)).extra).toBe(true);
    expect(JSON.parse(localStorage.getItem('byte-materia-prueba-progreso')).estrellas).toEqual([3, 2]);
    aplicacion.mostrarVistaMateria(aplicacion.vistaMapaMateria());
    expect(document.querySelector('.aviso-progreso-recuperado').textContent)
      .toContain('se ha conservado todo lo que era válido');
  });

  it('normalizarProgresoMateria acota y descarta lo imposible', () => {
    const vacio = { estrellas: [0, 0], examenAprobado: false, nombreDiploma: '', fechaDiploma: '' };
    expect(aplicacion.normalizarProgresoMateria(null)).toEqual(vacio);
    expect(aplicacion.normalizarProgresoMateria([3, 3])).toEqual(vacio);
    expect(aplicacion.normalizarProgresoMateria('texto')).toEqual(vacio);
    expect(aplicacion.normalizarProgresoMateria({ estrellas: 'muchas' })).toEqual(vacio);
    expect(aplicacion.normalizarProgresoMateria({
      estrellas: [-2, 2.6], examenAprobado: true,
      nombreDiploma: '  Ana   María  ', fechaDiploma: ' 17/12/2026 '
    })).toEqual({ estrellas: [0, 3], examenAprobado: true, nombreDiploma: 'Ana María', fechaDiploma: '17/12/2026' });
  });

  it('JSON corrupto: de cero, con aviso y copia apartada', () => {
    aplicacion.avisoProgresoRecuperadoMateria = false;
    localStorage.setItem('byte-materia-prueba-progreso', '{corrupto');
    expect(aplicacion.cargarProgresoMateria().estrellas).toEqual([0, 0]);
    expect(aplicacion.avisoProgresoRecuperadoMateria).toBe(true);
    const copia = Object.keys(localStorage).find((c) => c.includes('-corrupto-'));
    expect(localStorage.getItem(copia)).toBe('{corrupto');
  });

  it('sin progreso guardado no hay aviso', () => {
    localStorage.removeItem('byte-materia-prueba-progreso');
    aplicacion.avisoProgresoRecuperadoMateria = false;
    expect(aplicacion.cargarProgresoMateria().estrellas).toEqual([0, 0]);
    expect(aplicacion.avisoProgresoRecuperadoMateria).toBe(false);
  });

  it('copias corruptas: caducan a los 30 días y sin fecha válida', () => {
    const hoy = new Date().toISOString().slice(0, 10);
    const vieja = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    localStorage.setItem('byte-materia-prueba-progreso-corrupto-' + vieja, 'vieja');
    localStorage.setItem('byte-materia-prueba-progreso-corrupto-' + hoy, 'reciente');
    localStorage.setItem('byte-materia-prueba-progreso-corrupto-sinfecha', 'rara');
    localStorage.setItem('otra-clave-corrupto-' + vieja, 'ajena');
    aplicacion.cargarProgresoMateria();
    expect(localStorage.getItem('byte-materia-prueba-progreso-corrupto-' + vieja)).toBeNull();
    expect(localStorage.getItem('byte-materia-prueba-progreso-corrupto-' + hoy)).toBe('reciente');
    expect(localStorage.getItem('byte-materia-prueba-progreso-corrupto-sinfecha')).toBeNull();
    expect(localStorage.getItem('otra-clave-corrupto-' + vieja)).toBe('ajena');
  });

  it('si apartar la copia falla, el aviso sigue y lo válido se conserva', () => {
    localStorage.setItem('byte-materia-prueba-progreso', JSON.stringify({ estrellas: [2] }));
    aplicacion.avisoProgresoRecuperadoMateria = false;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('cuota'); };
    try {
      expect(aplicacion.cargarProgresoMateria().estrellas).toEqual([2, 0]);
    } finally {
      Storage.prototype.setItem = original;
    }
    expect(aplicacion.avisoProgresoRecuperadoMateria).toBe(true);
  });

  it('aviso de recuperación sin texto en los datos usa el de reserva', () => {
    const texto = aplicacion.datosMateria.textos.progresoRecuperado;
    delete aplicacion.datosMateria.textos.progresoRecuperado;
    aplicacion.avisoProgresoRecuperadoMateria = true;
    try {
      aplicacion.mostrarVistaMateria(aplicacion.vistaMapaMateria());
      expect(document.querySelector('.aviso-progreso-recuperado').textContent)
        .toContain('no se podía leer entero');
    } finally {
      aplicacion.datosMateria.textos.progresoRecuperado = texto;
      aplicacion.avisoProgresoRecuperadoMateria = false;
    }
  });

  it('guardarProgresoMateria devuelve false si el almacenamiento falla', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('cuota'); };
    try {
      expect(aplicacion.guardarProgresoMateria()).toBe(false);
    } finally {
      Storage.prototype.setItem = original;
    }
    expect(aplicacion.guardarProgresoMateria()).toBe(true);
  });
});
