import { describe, expect, test } from 'vitest';
import type { Final, PiezaViva, Prediccion } from '#dominio/laboratorios/nucleo/motor.ts';
import registrado, { instrumento } from './instrumento.ts';
import { iniciar, reducir } from './lectura.ts';
import type { Estado, Suceso } from './lectura.ts';

const { motor, escenarios, ficha } = instrumento;
const GIB = 1024 ** 3;
const PUNTEROS = Array.from({ length: 15 }, (_, orden) => orden);

function escena(id: string): (typeof escenarios)[number] {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return encontrada;
}

/** La pregunta de una escena que trata de una sola historia. */
function preguntaDe(id: string): Extract<Prediccion<Estado>, { segun: 'esta-historia' }> {
  const { prediccion } = escena(id);
  if (prediccion?.segun !== 'esta-historia') throw new Error(`${id} no pregunta por su historia`);
  return prediccion;
}

function final(id: string): Final<Estado> {
  const { configuracion, preparacion = [], horizonte } = escena(id);
  let estado = motor.iniciar(configuracion);
  for (const accion of preparacion) estado = motor.reducir(estado, accion).estado;
  for (let i = 0; i < horizonte; i += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motor.reducir(estado, accion));
  }
  return { estado, terminada: motor.siguiente(estado) === null };
}

function pieza(estado: Estado, id: string): PiezaViva {
  const encontrada = motor.examinar(estado, id);
  if (encontrada === null) throw new Error(`no existe ${id}`);
  return encontrada;
}

test('se registra con su ficha', () => {
  expect(registrado.ficha).toBe(ficha);
  expect(ficha.id).toBe('ins-inodo-y-sus-punteros');
  expect(motor.id).toBe(ficha.id);
});

const casos: readonly (readonly [Suceso, string])[] = [
  [
    { tipo: 'sigue-puntero', bloque: 'trozo-3', puntero: 3, desde: 'inodo', delDisco: true },
    'El puntero 3 del inodo lleva al bloque con el trozo 3, que se trae del disco.',
  ],
  [
    { tipo: 'sigue-puntero', bloque: 'doble', puntero: 13, desde: 'inodo', delDisco: false },
    'El puntero 13 del inodo lleva al bloque de punteros del doble, que ya está en la memoria.',
  ],
  [
    { tipo: 'sigue-puntero', bloque: 'doble-118', puntero: 118, desde: 'doble', delDisco: true },
    'El puntero 118 de ese bloque lleva a otro bloque de punteros, que se trae del disco.',
  ],
  [
    { tipo: 'sigue-puntero', bloque: 'trozo-122070', puntero: 202, desde: 'doble-118', delDisco: true },
    'El puntero 202 de ese bloque lleva al bloque con el trozo 122\u202F070, que se trae del disco.',
  ],
  [
    { tipo: 'llega', posicion: 500_000_000, trozo: 122_070, resto: 1280, lecturas: 3 },
    'El byte 500\u202F000\u202F000 es el 1280 del trozo 122\u202F070. Ha costado 3 lecturas del disco.',
  ],
  [
    { tipo: 'llega', posicion: 5, trozo: 0, resto: 5, lecturas: 1 },
    'El byte 5 es el 5 del trozo 0. Ha costado 1 lectura del disco.',
  ],
  [
    { tipo: 'llega', posicion: 5, trozo: 0, resto: 5, lecturas: 0 },
    'El byte 5 es el 5 del trozo 0. No ha hecho falta ir al disco.',
  ],
  [{ tipo: 'pide', posicion: 50_000, trozo: 12 }, 'Pides el byte 50\u202F000, que cae en el trozo 12.'],
  [
    { tipo: 'fin-del-archivo', posicion: 10, tamano: 10 },
    'El archivo mide 10 bytes y el último es el 9. Al pedir el 10, read devuelve cero.',
  ],
  [
    { tipo: 'fin-del-archivo', posicion: 10, tamano: 0 },
    'El archivo está vacío. Al pedir el 10, read devuelve cero.',
  ],
  [{ tipo: 'nada-que-leer' }, 'No hay nada pendiente. Pide un byte.'],
  [
    {
      tipo: 'cambia-tamano',
      tamano: 49_153,
      antes: { datos: 12, punteros: 0 },
      ahora: { datos: 13, punteros: 1 },
    },
    'Ahora mide 49\u202F153 bytes. Gastaba 12 bloques y gasta 14, de los que 1 es de punteros.',
  ],
  [
    { tipo: 'cambia-tamano', tamano: 1, antes: { datos: 12, punteros: 0 }, ahora: { datos: 1, punteros: 0 } },
    'Ahora mide 1 byte. Gastaba 12 bloques y gasta 1, sin ninguno de punteros.',
  ],
  [
    {
      tipo: 'cambia-tamano',
      tamano: 8 * 1024 ** 2,
      antes: { datos: 1, punteros: 0 },
      ahora: { datos: 2048, punteros: 3 },
    },
    'Ahora mide 8 MiB. Gastaba 1 bloque y gasta 2051, de los que 3 son de punteros.',
  ],
  [
    {
      tipo: 'cambia-tamano',
      tamano: 4096,
      antes: { datos: 13, punteros: 1 },
      ahora: { datos: 1, punteros: 0 },
    },
    'Ahora mide 4 KiB. Gastaba 14 bloques y gasta 1, sin ninguno de punteros.',
  ],
  [
    { tipo: 'no-cabe', tamano: 5_000_000_000_000, mayor: 4_402_345_721_856 },
    'Con estos punteros no se llega más allá del byte 4\u202F402\u202F345\u202F721\u202F856.',
  ],
  [{ tipo: 'no-vale', que: 'posicion' }, 'La posición tiene que ser un número entero, de cero en adelante.'],
  [{ tipo: 'no-vale', que: 'tamano' }, 'El tamaño tiene que ser un número entero, de cero en adelante.'],
  [{ tipo: 'olvida', bloques: 0 }, 'No había ningún bloque en la memoria.'],
  [{ tipo: 'olvida', bloques: 3 }, 'La memoria se vacía. Había 3 bloques.'],
];

