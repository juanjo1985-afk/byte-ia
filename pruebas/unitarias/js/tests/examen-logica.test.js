// Pruebas de examen_logica.js (formato, escudo de datos personales, entrega,
// CSV y almacenamiento) y de examen_preguntas.js.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;
let registro;

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('examen'));
});

describe('examen_logica: formato basico', () => {
  it('letraDeOpcion mapea 0..3 a A..D y fuera de rango a vacio', () => {
    expect([0, 1, 2, 3].map(aplicacion.letraDeOpcion)).toEqual(['A', 'B', 'C', 'D']);
    expect(aplicacion.letraDeOpcion(4)).toBe('');
    expect(aplicacion.letraDeOpcion(-1)).toBe('');
  });

  it('limpiarTexto quita controles, conserva saltos y recorta', () => {
    expect(aplicacion.limpiarTexto('  hola\u0000\u0007 mundo\nsegunda  ', 100)).toBe('hola mundo\nsegunda');
    expect(aplicacion.limpiarTexto(null, 10)).toBe('');
    expect(aplicacion.limpiarTexto(undefined, 10)).toBe('');
    expect(aplicacion.limpiarTexto(12345, 3)).toBe('123');
  });

  it('normalizarTexto pasa a minusculas sin tildes ni signos', () => {
    expect(aplicacion.normalizarTexto('¡Hola, MÜNDO! ¿Qué tal?')).toBe('hola mundo que tal');
    expect(aplicacion.normalizarTexto('  a---b___c  ')).toBe('a b c');
  });

  it('fechaLocalDe formatea AAAA-MM-DD en hora local', () => {
    const ms = new Date(2026, 0, 5, 23, 59).getTime();
    expect(aplicacion.fechaLocalDe(ms)).toBe('2026-01-05');
  });

  it('puntos: redondeo a 2 decimales y coma decimal', () => {
    expect(aplicacion.redondearPuntos(0.1 + 0.2)).toBe(0.3);
    expect(aplicacion.formatearPuntos(0.5)).toBe('0,5');
    expect(aplicacion.formatearPuntos(5)).toBe('5');
    expect(aplicacion.formatearPuntos(1.005)).toBe('1'); // redondeo binario conocido
  });

  it('formatearTiempo pasa segundos a m:ss y nunca negativo', () => {
    expect(aplicacion.formatearTiempo(75)).toBe('1:15');
    expect(aplicacion.formatearTiempo(0)).toBe('0:00');
    expect(aplicacion.formatearTiempo(3600)).toBe('60:00');
    expect(aplicacion.formatearTiempo(-30)).toBe('0:00');
    expect(aplicacion.formatearTiempo(59.6)).toBe('1:00');
  });

  it('crearIdentificador es estable y distingue textos', () => {
    expect(aplicacion.crearIdentificador('Ana|123')).toBe(aplicacion.crearIdentificador('Ana|123'));
    expect(aplicacion.crearIdentificador('Ana|123')).not.toBe(aplicacion.crearIdentificador('Ana|124'));
    expect(aplicacion.crearIdentificador('')).toMatch(/^[0-9a-f]+$/);
  });

  it('nombreDeArchivo sanea, recorta a 30 y pone alumno por defecto', () => {
    expect(aplicacion.nombreDeArchivo('María José Ñuñez')).toBe('examen-ia-maria-jose-nunez.json');
    expect(aplicacion.nombreDeArchivo('!!!')).toBe('examen-ia-alumno.json');
    expect(aplicacion.nombreDeArchivo('a'.repeat(50))).toBe('examen-ia-' + 'a'.repeat(30) + '.json');
    expect(aplicacion.nombreDeArchivo('Ana ' + 'b'.repeat(40))).not.toMatch(/-\.json$/);
  });
});

describe('examen_logica: escudo de datos personales', () => {
  it('acepta nombre de pila y nombre compuesto de dos palabras', () => {
    expect(aplicacion.motivoDeDatosPersonales('Ana', true)).toBe('');
    expect(aplicacion.motivoDeDatosPersonales('Ana María', true)).toBe('');
    expect(aplicacion.motivoDeDatosPersonales('4ºB', false)).toBe('');
  });

  it('rechaza correos, telefonos y tres o mas palabras', () => {
    expect(aplicacion.motivoDeDatosPersonales('ana@ejemplo.es', true)).toMatch(/correo/i);
    expect(aplicacion.motivoDeDatosPersonales('612345678', true)).toMatch(/teléfono|números/i);
    expect(aplicacion.motivoDeDatosPersonales('6 1 2 3 4', true)).not.toBe('');
    expect(aplicacion.motivoDeDatosPersonales('Ana García López', true)).toMatch(/apellidos/i);
    // En el curso no se aplica la regla de las tres palabras
    expect(aplicacion.motivoDeDatosPersonales('cuarto de primaria', false)).toBe('');
    expect(aplicacion.motivoDeDatosPersonales('', true)).toBe('');
    expect(aplicacion.motivoDeDatosPersonales(null, true)).toBe('');
  });
});

