import { describe, expect, it } from 'vitest';
import { repartirRotulos } from './alrededor.ts';
import type { NombreAlrededor, PorRotular } from './alrededor.ts';
import type { Caja } from './geometria.ts';

const DIBUJO: Caja = { x: 100, y: 0, ancho: 200, alto: 100 };
const MEDIDAS = { canal: 20, aire: 4, entreLineas: 3 };
const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x, y, ancho, alto });
const pieza = (id: string, suya: Caja, extra: Partial<PorRotular> = {}): PorRotular => ({
  id,
  caja: suya,
  alto: 10,
  ...extra,
});
const repartir = (...piezas: readonly PorRotular[]): readonly NombreAlrededor[] =>
  repartirRotulos(piezas, DIBUJO, MEDIDAS);
const lados = (nombres: readonly NombreAlrededor[]): Readonly<Record<string, string>> =>
  Object.fromEntries(nombres.map(({ id, lado }) => [id, lado]));
const alturas = (nombres: readonly NombreAlrededor[]): readonly number[] =>
  nombres.map(({ linea: [, , { y }] }) => y);

describe('un nombre', () => {
  it('sale por el lado más cercano, a la altura de su pieza', () => {
    expect(repartir(pieza('a', caja(120, 40, 30, 20)))).toEqual([
      {
        id: 'a',
        lado: 'izquierda',
        linea: [
          { x: 120, y: 50 },
          { x: 100, y: 50 },
          { x: 80, y: 50 },
        ],
      },
    ]);
    expect(repartir(pieza('a', caja(240, 40, 30, 20)))).toEqual([
      {
        id: 'a',
        lado: 'derecha',
        linea: [
          { x: 270, y: 50 },
          { x: 300, y: 50 },
          { x: 320, y: 50 },
        ],
      },
    ]);
  });

  it('llega al ancla si el dibujante da una', () => {
    const [nombre] = repartir(pieza('a', caja(120, 40, 30, 20), { ancla: { x: 131, y: 44 } }));
    expect(nombre?.linea[0]).toEqual({ x: 131, y: 44 });
    expect(nombre?.linea[1]).toEqual({ x: 100, y: 44 });
  });

  it('no se sale por arriba ni por abajo aunque su pieza esté en el borde', () => {
    expect(alturas(repartir(pieza('a', caja(100, 0, 20, 4))))).toEqual([5]);
    expect(alturas(repartir(pieza('a', caja(100, 96, 20, 4))))).toEqual([95]);
  });

  it('si la pieza sobresale del dibujo, la línea sale de la parte que se ve', () => {
    const [nombre] = repartir(pieza('a', caja(60, -80, 400, 120)));
    expect(nombre?.linea[0]).toEqual({ x: 100, y: 18.5 });
  });

  it('una pieza que no se ve se queda sin nombre', () => {
    expect(repartir(pieza('a', caja(120, 140, 30, 20)))).toEqual([]);
    expect(repartir(pieza('a', caja(120, -40, 30, 20)))).toEqual([]);
  });

  it('más alto que el dibujo, no se escribe', () => {
    expect(repartir(pieza('a', DIBUJO, { alto: 100 }))).toHaveLength(1);
    expect(repartir(pieza('a', DIBUJO, { alto: 101 }))).toEqual([]);
  });
});

describe('de qué lado sale cada uno', () => {
  it('por donde no pasa por encima de otra pieza, aunque esté más lejos', () => {
    const tapada = pieza('tapada', caja(140, 40, 20, 20));
    expect(lados(repartir(tapada, pieza('delante', caja(104, 30, 30, 40))))).toEqual({
      tapada: 'derecha',
      delante: 'izquierda',
    });
    // La que está encima o debajo de su línea no estorba.
    expect(lados(repartir(tapada, pieza('encima', caja(104, 0, 30, 50))))['tapada']).toBe('izquierda');
    expect(lados(repartir(tapada, pieza('debajo', caja(104, 50, 30, 50))))['tapada']).toBe('izquierda');
  });

  it('la pieza que la contiene y las que lleva dentro no estorban', () => {
    const nombres = repartir(
      pieza('madre', caja(110, 10, 150, 80)),
      pieza('hija', caja(130, 20, 40, 60)),
      pieza('nieta', caja(140, 45, 10, 10)),
    );
    expect(lados(nombres)).toEqual({ madre: 'izquierda', hija: 'izquierda', nieta: 'izquierda' });
  });

  it('si da igual, se reparten entre los dos lados', () => {
    const filas = ['a', 'b', 'c', 'd'].map((id, i) => pieza(id, caja(110, i * 25, 180, 20)));
    expect(lados(repartir(...filas))).toEqual({
      a: 'izquierda',
      b: 'derecha',
      c: 'izquierda',
      d: 'derecha',
    });
  });

  it('se queda donde estaba, y solo cambia si ya no cabe', () => {
    const a = pieza('a', caja(120, 40, 30, 20));
    const previo = repartir(pieza('a', caja(240, 40, 30, 20)));
    expect(lados(previo)).toEqual({ a: 'derecha' });
    expect(lados(repartirRotulos([a], DIBUJO, MEDIDAS, { previos: previo }))).toEqual({ a: 'derecha' });
    const grande = pieza('grande', caja(280, 0, 10, 100), { alto: 95 });
    expect(lados(repartirRotulos([grande, a], DIBUJO, MEDIDAS, { previos: previo }))).toEqual({
      grande: 'derecha',
      a: 'izquierda',
    });
  });
});

