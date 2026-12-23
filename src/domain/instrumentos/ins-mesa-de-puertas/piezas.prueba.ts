import { describe, expect, it } from 'vitest';
import { BIBLIOTECA, enCascada } from '#dominio/circuitos/biblioteca.ts';
import { TENSIONES } from '#dominio/circuitos/conduccion.ts';
import type { Tablero } from '#dominio/circuitos/red.ts';
import { examinar } from './piezas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const mesa = (tablero: Tablero, cambios: Partial<Configuracion> = {}): Estado =>
  motor.iniciar({ tablero, cajas: [], entradas: {}, averias: {}, guion: [], filas: [], ...cambios });

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const quieta = (tablero: Tablero, cambios: Partial<Configuracion> = {}): Estado =>
  hacer(mesa(tablero, cambios), { tipo: 'asienta' });

const { nand, nor, no } = BIBLIOTECA;
const explicacion = (estado: Estado, id: string): string | undefined => examinar(estado, id)?.explicacion;
const uniones = (estado: Estado, id: string): readonly (readonly [string, string])[] =>
  (examinar(estado, id)?.relaciones ?? []).map((relacion) => [relacion.hacia, relacion.explicacion]);

describe('lo que dice un hilo', () => {
  const conUnos = quieta(nand.tablero, { entradas: { a: 1, b: 1 } });

  it.each([
    ['vdd', 'Alimentación', /De aquí salen todos los unos/u],
    ['gnd', 'Tierra', /Aquí acaban todos los ceros/u],
    ['a', 'Entrada a', /lo decide quien usa el circuito/u],
    ['s', 'Salida s', /^Un camino de interruptores que conducen lo une con tierra\.$/u],
    ['n1/abajo', 'Hilo entre `n1` y `n2`', /lo une con tierra/u],
  ])('«%s» se llama %s y cuenta de dónde sale su tensión', (id, nombre, texto) => {
    expect(examinar(conUnos, id)?.nombre).toBe(nombre);
    expect(explicacion(conUnos, id)).toMatch(texto);
  });

  it('si está arriba, el camino lo une con la alimentación', () => {
    const conUnCero = quieta(nand.tablero, { entradas: { a: 0, b: 1 } });
    expect(explicacion(conUnCero, 's')).toBe(
      'Un camino de interruptores que conducen lo une con la alimentación.',
    );
  });

  it('si un transistor le ha recortado la tensión, lo dice', () => {
    const recortado = quieta(BIBLIOTECA['y-al-reves'].tablero, { entradas: { a: 1, b: 1 } });
    expect(explicacion(recortado, 's')).toBe(
      'Se lee como un 1, pero algún transistor del camino le ha quitado parte de la tensión.',
    );
  });

  it('en la zona prohibida avisa de que no sirve para guardar un bit', () => {
    const aMedias = hacer(
      mesa(BIBLIOTECA['y-al-reves'].tablero, { entradas: { a: 1, b: 1 } }),
      { tipo: 'entrada', entrada: 'a', mv: TENSIONES.vdd - TENSIONES.umbral },
      { tipo: 'asienta' },
    );
    expect(aMedias.lecturas['s']?.mv).toBe(1900);
    expect(explicacion(aMedias, 's')).toBe(
      'Entre 1,3 V y 2 V la puerta siguiente puede leer un 0 o un 1. No sirve para guardar un bit.',
    );
  });

  it('en corto cuenta que pasa corriente sin parar', () => {
    const corto = hacer(
      mesa(no.tablero, { entradas: { a: 0 } }),
      { tipo: 'entrada', entrada: 'a', mv: 1650 },
      { tipo: 'asienta' },
    );
    expect(explicacion(corto, 's')).toMatch(/^Llegan a la vez la alimentación y tierra/u);
  });

  it('si los transistores conducen a medias y no lo mueven, lo cuenta', () => {
    const tercera = quieta(BIBLIOTECA['y-al-reves'].tablero, { entradas: { a: 1, b: 1 } });
    const sinFuerza = hacer(
      { ...tercera, lecturas: { ...tercera.lecturas, s: { mv: 1500, estado: 'alimentado' } } },
      { tipo: 'entrada', entrada: 'a', mv: 1900 },
      { tipo: 'asienta' },
    );
    expect(sinFuerza.lecturas['s']).toEqual({ mv: 1500, estado: 'al-aire' });
    expect(explicacion(sinFuerza, 's')).toMatch(/^Los transistores que llegan hasta aquí conducen a medias/u);
  });

  it('al aire distingue si guarda una carga o si puede valer cualquier cosa', () => {
    const rota = { averias: { p1: 'abierto' } } as const;
    const recienEncendida = quieta(nand.tablero, { ...rota, entradas: { a: 0, b: 1 } });
    expect(explicacion(recienEncendida, 's')).toMatch(/así que puede valer cualquier cosa\.$/u);

    const conCarga = hacer(
      quieta(nand.tablero, { ...rota, entradas: { a: 1, b: 0 } }),
      { tipo: 'fila', numero: 1 },
      { tipo: 'asienta' },
    );
    expect(explicacion(conCarga, 's')).toMatch(/Conserva la carga que le quedó/u);
  });

  it('mientras no ha llegado nada, dice que todavía no se sabe', () => {
    const alEncender = hacer(mesa(BIBLIOTECA.semisumador.tablero, { entradas: { a: 0, b: 0 } }), {
      tipo: 'paso',
    });
    expect(explicacion(alEncender, 's')).toBe('Depende de algo que todavía no se sabe cuánto vale.');
  });
});

