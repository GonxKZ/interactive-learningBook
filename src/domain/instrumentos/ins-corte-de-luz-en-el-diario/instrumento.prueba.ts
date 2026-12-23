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
const COPIAR: Accion = { tipo: 'copiar' };
const MIRAR: Accion = { tipo: 'mirar' };

const APUNTADO: readonly IdEscritura[] = [
  'lista',
  'copia-mapa',
  'copia-inodo',
  'copia-datos',
  'confirmacion',
];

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
    [{ tipo: 'corte', llegadas: 1, perdidas: 2 }, 'Se va la luz. Ha llegado una, y se pierden 2.'],
    [
      { tipo: 'corte-en-el-repaso', copiados: 0, faltan: 3 },
      'Se va la luz otra vez, antes de copiar nada. El diario sigue igual, así que el repaso volverá a empezar.',
    ],
    [
      { tipo: 'corte-en-el-repaso', copiados: 1, faltan: 2 },
      'Se va la luz otra vez, con un bloque ya en su sitio. El diario sigue igual, así que el repaso volverá a empezar.',
    ],
    [
      { tipo: 'corte-en-el-repaso', copiados: 0, faltan: 0 },
      'Se va la luz otra vez. No se estaba escribiendo nada, así que da igual.',
    ],
    [
      { tipo: 'repaso', repaso: 'vacio', porCopiar: 0 },
      'En el diario no hay ninguna lista. No se toca nada.',
    ],
    [
      { tipo: 'repaso', repaso: 'repetido', porCopiar: 2 },
      'El diario tiene un cambio confirmado. Hay que copiar dos bloques a su sitio, hayan llegado antes o no.',
    ],
    [
      { tipo: 'copia', sitio: 'mapa', antes: 'nuevo', despues: 'nuevo' },
      'El mapa de libres ya había llegado a su sitio. Se copia otra vez y queda igual.',
    ],
    [
      { tipo: 'copia', sitio: 'datos', antes: 'viejo', despues: 'nuevo' },
      'El texto nuevo no había llegado a su sitio. Se copia ahora desde el diario.',
    ],
    [
      { tipo: 'copia', sitio: 'inodo', antes: 'nuevo', despues: 'ceros' },
      'La copia del inodo no llegó al diario. En su hueco hay ceros, y eso es lo que se copia.',
    ],
    [
      { tipo: 'dictamen', dictamen: { nota: 'nueva', queja: 'bloque-sin-marcar' } },
      'Se abre la nota y sale la nueva, entera. Al revisar el disco, `fsck` encuentra un bloque en uso que figura como libre.',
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
    expect(piezas({ tipo: 'llega', escritura: 'mapa', faltan: 2 })).toEqual([
      'memoria',
      'memoria/mapa',
      'mapa',
    ]);
    expect(piezas({ tipo: 'tiene-que-esperar', escritura: 'inodo' })).toEqual(['memoria/inodo']);
    expect(piezas({ tipo: 'corte', llegadas: 0, perdidas: 3 })).toEqual(['disco', 'memoria']);
    expect(piezas({ tipo: 'corte', llegadas: 3, perdidas: 0 })).toEqual(['disco', 'nota', 'revision']);
    expect(piezas({ tipo: 'corte-en-el-repaso', copiados: 0, faltan: 3 })).toEqual(['disco']);
    expect(piezas({ tipo: 'no-procede', motivo: 'sin-luz' })).toEqual(['disco']);
    expect(piezas({ tipo: 'empieza', configuracion: con('sin-diario') })).toEqual([]);
    expect(piezas({ tipo: 'repaso', repaso: 'no-hay', porCopiar: 0 })).toEqual(['disco']);
    expect(piezas({ tipo: 'repaso', repaso: 'no-cuadra', porCopiar: 0 })).toEqual(['disco', 'diario']);
    expect(piezas({ tipo: 'copia', sitio: 'inodo', antes: 'viejo', despues: 'nuevo' })).toEqual([
      'disco',
      'copia-inodo',
      'inodo',
    ]);
    expect(piezas({ tipo: 'dictamen', dictamen: { nota: 'nueva', queja: 'ninguna' } })).toEqual([
      'nota',
      'revision',
    ]);
  });

  test('nombra cada acción antes de hacerla', () => {
    const alEmpezar = motor.iniciar(con('diario-completo'));
    const repasando = tras(con('diario-completo'), APUNTADO, CORTAR, ENCENDER);
    expect(motor.describir({ tipo: 'llega', escritura: 'copia-mapa' }, alEmpezar)).toBe(
      'Que llegue la copia del mapa',
    );
    expect(motor.describir(CORTAR, alEmpezar)).toBe('Cortar la luz');
    expect(motor.describir(CORTAR, repasando)).toBe('Cortar la luz otra vez');
    expect(motor.describir(ENCENDER, alEmpezar)).toBe('Encender');
    expect(motor.describir(COPIAR, repasando)).toBe('Copiar el mapa de libres desde el diario');
    expect(motor.describir(COPIAR, alEmpezar)).toBe('Copiar un bloque del diario');
    expect(motor.describir(MIRAR, repasando)).toBe('Abrir la nota');
    expect(motor.describir({ tipo: 'empezar', configuracion: con('diario-completo') }, alEmpezar)).toBe(
      'Empezar otra vez, con todo apuntado en el diario',
    );
  });
});

