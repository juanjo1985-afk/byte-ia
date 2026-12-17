// Pruebas de js_almacen.js (normalización de datos guardados, persistencia,
// migraciones, progreso y desbloqueos) y de js_examenes_bloque.js.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;
let registro;

function perfilNuevo(extra = {}) {
  return aplicacion.normalizarPerfil({ nombre: 'Ana', ...extra });
}
function activar(perfil) {
  aplicacion.almacen.perfiles = [perfil];
  aplicacion.estadoJuego = perfil;
  return perfil;
}
function completarEtapa(perfil, numeroEtapa) {
  aplicacion.listaEtapas[numeroEtapa - 1].misiones.forEach((m) => {
    perfil.completadas[m - 1] = true;
    perfil.estrellasPorMision[m - 1] = 3;
  });
}
function isoDesplazado(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return aplicacion.fechaLocalIso(d);
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('indice'));
});

describe('js_almacen: normalizacion de datos guardados', () => {
  it('identificadores y acotado de enteros', () => {
    expect(aplicacion.generarIdentificador()).toMatch(/^p[0-9a-z]+$/);
    expect(aplicacion.identificadorValido('abc-123_X')).toBe(true);
    expect(aplicacion.identificadorValido('')).toBe(false);
    expect(aplicacion.identificadorValido('con espacios')).toBe(false);
    expect(aplicacion.identificadorValido('a'.repeat(41))).toBe(false);
    expect(aplicacion.identificadorValido(42)).toBe(false);
    expect(aplicacion.acotarEntero(7.6, 0, 10)).toBe(8);
    expect(aplicacion.acotarEntero(-3, 0, 10)).toBe(0);
    expect(aplicacion.acotarEntero(99, 0, 10)).toBe(10);
    expect(aplicacion.acotarEntero('basura', 2, 10)).toBe(2);
  });

  it('fechas locales y legibles', () => {
    expect(aplicacion.fechaLocalIso(new Date(2026, 11, 3))).toBe('2026-12-03');
    expect(aplicacion.diaAnteriorIso()).toBe(isoDesplazado(-1));
    expect(aplicacion.anteayerIso()).toBe(isoDesplazado(-2));
    expect(aplicacion.fechaLegible('2026-12-03')).toBe('03/12/2026');
  });

  it('normalizarRepaso descarta lo raro y acota', () => {
    expect(aplicacion.normalizarRepaso(null)).toEqual({});
    expect(aplicacion.normalizarRepaso([])).toEqual({});
    const termino = aplicacion.listaGlosario[0];
    const id = aplicacion.identificadorDeTermino(termino);
    const limpio = aplicacion.normalizarRepaso({
      [id]: { a: 500, f: -2, u: '2026-01-01' },
      inventado: { a: 1, f: 1, u: '2026-01-01' }
    });
    expect(limpio[id]).toEqual({ a: 99, f: 0, u: '2026-01-01' });
    expect(limpio.inventado).toBeUndefined();
    expect(aplicacion.normalizarRepaso({ [id]: { a: 1, f: 1, u: 'ayer' } })[id].u).toBe('');
    expect(aplicacion.normalizarRepaso({ [id]: 'no-objeto' })).toEqual({});
  });

  it('normalizarExamenes: registros, herencia y perfil nuevo', () => {
    const completadas = new Array(aplicacion.TOTAL_MISIONES).fill(false);
    aplicacion.listaEtapas[0].misiones.forEach((m) => { completadas[m - 1] = true; });
    const heredado = aplicacion.normalizarExamenes(undefined, completadas);
    expect(heredado['1']).toMatchObject({ aprobado: true, heredado: true });
    expect(heredado['2']).toBeUndefined();
    const nuevo = aplicacion.normalizarExamenes({}, completadas);
    expect(nuevo).toEqual({});
    const conRegistro = aplicacion.normalizarExamenes({
      1: { aprobado: 1, mejor: 99, ultimo: -1, intentos: 5000, heredado: 0, ultimoDia: 'mal' },
      2: 'basura'
    }, completadas);
    expect(conRegistro['1']).toEqual({
      aprobado: true, mejor: aplicacion.PREGUNTAS_POR_EXAMEN, ultimo: 0,
      intentos: 999, heredado: false, ultimoDia: ''
    });
    expect(conRegistro['2']).toBeUndefined();
  });

  it('normalizarExamenEnCurso valida etapa, dia y respuestas', () => {
    expect(aplicacion.normalizarExamenEnCurso(null)).toBeNull();
    expect(aplicacion.normalizarExamenEnCurso({ etapa: 99, dia: '2026-01-01' })).toBeNull();
    expect(aplicacion.normalizarExamenEnCurso({ etapa: 1, dia: 'hoy' })).toBeNull();
    const ok = aplicacion.normalizarExamenEnCurso({
      etapa: 2, semilla: -1, elegidas: [0, 9, 'x'], indice: 99, dia: '2026-01-01'
    });
    expect(ok.etapa).toBe(2);
    expect(ok.elegidas).toHaveLength(aplicacion.PREGUNTAS_POR_EXAMEN);
    expect(ok.elegidas.slice(0, 3)).toEqual([0, -1, -1]);
    expect(ok.indice).toBe(aplicacion.PREGUNTAS_POR_EXAMEN - 1);
    expect(ok.semilla).toBe(4294967295);
    expect(aplicacion.normalizarExamenEnCurso({ etapa: 1, dia: '2026-01-01' }).elegidas)
      .toEqual(new Array(aplicacion.PREGUNTAS_POR_EXAMEN).fill(-1));
  });

  it('normalizarActividadEnCurso rechaza datos imposibles', () => {
    const base = { mision: 3, indice: 2, aciertos: 1, semilla: 7, fallosSeguidos: 1, dia: '2026-01-01' };
    expect(aplicacion.normalizarActividadEnCurso(base)).toMatchObject({ mision: 3, aciertos: 1 });
    expect(aplicacion.normalizarActividadEnCurso(null)).toBeNull();
    expect(aplicacion.normalizarActividadEnCurso({ ...base, mision: 0 })).toBeNull();
    expect(aplicacion.normalizarActividadEnCurso({ ...base, aciertos: 5 })).toBeNull();
    expect(aplicacion.normalizarActividadEnCurso({ ...base, dia: 'ayer' })).toBeNull();
    expect(aplicacion.normalizarActividadEnCurso({ ...base, fallosSeguidos: 99 }).fallosSeguidos).toBe(0);
  });

  it('normalizarPerfil sanea un perfil corrupto y rechaza sin nombre', () => {
    expect(aplicacion.normalizarPerfil(null)).toBeNull();
    expect(aplicacion.normalizarPerfil({ nombre: '   ' })).toBeNull();
    expect(aplicacion.normalizarPerfil({ nombre: 42 })).toBeNull();
    const perfil = aplicacion.normalizarPerfil({
      id: 'id con espacios', nombre: '  Ana   María  ', avatar: 'basura',
      nivelAvatarVisto: 99, nombreDiploma: 'x'.repeat(50), sonido: 1,
      racha: { ultimoDia: 'mal', descanso: '2026-01-01', dias: 5, mejor: 9 },
      recordRapido: 12345,
      estrellasPorMision: [99, -1, 'x'], completadas: [true, 1]
    });
    expect(perfil.nombre).toBe('Ana María');
    expect(aplicacion.identificadorValido(perfil.id)).toBe(true);
    expect(perfil.nivelAvatarVisto).toBe(5);
    expect(perfil.nombreDiploma).toHaveLength(30);
    expect(perfil.sonido).toBe(true);
    expect(perfil.racha).toMatchObject({ ultimoDia: '', dias: 5, mejor: 9 });
    expect(perfil.recordRapido).toBe(999);
    expect(perfil.estrellasPorMision).toHaveLength(aplicacion.TOTAL_MISIONES);
    expect(perfil.estrellasPorMision.slice(0, 3)).toEqual([aplicacion.ESTRELLAS_POR_MISION, 0, 0]);
    expect(perfil.completadas.slice(0, 3)).toEqual([true, true, false]);
    const minimo = perfilNuevo();
    expect(minimo.examenes).toEqual({});
    expect(minimo.examenEnCurso).toBeNull();
  });

  it('convertirPerfilAntiguo reubica misiones segun correspondencia', () => {
    expect(aplicacion.convertirPerfilAntiguo(null, [0])).toBeNull();
    const convertido = aplicacion.convertirPerfilAntiguo({
      nombre: 'Viejo', estrellasPorMision: [3, 2], completadas: [true, false]
    }, [0, 8]);
    expect(convertido.estrellasPorMision[0]).toBe(3);
    expect(convertido.estrellasPorMision[8]).toBe(2);
    expect(convertido.completadas[0]).toBe(true);
    expect(aplicacion.convertirPerfilAntiguo({ nombre: 'Sin datos' }, [0]).nombre).toBe('Sin datos');
  });

  it('escudo de nombre de perfil e importado', () => {
    expect(aplicacion.motivoDeNombreNoValido('Ana')).toBe('');
    expect(aplicacion.motivoDeNombreNoValido('Ana García López')).not.toBe('');
    expect(aplicacion.motivoDeNombreNoValido('ana@ejemplo.es')).not.toBe('');
    expect(aplicacion.motivoDeNombreNoValido('612 34 56')).not.toBe('');
    expect(aplicacion.motivoDeNombreNoValido('Ana<script>')).not.toBe('');
    expect(aplicacion.limpiarNombreImportado('  Ana  ')).toBe('Ana');
    expect(aplicacion.limpiarNombreImportado('Ana García López')).toBe('Jugador');
    expect(aplicacion.limpiarNombreImportado('')).toBe('Jugador');
    expect(aplicacion.limpiarNombreImportado(null)).toBe('Jugador');
  });
});

