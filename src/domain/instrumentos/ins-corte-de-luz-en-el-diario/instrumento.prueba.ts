import { describe, expect, test } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Configuracion, IdEscritura, Metodo } from './disco.ts';
import type { Accion, Estado, Suceso } from './historia.ts';
import registrado, { cumpleSiempre, instrumento } from './instrumento.ts';

const { motor, escenarios, ficha } = instrumento;

const con = (metodo: Metodo, cambios: Partial<Configuracion> = {}): Configuracion => ({
  metodo,
  esperaAntesDeConfirmar: true,
  esperaAntesDeSuSitio: true,
  conSuma: false,
  ...cambios,
});

function tras(
  configuracion: Configuracion,
  llegadas: readonly IdEscritura[],
  ...resto: readonly Accion[]
): Estado {
  let estado = motor.iniciar(configuracion);
  const acciones: readonly Accion[] = [
    ...llegadas.map((escritura) => ({ tipo: 'llega', escritura }) as const),
    ...resto,
  ];
  for (const accion of acciones) ({ estado } = motor.reducir(estado, accion));
  return estado;
}
const CORTAR: Accion = { tipo: 'cortar' };
const ENCENDER: Accion = { tipo: 'encender' };

function pieza(estado: Estado, id: string): PiezaViva {
  const encontrada = motor.examinar(estado, id);
  if (encontrada === null) throw new Error(`no existe ${id}`);
  return encontrada;
}

test('se registra con su ficha', () => {
  expect(registrado.ficha).toBe(ficha);
  expect(motor.id).toBe(ficha.id);
  expect(ficha.id).toBe('ins-corte-de-luz-en-el-diario');
});

describe('lo que se cuenta', () => {
  const casos: readonly (readonly [Suceso, string])[] = [
    [{ tipo: 'llega', escritura: 'mapa', faltan: 2 }, 'El mapa de libres llega al disco. Faltan 2.'],
    [{ tipo: 'llega', escritura: 'inodo', faltan: 1 }, 'El inodo de la nota llega al disco. Falta una.'],
    [{ tipo: 'llega', escritura: 'datos', faltan: 0 }, 'El bloque nuevo llega al disco. Era la última.'],
    [{ tipo: 'corte', llegadas: 0, perdidas: 3 }, 'Se va la luz. No había llegado nada, y se pierden 3.'],
    [{ tipo: 'corte', llegadas: 2, perdidas: 1 }, 'Se va la luz. Han llegado 2, y se pierde una.'],
    [{ tipo: 'corte', llegadas: 3, perdidas: 0 }, 'Se va la luz. Han llegado 3, y no se pierde ninguna.'],
    [
      { tipo: 'repaso', repaso: 'vacio', copiados: [] },
      'En el diario no hay ninguna lista. No se toca nada.',
    ],
    [
      { tipo: 'dictamen', dictamen: { nota: 'nueva', queja: 'bloque-sin-marcar' } },
      'En la nota se lee esto. La nota nueva, entera. Al revisar el disco, `fsck` encuentra un bloque en uso que figura como libre.',
    ],
    [{ tipo: 'empieza', configuracion: con('sin-diario') }, 'Se añade un bloque a la nota, sin diario.'],
    [
      { tipo: 'tiene-que-esperar', escritura: 'confirmacion' },
      'La confirmación tiene que esperar. El sistema no la manda hasta que lo anterior esté a salvo.',
    ],
    [{ tipo: 'no-procede', motivo: 'sin-luz' }, 'No hay corriente. Enciende primero.'],
  ];
  test.each(casos)('%o', (suceso, texto) => {
    expect(motor.narrar(suceso).texto).toBe(texto);
  });

  test('señala las piezas que ha tocado', () => {
    const piezas = (suceso: Suceso): readonly string[] => motor.narrar(suceso).piezas;
    expect(piezas({ tipo: 'llega', escritura: 'mapa', faltan: 2 })).toEqual(['disco', 'mapa']);
    expect(piezas({ tipo: 'tiene-que-esperar', escritura: 'inodo' })).toEqual(['inodo']);
    expect(piezas({ tipo: 'corte', llegadas: 0, perdidas: 3 })).toEqual(['disco']);
    expect(piezas({ tipo: 'no-procede', motivo: 'sin-luz' })).toEqual(['disco']);
    expect(piezas({ tipo: 'empieza', configuracion: con('sin-diario') })).toEqual([]);
    expect(piezas({ tipo: 'repaso', repaso: 'no-hay', copiados: [] })).toEqual(['disco']);
    expect(piezas({ tipo: 'repaso', repaso: 'no-cuadra', copiados: [] })).toEqual(['disco', 'diario']);
    expect(piezas({ tipo: 'repaso', repaso: 'repetido', copiados: ['mapa', 'inodo'] })).toEqual([
      'disco',
      'diario',
      'mapa',
      'inodo',
    ]);
    expect(piezas({ tipo: 'dictamen', dictamen: { nota: 'nueva', queja: 'ninguna' } })).toEqual(['nota']);
  });

  test('nombra cada acción antes de hacerla', () => {
    expect(motor.describir({ tipo: 'llega', escritura: 'copia-mapa' })).toBe('Que llegue la copia del mapa');
    expect(motor.describir(CORTAR)).toBe('Cortar la luz');
    expect(motor.describir(ENCENDER)).toBe('Encender y mirar');
    expect(motor.describir({ tipo: 'empezar', configuracion: con('diario-completo') })).toBe(
      'Empezar otra vez, con todo apuntado en el diario',
    );
  });
});