describe('examen_logica: entrega', () => {
  it('construirEntrega calcula segundos y conserva respuestas', () => {
    const entrega = aplicacion.construirEntrega(
      { nombre: 'Ana', curso: '4B' }, { 1: 'A' }, 1000, 61500);
    expect(entrega.formato).toBe(aplicacion.DATOS_DEL_EXAMEN.formato);
    expect(entrega.version).toBe(aplicacion.DATOS_DEL_EXAMEN.version);
    expect(entrega.segundos).toBe(61); // 60,5 redondea a 61? Math.round(60.5)=61
    expect(entrega.alumno).toEqual({ nombre: 'Ana', curso: '4B' });
    expect(aplicacion.construirEntrega({ nombre: 'A', curso: '' }, {}, 5000, 1000).segundos).toBe(0);
  });

  it('validarEntrega acepta una entrega real y la sanea', () => {
    const respuestas = {};
    aplicacion.PREGUNTAS_DEL_EXAMEN.forEach((p) => {
      if (p.tipo === 'test') { respuestas[p.numero] = 'B'; }
      else if (p.tipo === 'vf') { respuestas[p.numero] = 'V'; }
      else {
        respuestas[p.numero] = {};
        p.campos.forEach((c) => { respuestas[p.numero][c.id] = '  texto  '; });
      }
    });
    const bruto = aplicacion.construirEntrega(
      { nombre: 'Ana\nMaría', curso: '4B' }, respuestas, 1000, 2000);
    bruto.extraPeligroso = '<script>';
    const { entrega, errores } = aplicacion.validarEntrega(bruto);
    expect(errores).toEqual([]);
    expect(entrega.nombre).toBe('Ana María');
    expect(entrega.extraPeligroso).toBeUndefined();
    expect(entrega.id).toBe(aplicacion.crearIdentificador('Ana María|1000'));
    const escrita = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo !== 'test' && p.tipo !== 'vf');
    expect(entrega.respuestas[escrita.numero][escrita.campos[0].id]).toBe('texto');
  });

  it('validarEntrega rechaza formato, version y nombre vacio', () => {
    expect(aplicacion.validarEntrega(null).entrega).toBeNull();
    expect(aplicacion.validarEntrega('texto').errores).toHaveLength(1);
    expect(aplicacion.validarEntrega({ formato: 'otro' }).entrega).toBeNull();
    const base = aplicacion.construirEntrega({ nombre: 'Ana', curso: '' }, {}, 0, 0);
    expect(aplicacion.validarEntrega({ ...base, version: 999 }).entrega).toBeNull();
    expect(aplicacion.validarEntrega({ ...base, alumno: { nombre: '   ' } }).entrega).toBeNull();
    expect(aplicacion.validarEntrega({ ...base, alumno: null }).entrega).toBeNull();
  });

  it('validarEntrega limpia respuestas invalidas y acota segundos', () => {
    const base = aplicacion.construirEntrega({ nombre: 'Ana', curso: 'x'.repeat(50) }, {}, 0, 0);
    const test = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'test');
    const vf = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo === 'vf');
    const escrita = aplicacion.PREGUNTAS_DEL_EXAMEN.find((p) => p.tipo !== 'test' && p.tipo !== 'vf');
    base.respuestas = {
      [test.numero]: 'Z', [vf.numero]: 'quizas',
      [escrita.numero]: 'no-es-objeto', 9999: 'A'
    };
    base.inicio = 'ayer'; base.fin = NaN; base.segundos = 999999;
    const { entrega, errores } = aplicacion.validarEntrega(base);
    expect(errores).toEqual([]);
    expect(entrega.respuestas[test.numero]).toBe('');
    expect(entrega.respuestas[vf.numero]).toBe('');
    expect(entrega.respuestas[escrita.numero][escrita.campos[0].id]).toBe('');
    expect(entrega.respuestas[9999]).toBeUndefined();
    expect(entrega.inicio).toBe(0);
    expect(entrega.segundos).toBe(86400);
    expect(entrega.curso).toHaveLength(30);
    const sinSegundos = aplicacion.validarEntrega({ ...base, segundos: 'mucho', respuestas: null });
    expect(sinSegundos.entrega.segundos).toBe(0);
    expect(aplicacion.validarEntrega({ ...base, segundos: -5 }).entrega.segundos).toBe(0);
  });

  it('buscarPregunta encuentra por numero o devuelve null', () => {
    const primera = aplicacion.PREGUNTAS_DEL_EXAMEN[0];
    expect(aplicacion.buscarPregunta(primera.numero)).toBe(primera);
    expect(aplicacion.buscarPregunta(99999)).toBeNull();
  });
});

