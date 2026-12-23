import { describe, expect, it } from 'vitest';
import { BIBLIOTECA } from '#dominio/circuitos/biblioteca.ts';
import { TENSIONES } from '#dominio/circuitos/conduccion.ts';
import type { Tablero } from '#dominio/circuitos/red.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const ALTO = TENSIONES.vdd;
const VACIO: Tablero = { entradas: ['a', 'b'], salidas: ['s'], piezas: [], cables: [] };

const con = (cambios: Partial<Configuracion>): Estado =>
  motor.iniciar({
    tablero: VACIO,
    cajas: [],
    entradas: { a: 0, b: 0 },
    averias: {},
    guion: [],
    filas: [],
    ...cambios,
  });

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

/** Deja que la mesa siga sola hasta que no quede nada por ocurrir. */
function hastaElFinal(estado: Estado): Estado {
  let actual = estado;
  for (let pasos = 0; pasos < 500; pasos += 1) {
    const accion = motor.siguiente(actual);
    if (accion === null) return actual;
    actual = motor.reducir(actual, accion).estado;
  }
  throw new Error('la mesa no termina');
}

const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

const valor = (estado: Estado, pieza: string): string | undefined => motor.examinar(estado, pieza)?.valor;

const tablaDe = (estado: Estado): readonly string[] =>
  estado.tabla.map(({ fila, salidas }) => `${fila}:${salidas.map(({ bit }) => bit ?? '?').join('')}`);

const NAND = { tablero: BIBLIOTECA.nand.tablero, filas: [1, 2, 3] };

describe('recorrer la tabla', () => {
  it('prueba las cuatro combinaciones de una NAND y las apunta', () => {
    expect(tablaDe(hastaElFinal(con(NAND)))).toEqual(['0:1', '1:1', '2:1', '3:0']);
  });

  it('no apunta una fila mientras algo se mueve', () => {
    const estado = con(NAND);
    expect(estado.quieto).toBe(false);
    expect(hacer(estado, { tipo: 'apunta' })).toBe(estado);
    expect(contar(estado, { tipo: 'apunta' })).toBe(
      'Todavía hay hilos cambiando: la fila se apunta cuando el circuito está quieto.',
    );
  });

  it('no apunta una fila con una entrada a medio camino', () => {
    const estado = hacer(con(NAND), { tipo: 'entrada', entrada: 'a', mv: 1650 }, { tipo: 'asienta' });
    expect(contar(estado, { tipo: 'apunta' })).toBe(
      'La entrada `a` no es ni un 0 ni un 1, y la tabla solo tiene ceros y unos.',
    );
  });

  it('volver a apuntar una fila la corrige sin repetirla', () => {
    const estado = hastaElFinal(con(NAND));
    const rota = hacer(estado, { tipo: 'averia', interruptor: 'p2', averia: 'cerrado' }, { tipo: 'asienta' });
    expect(rota.tabla).toEqual([]);
  });

  it('cambiar el circuito borra la tabla, porque ya es de otro', () => {
    const estado = hastaElFinal(con(NAND));
    expect(hacer(estado, { tipo: 'quita', pieza: 'n1' }).tabla).toEqual([]);
    expect(hacer(estado, { tipo: 'mueve', pieza: 'n1', en: [9, 9] }).tabla).toHaveLength(4);
  });
});

describe('una avería que la tabla no ve', () => {
  const rota = { tablero: BIBLIOTECA.nand.tablero, averias: { p1: 'abierto' } } as const;

  it('en el orden de siempre la tabla sale bien', () => {
    expect(tablaDe(hastaElFinal(con({ ...rota, filas: [1, 2, 3] })))).toEqual(['0:1', '1:1', '2:1', '3:0']);
  });

  it('en otro orden sale mal: la salida se queda al aire y guarda lo de antes', () => {
    const estado = hastaElFinal(con({ ...rota, filas: [2, 3, 1] }));
    expect(tablaDe(estado)).toEqual(['0:1', '1:0', '2:1', '3:0']);
    expect(estado.tabla.find(({ fila }) => fila === 1)?.salidas).toEqual([{ bit: 0, firme: false }]);
    expect(valor(estado, 's')).toBe('0 V, un 0 que nadie sujeta');
  });

  it('si la salida se junta con otro hilo cargado con otra cosa, no se sabe qué queda', () => {
    const estado = hastaElFinal(con({ ...rota, averias: { p2: 'abierto' }, filas: [1, 2] }));
    expect(tablaDe(estado)).toEqual(['0:1', '1:1', '2:?']);
  });
});

