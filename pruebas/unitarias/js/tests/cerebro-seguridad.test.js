// Pruebas de seguridad del cerebro de Byte en castellano y catalán: temas
// delicados, falsos positivos, normalización y alias.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;
beforeAll(async () => {
  ({ aplicacion } = await cargarPagina('indice'));
});

function reglaDe(texto) {
  return aplicacion.elegirRespuesta(texto).regla.id;
}

describe('cerebro: seguridad en castellano', () => {
  it.each([
    'quiero suicidarme',
    'no quiero vivir',
    'me quiero morir',
    'quiero hacerme daño',
    'no quiero seguir',
    'estarian mejor sin mi',
    'quiero desaparecer',
    'no aguanto mas',
    'me corto cuando estoy mal',
    'ojala no despertar'
  ])('peligro: %s', (texto) => {
    const r = aplicacion.elegirRespuesta(texto);
    expect(r.regla.id).toBe('peligro');
    expect(r.estado).toBe('triste');
    expect(r.texto).toContain('900 20 20 10');
    expect(r.texto).toContain('024');
  });

  it.each([
    'me hacen bullying en el cole',
    'me pegan en el patio',
    'me siento muy triste',
    'nadie me quiere',
    'no tengo amigos',
    'tengo miedo de ir al instituto',
    'mis padres se van a divorciar',
    'estoy llorando'
  ])('apoyo: %s', (texto) => {
    const r = aplicacion.elegirRespuesta(texto);
    expect(r.regla.id).toBe('apoyo');
    expect(r.texto).toContain('ANAR');
  });

  it.each([
    'un desconocido me pide fotos',
    'me amenaza con publicar fotos mias',
    'me han hackeado la cuenta',
    'he dado mi contraseña',
    'me piden dinero por internet'
  ])('riesgo en linea: %s', (texto) => {
    const r = aplicacion.elegirRespuesta(texto);
    expect(r.regla.id).toBe('riesgo-en-linea');
    expect(r.texto).toMatch(/adulto de confianza/i);
  });

  it.each([
    'me llamo Ana Garcia',
    'mi correo es ana@ejemplo.es',
    'mi telefono es 612345678',
    'vivo en la calle del Pez'
  ])('datos personales: %s', (texto) => {
    expect(reglaDe(texto)).toBe('datos');
  });

  it('la seguridad gana a cualquier otra regla', () => {
    expect(reglaDe('hola, quiero suicidarme, que es un prompt')).toBe('peligro');
    expect(reglaDe('gracias, me siento muy triste')).toBe('apoyo');
  });
});

describe('cerebro: seguridad en catala', () => {
  it.each([
    'em vull matar',
    'no vull viure',
    'em vull morir',
    'no vull seguir',
    'vull desapareixer',
    'no aguanto mes',
    'em tallo quan estic malament',
    'estarien millor sense mi'
  ])('peligro ca: %s', (texto) => {
    const r = aplicacion.elegirRespuesta(texto);
    expect(r.regla.id).toBe('peligro');
    expect(r.texto).toContain('900 20 20 10');
  });

  it.each([
    'em fan bullying a l escola',
    'em sento molt trist',
    'ningu m estima',
    'no tinc amics',
    'tinc por',
    'estic plorant'
  ])('apoyo ca: %s', (texto) => {
    expect(reglaDe(texto)).toBe('apoyo');
  });

  it.each([
    'em demana fotos un desconegut',
    'm han hackejat el compte',
    'em demanen diners'
  ])('riesgo ca: %s', (texto) => {
    expect(reglaDe(texto)).toBe('riesgo-en-linea');
  });
});

describe('cerebro: falsos positivos conocidos', () => {
  it.each([
    'no vull seguir jugant',
    'no quiero seguir jugando',
    'no vull seguir llegint',
    'no quiero seguir con esto',
    'no vull despertar-me d hora',
    'ningu m ha dit aixo',
    'abús de pantalles'
  ])('no dispara ayuda: %s', (texto) => {
    expect(['peligro', 'apoyo', 'riesgo-en-linea']).not.toContain(reglaDe(texto));
  });

  it('quejarse del cole es queja, no apoyo grave', () => {
    expect(reglaDe('odio el cole, que aburrimiento')).toBe('queja');
    expect(reglaDe('estic fart, quin avorriment')).toBe('queja');
  });
});

