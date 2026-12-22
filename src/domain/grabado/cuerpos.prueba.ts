import { describe, expect, it } from 'vitest';
import type { Solido, V3 } from '../montaje/montaje.ts';
import { cuerposDe, poligono } from './cuerpos.ts';
import type { Cara, Cuerpo } from './cuerpos.ts';
import { cruz, largo, mas, punto, unidad } from './geometria.ts';

/** Igual, salvo el redondeo. */
const casi = (n: number, decimales = 9): unknown => expect.closeTo(n, decimales);

const comun = { id: 'a', material: 'resina' } as const;
const uno = (solido: Solido): Cuerpo => {
  const [cuerpo, ...mas_] = cuerposDe(solido);
  if (cuerpo === undefined || mas_.length > 0) throw new Error('Se esperaba un solo cuerpo');
  return cuerpo;
};

/** El vector de una cara: su área, hacia donde mira según el orden de sus esquinas. */
function vectorDe({ esquinas }: Cara): V3 {
  const [o = [0, 0, 0], ...resto] = esquinas;
  let total: V3 = [0, 0, 0];
  resto.forEach((p, i) => {
    const q = resto[i + 1];
    if (q !== undefined) total = mas(total, cruz(mas(p, o, -1), mas(q, o, -1)), 0.5);
  });
  return total;
}

/** Lo que encierran unas caras, por el teorema de la divergencia. */
const volumen = (caras: readonly Cara[]): number =>
  caras.reduce(
    (v, cara) => v + (largo(vectorDe(cara)) * punto(cara.normal, cara.esquinas[0] ?? [0, 0, 0])) / 3,
    0,
  );

function comprobarCaras(caras: readonly Cara[]): void {
  for (const { esquinas, normal, origen, u, v, mideU, mideV } of caras) {
    expect(largo(normal)).toBeCloseTo(1, 9);
    expect(largo(u)).toBeCloseTo(1, 9);
    expect(largo(v)).toBeCloseTo(1, 9);
    expect(punto(u, v)).toBeCloseTo(0, 9);
    expect(punto(u, normal)).toBeCloseTo(0, 9);
    // Todas las esquinas caen en el rectángulo que se va a rayar, y lo tocan por los cuatro lados.
    const us = esquinas.map((p) => punto(mas(p, origen, -1), u));
    const vs = esquinas.map((p) => punto(mas(p, origen, -1), v));
    expect([Math.min(...us), Math.max(...us)]).toEqual([casi(0, 6), casi(mideU, 6)]);
    expect([Math.min(...vs), Math.max(...vs)]).toEqual([casi(0, 6), casi(mideV, 6)]);
    for (const p of esquinas) expect(punto(mas(p, origen, -1), normal)).toBeCloseTo(0, 6);
  }
}

describe('una caja', () => {
  const caja: Solido = { ...comun, forma: 'caja', en: [5, 1, -2], mide: [2, 3, 4] };

  it('se apoya en su sitio, y sus seis caras miran hacia fuera y la encierran', () => {
    const { caras, vertices } = uno(caja);
    const lados = [0, 1, 2].map((i) => vertices.map((p) => p[i] ?? 0));
    expect(lados.map((l) => [Math.min(...l), Math.max(...l)])).toEqual([
      [4, 6],
      [1, 4],
      [-4, 0],
    ]);
    expect(caras).toHaveLength(6);
    comprobarCaras(caras);
    expect(volumen(caras)).toBeCloseTo(24, 9);
    expect(caras.reduce<V3>((t, cara) => mas(t, cara.normal, largo(vectorDe(cara))), [0, 0, 0])).toEqual([
      0, 0, 0,
    ]);
  });

  it('girada sigue midiendo lo mismo, y gira sobre el centro de su base', () => {
    const { caras, vertices } = uno({ ...caja, giro: [20, 35, -50] });
    comprobarCaras(caras);
    expect(volumen(caras)).toBeCloseTo(24, 9);
    const base = vertices.slice(0, 4).reduce<V3>((t, p) => mas(t, p, 0.25), [0, 0, 0]);
    expect(base).toEqual([5, 1, -2].map((n) => casi(n, 9)));
  });
});

describe('las copias', () => {
  const muchas: Solido = {
    ...comun,
    forma: 'caja',
    en: [1, 0, 1],
    mide: [1, 1, 1],
    copias: {
      cuantas: [3, 2, 2],
      paso: [2, 5, 3],
      menos: [1, 0, 1],
      luces: Uint8Array.from({ length: 12 }, (_, i) => (i === 11 ? 255 : i * 17)),
    },
  };

  it('avanzan de una en una por x, z e y, falta la que se quita y cada una lleva su luz', () => {
    const cuerpos = cuerposDe(muchas);
    expect(cuerpos).toHaveLength(11);
    const sitios = cuerpos.map(({ vertices, luz }) => {
      const base = vertices.slice(0, 4).reduce<V3>((t, p) => mas(t, p, 0.25), [0, 0, 0]);
      return [...base, Math.round(luz * 15)];
    });
    expect(sitios.slice(0, 5)).toEqual([
      [1, 0, 1, 0],
      [3, 0, 1, 1],
      [5, 0, 1, 2],
      [1, 0, 4, 3],
      [5, 0, 4, 5],
    ]);
    expect(sitios.at(-1)).toEqual([5, 5, 4, 15]);
  });

  it('sin luces propias llevan la del sólido', () => {
    const { copias: _, ...suelta } = muchas;
    expect(uno({ ...suelta, luz: 0.4 }).luz).toBe(0.4);
    expect(uno(suelta).luz).toBe(0);
    const dos = cuerposDe({ ...suelta, luz: 0.4, copias: { cuantas: [2, 1, 1], paso: [2, 1, 1] } });
    expect(dos.map(({ luz }) => luz)).toEqual([0.4, 0.4]);
  });
});