describe('js_almacen: persistencia y migraciones', () => {
  it('guardar y cargar progreso actual', () => {
    const perfil = activar(perfilNuevo());
    aplicacion.almacen.ajustes.desbloquearTodo = true;
    aplicacion.guardarProgreso();
    const guardado = JSON.parse(localStorage.getItem(aplicacion.CLAVE_ALMACEN));
    expect(guardado.perfiles[0].nombre).toBe('Ana');
    aplicacion.almacen.perfiles = [];
    aplicacion.almacen.ajustes.desbloquearTodo = false;
    aplicacion.cargarProgreso();
    expect(aplicacion.almacen.perfiles).toHaveLength(1);
    expect(aplicacion.almacen.ajustes.desbloquearTodo).toBe(true);
    aplicacion.almacen.ajustes.desbloquearTodo = false;
    expect(perfil.nombre).toBe('Ana');
  });

  it('migra desde v2 y desde v1, y sobrevive a JSON corrupto', () => {
    localStorage.removeItem(aplicacion.CLAVE_ALMACEN);
    localStorage.setItem(aplicacion.CLAVE_ALMACEN_V2, JSON.stringify({
      perfiles: [{ nombre: 'DeV2', estrellasPorMision: [3, 3, 3, 3, 3, 3, 3], completadas: [true] }]
    }));
    aplicacion.almacen.perfiles = [];
    aplicacion.cargarProgreso();
    expect(aplicacion.almacen.perfiles[0].nombre).toBe('DeV2');
    expect(aplicacion.almacen.perfiles[0].estrellasPorMision[9]).toBe(3);

    localStorage.removeItem(aplicacion.CLAVE_ALMACEN);
    localStorage.removeItem(aplicacion.CLAVE_ALMACEN_V2);
    localStorage.setItem(aplicacion.CLAVE_ALMACEN_V1, JSON.stringify({
      nombre: 'DeV1', estrellasPorMision: [2], completadas: [true]
    }));
    aplicacion.almacen.perfiles = [];
    aplicacion.cargarProgreso();
    expect(aplicacion.almacen.perfiles[0].nombre).toBe('DeV1');

    localStorage.setItem(aplicacion.CLAVE_ALMACEN, '{corrupto');
    expect(() => aplicacion.cargarProgreso()).not.toThrow();
    localStorage.removeItem(aplicacion.CLAVE_ALMACEN);
    localStorage.removeItem(aplicacion.CLAVE_ALMACEN_V1);
  });

  it('tema claro/oscuro se aplica y se guarda', () => {
    aplicacion.aplicarTema('claro', true);
    expect(aplicacion.temaActual()).toBe('claro');
    expect(localStorage.getItem(aplicacion.CLAVE_TEMA)).toBe('claro');
    aplicacion.alternarTema();
    expect(aplicacion.temaActual()).toBe('oscuro');
    aplicacion.aplicarTema('oscuro', false);
    expect(aplicacion.temaActual()).toBe('oscuro');
  });
});