describe('las piezas', () => {
  test('sin diario no hay diario', () => {
    const estado = motor.iniciar(con('sin-diario'));
    expect(motor.piezas()).toEqual(['disco', 'nota', 'revision']);
    expect(pieza(estado, 'disco').partes).toEqual(['memoria', 'en-su-sitio']);
    for (const id of ['diario', 'lista', 'memoria/lista', 'barrera-antes', 'barrera-despues', 'otra'])
      expect(motor.examinar(estado, id)).toBeNull();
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

  test.each([
    [con('diario-completo'), [], 'Vacío'],
    [con('diario-completo'), ['lista', 'copia-mapa'], 'Descartado, sin confirmar'],
    [con('diario-completo'), APUNTADO, 'Confirmado, se repite'],
    [
      con('diario-completo', { esperaAntesDeConfirmar: false, conSuma: true }),
      ['lista', 'confirmacion'],
      'Descartado, la suma no cuadra',
    ],
  ] as const)('al encender dice qué se hace con él (%#)', (configuracion, llegadas, valor) => {
    const encendido = tras(configuracion, llegadas, CORTAR, ENCENDER);
    expect(pieza(encendido, 'diario').valor).toBe(valor);
  });

  test('cada copia dice a qué bloque va y si falta', () => {
    const estado = tras(con('diario-completo'), ['copia-inodo']);
    expect(pieza(estado, 'copia-inodo')).toMatchObject({
      padre: 'diario',
      valor: 'En el disco',
      relaciones: [{ tipo: 'copia', hacia: 'inodo' }],
    });
    expect(pieza(estado, 'lista')).toMatchObject({ valor: 'Sin llegar', relaciones: [] });
    const { explicacion } = pieza(estado, 'copia-mapa');
    const apagado = tras(con('diario-completo'), ['copia-inodo'], CORTAR);
    expect(pieza(apagado, 'copia-mapa').explicacion).toBe(
      `${explicacion} No llegó, y en su hueco hay ceros.`,
    );
    expect(pieza(apagado, 'copia-inodo').explicacion).toBe(pieza(estado, 'copia-inodo').explicacion);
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

  test('con la luz fuera, cada bloque dice de dónde sale lo que tiene', () => {
    const apagado = tras(con('diario-completo'), [...APUNTADO, 'mapa'], CORTAR);
    expect(pieza(apagado, 'mapa').explicacion).toContain('Llegó antes de que se fuera la luz.');
    expect(pieza(apagado, 'inodo').explicacion).toContain('Sigue como estaba.');
    const repasado = tras(con('diario-completo'), APUNTADO, CORTAR, ENCENDER, COPIAR, COPIAR);
    expect(pieza(repasado, 'inodo')).toMatchObject({ valor: 'La nota tiene dos bloques' });
    expect(pieza(repasado, 'inodo').explicacion).toContain('Lo ha puesto el repaso del diario.');
    expect(pieza(repasado, 'datos').explicacion).toContain('Sigue como estaba.');
  });

  test('un hueco copiado también viene del diario', () => {
    const suelto = con('diario-completo', { esperaAntesDeConfirmar: false });
    const repasado = tras(suelto, ['lista', 'confirmacion'], CORTAR, ENCENDER, COPIAR);
    expect(pieza(repasado, 'mapa')).toMatchObject({ valor: 'A ceros' });
    expect(pieza(repasado, 'mapa').explicacion).toContain('Lo ha puesto el repaso del diario.');
  });

  test('la memoria dice qué falta, qué puede llegar y qué se ha perdido', () => {
    const empezado = tras(con('sin-diario'), ['mapa']);
    expect(pieza(empezado, 'memoria')).toMatchObject({
      valor: '2 escrituras sin llegar',
      explicacion: 'Lo siguiente puede ser el inodo de la nota o el bloque nuevo. Lo elige el disco.',
    });
    expect(pieza(tras(con('sin-diario'), ['mapa', 'inodo']), 'memoria').valor).toBe(
      'Una escritura sin llegar',
    );
    expect(pieza(tras(con('sin-diario'), ['mapa', 'inodo', 'datos']), 'memoria')).toMatchObject({
      valor: 'Vacía',
      explicacion: 'Todo lo que había que escribir está ya en el disco.',
    });
    const perdido = (...llegadas: IdEscritura[]): string =>
      pieza(tras(con('sin-diario'), llegadas, CORTAR), 'memoria').explicacion;
    expect(perdido('mapa')).toBe(
      'Se ha borrado al irse la luz, y con ella 2 escrituras que no habían llegado.',
    );
    expect(perdido('mapa', 'datos')).toBe(
      'Se ha borrado al irse la luz, y con ella una escritura que no había llegado.',
    );
    expect(perdido('mapa', 'inodo', 'datos')).toBe(
      'Se ha borrado al irse la luz, y no tenía nada pendiente.',
    );
  });

  test('cada escritura espera, puede llegar, está escrita o se ha perdido', () => {
    const estado = tras(con('diario-completo'), ['lista']);
    const valor = (cual: Estado, id: IdEscritura): string => pieza(cual, `memoria/${id}`).valor;
    expect(['lista', 'copia-mapa', 'confirmacion'].map((id) => pieza(estado, `memoria/${id}`).valor)).toEqual(
      ['Escrita', 'Puede llegar ya', 'Espera'],
    );
    const apagado = tras(con('diario-completo'), ['lista'], CORTAR);
    expect(valor(apagado, 'lista')).toBe('Escrita');
    expect(valor(apagado, 'confirmacion')).toBe('Perdida');
    expect(pieza(apagado, 'memoria/confirmacion').relaciones).toEqual([]);
    expect(pieza(estado, 'memoria/lista').relaciones).toMatchObject([{ tipo: 'alimenta', hacia: 'lista' }]);
  });

  test('las barreras se abren cuando está escrito lo de antes', () => {
    const barreras = (
      configuracion: Configuracion,
      ...llegadas: IdEscritura[]
    ): readonly (string | undefined)[] =>
      ['barrera-antes', 'barrera-despues'].map(
        (id) => motor.examinar(tras(configuracion, llegadas), id)?.valor,
      );
    const completo = con('diario-completo');
    expect(barreras(completo)).toEqual(['Cerrada', 'Cerrada']);
    expect(barreras(completo, ...APUNTADO.slice(0, 4))).toEqual(['Abierta', 'Cerrada']);
    expect(barreras(completo, ...APUNTADO)).toEqual(['Abierta', 'Abierta']);
    expect(barreras(con('diario-completo', { esperaAntesDeConfirmar: false }))).toEqual([
      undefined,
      'Cerrada',
    ]);
    expect(barreras(con('diario-completo', { esperaAntesDeSuSitio: false }))).toEqual(['Cerrada', undefined]);
    expect(pieza(tras(completo, [], CORTAR), 'barrera-antes').valor).toBe('Se fue la luz');
  });

  test('el disco dice por dónde va', () => {
    const apuntado = tras(con('diario-completo'), APUNTADO);
    expect(pieza(apuntado, 'disco').valor).toBe('5 de 8 escritas');
    const { estado: apagado } = motor.reducir(apuntado, CORTAR);
    expect(pieza(apagado, 'disco').valor).toBe('Sin corriente, con 5 de 8 escritas');
    const repasando = tras(con('diario-completo'), APUNTADO, CORTAR, ENCENDER, COPIAR);
    expect(pieza(repasando, 'disco').valor).toBe('Repasando el diario, 1 de 3 copiados');
    expect(pieza(tras(con('sin-diario'), ['mapa', 'inodo', 'datos']), 'disco').valor).toBe('Todo escrito');
    expect(pieza(tras(con('sin-diario'), [], CORTAR, ENCENDER), 'disco').valor).toBe('Encendido otra vez');
    expect(pieza(tras(con('sin-diario'), [], CORTAR, ENCENDER, MIRAR), 'disco').valor).toBe(
      'Encendido otra vez',
    );
  });

  test('la nota y la revisión no se saben hasta abrirla, o hasta que ha llegado todo', () => {
    const cortado = tras(con('sin-diario'), ['mapa', 'inodo'], CORTAR);
    for (const id of ['nota', 'revision']) expect(pieza(cortado, id).valor).toBe('Se sabrá al encender');
    const abierto = tras(con('sin-diario'), ['mapa', 'inodo'], CORTAR, ENCENDER, MIRAR);
    expect(pieza(abierto, 'nota')).toMatchObject({
      valor: 'La nota de antes y, detrás, la carta que borró otra persona',
      relaciones: [{ hacia: 'inodo' }, { hacia: 'datos' }],
    });
    expect(pieza(abierto, 'revision').valor).toBe('Nada raro');
    const completo = tras(con('sin-diario'), ['mapa', 'inodo', 'datos']);
    expect(pieza(completo, 'nota').valor).toBe('La nota nueva, entera');
    expect(pieza(completo, 'revision').valor).toBe('Nada raro');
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