describe('construir', () => {
  const nand: readonly Accion[] = [
    { tipo: 'coloca', clase: 'pmos', en: [2, 1] },
    { tipo: 'coloca', clase: 'pmos', en: [4, 1] },
    { tipo: 'coloca', clase: 'nmos', en: [3, 3] },
    { tipo: 'coloca', clase: 'nmos', en: [3, 4] },
    ...BIBLIOTECA.nand.tablero.cables.map(([desde, hasta]): Accion => ({ tipo: 'cablea', desde, hasta })),
  ];

  it('pone nombre a las piezas según se colocan', () => {
    expect(hacer(con({}), ...nand).tablero).toEqual(BIBLIOTECA.nand.tablero);
  });

  it('reutiliza el nombre que ha quedado libre', () => {
    const estado = hacer(
      con({}),
      ...nand.slice(0, 2),
      { tipo: 'quita', pieza: 'p1' },
      { tipo: 'coloca', clase: 'pmos', en: [7, 1] },
    );
    expect(estado.tablero.piezas.map(({ id }) => id)).toEqual(['p2', 'p1']);
  });

  it('un guion se representa solo y luego la mesa prueba lo construido', () => {
    const estado = hastaElFinal(con({ guion: nand, filas: [1, 2, 3] }));
    expect(tablaDe(estado)).toEqual(['0:1', '1:1', '2:1', '3:0']);
    expect(estado.tocado).toBe(false);
  });

  it('si el lector construye otra cosa, el guion se abandona', () => {
    const [primera, segunda] = nand;
    if (primera === undefined || segunda === undefined) throw new Error('el guion está vacío');
    const estado = hacer(con({ guion: nand }), primera);
    expect(estado.guion).toHaveLength(nand.length - 1);
    expect(hacer(estado, { tipo: 'coloca', clase: 'nmos', en: [8, 8] })).toMatchObject({
      guion: [],
      tocado: true,
    });
    expect(hacer(estado, { tipo: 'entrada', entrada: 'a', mv: ALTO }).guion).toHaveLength(nand.length - 1);
  });

  it.each<readonly [string, Accion, string]>([
    [
      'una clase que no existe',
      { tipo: 'coloca', clase: 'raro', en: [1, 1] },
      'En el cajón no hay ninguna pieza que se llame `raro`.',
    ],
    ['fuera del tablero', { tipo: 'coloca', clase: 'nmos', en: [99, 1] }, 'Ahí ya no hay tablero.'],
    ['sobre otra pieza', { tipo: 'coloca', clase: 'nmos', en: [2, 1] }, 'En ese sitio ya está `p1`.'],
    [
      'quitar lo que no está',
      { tipo: 'quita', pieza: 'zeta' },
      'En el tablero no hay ninguna pieza que se llame `zeta`.',
    ],
    ['mover encima de otra', { tipo: 'mueve', pieza: 'n1', en: [2, 1] }, 'En ese sitio ya está `p1`.'],
    [
      'un cable a ninguna parte',
      { tipo: 'cablea', desde: 'a', hasta: 'zeta/a' },
      'Un cable llega a «zeta/a», que no existe.',
    ],
    [
      'un cable a sí mismo',
      { tipo: 'cablea', desde: 'a', hasta: 'a' },
      'Un cable no puede unir `a` consigo.',
    ],
    [
      'un cable que sobra',
      { tipo: 'cablea', desde: 's', hasta: 'n1/arriba' },
      'Un cable más entre `s` y el extremo de arriba de `n1` no cambia nada: ya están unidos.',
    ],
    [
      'un cortocircuito soldado',
      { tipo: 'cablea', desde: 'vdd', hasta: 'gnd' },
      'Los cables unen la alimentación con tierra.',
    ],
    [
      'cortar lo que no está',
      { tipo: 'corta', desde: 'a', hasta: 'b' },
      'No hay ningún cable entre `a` y `b`.',
    ],
    [
      'una entrada que no existe',
      { tipo: 'entrada', entrada: 'z', mv: 0 },
      'Este circuito no tiene ninguna entrada `z`.',
    ],
    ['una tensión imposible', { tipo: 'entrada', entrada: 'a', mv: 5000 }, 'La entrada va de 0 V a 3,3 V.'],
    ['una fila que no existe', { tipo: 'fila', numero: 4 }, 'La tabla no tiene esa fila.'],
    [
      'averiar lo que no está',
      { tipo: 'averia', interruptor: 'zeta', averia: 'abierto' },
      'No hay ningún interruptor que se llame `zeta`.',
    ],
  ])('rechaza %s y dice por qué', (_, accion, motivo) => {
    const estado = con(NAND);
    expect(motor.reducir(estado, accion).estado).toBe(estado);
    expect(contar(estado, accion)).toBe(motivo);
  });

  it('cortar un cable deja el extremo suelto', () => {
    const estado = hacer(
      con(NAND),
      { tipo: 'asienta' },
      { tipo: 'corta', desde: 'p1/mando', hasta: 'a' },
      { tipo: 'asienta' },
    );
    expect(motor.examinar(estado, 'p1/mando')).toMatchObject({ nombre: 'Mando de `p1`, sin unir a nada' });
  });
});