describe('js_almacen: progreso, racha y desbloqueos', () => {
  it('estrellas, nivel y texto de estrellas', () => {
    const perfil = activar(perfilNuevo());
    expect(aplicacion.totalEstrellasDe(perfil)).toBe(0);
    expect(aplicacion.totalEstrellasGanadas()).toBe(0);
    expect(aplicacion.cantidadMisionesCompletadas()).toBe(0);
    perfil.estrellasPorMision[0] = 3;
    perfil.completadas[0] = true;
    expect(aplicacion.totalEstrellasGanadas()).toBe(3);
    expect(aplicacion.cantidadMisionesCompletadas()).toBe(1);
    expect(aplicacion.textoEstrellas(2)).toBe('★★☆');
    expect(aplicacion.calcularEstrellas(4, 4)).toBe(3);
    expect(aplicacion.calcularEstrellas(2, 4)).toBe(2);
    expect(aplicacion.calcularEstrellas(1, 4)).toBe(1);
    expect(aplicacion.calcularEstrellasPorIntentos(1)).toBe(3);
    expect(aplicacion.calcularEstrellasPorIntentos(2)).toBe(2);
    expect(aplicacion.calcularEstrellasPorIntentos(5)).toBe(1);
    const nivel0 = aplicacion.nivelDelJugador(0);
    expect(nivel0.indice).toBe(0);
    expect(nivel0.progreso).toBeGreaterThanOrEqual(0);
    const nivelMax = aplicacion.nivelDelJugador(99999);
    expect(nivelMax.siguiente).toBeNull();
    expect(nivelMax.progreso).toBe(1);
    aplicacion.estadoJuego = null;
    expect(aplicacion.totalEstrellasGanadas()).toBe(0);
    expect(aplicacion.cantidadMisionesCompletadas()).toBe(0);
    expect(aplicacion.etapaCompletada(1)).toBe(false);
    expect(aplicacion.etapaDesbloqueada(1)).toBe(false);
    expect(aplicacion.siguienteMisionPendiente()).toBeNull();
    expect(aplicacion.siguientePasoPendiente()).toBeNull();
    expect(aplicacion.retoDelDiaHecho()).toBe(false);
  });

  it('racha del reto diario con descanso semanal', () => {
    const perfil = activar(perfilNuevo());
    expect(aplicacion.rachaDeDias(perfil)).toBe(0);
    aplicacion.registrarRetoDelDia();
    expect(perfil.racha.dias).toBe(1);
    expect(aplicacion.retoDelDiaHecho()).toBe(true);
    aplicacion.registrarRetoDelDia(); // mismo dia: no suma
    expect(perfil.racha.dias).toBe(1);
    perfil.racha.ultimoDia = isoDesplazado(-1);
    expect(aplicacion.rachaDeDias(perfil)).toBe(1);
    aplicacion.registrarRetoDelDia();
    expect(perfil.racha.dias).toBe(2);
    expect(perfil.racha.mejor).toBe(2);
    perfil.racha.ultimoDia = isoDesplazado(-2);
    perfil.racha.descanso = '';
    expect(aplicacion.descansoDisponible(perfil.racha)).toBe(true);
    expect(aplicacion.rachaDeDias(perfil)).toBe(2);
    aplicacion.registrarRetoDelDia();
    expect(perfil.racha.dias).toBe(3);
    expect(perfil.racha.descanso).toBe(isoDesplazado(-1));
    perfil.racha.ultimoDia = isoDesplazado(-5);
    expect(aplicacion.rachaDeDias(perfil)).toBe(0);
    aplicacion.registrarRetoDelDia();
    expect(perfil.racha.dias).toBe(1);
    expect(aplicacion.descansoDisponible({ descanso: isoDesplazado(-8) })).toBe(true);
    expect(aplicacion.descansoDisponible({ descanso: isoDesplazado(-2) })).toBe(false);
  });

  it('desbloqueo de etapas y misiones, diploma y siguiente paso', () => {
    const perfil = activar(perfilNuevo());
    expect(aplicacion.etapaDesbloqueada(1)).toBe(true);
    expect(aplicacion.etapaDesbloqueada(2)).toBe(false);
    expect(aplicacion.misionDesbloqueada(aplicacion.listaEtapas[1].misiones[0])).toBe(false);
    expect(aplicacion.diplomaDisponible()).toBe(false);
    expect(aplicacion.siguientePasoPendiente().tipo).toBe('mision');
    completarEtapa(perfil, 1);
    expect(aplicacion.etapaCompletada(1)).toBe(true);
    expect(aplicacion.examenDisponible(1)).toBe(true);
    expect(aplicacion.bloqueSuperado(1)).toBe(false);
    const paso = aplicacion.siguientePasoPendiente();
    expect(paso).toEqual({ tipo: 'examen', etapa: 1 });
    perfil.examenes = { 1: { aprobado: true, mejor: 8, ultimo: 8, intentos: 1, heredado: false, ultimoDia: '' } };
    expect(aplicacion.examenAprobado(1)).toBe(true);
    expect(aplicacion.bloqueSuperado(1)).toBe(true);
    expect(aplicacion.etapaDesbloqueada(2)).toBe(true);
    expect(aplicacion.diplomaDisponible()).toBe(true);
    // Con desbloquearTodo no se exige examen
    const otro = activar(perfilNuevo());
    completarEtapa(otro, 1);
    aplicacion.almacen.ajustes.desbloquearTodo = true;
    expect(aplicacion.bloqueSuperado(1)).toBe(true);
    expect(aplicacion.etapaDesbloqueada(5)).toBe(true);
    aplicacion.almacen.ajustes.desbloquearTodo = false;
    // Progreso previo en una etapa la abre (migraciones)
    otro.completadas[aplicacion.listaEtapas[2].misiones[0] - 1] = true;
    expect(aplicacion.etapaDesbloqueada(3)).toBe(true);
    const ruta = aplicacion.rutaRecomendada();
    expect(new Set(ruta).size).toBe(aplicacion.TOTAL_MISIONES);
    expect(aplicacion.siguienteMisionPendiente()).not.toBeNull();
  });

  it('examen hecho hoy, reloj atrasado y en curso', () => {
    const perfil = activar(perfilNuevo());
    completarEtapa(perfil, 1);
    expect(aplicacion.registroDeExamen(1).aprobado).toBe(false);
    expect(aplicacion.examenHechoHoy(1)).toBe(false);
    perfil.examenes = { 1: { aprobado: false, mejor: 3, ultimo: 3, intentos: 1, heredado: false, ultimoDia: aplicacion.fechaLocalIso() } };
    expect(aplicacion.examenHechoHoy(1)).toBe(true);
    expect(aplicacion.examenCerradoPorReloj(1)).toBe(false);
    expect(aplicacion.siguientePasoPendiente()).toEqual({ tipo: 'espera', etapa: 1 });
    perfil.examenes[1].ultimoDia = isoDesplazado(2);
    expect(aplicacion.examenCerradoPorReloj(1)).toBe(true);
    perfil.examenEnCurso = { etapa: 1, semilla: 5, elegidas: [], indice: 0, dia: aplicacion.fechaLocalIso() };
    expect(aplicacion.examenEnCursoDeHoy().etapa).toBe(1);
    perfil.examenEnCurso.dia = isoDesplazado(-1);
    expect(aplicacion.examenEnCursoDeHoy()).toBeNull();
    expect(perfil.examenEnCurso).toBeNull();
    aplicacion.estadoJuego = null;
    expect(aplicacion.examenEnCursoDeHoy()).toBeNull();
    expect(aplicacion.registroDeExamen(1).intentos).toBe(0);
  });

  it('actividad en curso se guarda, se lee hoy y caduca', () => {
    const perfil = activar(perfilNuevo());
    aplicacion.registrarActividadEnCurso({ mision: 2, indice: 1, aciertos: 1, semilla: 3, fallosSeguidos: 0 });
    expect(aplicacion.leerActividadEnCurso(2)).toMatchObject({ mision: 2 });
    expect(aplicacion.leerActividadEnCurso(3)).toBeNull();
    perfil.actividadEnCurso.dia = isoDesplazado(-1);
    expect(aplicacion.leerActividadEnCurso(2)).toBeNull();
    expect(perfil.actividadEnCurso).toBeNull();
    aplicacion.registrarActividadEnCurso({ mision: 2, indice: 1, aciertos: 1, semilla: 3, fallosSeguidos: 0 });
    aplicacion.borrarActividadEnCurso();
    expect(perfil.actividadEnCurso).toBeNull();
    aplicacion.estadoJuego = null;
    aplicacion.registrarActividadEnCurso({ mision: 2, indice: 1, aciertos: 1, semilla: 3, fallosSeguidos: 0 });
    expect(aplicacion.leerActividadEnCurso(2)).toBeNull();
    aplicacion.borrarActividadEnCurso();
  });

  it('completarMision guarda estrellas sin perderlas y actualiza marcadores', () => {
    const perfil = activar(perfilNuevo({ vibracion: true, sonido: true }));
    aplicacion.completarMision(1, 2);
    expect(perfil.completadas[0]).toBe(true);
    expect(perfil.estrellasPorMision[0]).toBe(2);
    expect(document.getElementById('contador-estrellas').textContent).toContain('2 /');
    aplicacion.completarMision(1, 1);
    expect(perfil.estrellasPorMision[0]).toBe(2);
    aplicacion.estadoJuego = null;
    aplicacion.completarMision(2, 3); // sin perfil no pasa nada
    expect(registro.vibraciones.length).toBeGreaterThan(0);
  });
});