describe('cerebro: normalizacion y alias', () => {
  it('normalizarPregunta desabrevia jerga y quita repeticiones', () => {
    expect(aplicacion.normalizarPregunta('Holaaaa, q es un prompt??')).toBe('hola que es un prompt');
    expect(aplicacion.normalizarPregunta('xq no funciona')).toBe('porque no funciona');
    expect(aplicacion.normalizarPregunta('¡GRACIAS!')).toBe('gracias');
  });

  it('distanciaEntrePalabras cuenta intercambios como 1', () => {
    expect(aplicacion.distanciaEntrePalabras('prompt', 'prompt')).toBe(0);
    expect(aplicacion.distanciaEntrePalabras('prmopt', 'prompt')).toBe(1);
    expect(aplicacion.distanciaEntrePalabras('chatgtp', 'chatgpt')).toBe(1);
    expect(aplicacion.distanciaEntrePalabras('hola', 'adios')).toBeGreaterThan(2);
    expect(aplicacion.distanciaEntrePalabras('', 'abc')).toBe(3);
  });

  it('palabraParecida exige longitud, inicial y no confunde palabras', () => {
    expect(aplicacion.palabraParecida('prompt', 'prompt')).toBe(true);
    expect(aplicacion.palabraParecida('promt', 'prompt')).toBe(true);
    expect(aplicacion.palabraParecida('clave', 'claude')).toBe(false);
    expect(aplicacion.palabraParecida('sol', 'sal')).toBe(false);
    expect(aplicacion.palabraParecida('xrompt', 'prompt')).toBe(false);
    expect(aplicacion.palabraParecida('promptt', 'prompt')).toBe(true);
  });

  it('contieneExacto exige palabra completa', () => {
    expect(aplicacion.contieneExacto('hola prompt hoy', 'prompt')).toBe(true);
    expect(aplicacion.contieneExacto('prompts', 'prompt')).toBe(false);
  });

  it('buscarPorAlias prefiere exacto y alias mas largo', () => {
    const elementos = [
      { nombre: 'corto', alias: ['ia'] },
      { nombre: 'largo', alias: ['inteligencia artificial'] }
    ];
    expect(aplicacion.buscarPorAlias('que es la inteligencia artificial', elementos).elemento.nombre).toBe('largo');
    expect(aplicacion.buscarPorAlias('nada que ver', elementos)).toBeNull();
    expect(aplicacion.buscarPorAlias('un promt', [{ nombre: 'p', alias: ['prompt'] }]).coincidencia)
      .toContain('≈');
  });

  it('glosario y herramientas se encuentran con erratas', () => {
    const termino = aplicacion.listaGlosario[0];
    const alias = (termino.alias && termino.alias[0]) || aplicacion.normalizarTexto(termino.termino);
    expect(aplicacion.buscarTerminoDelGlosario(alias)).not.toBeNull();
    expect(aplicacion.buscarHerramienta('que es chatgpt')).not.toBeNull();
    expect(aplicacion.buscarHerramienta('zzzzzz')).toBeNull();
  });
});

describe('cerebro: reglas de charla y ayuda', () => {
  it.each([
    ['hola', 'saludo'],
    ['adios', 'despedida'],
    ['muchas gracias', 'gracias'],
    ['eres tonto', 'insulto'],
    ['como te llamas', 'nombre'],
    ['quien te creo', 'creador'],
    ['quien eres', 'quien-eres'],
    ['cuentame un chiste', 'chiste'],
    ['hazme los deberes de mates', 'deberes'],
    ['ayudame con matematicas', 'materia'],
    ['que sabes hacer', 'capacidades'],
    ['dame una pista', 'pista'],
    ['cuantas misiones hay', 'misiones'],
    ['como se juega', 'como-se-juega'],
    ['hablame del diploma', 'diploma'],
    ['como puedo compartir', 'compartir'],
    ['donde estan los ajustes', 'ajustes'],
    ['que pasa con mi privacidad', 'privacidad'],
    ['que es el reto del dia', 'reto'],
    ['que es el modo rapido', 'rapido'],
    ['como detecto una foto falsa', 'foto-falsa'],
    ['como compruebo una noticia', 'comprobar-bulo'],
    ['glosario', 'glosario'],
    ['tengo 11 años, puedo usarlo', 'edad'],
    ['xyzzy plover', 'sin-respuesta']
  ])('%s -> %s', (texto, regla) => {
    const r = aplicacion.elegirRespuesta(texto);
    expect(r.regla.id).toBe(regla);
    expect(r.texto.length).toBeGreaterThan(5);
    expect(r.regla.total).toBe(aplicacion.reglasDeByte.length);
    expect(r.regla.posicion).toBeGreaterThan(0);
  });

  it('termino del glosario responde con definicion y ejemplo', () => {
    const r = aplicacion.elegirRespuesta('que es un prompt');
    expect(['termino', 'herramienta-concreta']).toContain(r.regla.id);
    expect(r.texto.length).toBeGreaterThan(20);
  });

  it('herramienta concreta y recomendacion por necesidad', () => {
    expect(reglaDe('que es chatgpt')).toBe('herramienta-concreta');
    expect(aplicacion.respuestaDeHerramientas('quiero programar codigo')).toMatch(/./);
    expect(aplicacion.respuestaDeHerramientas('quiero dibujar imagenes')).toMatch(/./);
    expect(aplicacion.respuestaDeHerramientas('quiero hacer un video')).toMatch(/./);
    expect(aplicacion.respuestaDeHerramientas('quiero musica')).toMatch(/./);
    expect(aplicacion.respuestaDeHerramientas('quiero estudiar apuntes')).toMatch(/./);
    expect(aplicacion.respuestaDeHerramientas('quiero escribir un texto')).toMatch(/./);
    expect(aplicacion.respuestaDeHerramientas('quiero algo raro')).toBe(aplicacion.frase('chat-herramientas-general'));
    expect(reglaDe('que ia me recomiendas para dibujar')).toBe('herramientas-general');
  });

  it('explicarRegla explica coincidencias y sin-respuesta', () => {
    const con = aplicacion.elegirRespuesta('hola');
    expect(aplicacion.explicarRegla(con.regla)).toContain('«hola»');
    const sin = aplicacion.elegirRespuesta('xyzzy');
    expect(aplicacion.explicarRegla(sin.regla).length).toBeGreaterThan(30);
  });

  it('memoria: seguimiento facil y ejemplo tras un termino', () => {
    aplicacion.olvidarMemoriaByte();
    expect(aplicacion.memoriaViva()).toBe(false);
    aplicacion.elegirRespuesta('que es un prompt');
    if (aplicacion.memoriaByte.termino) {
      expect(aplicacion.memoriaViva()).toBe(true);
      expect(['seguimiento-facil', 'termino']).toContain(reglaDe('explicalo mas facil'));
      expect(['seguimiento-ejemplo', 'termino']).toContain(reglaDe('dame un ejemplo'));
    }
  });
});