describe('varios del mismo lado', () => {
  it('los que se estorban se apartan lo mismo, con su aire', () => {
    const nombres = repartir(pieza('b', caja(102, 48, 10, 10)), pieza('a', caja(102, 42, 10, 10)));
    expect(nombres.map(({ id }) => id)).toEqual(['a', 'b']);
    expect(nombres.map(({ linea: [{ y }] }) => y)).toEqual([47, 53]);
    expect(alturas(nombres)).toEqual([43, 57]);
  });

  it('una pieza grande cede su altura a la pequeña que lleva dentro', () => {
    const nombres = repartir(pieza('grande', caja(110, 10, 100, 80)), pieza('chica', caja(120, 46, 10, 8)));
    expect(nombres.map(({ id, linea: [{ y }] }) => [id, y])).toEqual([
      ['grande', 48],
      ['chica', 51],
    ]);
  });

  it('el que no tiene a nadie cerca no se mueve por los demás', () => {
    const nombres = repartir(
      pieza('a', caja(102, 10, 10, 10)),
      pieza('b', caja(102, 14, 10, 10)),
      pieza('c', caja(102, 75, 10, 10)),
    );
    expect(alturas(nombres)).toEqual([10, 24, 80]);
  });

  it('los que no caben en un lado van al otro, y los que no caben en ninguno se quedan sin escribir', () => {
    const muchos = Array.from({ length: 20 }, (_, i) => pieza(`p${i}`, caja(102, i * 5, 10, 5)));
    const nombres = repartirRotulos(muchos, DIBUJO, { ...MEDIDAS, entreLineas: 1 });
    // En 100 caben siete de 10 con 4 entre cada dos.
    expect(nombres.filter(({ lado }) => lado === 'izquierda')).toHaveLength(7);
    expect(nombres.filter(({ lado }) => lado === 'derecha')).toHaveLength(7);
    expect(nombres.map(({ id }) => id)).toContain('p0');
    expect(nombres.map(({ id }) => id)).not.toContain('p19');
  });

  it('dos piezas en la misma línea no comparten hilo', () => {
    const fila = [0, 1, 2].map((i) => pieza(`p${i}`, caja(110 + i * 20, 40, 15, 2)));
    // Solo cabe una línea por lado en dos píxeles. Se escriben las dos primeras, que son las que más importan.
    expect(lados(repartir(...fila))).toEqual({ p0: 'izquierda', p1: 'derecha' });
  });

  it('dos líneas de lados distintos no van una encima de otra', () => {
    const ancla = (x: number) => ({ ancla: { x, y: 50 } });
    const previo = [
      ...repartir(pieza('b', caja(110, 45, 10, 10))),
      ...repartir(pieza('a', caja(280, 45, 10, 10))),
    ];
    const cruzados = [
      pieza('a', caja(110, 45, 10, 10), ancla(115)),
      pieza('b', caja(280, 45, 10, 10), ancla(285)),
    ];
    expect(lados(repartirRotulos(cruzados, DIBUJO, MEDIDAS, { previos: previo }))).toEqual({ a: 'derecha' });
  });
});

describe('con nombres puestos a mano dentro del dibujo', () => {
  const alLado = (fijo: Caja, ...piezas: readonly PorRotular[]) =>
    repartirRotulos(piezas, DIBUJO, MEDIDAS, { fijos: [fijo] });
  const sale = (nombres: readonly NombreAlrededor[]): readonly number[] =>
    nombres.map(({ linea: [{ y }] }) => y);

  it('la línea sale de su pieza por encima o por debajo del que le estorba, lo que esté más cerca', () => {
    const alta = pieza('a', caja(140, 20, 30, 60));
    expect(sale(repartir(alta))).toEqual([50]);
    expect(sale(alLado(caja(104, 42, 20, 10), alta))).toEqual([55]);
    expect(sale(alLado(caja(104, 48, 20, 10), alta))).toEqual([45]);
  });

  it('si la tapa entera, sale por el otro lado', () => {
    const baja = pieza('a', caja(140, 40, 30, 10));
    expect(lados(alLado(caja(104, 30, 20, 30), baja))).toEqual({ a: 'derecha' });
  });

  it('si la tapa por los dos lados, se queda sin nombre', () => {
    const baja = pieza('a', caja(140, 40, 30, 10));
    const muros = { fijos: [caja(104, 30, 20, 30), caja(200, 30, 20, 30)] };
    expect(repartirRotulos([baja], DIBUJO, MEDIDAS, muros)).toEqual([]);
  });

  it('el que no está entre la pieza y el borde no estorba', () => {
    const baja = pieza('a', caja(120, 40, 30, 20));
    expect(sale(alLado(caja(150, 40, 40, 20), baja))).toEqual([50]);
    expect(sale(alLado(caja(80, 40, 20, 20), baja))).toEqual([50]);
  });

  it('una línea que va justo por el borde de su aire vale', () => {
    const conAncla = (y: number) => pieza('a', caja(120, 40, 30, 20), { ancla: { x: 125, y } });
    expect(lados(alLado(caja(104, 53, 10, 10), conAncla(50)))).toEqual({ a: 'izquierda' });
    expect(lados(alLado(caja(104, 52, 10, 10), conAncla(50)))).toEqual({ a: 'derecha' });
    expect(lados(alLado(caja(104, 37, 10, 10), conAncla(50)))).toEqual({ a: 'izquierda' });
    expect(lados(alLado(caja(104, 38, 10, 10), conAncla(50)))).toEqual({ a: 'derecha' });
  });
});