describe('meter el circuito en una caja', () => {
  const cerrar: Accion = { tipo: 'encierra', caja: 'mi-puerta', nombre: 'Mi puerta' };

  it('lo que había en la mesa pasa a ser una sola pieza que hace lo mismo', () => {
    const antes = hastaElFinal(con(NAND));
    const despues = hacer(antes, cerrar);
    expect(despues.tablero.piezas).toEqual([{ id: 'mi-puerta-1', clase: 'mi-puerta', en: [3, 2] }]);
    expect(despues.quieto).toBe(true);
    expect(valor(despues, 's')).toBe(valor(antes, 's'));
    expect(motor.examinar(despues, 'mi-puerta-1')?.partes).toEqual([
      'mi-puerta-1/p1',
      'mi-puerta-1/p2',
      'mi-puerta-1/n1',
      'mi-puerta-1/n2',
      'mi-puerta-1/n1/abajo',
    ]);
    expect(tablaDe(hastaElFinal({ ...despues, porVer: [0, 1, 2, 3] }))).toEqual(['0:1', '1:1', '2:1', '3:0']);
  });

  it('la caja queda en el cajón y se puede volver a colocar', () => {
    const estado = hacer(con(NAND), cerrar, { tipo: 'coloca', clase: 'mi-puerta', en: [8, 2] });
    expect(estado.tablero.piezas.map(({ id }) => id)).toEqual(['mi-puerta-1', 'mi-puerta-2']);
  });

  it('las cajas iguales se distinguen por su número, sin repetir el nombre', () => {
    const estado = hacer(
      con(NAND),
      cerrar,
      { tipo: 'coloca', clase: 'nand', en: [8, 2] },
      { tipo: 'coloca', clase: 'no', en: [8, 4] },
    );
    const nombre = (id: string): string | undefined => motor.examinar(estado, id)?.nombre;
    expect([nombre('mi-puerta-1'), nombre('nand-1'), nombre('no-1')]).toEqual([
      'Mi puerta 1',
      'NAND 1',
      'NO 1',
    ]);
  });

  it('una avería entra en la caja con su transistor', () => {
    const estado = hacer(con({ ...NAND, averias: { p2: 'abierto' } }), cerrar);
    expect(estado.averias).toEqual({ 'mi-puerta-1/p2': 'abierto' });
  });

  it.each<readonly [string, Accion, string]>([
    [
      'un nombre que ya existe',
      { ...cerrar, caja: 'nand' },
      'En el cajón ya hay una pieza que se llama `nand`.',
    ],
    [
      'un nombre que no sirve',
      { ...cerrar, caja: 'Mi Puerta' },
      'El nombre de una caja lleva minúsculas, números y guiones.',
    ],
    ['un rótulo vacío', { ...cerrar, nombre: ' ' }, 'La caja necesita un rótulo.'],
  ])('rechaza %s', (_, accion, motivo) => {
    expect(contar(con(NAND), accion)).toBe(motivo);
  });

  it('no cierra una caja vacía', () => {
    expect(contar(con({}), cerrar)).toBe('Todavía no hay nada que meter en la caja.');
  });
});