test.each(casos)('%o se cuenta así', (suceso, texto) => {
  expect(motor.narrar(suceso).texto).toBe(texto);
});

test('la narración nombra el bloque al que se llega', () => {
  expect(
    motor.narrar({ tipo: 'sigue-puntero', bloque: 'doble-118', puntero: 118, desde: 'doble', delDisco: true })
      .piezas,
  ).toEqual(['doble', 'doble-118']);
  expect(motor.narrar({ tipo: 'nada-que-leer' }).piezas).toEqual([]);
});

test('cada acción se describe antes de hacerla', () => {
  const estado = iniciar({ bytesPorBloque: 4096, tamano: GIB, posicion: 500_000_000 });
  expect(motor.describir({ tipo: 'avanzar' }, estado)).toBe('Seguir el puntero 13 del inodo');
  const uno = reducir(estado, { tipo: 'avanzar' }).estado;
  expect(motor.describir({ tipo: 'avanzar' }, uno)).toBe('Seguir el puntero 118 del bloque');
  expect(
    motor.describir({ tipo: 'avanzar' }, iniciar({ bytesPorBloque: 4096, tamano: 1, posicion: null })),
  ).toBe('Seguir leyendo');
  expect(motor.describir({ tipo: 'pedir', posicion: 50_000 }, estado)).toBe('Pedir el byte 50\u202F000');
  expect(motor.describir({ tipo: 'cambiar-tamano', tamano: 4096 }, estado)).toBe('Cambiar el tamaño a 4 KiB');
  expect(motor.describir({ tipo: 'pedir', posicion: -1 }, estado)).toBe('Pedir un byte que no puede existir');
  expect(motor.describir({ tipo: 'cambiar-tamano', tamano: Number.NaN }, estado)).toBe(
    'Cambiar el tamaño a uno imposible',
  );
  expect(motor.describir({ tipo: 'olvidar' }, estado)).toBe('Vaciar la memoria');
});