describe('lo que dice un interruptor', () => {
  it('averiado cuenta la avería y no cuándo conduciría', () => {
    const cerrado = quieta(nand.tablero, { averias: { n1: 'cerrado' }, entradas: { a: 0, b: 0 } });
    expect(examinar(cerrado, 'n1')).toMatchObject({
      valor: 'averiado: conduce sin parar',
      explicacion: 'Está roto y conduce, haya lo que haya en su mando.',
    });
  });

  it('señala hacia dónde deja pasar, desde el lado de la pila', () => {
    const conUnos = quieta(nand.tablero, { entradas: { a: 1, b: 1 } });
    expect(uniones(conUnos, 'n2')).toEqual([['n1/abajo', 'Mientras conduce, lo une con tierra.']]);
    expect(uniones(conUnos, 'n1')).toEqual([
      ['s', 'Mientras conduce, lo une con el hilo entre `n1` y `n2`.'],
    ]);
    expect(uniones(conUnos, 'p1')).toEqual([]);

    const conCeros = quieta(nor.tablero, { entradas: { a: 0, b: 0 } });
    expect(uniones(conCeros, 'p1')).toEqual([['p1/abajo', 'Mientras conduce, lo une con la alimentación.']]);
    expect(uniones(conCeros, 'p2')).toEqual([
      ['s', 'Mientras conduce, lo une con el hilo entre `p1` y `p2`.'],
    ]);
  });

  it('del revés, un nMOS baja lo que le llega de la alimentación y un pMOS lo que le llega de tierra', () => {
    const alReves = BIBLIOTECA['y-al-reves'].tablero;
    expect(uniones(quieta(alReves, { entradas: { a: 1, b: 1 } }), 'n1')).toEqual([
      [expect.any(String), 'Mientras conduce, lo une con la alimentación.'],
    ]);
    expect(uniones(quieta(alReves, { entradas: { a: 0, b: 0 } }), 'p1')).toEqual([
      ['s', 'Mientras conduce, lo une con tierra.'],
    ]);
  });
});

describe('lo que dice una resistencia', () => {
  const { tablero } = BIBLIOTECA['no-con-resistencia'];
  const [{ id }] = [tablero.piezas.find(({ clase }) => clase === 'resistencia') ?? { id: '' }];

  it.each([
    [1, 'pasa corriente'],
    [0, 'no pasa corriente'],
  ] as const)('con la entrada a %i, %s', (a, valor) => {
    expect(examinar(quieta(tablero, { entradas: { a } }), id)?.valor).toBe(valor);
  });

  it('antes de saber qué hay en sus extremos no dice que pase nada', () => {
    expect(examinar(mesa(tablero, { entradas: { a: 1 } }), id)?.valor).toBe('no pasa corriente');
  });
});

