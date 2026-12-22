import { describe, expect, it } from 'vitest';
import type { Caja } from './geometria.ts';
import { vecinaEn } from './navegacion.ts';

const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x, y, ancho, alto });

describe('la vecina en una dirección', () => {
  const fila = [
    { id: 'a', caja: caja(0, 0, 40, 20) },
    { id: 'b', caja: caja(60, 0, 40, 20) },
    { id: 'c', caja: caja(120, 0, 40, 20) },
  ];

  it('es la más cercana de las que quedan en esa dirección', () => {
    expect(vecinaEn('derecha', fila[0]?.caja ?? caja(0, 0, 0, 0), fila)).toBe('b');
    expect(vecinaEn('izquierda', fila[2]?.caja ?? caja(0, 0, 0, 0), fila)).toBe('b');
  });

  it('no hay vecina más allá del borde', () => {
    expect(vecinaEn('izquierda', fila[0]?.caja ?? caja(0, 0, 0, 0), fila)).toBeNull();
    expect(vecinaEn('arriba', fila[1]?.caja ?? caja(0, 0, 0, 0), fila)).toBeNull();
    expect(vecinaEn('abajo', fila[1]?.caja ?? caja(0, 0, 0, 0), fila)).toBeNull();
  });

  it('prefiere la que está alineada aunque otra esté algo más cerca', () => {
    const desde = caja(0, 0, 40, 20);
    const candidatas = [
      { id: 'lejos-alineada', caja: caja(100, 0, 40, 20) },
      { id: 'cerca-desplazada', caja: caja(60, 80, 40, 20) },
    ];
    expect(vecinaEn('derecha', desde, candidatas)).toBe('lejos-alineada');
  });

  it('en diagonal elige la menos desviada', () => {
    const desde = caja(0, 0, 40, 40);
    const candidatas = [
      { id: 'muy-abajo', caja: caja(100, 200, 40, 40) },
      { id: 'poco-abajo', caja: caja(100, 60, 40, 40) },
    ];
    expect(vecinaEn('derecha', desde, candidatas)).toBe('poco-abajo');
  });

  it('baja por columnas en una rejilla', () => {
    const rejilla = [0, 1].flatMap((fila) =>
      [0, 1, 2].map((columna) => ({ id: `${fila}${columna}`, caja: caja(columna * 50, fila * 30, 40, 20) })),
    );
    expect(vecinaEn('abajo', caja(50, 0, 40, 20), rejilla)).toBe('11');
    expect(vecinaEn('arriba', caja(100, 30, 40, 20), rejilla)).toBe('02');
  });

  it('no salta a una caja que contiene a la de partida ni a una que está dentro de ella', () => {
    const desde = caja(50, 50, 40, 40);
    const candidatas = [
      { id: 'contenedora', caja: caja(0, 0, 300, 300) },
      { id: 'de-dentro', caja: caja(60, 60, 10, 10) },
      { id: 'hermana', caja: caja(150, 50, 40, 40) },
    ];
    expect(vecinaEn('derecha', desde, candidatas)).toBe('hermana');
    expect(vecinaEn('izquierda', desde, candidatas)).toBeNull();
  });

  it('ante un empate exacto gana la que va antes en la lista', () => {
    const desde = caja(0, 40, 40, 20);
    const candidatas = [
      { id: 'arriba', caja: caja(100, 10, 40, 20) },
      { id: 'abajo', caja: caja(100, 70, 40, 20) },
    ];
    expect(vecinaEn('derecha', desde, candidatas)).toBe('arriba');
    expect(vecinaEn('derecha', desde, [...candidatas].reverse())).toBe('abajo');
  });

  it('una caja que se solapa a medias con la de partida cuenta si su centro queda más allá', () => {
    const desde = caja(0, 0, 40, 20);
    expect(vecinaEn('derecha', desde, [{ id: 'montada', caja: caja(30, 0, 40, 20) }])).toBe('montada');
    expect(vecinaEn('izquierda', desde, [{ id: 'montada', caja: caja(30, 0, 40, 20) }])).toBeNull();
  });
});
