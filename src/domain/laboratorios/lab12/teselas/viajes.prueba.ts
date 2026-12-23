import { describe, expect, it } from 'vitest';
import { ORDENES, paraQuedarseQuieta } from './programa.ts';
import type { Atencion, Producto } from './programa.ts';
import { laQuieta } from './textos.ts';
import { matricesDe, tocarLosDe } from './toques.ts';
import type { Uso } from './toques.ts';
import { MATRICES, cuantos, empezar, entero, numeroDe, seguir } from './viajes.ts';
import type { Trabajo } from './viajes.ts';
import { minimoDeDevueltos, minimoDeTraidos } from './cota.ts';

const DOS: Producto = { que: 'producto', lado: 2, orden: 'ijk', tesela: 1, grande: 0 };
const ATENCION: Atencion = { que: 'atencion', posiciones: 2, ancho: 1, manera: 'guardada', tesela: 1 };

const enLaMesa = ({ mesas }: Trabajo, n = 0): readonly string[] =>
  (mesas[n]?.dentro ?? []).map(({ clave, cambiado }) => {
    const { matriz, fila, columna } = numeroDe(clave);
    return `${matriz}${String(fila)}${String(columna)}${cambiado ? '*' : ''}`;
  });
const viajes = ({ mesas }: Trabajo, n = 0): Readonly<Record<string, readonly [number, number]>> =>
  Object.fromEntries(
    MATRICES.flatMap((matriz, m) => {
      const { traidos, devueltos } = mesas[n]?.viajes ?? { traidos: [], devueltos: [] };
      const suyos = [traidos[m] ?? 0, devueltos[m] ?? 0] as const;
      return cuantos(suyos) === 0 ? [] : [[matriz, suyos]];
    }),
  );

describe('una mesa', () => {
  it('trae lo que falta y lo deja ordenado por uso', () => {
    const una = seguir(DOS, [4], empezar([4]), 1);
    expect(enLaMesa(una)).toEqual(['A00', 'B00', 'C00*']);
    const dos = seguir(DOS, [4], una, 2);
    // C[0][0] se vuelve a usar y pasa al final; para B[1][0] sale A[0][0], que es el más viejo.
    expect(enLaMesa(dos)).toEqual(['B00', 'A01', 'B10', 'C00*']);
    expect(viajes(dos)).toEqual({ A: [2, 0], B: [2, 0], C: [1, 0] });
  });

  it('devuelve lo que ha cambiado cuando sale, y olvida lo demás', () => {
    const cuatro = seguir(DOS, [3], empezar([3]), 4);
    expect(enLaMesa(cuatro)).toEqual(['A01', 'B11', 'C01*']);
    expect(viajes(cuatro)).toEqual({ A: [4, 0], B: [4, 0], C: [2, 1] });
  });

  it('al acabar devuelve lo que quede cambiado, y lo deja en la mesa', () => {
    const fin = entero(DOS, [100]);
    expect(viajes(fin)).toEqual({ A: [4, 0], B: [4, 0], C: [4, 4] });
    expect(enLaMesa(fin)).toHaveLength(12);
    expect(enLaMesa(fin).some((uno) => uno.endsWith('*'))).toBe(false);
    expect(seguir(DOS, [100], fin, 8)).toEqual(fin);
  });
});

it('con dos mesas, lo que sale de la pequeña se queda en la grande', () => {
  const cuatro = seguir(DOS, [3, 8], empezar([3, 8]), 4);
  expect(viajes(cuatro, 0)).toEqual({ A: [4, 0], B: [4, 0], C: [2, 1] });
  expect(viajes(cuatro, 1)).toEqual({ A: [2, 0], B: [4, 0], C: [2, 0] });
  expect(enLaMesa(cuatro, 1)).toEqual(['B00', 'B10', 'A00', 'B01', 'C01', 'C00*', 'A01', 'B11']);
  const fin = entero(DOS, [3, 8]);
  expect(viajes(fin, 1)['C']).toEqual([4, 4]);
});

