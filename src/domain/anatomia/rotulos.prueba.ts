import { describe, expect, it } from 'vitest';
import { segmentoCruzaCaja, seSolapan } from './geometria.ts';
import type { Caja } from './geometria.ts';
import { colocarLlamada, problemasDeRotulos } from './rotulos.ts';

const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x, y, ancho, alto });
const lienzo = caja(0, 0, 300, 200);

describe('problemas de los rótulos de un dibujo', () => {
  it('ninguno si no se tocan y están dentro', () => {
    expect(
      problemasDeRotulos(
        [
          { id: 'a', caja: caja(10, 10, 50, 12) },
          { id: 'b', caja: caja(10, 22, 50, 12) },
        ],
        lienzo,
      ),
    ).toEqual([]);
  });

  it('dos que se pisan, y cuál pisa a cuál', () => {
    expect(
      problemasDeRotulos(
        [
          { id: 'a', caja: caja(10, 10, 50, 12) },
          { id: 'b', caja: caja(40, 15, 50, 12) },
          { id: 'c', caja: caja(200, 100, 20, 10) },
        ],
        lienzo,
      ),
    ).toEqual([{ tipo: 'se-pisan', a: 'a', b: 'b' }]);
  });

  it('uno que se sale del lienzo, aunque sea por medio punto', () => {
    expect(problemasDeRotulos([{ id: 'a', caja: caja(260, 190, 40.5, 10) }], lienzo)).toEqual([
      { tipo: 'se-sale', id: 'a' },
    ]);
  });

  it('respeta un aire mínimo entre rótulos si se pide', () => {
    const juntos = [
      { id: 'a', caja: caja(10, 10, 50, 12) },
      { id: 'b', caja: caja(62, 10, 50, 12) },
    ];
    expect(problemasDeRotulos(juntos, lienzo)).toEqual([]);
    expect(problemasDeRotulos(juntos, lienzo, 3)).toEqual([{ tipo: 'se-pisan', a: 'a', b: 'b' }]);
  });

  it('el aire es la distancia mínima entre dos rótulos, no la que deja cada uno', () => {
    const separados = (hueco: number) => [
      { id: 'a', caja: caja(10, 10, 50, 12) },
      { id: 'b', caja: caja(60 + hueco, 10, 50, 12) },
    ];
    expect(problemasDeRotulos(separados(5), lienzo, 4)).toEqual([]);
    expect(problemasDeRotulos(separados(4), lienzo, 4)).toEqual([]);
    expect(problemasDeRotulos(separados(3), lienzo, 4)).toEqual([{ tipo: 'se-pisan', a: 'a', b: 'b' }]);
  });
});

describe('colocar una llamada fuera de su pieza', () => {
  const medida = { ancho: 40, alto: 10 };

  it('a la derecha si hay sitio, a la distancia pedida, centrada en altura', () => {
    expect(
      colocarLlamada({ ancla: caja(100, 100, 20, 20), medida, ocupado: [], lienzo, distancia: 8 }),
    ).toEqual({
      caja: caja(128, 105, 40, 10),
      desde: { x: 120, y: 110 },
      hasta: { x: 128, y: 110 },
    });
  });

  it('prueba otro lado si el primero está ocupado', () => {
    const colocada = colocarLlamada({
      ancla: caja(100, 100, 20, 20),
      medida,
      ocupado: [caja(121, 90, 100, 40)],
      lienzo,
      distancia: 8,
    });
    expect(colocada?.caja).toEqual(caja(52, 105, 40, 10));
  });

  it('si los cuatro lados están ocupados prueba las esquinas, sin pisar nada ni cruzar nada con la línea', () => {
    const ocupado = [
      caja(150, 104, 18, 12),
      caja(52, 104, 18, 12),
      caja(100, 82, 20, 4),
      caja(100, 134, 20, 4),
    ];
    const colocada = colocarLlamada({ ancla: caja(100, 100, 20, 20), medida, ocupado, lienzo, distancia: 8 });
    expect(colocada).toEqual({
      caja: caja(128, 82, 40, 10),
      desde: { x: 120, y: 100 },
      hasta: { x: 128, y: 92 },
    });
    for (const otra of ocupado) {
      expect(seSolapan(colocada?.caja ?? caja(0, 0, 0, 0), otra)).toBe(false);
      expect(segmentoCruzaCaja({ x: 120, y: 100 }, { x: 128, y: 92 }, otra)).toBe(false);
    }
  });

  it('si la pieza está rodeada por todas partes no inventa un sitio', () => {
    const ocupado = [
      caja(128, 100, 40, 20),
      caja(52, 100, 40, 20),
      caja(90, 72, 40, 20),
      caja(90, 128, 40, 20),
    ];
    expect(
      colocarLlamada({ ancla: caja(100, 100, 20, 20), medida, ocupado, lienzo, distancia: 8 }),
    ).toBeNull();
  });

  it('la línea de la llamada no cruza otro rótulo', () => {
    const colocada = colocarLlamada({
      ancla: caja(100, 100, 20, 20),
      medida,
      ocupado: [caja(122, 95, 4, 30)],
      lienzo,
      distancia: 8,
    });
    expect(colocada?.caja.x).not.toBe(128);
  });

  it('nunca se sale del lienzo; si no cabe en ningún sitio, no se coloca', () => {
    expect(
      colocarLlamada({ ancla: caja(0, 0, 300, 200), medida, ocupado: [], lienzo, distancia: 8 }),
    ).toBeNull();
    const pegada = colocarLlamada({ ancla: caja(270, 0, 30, 20), medida, ocupado: [], lienzo, distancia: 8 });
    expect(pegada?.caja).toEqual(caja(222, 5, 40, 10));
  });
});