describe('el tiempo', () => {
  it('un paso es una puerta, y se cuenta qué cambia', () => {
    const quieto = hacer(con({ tablero: BIBLIOTECA.y.tablero, entradas: { a: 0, b: 1 } }), {
      tipo: 'asienta',
    });
    const tocado = hacer(quieto, { tipo: 'entrada', entrada: 'a', mv: ALTO });
    expect(contar(tocado, { tipo: 'paso' })).toBe('Una puerta después, la salida de `puerta` baja a 0.');
    const uno = hacer(tocado, { tipo: 'paso' });
    expect(contar(uno, { tipo: 'paso' })).toBe('Una puerta después, `s` sube a 1. Ya no cambia nada más.');
  });

  it('si está quieto, otro paso no hace nada', () => {
    const quieto = hacer(con(NAND), { tipo: 'asienta' });
    expect(hacer(quieto, { tipo: 'paso' })).toBe(quieto);
    expect(contar(quieto, { tipo: 'paso' })).toBe(
      'El circuito está quieto: no cambiará nada hasta que cambie una entrada.',
    );
  });

  it('un anillo de tres inversores no se queda quieto nunca', () => {
    const anillo: Tablero = {
      entradas: ['a'],
      salidas: ['s'],
      piezas: [
        { id: 'nand-1', clase: 'nand', en: [1, 1] },
        { id: 'no-1', clase: 'no', en: [3, 1] },
        { id: 'no-2', clase: 'no', en: [5, 1] },
      ],
      cables: [
        ['a', 'nand-1/a'],
        ['nand-1/s', 'no-1/a'],
        ['no-1/s', 'no-2/a'],
        ['no-2/s', 'nand-1/b'],
        ['no-2/s', 's'],
      ],
    };
    const estado = hacer(con({ tablero: anillo, entradas: { a: 0 } }), { tipo: 'asienta' });
    expect(contar(hacer(estado, { tipo: 'entrada', entrada: 'a', mv: ALTO }), { tipo: 'asienta' })).toBe(
      'Después de 64 puertas todavía hay hilos cambiando. Este circuito no se queda quieto.',
    );
  });
});