describe('las piezas', () => {
  test('sin diario no hay diario', () => {
    const estado = motor.iniciar(con('sin-diario'));
    expect(motor.piezas(estado)).toEqual(['disco', 'en-su-sitio', 'nota']);
    expect(motor.examinar(estado, 'diario')).toBeNull();
    expect(motor.examinar(estado, 'lista')).toBeNull();
    expect(motor.examinar(estado, 'otra')).toBeNull();
  });

  test('el diario pasa de vacío a confirmado', () => {
    const diario = (...llegadas: IdEscritura[]): PiezaViva =>
      pieza(tras(con('metadatos-ordenado'), llegadas), 'diario');
    expect(diario().valor).toBe('Vacío');
    expect(diario('datos').valor).toBe('Vacío');
    expect(diario('lista').valor).toBe('A medias');
    expect(diario('datos', 'lista', 'copia-mapa', 'copia-inodo', 'confirmacion').valor).toBe('Confirmado');
    expect(diario().partes).toEqual(['lista', 'copia-mapa', 'copia-inodo', 'confirmacion']);
  });

  test('cada copia dice a qué bloque va', () => {
    const estado = tras(con('diario-completo'), ['copia-inodo']);
    expect(pieza(estado, 'copia-inodo')).toMatchObject({
      padre: 'diario',
      valor: 'En el disco',
      relaciones: [{ tipo: 'copia', hacia: 'inodo' }],
    });
    expect(pieza(estado, 'lista')).toMatchObject({ valor: 'Sin llegar', relaciones: [] });
  });

  test('la confirmación dice si lleva suma', () => {
    const explicacion = (conSuma: boolean): string =>
      pieza(motor.iniciar(con('diario-completo', { conSuma })), 'confirmacion').explicacion;
    expect(explicacion(true)).toBe(`${explicacion(false)} Lleva también una suma hecha con las copias.`);
    expect(
      pieza(motor.iniciar(con('diario-completo', { conSuma: true })), 'lista').explicacion,
    ).not.toContain('suma');
  });

  test('los bloques en su sitio enseñan lo que hay en ellos', () => {
    const estado = tras(con('sin-diario'), ['inodo']);
    expect(pieza(estado, 'en-su-sitio').partes).toEqual(['mapa', 'inodo', 'datos']);
    expect(pieza(estado, 'mapa')).toMatchObject({
      valor: 'El bloque nuevo figura como libre',
      relaciones: [],
    });
    expect(pieza(estado, 'inodo')).toMatchObject({
      valor: 'La nota tiene dos bloques',
      relaciones: [{ tipo: 'apunta', hacia: 'datos' }],
    });
    expect(pieza(estado, 'datos').valor).toBe('Una carta borrada');
    expect(pieza(motor.iniciar(con('sin-diario')), 'inodo').relaciones).toEqual([]);
  });

  test('al encender, los bloques son los que deja el repaso del diario', () => {
    const confirmado: readonly IdEscritura[] = [
      'lista',
      'copia-mapa',
      'copia-inodo',
      'copia-datos',
      'confirmacion',
    ];
    const aOscuras = tras(con('diario-completo'), confirmado, CORTAR);
    expect(pieza(aOscuras, 'datos').valor).toBe('Una carta borrada');
    expect(pieza(tras(con('diario-completo'), confirmado, CORTAR, ENCENDER), 'datos').valor).toBe(
      'El texto nuevo',
    );
  });

  test('el disco dice por dónde va y qué puede hacer', () => {
    const empezado = tras(con('sin-diario'), ['mapa']);
    expect(pieza(empezado, 'disco')).toMatchObject({
      valor: '1 de 3 escritas',
      explicacion: 'Lo siguiente puede ser el inodo de la nota o el bloque nuevo. Lo elige él.',
    });
    expect(pieza(tras(con('sin-diario'), ['mapa', 'inodo', 'datos']), 'disco').valor).toBe('Todo escrito');
    const apagado = tras(con('sin-diario'), ['mapa'], CORTAR);
    expect(pieza(apagado, 'disco')).toMatchObject({
      valor: 'Sin corriente, con 1 de 3 escritas',
      explicacion: 'Lo que no había llegado cuando se fue la luz estaba en su memoria, y se ha perdido.',
    });
    expect(pieza(tras(con('sin-diario'), ['mapa'], CORTAR, ENCENDER), 'disco').valor).toBe(
      'Encendido otra vez',
    );
  });

  test('la nota no se sabe hasta encender', () => {
    expect(pieza(tras(con('sin-diario'), ['mapa', 'inodo'], CORTAR), 'nota').valor).toBe(
      'Se sabrá al encender',
    );
    expect(pieza(tras(con('sin-diario'), ['mapa', 'inodo'], CORTAR, ENCENDER), 'nota')).toMatchObject({
      valor: 'La nota de antes y, detrás, la carta que borró otra persona',
      explicacion: 'Al revisar el disco, `fsck` no encuentra nada raro.',
    });
  });
});

