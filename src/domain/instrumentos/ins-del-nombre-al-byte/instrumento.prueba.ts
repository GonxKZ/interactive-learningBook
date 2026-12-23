import { describe, expect, test } from 'vitest';
import type { Final, Prediccion } from '#dominio/laboratorios/nucleo/motor.ts';
import { iniciar, reducir } from './camino.ts';
import type { Estado, Suceso } from './camino.ts';
import registrado, { instrumento } from './instrumento.ts';

const { motor, escenarios, ficha } = instrumento;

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

/** Cómo acaba una escena si nadie interviene. */
function final(id: string): Final<Estado> {
  const { configuracion, preparacion = [], horizonte } = escena(id);
  let estado = motor.iniciar(configuracion);
  for (const accion of preparacion) estado = motor.reducir(estado, accion).estado;
  for (let i = 0; i < horizonte; i += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
  }
  return { estado, terminada: motor.siguiente(estado) === null };
}

test('se registra con su ficha', () => {
  expect(registrado.ficha).toBe(ficha);
  expect(ficha.id).toBe('ins-del-nombre-al-byte');
  expect(motor.id).toBe(ficha.id);
  expect(registrado.usar(({ escenarios: lista }) => lista.length)).toBe(escenarios.length);
});

describe('cada suceso se cuenta con una frase', () => {
  const lectura = { bloque: 4, delDisco: true };
  const casos: readonly (readonly [Suceso, string])[] = [
    [
      { tipo: 'monta', bytesPorBloque: 4096, bytesPorInodo: 256, bloque: 0, delDisco: true },
      'Trae el bloque 0 del disco. El superbloque dice que los bloques son de 4096 bytes y los inodos de 256.',
    ],
    [
      { tipo: 'situa-tabla', tabla: 4, bloque: 1, delDisco: true },
      'Trae el bloque 1 del disco. El descriptor dice que la tabla de inodos empieza en el bloque 4.',
    ],
    [
      {
        tipo: 'abre-inodo',
        escalon: 1,
        inodo: 12,
        nombre: 'apuntes',
        clase: 'directorio',
        primero: 11,
        ...lectura,
      },
      'Trae el bloque 4 del disco. El inodo 12 es un directorio y su contenido empieza en el bloque 11.',
    ],
    [
      {
        tipo: 'abre-inodo',
        escalon: 2,
        inodo: 13,
        nombre: 'nota.txt',
        clase: 'archivo',
        primero: 12,
        bloque: 4,
        delDisco: false,
      },
      'Mira el bloque 4, que ya tiene en la memoria. El inodo 13 es un archivo y su contenido empieza en el bloque 12.',
    ],
    [
      {
        tipo: 'sigue-enlace',
        escalon: 1,
        cambian: [2, 3, 4],
        inodo: 15,
        ruta: 'apuntes/nota.txt',
        ...lectura,
      },
      'Trae el bloque 4 del disco. El inodo 15 es un enlace simbólico. Guarda la ruta «apuntes/nota.txt», y ahora hay que seguirla.',
    ],
    [
      { tipo: 'no-se-puede-entrar', escalon: 2, nombre: 'nota.txt', ...lectura },
      'Trae el bloque 4 del disco. «nota.txt» es un archivo, así que no se puede buscar nada dentro.',
    ],
    [
      { tipo: 'encuentra', escalon: 1, nombre: 'apuntes', inodo: 12, bloque: 6, delDisco: true },
      'Trae el bloque 6 del disco. En el bloque 6 está «apuntes», y a su lado el número de inodo 12.',
    ],
    [
      { tipo: 'no-esta-aqui', escalon: 0, nombre: 'x', quedan: 0, bloque: 6, delDisco: true },
      'Trae el bloque 6 del disco. «x» no está en el bloque 6, y al directorio no le quedan más.',
    ],
    [
      { tipo: 'no-esta-aqui', escalon: 0, nombre: 'x', quedan: 1, bloque: 6, delDisco: true },
      'Trae el bloque 6 del disco. «x» no está en el bloque 6. Al directorio le queda 1 bloque por mirar.',
    ],
    [
      { tipo: 'no-esta-aqui', escalon: 0, nombre: 'x', quedan: 3, bloque: 6, delDisco: true },
      'Trae el bloque 6 del disco. «x» no está en el bloque 6. Al directorio le quedan 3 bloques por mirar.',
    ],
    [
      { tipo: 'llega', posicion: 49_152, byte: 104, bloque: 12, delDisco: true },
      'Trae el bloque 12 del disco. El primer byte está en la posición 49\u202F152 y es la letra «h».',
    ],
    [
      { tipo: 'llega', posicion: 24_576, byte: 2, bloque: 6, delDisco: false },
      'Mira el bloque 6, que ya tiene en la memoria. El primer byte está en la posición 24\u202F576 y vale 2.',
    ],
    [
      { tipo: 'sin-motivo', bloque: 12, esElFinal: true },
      'El bloque 12 es justo el que buscas, pero el núcleo todavía no lo sabe. Dentro no pone de qué archivo es.',
    ],
    [
      { tipo: 'sin-motivo', bloque: 40, esElFinal: false },
      'Has leído el bloque 40. Con lo que sabe el núcleo ahora, no le sirve para seguir.',
    ],
    [
      { tipo: 'ya-en-memoria', bloque: 3 },
      'El bloque 3 ya está en la memoria, así que no hay que ir al disco.',
    ],
    [{ tipo: 'fuera-del-disco', bloque: 64 }, 'El disco tiene 64 bloques, del 0 al 63. El 64 no existe.'],
    [{ tipo: 'fuera-del-disco', bloque: null }, 'El disco tiene 64 bloques, del 0 al 63. Ese no existe.'],
    [{ tipo: 'terminado' }, 'El camino ha terminado. Pide otra ruta para empezar de nuevo.'],
    [{ tipo: 'pide', ruta: '/x', recuerda: 0 }, 'Le pides «/x». La memoria está vacía.'],
    [{ tipo: 'pide', ruta: '/x', recuerda: 1 }, 'Le pides «/x». En la memoria hay 1 bloque.'],
    [{ tipo: 'olvida', bloques: 0 }, 'No había ningún bloque en la memoria.'],
    [
      { tipo: 'olvida', bloques: 6 },
      'La memoria se vacía. Se pierden 6 bloques, que habrá que volver a leer del disco.',
    ],
    [
      { tipo: 'olvida', bloques: 1 },
      'La memoria se vacía. Se pierde 1 bloque, que habrá que volver a leer del disco.',
    ],
  ];
  test.each(casos)('%o', (suceso, texto) => {
    expect(motor.narrar(suceso).texto).toBe(texto);
  });

  test('y nombra las piezas a las que afecta', () => {
    const piezasDe = (suceso: Suceso): readonly string[] => motor.narrar(suceso).piezas;
    const deUno = { ...lectura, escalon: 1, nombre: 'x' };
    expect(piezasDe({ tipo: 'terminado' })).toEqual([]);
    expect(piezasDe({ tipo: 'fuera-del-disco', bloque: 64 })).toEqual([]);
    expect(piezasDe({ tipo: 'pide', ruta: '/x', recuerda: 0 })).toEqual([]);
    expect(piezasDe({ tipo: 'olvida', bloques: 2 })).toEqual(['nucleo']);
    expect(piezasDe({ tipo: 'ya-en-memoria', bloque: 3 })).toEqual(['bloque-3']);
    expect(piezasDe({ tipo: 'sin-motivo', bloque: 3, esElFinal: false })).toEqual(['nucleo', 'bloque-3']);
    expect(piezasDe({ ...deUno, tipo: 'encuentra', inodo: 12 })).toEqual(['nucleo', 'bloque-4', 'camino/1']);
    expect(piezasDe({ ...deUno, tipo: 'no-se-puede-entrar' })).toEqual([
      'nucleo',
      'bloque-4',
      'camino/1/contenido',
    ]);
    expect(piezasDe({ ...deUno, tipo: 'no-esta-aqui', quedan: 1 }).at(-1)).toBe('camino/1/contenido');
    expect(piezasDe({ ...deUno, tipo: 'no-esta-aqui', quedan: 0 }).at(-1)).toBe('camino/2');
    expect(piezasDe({ ...deUno, tipo: 'sigue-enlace', cambian: [2, 3], inodo: 15, ruta: 'x' })).toEqual([
      'nucleo',
      'bloque-4',
      'camino',
      'camino/1/contenido',
      'camino/2',
      'camino/2/contenido',
      'camino/3',
      'camino/3/contenido',
    ]);
  });
});