describe('examinar', () => {
  const quieta = hacer(con({ ...NAND, entradas: { a: 1, b: 1 } }), { tipo: 'asienta' });

  it('un transistor dice si conduce, por qué y qué une', () => {
    expect(motor.examinar(quieta, 'n1')).toMatchObject({
      nombre: 'nMOS n1',
      valor: 'conduce',
      padre: null,
      relaciones: [{ tipo: 'alimenta', hacia: 's' }],
    });
    expect(valor(quieta, 'p1')).toBe('cortado');
  });

  it('un hilo dice qué hay en él y a quién gobierna', () => {
    const a = motor.examinar(quieta, 'a');
    expect(a).toMatchObject({ nombre: 'Entrada a', valor: '3,3 V, un 1' });
    expect(a?.relaciones.map(({ tipo, hacia }) => [tipo, hacia])).toEqual([
      ['controla', 'p1'],
      ['controla', 'n1'],
    ]);
  });

  it('una caja se abre hasta sus transistores, y cada parte sabe dónde está', () => {
    const suma = con({
      tablero: BIBLIOTECA['sumador-completo'].tablero,
      entradas: { a: 1, b: 0, c: 1 },
    });
    expect(motor.examinar(suma, 'm1/nand-3/p1')).toMatchObject({
      padre: 'm1/nand-3',
      nombre: 'pMOS p1 de la NAND 3 de `m1`',
    });
    expect(motor.examinar(suma, 'm1/nand-3')).toMatchObject({ padre: 'm1', nombre: 'NAND 3 de `m1`' });
    expect(motor.examinar(suma, 'm1')?.cifras?.map(({ valor: cuanto }) => cuanto)).toEqual(['16']);
    expect(motor.examinar(suma, 'm1/nand-2/s')).toMatchObject({ padre: 'm1' });
  });

  it('un nivel recortado se distingue de uno entero', () => {
    const alReves = hacer(con({ tablero: BIBLIOTECA['y-al-reves'].tablero, entradas: { a: 1, b: 1 } }), {
      tipo: 'asienta',
    });
    expect(valor(alReves, 's')).toBe('2,6 V, un 1 flojo');
  });

  it('en corto lo dice, y la tensión no', () => {
    const corto = hacer(
      con({ tablero: BIBLIOTECA.no.tablero, entradas: { a: 0 } }),
      { tipo: 'entrada', entrada: 'a', mv: 1650 },
      { tipo: 'asienta' },
    );
    expect(valor(corto, 's')).toBe('en corto');
  });

  it('lo que no existe no se puede examinar', () => {
    for (const id of ['zeta', 'n1/arriba', 'n1/n2', 'tabla/fila-9', ''])
      expect(motor.examinar(quieta, id)).toBeNull();
  });
});

describe('describir', () => {
  it.each<readonly [Accion, string]>([
    [{ tipo: 'entrada', entrada: 'a', mv: ALTO }, 'Pone un 1 en la entrada `a`'],
    [{ tipo: 'entrada', entrada: 'a', mv: 0 }, 'Pone un 0 en la entrada `a`'],
    [{ tipo: 'entrada', entrada: 'a', mv: 1650 }, 'Pone 1,65 V en la entrada `a`'],
    [{ tipo: 'fila', numero: 2 }, 'Prueba con `a` = 1 y `b` = 0'],
    [{ tipo: 'paso' }, 'Deja pasar el tiempo de una puerta'],
    [{ tipo: 'asienta' }, 'Espera a que el circuito se quede quieto'],
    [{ tipo: 'apunta' }, 'Apunta en la tabla lo que ha salido'],
    [{ tipo: 'coloca', clase: 'pmos', en: [1, 1] }, 'Coloca un pMOS'],
    [{ tipo: 'coloca', clase: 'nand', en: [1, 1] }, 'Coloca una caja NAND'],
    [{ tipo: 'quita', pieza: 'n1' }, 'Quita `n1` con sus cables'],
    [{ tipo: 'mueve', pieza: 'n1', en: [1, 1] }, 'Cambia `n1` de sitio'],
    [{ tipo: 'cablea', desde: 'a', hasta: 'b' }, 'Une `a` con `b`'],
    [{ tipo: 'corta', desde: 'a', hasta: 'b' }, 'Corta el cable entre `a` y `b`'],
    [{ tipo: 'encierra', caja: 'mia', nombre: 'Mía' }, 'Mete el circuito en una caja que se llama Mía'],
    [{ tipo: 'averia', interruptor: 'n1', averia: 'abierto' }, 'Avería `n1`: ya no conduce'],
    [{ tipo: 'averia', interruptor: 'n1', averia: 'cerrado' }, 'Avería `n1`: conduce sin parar'],
    [{ tipo: 'averia', interruptor: 'n1', averia: null }, 'Arregla `n1`'],
  ])('%j', (accion, texto) => {
    expect(motor.describir(accion, con(NAND))).toBe(texto);
  });
});