describe('js_examenes_bloque', () => {
  it('prepararIntento es determinista con semilla y reparte por misiones', () => {
    const a = aplicacion.prepararIntentoDeExamen(1, 12345);
    const b = aplicacion.prepararIntentoDeExamen(1, 12345);
    expect(a).toHaveLength(aplicacion.PREGUNTAS_POR_EXAMEN);
    expect(a.map((i) => i.pregunta.enunciado)).toEqual(b.map((i) => i.pregunta.enunciado));
    expect(a.every((i) => i.elegida === -1)).toBe(true);
    const c = aplicacion.prepararIntentoDeExamen(1, 999);
    expect(c.map((i) => i.pregunta.enunciado)).not.toEqual(a.map((i) => i.pregunta.enunciado));
    expect(aplicacion.textoParaAprobar()).toContain(String(aplicacion.ACIERTOS_PARA_APROBAR));
    expect(aplicacion.descripcionDeImagenDeExamen('ruta/que/no/existe.png')).toBeTruthy();
    const conImagen = aplicacion.listaMisiones.find((m) => m.imagen && m.imagen.ruta);
    if (conImagen) {
      expect(aplicacion.descripcionDeImagenDeExamen(conImagen.imagen.ruta)).toBe(conImagen.imagen.texto);
    }
  });

  it('banco publico sin clave en claro: huella unica por pregunta y posiciones repartidas', () => {
    const preguntas = Object.values(aplicacion.EXAMENES_DE_BLOQUE).flat();
    expect(preguntas.length).toBeGreaterThan(100);
    const posiciones = [0, 0, 0, 0];
    preguntas.forEach((pregunta) => {
      expect(pregunta).not.toHaveProperty('correcta');
      expect(pregunta.huella).toMatch(/^[0-9a-f]{16}$/);
      const coinciden = pregunta.opciones
        .map((texto, i) => (aplicacion.esLaRespuestaCorrecta(pregunta, texto) ? i : -1))
        .filter((i) => i >= 0);
      expect(coinciden).toHaveLength(1);
      posiciones[coinciden[0]]++;
    });
    // Ni patron opciones[0] ni ninguna posicion concentrada
    posiciones.forEach((cuenta) => {
      expect(cuenta).toBeGreaterThan(preguntas.length * 0.1);
      expect(cuenta).toBeLessThan(preguntas.length * 0.4);
    });
  });

  it('huella con caracteres de 4 bytes UTF-8 (emoticonos)', () => {
    const huella = aplicacion.huellaDeLaRespuestaCorrecta(1, '¿Qué ves? 🦊', 'Un zorro 🦊');
    expect(huella).toMatch(/^[0-9a-f]{16}$/);
    expect(aplicacion.esLaRespuestaCorrecta(
      { mision: 1, enunciado: '¿Qué ves? 🦊', huella }, 'un zorro 🦊')).toBe(true);
  });

  it('preguntaVerdaderoFalso guarda solo la huella de Verdadero o Falso', () => {
    const falsa = aplicacion.preguntaVerdaderoFalso(3, 'La IA nunca se equivoca.', false, 'Sí se equivoca.');
    expect(falsa).not.toHaveProperty('correcta');
    expect(aplicacion.esLaRespuestaCorrecta(falsa, 'Falso')).toBe(true);
    expect(aplicacion.esLaRespuestaCorrecta(falsa, 'Verdadero')).toBe(false);
    const cierta = aplicacion.preguntaVerdaderoFalso(3, 'La IA puede equivocarse.', true, 'Por eso se comprueba.');
    expect(aplicacion.esLaRespuestaCorrecta(cierta, 'Verdadero')).toBe(true);
    const test = aplicacion.preguntaDeTest(3, '¿Qué haces?', ['Comprobar', 'Fiarme'], 'Comprobar', 'Siempre.', 'imagenes/x.png');
    expect(test.imagen).toBe('imagenes/x.png');
    expect(aplicacion.esLaRespuestaCorrecta(test, 'Comprobar')).toBe(true);
  });

  it('respuesta correcta, reconstruccion y texto de la correcta', () => {
    const preguntas = aplicacion.prepararIntentoDeExamen(1, 42);
    const preguntaDelIntento = preguntas[0];
    expect(aplicacion.respuestaDeExamenCorrecta(preguntaDelIntento)).toBe(false);
    preguntaDelIntento.elegida = preguntaDelIntento.opciones.findIndex((o) => aplicacion.esLaRespuestaCorrecta(preguntaDelIntento.pregunta, o.texto));
    expect(aplicacion.respuestaDeExamenCorrecta(preguntaDelIntento)).toBe(true);
    expect(aplicacion.textoDeLaRespuestaCorrecta(preguntaDelIntento)).toBe(preguntaDelIntento.opciones[preguntaDelIntento.elegida].texto);
    expect(aplicacion.textoDeLaRespuestaCorrecta({
      pregunta: { mision: 1, enunciado: 'E', huella: '0000000000000000' }, opciones: [{ texto: 'x' }]
    })).toBe('');
    const reconstruido = aplicacion.reconstruirExamenEnCurso({
      etapa: 1, semilla: 42, elegidas: [0, 99, -5], indice: 99
    });
    expect(reconstruido.preguntas[0].elegida).toBe(0);
    expect(reconstruido.preguntas[1].elegida).toBe(-1);
    expect(reconstruido.indice).toBe(aplicacion.PREGUNTAS_POR_EXAMEN - 1);
  });

  it('flujo completo: abrir, responder, terminar aprobado y tarjeta', () => {
    const perfil = activar(perfilNuevo());
    completarEtapa(perfil, 1);
    aplicacion.examenActual = null;
    aplicacion.abrirExamenDeBloque(1, 777);
    expect(aplicacion.examenActual).not.toBeNull();
    expect(perfil.examenes[1].intentos).toBe(1);
    expect(document.getElementById('titulo-examen-bloque').textContent).toContain('1');
    expect(document.querySelector('.examen-progreso').textContent).toContain('Pregunta 1');
    // Avanzar sin responder no mueve
    aplicacion.avanzarEnExamen();
    expect(aplicacion.examenActual.indice).toBe(0);
    // Responder bien todas
    for (let i = 0; i < aplicacion.examenActual.preguntas.length; i++) {
      aplicacion.examenActual.indice = i;
      const preguntaDelIntento = aplicacion.examenActual.preguntas[i];
      const correcta = preguntaDelIntento.opciones.findIndex((o) => aplicacion.esLaRespuestaCorrecta(preguntaDelIntento.pregunta, o.texto));
      aplicacion.elegirRespuestaDeExamen(correcta);
      expect(perfil.examenEnCurso.elegidas[i]).toBe(correcta);
    }
    aplicacion.examenActual.indice = 0;
    aplicacion.moverEnExamen(1);
    expect(aplicacion.examenActual.indice).toBe(1);
    aplicacion.moverEnExamen(-5);
    expect(aplicacion.examenActual.indice).toBe(0);
    aplicacion.examenActual.indice = aplicacion.examenActual.preguntas.length - 1;
    aplicacion.pintarExamenDeBloque();
    aplicacion.avanzarEnExamen(); // ultima y todas contestadas: termina
    expect(aplicacion.examenActual.terminado).toBe(true);
    expect(aplicacion.examenActual.resultado.aprobado).toBe(true);
    expect(perfil.examenes[1].aprobado).toBe(true);
    expect(perfil.examenEnCurso).toBeNull();
    expect(document.querySelector('.examen-nota').textContent)
      .toBe(aplicacion.PREGUNTAS_POR_EXAMEN + ' de ' + aplicacion.PREGUNTAS_POR_EXAMEN);
    // Ya hecho hoy: no se reabre
    aplicacion.abrirExamenDeBloque(1, 888);
    expect(perfil.examenes[1].intentos).toBe(1);
    // Tarjeta de etapa aprobada
    const tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]);
    expect(tarjeta.getAttribute('data-examen-etapa')).toBe('1');
    expect(tarjeta.textContent.length).toBeGreaterThan(20);
    aplicacion.salirDelExamen();
  });

  it('suspender muestra fallos con explicacion y botones de repaso', () => {
    const perfil = activar(perfilNuevo());
    completarEtapa(perfil, 2);
    perfil.examenes = {};
    aplicacion.abrirExamenDeBloque(2, 31337);
    aplicacion.examenActual.preguntas.forEach((preguntaDelIntento) => {
      preguntaDelIntento.elegida = preguntaDelIntento.opciones.findIndex((o) => !aplicacion.esLaRespuestaCorrecta(preguntaDelIntento.pregunta, o.texto));
    });
    aplicacion.terminarExamenDeBloque();
    expect(aplicacion.examenActual.resultado.aprobado).toBe(false);
    expect(document.querySelectorAll('.examen-fallo').length)
      .toBe(aplicacion.PREGUNTAS_POR_EXAMEN);
    expect(document.querySelector('.examen-correcta').textContent.length).toBeGreaterThan(5);
    const tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[1]);
    expect(tarjeta.querySelector('button').disabled).toBe(true); // hecho hoy
  });

  it('tarjetas en cada estado y abrir sin perfil o sin completar', () => {
    const perfil = activar(perfilNuevo());
    // Sin completar: boton desactivado
    let tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]);
    expect(tarjeta.querySelector('button').disabled).toBe(true);
    aplicacion.abrirExamenDeBloque(1, 1);
    expect(aplicacion.examenActual === null || aplicacion.examenActual.etapa !== 1 || perfil.examenes[1] === undefined).toBe(true);
    // Completa sin intentos
    completarEtapa(perfil, 1);
    tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]);
    expect(tarjeta.querySelector('button').disabled).toBe(false);
    expect(tarjeta.textContent).toContain(String(aplicacion.PREGUNTAS_POR_EXAMEN));
    // Con intentos previos no aprobada y no hoy
    perfil.examenes = { 1: { aprobado: false, mejor: 4, ultimo: 4, intentos: 1, heredado: false, ultimoDia: isoDesplazado(-1) } };
    tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]);
    expect(tarjeta.textContent).toContain('4 de ' + aplicacion.PREGUNTAS_POR_EXAMEN);
    // Aprobada heredada
    perfil.examenes = { 1: { aprobado: true, mejor: 0, ultimo: 0, intentos: 0, heredado: true, ultimoDia: '' } };
    tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]);
    expect(tarjeta.className).toContain('examen-bloque-aprobado');
    // A medias hoy
    perfil.examenes = {};
    perfil.examenEnCurso = { etapa: 1, semilla: 5, elegidas: new Array(aplicacion.PREGUNTAS_POR_EXAMEN).fill(-1), indice: 0, dia: aplicacion.fechaLocalIso() };
    tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]);
    expect(tarjeta.querySelector('button').disabled).toBe(false);
    // Retomar el de a medias
    aplicacion.abrirExamenDeBloque(1, 999);
    expect(aplicacion.examenActual.semilla).toBe(5);
    aplicacion.salirDelExamen();
    // Reloj atrasado en tarjeta
    perfil.examenEnCurso = null;
    perfil.examenes = { 1: { aprobado: false, mejor: 2, ultimo: 2, intentos: 1, heredado: false, ultimoDia: isoDesplazado(3) } };
    tarjeta = aplicacion.crearTarjetaDeExamen(aplicacion.listaEtapas[0]);
    expect(tarjeta.querySelector('button').disabled).toBe(true);
    aplicacion.abrirExamenDeBloque(1, 1);
    // Sin perfil
    aplicacion.estadoJuego = null;
    aplicacion.abrirExamenDeBloque(1, 1);
    // Etapa inexistente con perfil
    activar(perfilNuevo());
    aplicacion.abrirExamenDeBloque(99, 1);
  });

  it('confirmarCambioDeIdioma solo avisa con respuestas marcadas (caso 21)', () => {
    const confirmarOriginal = window.confirm;
    const traductorOriginal = window.BYTE_IA_TRADUCIR;
    const mensajes = [];
    let respuesta = false;
    window.confirm = (mensaje) => { mensajes.push(mensaje); return respuesta; };
    try {
      // Sin examen, terminado o sin respuestas: no molesta
      aplicacion.examenActual = null;
      expect(aplicacion.confirmarCambioDeIdioma()).toBe(true);
      aplicacion.examenActual = { terminado: true, preguntas: [{ elegida: 0 }] };
      expect(aplicacion.confirmarCambioDeIdioma()).toBe(true);
      aplicacion.examenActual = { terminado: false, preguntas: [{ elegida: -1 }, { elegida: -1 }] };
      expect(aplicacion.confirmarCambioDeIdioma()).toBe(true);
      expect(mensajes).toEqual([]);
      // Con respuestas: cancelar conserva (false) y aceptar deja cambiar (true)
      aplicacion.examenActual.preguntas[1].elegida = 0;
      expect(aplicacion.confirmarCambioDeIdioma()).toBe(false);
      respuesta = true;
      expect(aplicacion.confirmarCambioDeIdioma()).toBe(true);
      expect(mensajes).toHaveLength(2);
      expect(mensajes[0]).toContain('saldrás del examen de bloque');
      // Sin traductor cargado se avisa igual, con el texto en castellano
      delete window.BYTE_IA_TRADUCIR;
      expect(aplicacion.confirmarCambioDeIdioma()).toBe(true);
      expect(mensajes[2]).toBe(mensajes[0]);
    } finally {
      window.confirm = confirmarOriginal;
      window.BYTE_IA_TRADUCIR = traductorOriginal;
      aplicacion.examenActual = null;
    }
  });

  it('guardarExamenEnCurso y funciones sin examen no explotan', () => {
    aplicacion.examenActual = null;
    aplicacion.guardarExamenEnCurso();
    aplicacion.pintarExamenDeBloque();
    aplicacion.elegirRespuestaDeExamen(0);
    aplicacion.moverEnExamen(1);
    aplicacion.avanzarEnExamen();
    aplicacion.salirDelExamen();
    const nodo = aplicacion.nodoDeExamen('p', 'clase', 'texto');
    expect(nodo.textContent).toBe('texto');
    expect(aplicacion.nodoDeExamen('p').textContent).toBe('');
    const boton = aplicacion.botonDeExamen('Ir', 'boton-claro', 'ir-examen', { etapa: 2 });
    expect(boton.getAttribute('data-accion')).toBe('ir-examen');
    expect(boton.getAttribute('data-etapa')).toBe('2');
    expect(aplicacion.botonDeExamen('Ir', '', 'x').type).toBe('button');
  });
});