describe('las escenas', () => {
  test.each([
    ['sin-diario', 2, 'La carta. Se queda en una de las 8 '],
    ['con-diario', 0, 'Ninguno. Salen bien 24 de las 24 '],
    ['sin-esperas', 1, 'Sí. Salen mal 176 de las 256 '],
    ['con-suma', 0, 'Ninguno. Salen bien 39 de las 39 '],
    ['solo-metadatos', 0, 'Ninguno. Salen bien 20 de las 20 '],
    ['sin-orden', 2, 'La carta otra vez. Se queda en 4 de las 24 '],
  ])('la respuesta de %s sale de mirar todos los cortes', (id, opcion, principio) => {
    const escenario = escenarios.find((candidato) => candidato.id === id);
    if (escenario === undefined) throw new Error(`no hay ninguna escena ${id}`);
    const respuesta = responder(motor, escenario, { claveDe: JSON.stringify, maximo: 10_000 });
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion });
    expect(respuesta?.clase === 'respondida' && respuesta.explicacion).toContain(principio);
  });

  test('la libre es la única sin pregunta', () => {
    expect(escenarios.filter(({ prediccion }) => prediccion === undefined).map(({ id }) => id)).toEqual([
      'libre',
    ]);
  });
});

test('el diario cumple con dos esperas, o con una y una suma', () => {
  const sinConfirmar = { esperaAntesDeConfirmar: false };
  expect(cumpleSiempre(con('diario-completo'))).toBe(true);
  expect(cumpleSiempre(con('diario-completo', sinConfirmar))).toBe(false);
  expect(cumpleSiempre(con('diario-completo', { ...sinConfirmar, conSuma: true }))).toBe(true);
  expect(cumpleSiempre(con('diario-completo', { esperaAntesDeSuSitio: false, conSuma: true }))).toBe(false);
  expect(cumpleSiempre(con('metadatos-ordenado'))).toBe(true);
  expect(cumpleSiempre(con('metadatos-ordenado', { ...sinConfirmar, conSuma: true }))).toBe(false);
  expect(cumpleSiempre(con('metadatos-sin-orden'))).toBe(false);
  expect(cumpleSiempre(con('sin-diario'))).toBe(false);
});