describe('lo que dice una caja', () => {
  const suma = quieta(BIBLIOTECA['sumador-completo'].tablero, { entradas: { a: 1, b: 0, c: 1 } });

  it('por fuera enseña lo que entra y lo que sale', () => {
    expect(examinar(suma, 'm1')).toMatchObject({
      valor: '1 0 → 1 1',
      explicacion: 'Una caja con 16 transistores dentro. Por fuera solo se ven sus entradas y sus salidas.',
      cifras: [{ nombre: 'Transistores', valor: '16' }],
    });
    expect(examinar(suma, 'junta')).toMatchObject({
      valor: '1 0 → 1',
      explicacion: 'Una caja con 4 transistores dentro. Por fuera solo se ven sus entradas y su salida.',
    });
  });

  it('señala los hilos que gobierna, uno por salida', () => {
    expect(uniones(suma, 'm1').map(([hacia]) => hacia)).toEqual(['m1/s', 'm1/sin-acarreo']);
    expect(uniones(suma, 'junta').map(([hacia]) => hacia)).toEqual(['acarreo']);
  });

  it('hasta cuatro entradas van separadas, y con más se leen como un número', () => {
    const iguales = quieta(BIBLIOTECA['iguales-4'].tablero, {
      entradas: { a0: 1, a1: 0, a2: 1, a3: 0, b0: 0, b1: 0, b2: 1, b3: 0 },
    });
    expect(examinar(iguales, 'final')?.valor).toBe('1 0 0 0 → 0');

    const alu = quieta(BIBLIOTECA['alu-1'].tablero, { entradas: { a: 1, b: 1, c: 0, op0: 0, op1: 0 } });
    expect(examinar(alu, 'elige')?.valor).toBe('001100 → 0');
  });
});

describe('lo que dice la tabla', () => {
  it('cabe con cuatro entradas y no se hace con nueve', () => {
    const cuatro = mesa(BIBLIOTECA['cero-4'].tablero, { entradas: { a0: 0, a1: 0, a2: 0, a3: 0 } });
    expect(examinar(cuatro, 'tabla')?.valor).toBe('0 de 16 filas');
    expect(motor.piezas(cuatro)).toContain('tabla');

    const nueve = mesa(enCascada(4));
    expect(examinar(nueve, 'tabla')).toBeNull();
    expect(examinar(nueve, 'tabla/fila-0')).toBeNull();
    expect(motor.piezas(nueve)).not.toContain('tabla');
  });

  it('una fila probada dice lo que salió, y una que no, que falta', () => {
    const una = hacer(quieta(nand.tablero, { entradas: { a: 0, b: 0 } }), { tipo: 'apunta' });
    expect(examinar(una, 'tabla/fila-0')).toMatchObject({
      padre: 'tabla',
      nombre: 'Fila 0',
      valor: 's = 1',
      explicacion: 'Lo que sale con `a` = 0 y `b` = 0.',
    });
    expect(examinar(una, 'tabla/fila-3')?.valor).toBe('sin probar');
    expect(examinar(una, 'tabla/fila-4')).toBeNull();
    expect(examinar(una, 'tabla/fila-x')).toBeNull();
  });

  it('avisa cuando lo apuntado era la carga de la fila anterior', () => {
    const rota = hacer(
      quieta(nand.tablero, { averias: { p1: 'abierto' }, entradas: { a: 0, b: 0 } }),
      { tipo: 'fila', numero: 1 },
      { tipo: 'asienta' },
      { tipo: 'apunta' },
    );
    expect(explicacion(rota, 'tabla/fila-1')).toMatch(/Nadie sujetaba la salida/u);
  });
});
