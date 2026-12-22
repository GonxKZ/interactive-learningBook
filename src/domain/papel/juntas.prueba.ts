import { describe, expect, it } from 'vitest';
import { filosDe, solapar, sombreadoDe } from './juntas.ts';
import type { Franja, Plano } from './pasar.ts';

const PAGINA = { ancho: 100, alto: 200 } as const;
const PLANA = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const franja = (recorte: readonly Plano[], mas: Partial<Franja> = {}): Franja => ({
  recorte,
  matriz: PLANA,
  luz: [0, 0],
  degradado: { grados: 90, de: 0, a: 1 },
  cara: 'anverso',
  ...mas,
});

/** Una tira de arriba abajo entre dos rectas verticales. */
const tira = (de: number, a: number): readonly Plano[] => [
  [de, 0],
  [a, 0],
  [a, 1],
  [de, 1],
];

describe('los filos de una franja', () => {
  it('son los lados que no están en el borde de la página', () => {
    expect(filosDe(tira(0.2, 0.4))).toEqual({
      lomo: [
        [0.2, 1],
        [0.2, 0],
      ],
      fuera: [
        [0.4, 0],
        [0.4, 1],
      ],
    });
    expect(Object.keys(filosDe(tira(0, 0.4)))).toEqual(['fuera']);
    expect(Object.keys(filosDe(tira(0.4, 1)))).toEqual(['lomo']);
    expect(filosDe(tira(0, 1))).toEqual({});
  });
});

it('un filo muy inclinado sigue siendo el de fuera aunque su mitad caiga cerca del lomo', () => {
  const inclinada: readonly Plano[] = [
    [0.2, 0],
    [0.3, 0],
    [1, 0.6],
    [1, 1],
    [0.9, 1],
  ];
  expect(filosDe(inclinada)).toEqual({
    lomo: [
      [0.9, 1],
      [0.2, 0],
    ],
    fuera: [
      [0.3, 0],
      [1, 0.6],
    ],
  });
});

describe('el solape', () => {
  const equis = (recorte: readonly Plano[]): readonly number[] => recorte.map(([x]) => x);

  it('mete píxel y medio debajo de la siguiente', () => {
    const nuevo = solapar(franja(tira(0.2, 0.4)), franja(tira(0.4, 0.6)), PAGINA);
    expect(nuevo.map(([x]) => Number(x.toFixed(9)))).toEqual([0.2, 0.415, 0.415, 0.2]);
  });

  it('estira más la que está de lado, para que en pantalla siga siendo píxel y medio, con un tope', () => {
    const deLado = [0.25, ...PLANA.slice(1)];
    const deCanto = [0, ...PLANA.slice(1)];
    expect(
      equis(solapar(franja(tira(0.2, 0.4), { matriz: deLado }), franja(tira(0.4, 0.6)), PAGINA))[1],
    ).toBeCloseTo(0.46, 9);
    expect(
      equis(solapar(franja(tira(0.2, 0.4), { matriz: deCanto }), franja(tira(0.4, 0.6)), PAGINA))[1],
    ).toBeCloseTo(0.64, 9);
  });

  it('si el filo sale por el canto de la página, resbala por él', () => {
    const recorte: readonly Plano[] = [
      [0, 0],
      [0.5, 0],
      [1, 0.5],
      [1, 1],
      [0, 1],
    ];
    const nuevo = solapar(franja(recorte), franja(tira(0.5, 1)), PAGINA);
    expect(nuevo[1]).toEqual([0.515, 0]);
    expect(nuevo[2]?.[0]).toBe(1);
    expect(nuevo[2]?.[1]).toBeCloseTo(0.485, 9);
  });

  it('en el perfil de la hoja, y en la última, no asoma nada', () => {
    const recorte = tira(0.2, 0.4);
    expect(solapar(franja(recorte), franja(tira(0.4, 1), { cara: 'reverso' }), PAGINA)).toBe(recorte);
    expect(solapar(franja(recorte), undefined, PAGINA)).toBe(recorte);
  });
});

describe('la luz de una franja', () => {
  it('donde la hoja está plana es la misma en todas partes', () => {
    expect(sombreadoDe(franja(tira(0, 0.4), { luz: [0.1, 0.3] }), PAGINA)).toEqual({
      clase: 'igual',
      luz: 0.3,
    });
    expect(sombreadoDe(franja(tira(0.4, 1), { luz: [0.3, 0.1] }), PAGINA)).toEqual({
      clase: 'igual',
      luz: 0.3,
    });
    expect(sombreadoDe(franja(tira(0.2, 0.4), { luz: [0.3, 0.3] }), PAGINA)).toEqual({
      clase: 'igual',
      luz: 0.3,
    });
  });

  it('entre dos rectas paralelas va derecha', () => {
    expect(sombreadoDe(franja(tira(0.2, 0.4), { luz: [0, 1] }), PAGINA)).toEqual({ clase: 'recto' });
  });

  it('en un cono gira alrededor del vértice, en el sentido del reloj', () => {
    // Dos rectas que salen de (0, 400): una pasa por (20, 200) y otra por (40, 200).
    const abajo: readonly Plano[] = [
      [0.4, 0],
      [0.8, 0],
      [0.4, 1],
      [0.2, 1],
    ];
    const cono = sombreadoDe(franja(abajo, { luz: [0.1, 0.9] }), PAGINA);
    if (cono.clase !== 'conico') throw new Error(cono.clase);
    expect(cono.centro[0]).toBeCloseTo(0, 9);
    expect(cono.centro[1]).toBeCloseTo(400, 9);
    expect(cono.desde).toBeCloseTo((Math.atan(20 / 200) * 180) / Math.PI, 6);
    expect(cono.desde + cono.abre).toBeCloseTo((Math.atan(40 / 200) * 180) / Math.PI, 6);
    expect(cono.luz).toEqual([0.1, 0.9]);

    // Con el vértice arriba, el reloj empieza por el filo de fuera.
    const arriba = abajo.map(([x, y]): Plano => [x, 1 - y]);
    const otro = sombreadoDe(franja(arriba, { luz: [0.1, 0.9] }), PAGINA);
    if (otro.clase !== 'conico') throw new Error(otro.clase);
    expect(otro.centro[1]).toBeCloseTo(-200, 9);
    expect(otro.luz).toEqual([0.9, 0.1]);
  });
});