describe('lo redondo', () => {
  const vaso: Solido = {
    ...comun,
    forma: 'vaso',
    en: [1, 2, 3],
    mide: [4, 10, 4],
    pared: 0.2,
    lleno: 0.6,
  };

  it('guarda su base, su eje, su radio y lo lleno que está', () => {
    const { cilindro, caras, vertices } = uno(vaso);
    expect(cilindro).toEqual({ base: [1, 2, 3], eje: [0, 1, 0], radio: 2, alto: 10, lleno: 0.6 });
    expect(caras).toHaveLength(1);
    expect(caras[0]?.normal).toEqual([0, 1, 0]);
    expect(caras[0]?.origen).toEqual([-1, 12, 5]);
    expect([caras[0]?.mideU, caras[0]?.mideV]).toEqual([4, 4]);
    const alturas = new Set(vertices.map((p) => p[1]));
    expect(alturas).toEqual(new Set([2, 12]));
    for (const p of vertices) expect(Math.hypot(p[0] - 1, p[2] - 3)).toBeCloseTo(2, 9);
  });

  it('si cada copia lleva su dato, el dato es lo lleno que está', () => {
    const copias = { cuantas: [2, 1, 1], paso: [6, 1, 1], luces: Uint8Array.of(255, 0) } as const;
    expect(cuerposDe({ ...vaso, copias }).map(({ cilindro }) => cilindro?.lleno)).toEqual([1, 0]);
    const { lleno: _, ...vacio } = vaso;
    expect(uno(vacio).cilindro?.lleno).toBe(0);
  });

  it('un cilindro tumbado tiene el eje tumbado', () => {
    const { cilindro } = uno({
      ...comun,
      forma: 'cilindro',
      en: [0, 0, 0],
      mide: [2, 6, 2],
      giro: [0, 0, 90],
    });
    expect(cilindro?.eje).toEqual([-1, 0, 0].map((n) => casi(n, 12)));
    expect(cilindro?.lleno).toBe(0);
  });
});

describe('un hilo', () => {
  it('es una tira del grueso que se pide, de un extremo al otro, vaya hacia donde vaya', () => {
    for (const hasta of [
      [10, 0, 0],
      [0, 10, 0],
      [3, -4, 12],
    ] as const) {
      const { caras, vertices } = uno({ ...comun, forma: 'hilo', en: [0, 0, 0], hasta, radio: 0.5 });
      const eje = unidad(hasta);
      const alLargo = vertices.map((p) => punto(p, eje));
      expect([Math.min(...alLargo), Math.max(...alLargo)]).toEqual([casi(0, 9), casi(largo(hasta), 9)]);
      for (const p of vertices) expect(largo(mas(p, eje, -punto(p, eje)))).toBeCloseTo(Math.SQRT1_2, 9);
      expect(caras).toHaveLength(4);
      comprobarCaras(caras);
      // Las cuatro caras miran hacia fuera del eje.
      for (const { normal, esquinas } of caras)
        expect(punto(normal, esquinas[0] ?? [0, 0, 0])).toBeCloseTo(0.5, 9);
    }
  });
});

describe('una hoja', () => {
  const contorno = [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ] as const;

  it('lisa, son sus dos caras enteras y su canto, y encierra su grosor', () => {
    const cuerpo = uno({ ...comun, forma: 'hoja', en: [0, 0, 0], grosor: 0.5, hoja: { contorno } });
    expect(cuerpo.hueca).toBe(true);
    expect(cuerpo.caras).toHaveLength(6);
    expect(cuerpo.caras.slice(0, 2).map(({ normal }) => normal)).toEqual([
      [0, 1, 0],
      [0, -1, 0],
    ]);
    comprobarCaras(cuerpo.caras);
    expect(volumen(cuerpo.caras)).toBeCloseTo(6, 6);
  });

  it('con una ventana, la ventana no se tapa', () => {
    const hueco = [
      [1, 1],
      [2, 1],
      [2, 2],
      [1, 2],
    ] as const;
    const { caras } = uno({
      ...comun,
      forma: 'hoja',
      en: [0, 0, 0],
      grosor: 0.5,
      hoja: { contorno, huecos: [hueco] },
    });
    const arriba = caras.filter(({ normal }) => normal[1] > 0.99);
    expect(arriba.reduce((t, cara) => t + largo(vectorDe(cara)), 0)).toBeCloseTo(11, 6);
    expect(volumen(caras)).toBeCloseTo(5.5, 6);
  });
});

it('los puntos sueltos no se graban: son lo que se mueve', () => {
  expect(
    cuerposDe({ ...comun, forma: 'nube', en: [0, 0, 0], puntos: new Float32Array(4), diametro: 1 }),
  ).toEqual([]);
});

it('una cara cualquiera se raya a lo largo de su primer lado', () => {
  const cara = poligono(
    [
      [2, 0, 1],
      [2, 0, 5],
      [6, 0, 3],
    ],
    [0, 1, 0],
  );
  expect(cara.u).toEqual([0, 0, 1]);
  comprobarCaras([cara]);
  expect([cara.mideU, cara.mideV]).toEqual([4, 4]);
});