test('cada acción se describe antes de hacerla', () => {
  const estado = iniciar({ disco: 'sencillo', ruta: '/' });
  expect(motor.describir({ tipo: 'leer', bloque: 0 }, estado)).toBe('Leer el bloque 0');
  const leido = reducir(estado, { tipo: 'leer', bloque: 0 }).estado;
  expect(motor.describir({ tipo: 'leer', bloque: 0 }, leido)).toBe(
    'Mirar el bloque 0, que ya está en la memoria',
  );
  expect(motor.describir({ tipo: 'pedir', ruta: '/hoy' }, estado)).toBe('Pedir `/hoy`');
  expect(motor.describir({ tipo: 'olvidar' }, estado)).toBe('Vaciar la memoria');
});

describe('las escenas', () => {
  test('tienen nombres distintos y sus fotogramas caben en la historia', () => {
    expect(new Set(escenarios.map(({ id }) => id)).size).toBe(escenarios.length);
    for (const { fotogramas, horizonte, preparacion = [], configuracion } of escenarios) {
      expect(Math.max(...fotogramas)).toBeLessThanOrEqual(horizonte);
      expect([...fotogramas].sort((a, b) => a - b)).toEqual(fotogramas);
      let estado = motor.iniciar(configuracion);
      for (const accion of preparacion) {
        const antes = estado;
        ({ estado } = motor.reducir(estado, accion));
        expect(estado).not.toEqual(antes);
      }
    }
  });

  test('todas terminan antes del horizonte', () => {
    for (const { id } of escenarios) expect(final(id).terminada).toBe(true);
  });

  test.each([
    ['cuantas-lecturas', '6'],
    ['el-segundo-archivo', '1'],
    ['un-enlace-duro', 'El 13, el mismo que nota.txt'],
  ])('la pregunta de «%s» se contesta «%s»', (id, respuesta) => {
    const { opciones, correcta, explicacion } = preguntaDe(id);
    const finales = [final(id)] as const;
    expect(opciones[correcta(finales)]).toBe(respuesta);
    expect(explicacion(finales)).toMatch(/\.$/u);
  });

  test('la explicación cuenta los bloques que se han leído de verdad', () => {
    const explicacion = (id: string): string => preguntaDe(id).explicacion([final(id)]);
    expect(explicacion('cuantas-lecturas')).toContain('0, 1, 4, 6, 11 y 12');
    expect(explicacion('el-segundo-archivo')).toContain('para el bloque 13,');
    expect(explicacion('un-enlace-duro')).toContain('dos entradas con el número 13.');
  });

  test('si el final fuera otro, la respuesta también', () => {
    expect(preguntaDe('un-enlace-duro').correcta([final('el-segundo-archivo')])).toBe(1);
    const { opciones, correcta } = preguntaDe('el-segundo-archivo');
    const sinLeer = { ...final('el-segundo-archivo').estado, lecturas: 0 };
    expect(opciones[correcta([{ estado: sinLeer, terminada: true }])]).toBe('Ninguna');
  });
});

describe('los invariantes', () => {
  const seCumplen = (estado: Estado): boolean => motor.invariantes.every(({ seCumple }) => seCumple(estado));

  test('se cumplen al final de todas las escenas', () => {
    for (const { id } of escenarios) expect(seCumplen(final(id).estado)).toBe(true);
  });

  test('notan un estado estropeado', () => {
    const { estado } = final('a-mano');
    expect(seCumplen({ ...estado, enMemoria: [0, 0, 1] })).toBe(false);
    expect(seCumplen({ ...estado, recorrido: [{ nombre: '/', inodo: 12 }] })).toBe(false);
    if (estado.desenlace?.clase !== 'encontrado') throw new Error('no ha llegado');
    expect(seCumplen({ ...estado, desenlace: { ...estado.desenlace, byte: 0 } })).toBe(false);
    expect(seCumplen({ ...estado, desenlace: { ...estado.desenlace, inodo: 14 } })).toBe(false);
    expect(seCumplen({ ...estado, desenlace: { ...estado.desenlace, bloque: 13 } })).toBe(false);
  });
});