describe('las piezas', () => {
  const pedido = iniciar({ bytesPorBloque: 4096, tamano: GIB, posicion: 500_000_000 });

  test('son el inodo, lo que gasta y los bloques del camino', () => {
    expect(motor.piezas(pedido)).toEqual(['inodo', 'gasto', 'doble', 'doble-118', 'trozo-122070']);
    expect(motor.piezas(iniciar({ bytesPorBloque: 4096, tamano: 1, posicion: null }))).toEqual([
      'inodo',
      'gasto',
    ]);
  });

  test('el inodo tiene quince punteros y dice hasta dónde llega cada uno', () => {
    const { partes, valor } = pieza(pedido, 'inodo');
    expect(valor).toBe('Archivo de 1 GiB');
    expect(partes).toHaveLength(15);
    expect(pieza(pedido, 'inodo/puntero-0')).toMatchObject({
      id: 'inodo/puntero-0',
      nombre: 'Puntero directo 0',
      valor: 'Trozo 0',
      padre: 'inodo',
      partes: [],
    });
    // El puntero 118 que hay que seguir está en otro bloque, no en el inodo.
    expect(PUNTEROS.flatMap((orden) => pieza(pedido, `inodo/puntero-${orden}`).relaciones)).toHaveLength(1);
    expect(pieza(pedido, 'inodo/puntero-12')).toMatchObject({
      nombre: 'Puntero indirecto',
      valor: 'Trozos del 12 al 1035',
    });
    expect(pieza(pedido, 'inodo/puntero-13')).toMatchObject({
      nombre: 'Puntero doble',
      valor: 'Trozos del 1036 al 262\u202F143',
      relaciones: [expect.objectContaining({ tipo: 'apunta', hacia: 'doble' })],
    });
    expect(pieza(pedido, 'inodo/puntero-14')).toMatchObject({ nombre: 'Puntero triple', valor: 'Vacío' });
    expect(pieza(pedido, 'inodo/puntero-12').relaciones).toEqual([]);
  });

  test('un archivo de un byte solo usa el primero', () => {
    const uno = iniciar({ bytesPorBloque: 4096, tamano: 1, posicion: null });
    expect(pieza(uno, 'inodo/puntero-0').valor).toBe('Trozo 0');
    expect(pieza(uno, 'inodo/puntero-1').valor).toBe('Vacío');
    const trece = iniciar({ bytesPorBloque: 4096, tamano: 12 * 4096 + 1, posicion: null });
    expect(pieza(trece, 'inodo/puntero-12').valor).toBe('Trozo 12');
  });

  test('los bloques del camino dicen si se han leído', () => {
    expect(pieza(pedido, 'doble')).toMatchObject({
      nombre: 'Bloque de punteros del doble',
      valor: 'En el disco',
      relaciones: [
        expect.objectContaining({ hacia: 'doble-118', explicacion: 'Su puntero 118 lleva a este bloque.' }),
      ],
    });
    const { estado } = reducir(pedido, { tipo: 'avanzar' });
    expect(pieza(estado, 'doble').valor).toBe('En la memoria');
    expect(pieza(estado, 'trozo-122070')).toMatchObject({
      nombre: 'Trozo 122\u202F070 del archivo',
      explicacion: 'El bloque que tiene el byte pedido.',
      relaciones: [],
      partes: [],
    });
    expect(pieza(estado, 'doble').explicacion).toBe(
      'Un bloque entero de números: 1024 punteros y ningún dato del archivo.',
    );
    expect(pieza(estado, 'gasto').explicacion).toBe(
      'Los bloques son de 4096 bytes, y en uno caben 1024 punteros de cuatro bytes.',
    );
    expect(pieza(estado, 'doble-118').nombre).toBe('Bloque de punteros 118 del doble');
  });

  test('lo que gasta el archivo', () => {
    expect(pieza(pedido, 'gasto')).toMatchObject({
      valor: '262\u202F401 bloques',
      cifras: [
        expect.objectContaining({ nombre: 'bloques de datos', valor: '262\u202F144' }),
        expect.objectContaining({ nombre: 'bloques de punteros', valor: '257' }),
        expect.objectContaining({
          nombre: 'archivo más grande',
          valor: '4\u202F402\u202F345\u202F721\u202F856 bytes',
        }),
      ],
    });
  });

  test('lo que no existe no se puede examinar', () => {
    for (const id of ['doble-1', 'triple', 'inodo/puntero-15', 'inodo/x', '']) {
      expect(motor.examinar(pedido, id)).toBeNull();
    }
  });
});

describe('las escenas', () => {
  test('terminan todas y sus fotogramas caben', () => {
    for (const { id, fotogramas, horizonte } of escenarios) {
      expect(final(id).terminada).toBe(true);
      expect(Math.max(...fotogramas)).toBeLessThanOrEqual(horizonte);
    }
  });

  test.each([
    ['un-byte-de-mas', '14'],
    ['en-medio-de-un-gibibyte', '3'],
    ['cuatro-kibibytes-despues', '1'],
  ])('la pregunta de «%s» se contesta «%s»', (id, respuesta) => {
    const { opciones, correcta, explicacion } = preguntaDe(id);
    const finales = [final(id)] as const;
    expect(opciones[correcta(finales)]).toBe(respuesta);
    expect(explicacion(finales)).toMatch(/\.$/u);
  });
});

test('la explicación cuenta los trozos que se ha saltado', () => {
  const { explicacion } = preguntaDe('en-medio-de-un-gibibyte');
  expect(explicacion([final('en-medio-de-un-gibibyte')])).toContain('Los 122\u202F070 trozos');
});

test('los invariantes notan un estado estropeado', () => {
  const { estado } = final('en-medio-de-un-gibibyte');
  const seCumplen = (mirado: Estado): boolean => motor.invariantes.every(({ seCumple }) => seCumple(mirado));
  expect(seCumplen(estado)).toBe(true);
  expect(seCumplen({ ...estado, lecturas: 5 })).toBe(false);
  expect(seCumplen({ ...estado, hechas: 4 })).toBe(false);
  expect(seCumplen({ ...estado, enMemoria: ['doble', 'doble'] })).toBe(false);
});