describe('lo que toca cada vuelta', () => {
  const toques = (programa: Atencion, letras: { i: number; j: number; k: number }): readonly string[] => {
    const vistos: string[] = [];
    tocarLosDe(programa, letras, (matriz, fila, columna, uso: Uso) =>
      vistos.push(`${uso} ${matriz}${String(fila)}${String(columna)}`),
    );
    return vistos;
  };

  it('en la atención que guarda los parecidos, según la pasada', () => {
    expect(toques(ATENCION, { i: 1, j: 0, k: 0 })).toEqual(['lee Q10', 'lee K00', 'crea S10', 'crea R10']);
    expect(toques(ATENCION, { i: 1, j: 1, k: 0 })).toEqual([
      'lee Q10',
      'lee K10',
      'crea S11',
      'modifica R10',
    ]);
    expect(toques(ATENCION, { i: 1, j: 0, k: 1 })).toEqual(['lee R10', 'modifica S10', 'crea R11']);
    expect(toques(ATENCION, { i: 1, j: 1, k: 1 })).toEqual(['lee R10', 'modifica S11', 'modifica R11']);
    expect(toques(ATENCION, { i: 1, j: 0, k: 2 })).toEqual(['lee R11', 'lee S10', 'lee V00', 'crea O10']);
    expect(toques(ATENCION, { i: 1, j: 1, k: 2 })).toEqual(['lee R11', 'lee S11', 'lee V10', 'modifica O10']);
  });

  it('en la atención que no los guarda, sin apuntar el parecido en ningún sitio', () => {
    const sinGuardar: Atencion = { ...ATENCION, ancho: 2, manera: 'sin-guardar' };
    expect(toques(sinGuardar, { i: 0, j: 0, k: 0 })).toEqual([
      'lee Q00',
      'lee Q01',
      'lee K00',
      'lee K01',
      'crea R00',
      'crea R01',
      'lee V00',
      'lee V01',
      'crea O00',
      'crea O01',
    ]);
    expect(toques(sinGuardar, { i: 0, j: 1, k: 0 }).filter((uno) => uno.startsWith('modifica'))).toEqual([
      'modifica R00',
      'modifica R01',
      'modifica O00',
      'modifica O01',
    ]);
  });

  it('cada programa tiene sus matrices', () => {
    const nombres = (programa: Parameters<typeof matricesDe>[0]): readonly string[] =>
      matricesDe(programa).map(
        ({ matriz, filas, columnas }) => `${matriz} ${String(filas)}×${String(columnas)}`,
      );
    expect(nombres(DOS)).toEqual(['A 2×2', 'B 2×2', 'C 2×2']);
    expect(nombres(ATENCION)).toEqual(['Q 2×1', 'K 2×1', 'V 2×1', 'S 2×2', 'R 2×2', 'O 2×1']);
    expect(nombres({ ...ATENCION, manera: 'sin-guardar' })).toEqual([
      'Q 2×1',
      'K 2×1',
      'V 2×1',
      'R 2×2',
      'O 2×1',
    ]);
  });
});

it('el mínimo sale de los ratos, o de traer cada número una vez', () => {
  expect(minimoDeTraidos(24, 100)).toBeCloseTo((2 * 13824) / 10 - 200, 9);
  expect(minimoDeTraidos(24, 25)).toBeCloseTo((2 * 13824) / 5 - 50, 9);
  expect(minimoDeTraidos(24, 1000)).toBe(1728);
  expect(minimoDeDevueltos(24)).toBe(576);
});

describe('lo que cabe con una tesela', () => {
  const viajesDeTodas = (programa: Partial<Producto>, sitio: number) => {
    const [mesa] = entero({ ...DOS, lado: 24, ...programa }, [sitio]).mesas;
    const { traidos, devueltos } = mesa?.viajes ?? { traidos: [], devueltos: [] };
    return { traidos, todos: cuantos(traidos) + cuantos(devueltos) };
  };

  it.each(ORDENES)('en el orden %s, la quieta sale una sola vez del estante', (orden) => {
    const quieta = MATRICES.indexOf(laQuieta({ orden }));
    for (const tesela of [2, 3, 4, 6, 8]) {
      const justo = paraQuedarseQuieta(tesela);
      expect(viajesDeTodas({ orden, tesela }, justo).traidos[quieta]).toBe(24 ** 2);
      // Con las de 2, en cuatro de los seis órdenes basta con uno menos.
      if (tesela > 2) {
        expect(viajesDeTodas({ orden, tesela }, justo - 1).traidos[quieta]).toBeGreaterThan(24 ** 2);
      }
    }
  });

  it('si cabe, conviene dejar quieta C, y si no, es la peor', () => {
    for (const sitio of [25, 100]) {
      for (const tesela of [2, 3, 4, 8, 12]) {
        const de = (quieta: boolean): readonly number[] =>
          ORDENES.filter((orden) => (laQuieta({ orden }) === 'C') === quieta).map(
            (orden) => viajesDeTodas({ orden, tesela }, sitio).todos,
          );
        const [conC, conOtra] = [de(true), de(false)];
        if (paraQuedarseQuieta(tesela) <= sitio) {
          expect(Math.max(...conC)).toBeLessThan(Math.min(...conOtra));
        } else {
          expect(Math.min(...conC)).toBeGreaterThan(Math.max(...conOtra));
        }
      }
    }
  });
});

it('en la atención, no guardar los parecidos ahorra sus cuatro viajes, y ninguno más', () => {
  const con = (manera: Atencion['manera']) =>
    viajes(entero({ que: 'atencion', posiciones: 24, ancho: 4, manera, tesela: 8 }, [100]));
  const { S, R = [0, 0], ...guardada } = con('guardada');
  const { R: sinS = [0, 0], ...sinGuardar } = con('sin-guardar');
  expect(S).toEqual([2 * 576, 2 * 576]);
  expect(cuantos(R)).toBe(cuantos(sinS));
  expect(guardada).toEqual(sinGuardar);
});