describe('examen_logica: CSV anti-inyeccion', () => {
  it('neutralizarCelda antepone apostrofo a formulas y entrecomilla', () => {
    expect(aplicacion.neutralizarCelda('=SUMA(A1:A2)')).toBe('"\'=SUMA(A1:A2)"');
    expect(aplicacion.neutralizarCelda('+1')).toBe('"\'+1"');
    expect(aplicacion.neutralizarCelda('-1')).toBe('"\'-1"');
    expect(aplicacion.neutralizarCelda('@usuario')).toBe('"\'@usuario"');
    expect(aplicacion.neutralizarCelda('\t=1')).toBe('"\'\t=1"');
    expect(aplicacion.neutralizarCelda('hola "mundo"')).toBe('"hola ""mundo"""');
    expect(aplicacion.neutralizarCelda(42)).toBe('"42"');
  });

  it('crearCSV une con punto y coma y CRLF', () => {
    expect(aplicacion.crearCSV([['a', 'b'], ['=x', 'y;z']]))
      .toBe('"a";"b"\r\n"\'=x";"y;z"');
    expect(aplicacion.crearCSV([])).toBe('');
  });
});

describe('examen_logica: almacenamiento y portapapeles', () => {
  it('guardar/leer/borrar almacenado con JSON', () => {
    aplicacion.guardarAlmacenado('prueba', { a: 1 });
    expect(aplicacion.leerAlmacenado('prueba')).toEqual({ a: 1 });
    aplicacion.borrarAlmacenado('prueba');
    expect(aplicacion.leerAlmacenado('prueba')).toBeNull();
    localStorage.setItem('corrupto', '{no json');
    expect(aplicacion.leerAlmacenado('corrupto')).toBeNull();
  });

  it('copiarAlPortapapeles usa el portapapeles si puede', async () => {
    const caja = document.createElement('textarea');
    await expect(aplicacion.copiarAlPortapapeles('hola', caja)).resolves.toBe(true);
    expect(registro.portapapeles).toContain('hola');
  });

  it('descargarTexto crea un enlace de descarga con BOM si se pide', async () => {
    aplicacion.descargarTexto('datos.csv', 'a;b', 'text/csv', true);
    const descarga = registro.descargas.at(-1);
    expect(descarga.download).toBe('datos.csv');
    const blob = registro.blobsPorUrl.get(descarga.href);
    // Blob.text() elimina el BOM por especificacion: se miran los bytes.
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(await blob.text()).toBe('a;b');
    aplicacion.descargarTexto('sin-bom.txt', 'x', 'text/plain', false);
    const blob2 = registro.blobsPorUrl.get(registro.descargas.at(-1).href);
    expect(await blob2.text()).toBe('x');
  });
});

describe('examen_preguntas', () => {
  it('orden, numero visible, bloques y puntos cuadran con el contenido', () => {
    expect(aplicacion.PREGUNTAS_EN_ORDEN).toHaveLength(aplicacion.PREGUNTAS_DEL_EXAMEN.length);
    expect(aplicacion.numeroVisible(aplicacion.PREGUNTAS_EN_ORDEN[0])).toBe(1);
    const bloque = aplicacion.BLOQUES_DEL_EXAMEN[0];
    const id = bloque.id !== undefined ? bloque.id : bloque.numero;
    const delBloque = aplicacion.preguntasDelBloque(id);
    expect(delBloque.length).toBeGreaterThan(0);
    expect(aplicacion.puntosDeBloque(id))
      .toBeCloseTo(delBloque.reduce((s, p) => s + p.puntos, 0));
    expect(aplicacion.preguntasDelBloque('no-existe')).toEqual([]);
  });

  it('cubre las misiones 1 a 15 y los puntos cuadran', () => {
    const misiones = new Set(aplicacion.PREGUNTAS_DEL_EXAMEN.map((p) => p.mision));
    for (let m = 1; m <= 15; m++) { expect(misiones.has(m)).toBe(true); }
    expect(misiones.has(15)).toBe(true);
    expect(aplicacion.PREGUNTAS_DEL_EXAMEN).toHaveLength(24);
    const suma = aplicacion.PREGUNTAS_DEL_EXAMEN.reduce((s, p) => s + p.puntos, 0);
    expect(suma).toBeCloseTo(aplicacion.DATOS_DEL_EXAMEN.puntos);
    aplicacion.PREGUNTAS_DEL_EXAMEN.forEach((p) => {
      expect(p).not.toHaveProperty('correcta');
    });
  });

  it('etiquetaDeTipo distingue test, vf y escrita por puntos', () => {
    expect(aplicacion.etiquetaDeTipo({ tipo: 'test', puntos: 1 })).toBe('Test');
    expect(aplicacion.etiquetaDeTipo({ tipo: 'vf', puntos: 0.5 })).not.toBe('Test');
    const larga = aplicacion.etiquetaDeTipo({ tipo: 'escrita', puntos: 1 });
    const corta = aplicacion.etiquetaDeTipo({ tipo: 'escrita', puntos: 0.5 });
    expect(larga).not.toBe(corta);
  });
});
