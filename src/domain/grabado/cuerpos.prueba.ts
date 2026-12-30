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

  it('cada una gira en su sitio, y la fila no gira con ellas', () => {
    const copias = { cuantas: [2, 1, 3], paso: [4, 0, 2] } as const;
    const en: V3 = [1, 0, 1];
    const tumbadas = cuerposDe({ ...comun, forma: 'caja', en, mide: [1, 1, 1], giro: [90, 0, 0], copias });
    const [primera] = tumbadas;
    const corridas = tumbadas.map(({ vertices }) => mas(vertices[0] ?? en, primera?.vertices[0] ?? en, -1));
    const esperadas = [0, 2, 4].flatMap((z) => [0, 4].map((x) => [casi(x), casi(0), casi(z)]));
    expect(corridas).toEqual(esperadas);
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

  it('guarda su base, lo que mide y lo lleno que está, y tiene dos tapas', () => {
    const { redondo, caras, vertices } = uno(vaso);
    expect(redondo).toEqual({
      base: [1, 2, 3],
      giro: undefined,
      semi: [2, 2],
      alto: 10,
      lleno: 0.6,
      esfera: false,
    });
    expect(caras.map(({ normal }) => normal[1])).toEqual([1, -1]);
    expect(caras[0]?.normal).toEqual([0, 1, 0]);
    expect(caras[0]?.origen).toEqual([-1, 12, 5]);
    expect([caras[0]?.mideU, caras[0]?.mideV]).toEqual([4, 4]);
    const alturas = new Set(vertices.map((p) => p[1]));
    expect(alturas).toEqual(new Set([2, 12]));
    for (const p of vertices) expect(Math.hypot(p[0] - 1, p[2] - 3)).toBeCloseTo(2, 9);
  });

  it('si cada copia lleva su dato, el dato es lo lleno que está', () => {
    const copias = { cuantas: [2, 1, 1], paso: [6, 1, 1], luces: Uint8Array.of(255, 0) } as const;
    expect(cuerposDe({ ...vaso, copias }).map(({ redondo }) => redondo?.lleno)).toEqual([1, 0]);
  });

  it('un vaso vacío está abierto: es su fondo y una pared en trozos, sin nada en medio', () => {
    const { lleno: _, ...vacio } = vaso;
    const [fondo, ...pared] = cuerposDe({ ...vacio, giro: [0, 0, 40] });
    expect(fondo?.redondo).toMatchObject({ semi: [1.8, 1.8], alto: 0.2, lleno: 0 });
    expect(pared).toHaveLength(24);
    // La base de cada uno es un polígono de 24 lados: sen(15°) · 12 por el cuadrado de su radio.
    const base = (radio: number): number => 12 * Math.sin(Math.PI / 12) * radio ** 2;
    const suyo = pared.reduce((v, { caras, convexos }) => {
      comprobarCaras(caras);
      // Los dos costados por los que se tocan no se graban, pero cierran el trozo.
      const cerrado = convexos.flatMap(({ caras: todas, planos }) =>
        todas.map((esquinas, i) => poligono(esquinas, planos[i]?.normal ?? [0, 0, 0])),
      );
      return v + volumen(cerrado);
    }, 0);
    expect(suyo).toBeCloseTo((base(2) - base(1.8)) * 10, 6);
  });

  it('entre dos trozos de la pared no hay ninguna arista', () => {
    const { lleno: _, ...vacio } = vaso;
    const [, ...pared] = cuerposDe(vacio);
    const lados = pared.flatMap(({ caras }) => caras.flatMap(({ bordes = [] }) => bordes));
    // La vuelta de abajo por fuera, y las dos de arriba. Ninguna sube de una a otra.
    expect(lados).toHaveLength(24 * 3);
    for (const [[, a], [, b]] of lados) expect(a).toBeCloseTo(b, 9);
    expect(pared.every(({ tramo }) => tramo === true)).toBe(true);
  });

  it('un cilindro tumbado tiene el eje tumbado', () => {
    const { redondo, caras } = uno({
      ...comun,
      forma: 'cilindro',
      en: [0, 0, 0],
      mide: [2, 6, 2],
      giro: [0, 0, 90],
    });
    expect(caras[0]?.normal).toEqual([-1, 0, 0].map((n) => casi(n, 12)));
    expect(caras[1]?.normal).toEqual([1, 0, 0].map((n) => casi(n, 12)));
    expect(redondo?.lleno).toBe(0);
  });

  it('si no mide lo mismo a lo ancho que a lo hondo, es ovalado', () => {
    const { redondo, vertices } = uno({ ...comun, forma: 'cilindro', en: [0, 0, 0], mide: [2, 6, 8] });
    expect(redondo?.semi).toEqual([1, 4]);
    for (const p of vertices) expect(Math.hypot(p[0], p[2] / 4)).toBeCloseTo(1, 9);
  });

  it('una esfera se apoya en su sitio y no tiene caras: es toda costado', () => {
    const { redondo, caras, vertices, convexos } = uno({
      ...comun,
      forma: 'esfera',
      en: [1, 2, 3],
      mide: [4, 6, 4],
    });
    expect(caras).toEqual([]);
    expect(redondo).toMatchObject({ esfera: true, semi: [2, 2], alto: 6 });
    for (const [x, y, z] of vertices)
      expect(Math.hypot((x - 1) / 2, (y - 5) / 3, (z - 3) / 2)).toBeCloseTo(1, 9);
    // Y su cuerpo está dentro de ella, sin comerse más que un poco.
    expect(convexos).toHaveLength(1);
    for (const { normal, lejos } of convexos[0]?.planos ?? []) {
      const hastaElCentro = lejos - punto(normal, [1, 5, 3]);
      expect(hastaElCentro).toBeGreaterThan(1.9);
      expect(hastaElCentro).toBeLessThanOrEqual(3);
    }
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

describe('un hilo con arco', () => {
  const hilo = { ...comun, forma: 'hilo', en: [-6, 1, 0], hasta: [6, 3, 0], radio: 0.1 } as const;

  it('va en tramos seguidos por la curva que le da el motor', () => {
    const tramos = cuerposDe({ ...hilo, arco: 4 });
    expect(tramos).toHaveLength(16);
    const ejes = tramos.map(({ vertices }) => {
      const medio = (cuales: readonly V3[]): V3 =>
        cuales.reduce<V3>((t, p) => mas(t, p, 1 / cuales.length), [0, 0, 0]);
      return [
        medio(vertices.filter((_, i) => i % 2 === 0)),
        medio(vertices.filter((_, i) => i % 2 === 1)),
      ] as const;
    });
    ejes.forEach(([de, a], k) => {
      for (const [p, t] of [
        [de, k / 16],
        [a, (k + 1) / 16],
      ] as const)
        expect(p).toEqual([-6 + 12 * t, 1 + 2 * t + 16 * t * (1 - t), 0].map((n) => casi(n, 9)));
    });
  });

  it('sin él, va derecho en uno solo', () => {
    expect(cuerposDe(hilo)).toHaveLength(1);
    expect(cuerposDe({ ...hilo, arco: 0 })).toHaveLength(1);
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
    expect(cuerpo.recorte).toBe(true);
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

describe('un recorte doblado', () => {
  const doblado: Solido = {
    ...comun,
    forma: 'hoja',
    en: [0, 0, 0],
    grosor: 0.1,
    hoja: {
      contorno: [
        [-4, 0],
        [4, 0],
        [4, 6],
        [-4, 6],
      ],
      pliegues: [{ de: [-4, 3], a: [4, 3], grados: 90 }],
      impresos: [
        { texto: 'A', en: [0, 1], cuerpo: 1 },
        { texto: 'B', en: [0, 5], cuerpo: 1 },
      ],
    },
  };

  /** El haz puede venir en varios trozos, todos en el mismo plano. */
  const hazDe = ({ caras }: Cuerpo): { readonly normal: V3; readonly mide: number } => {
    const [{ normal } = { normal: undefined }] = caras;
    if (normal === undefined) throw new Error('Una pared sin haz');
    const suyas = caras.filter((cara) => punto(cara.normal, normal) > 1 - 1e-9);
    return { normal, mide: suyas.reduce((total, cara) => total + largo(vectorDe(cara)), 0) };
  };

  it('es un cuerpo por cada pared y por cada franja del doblez, y juntos hacen el papel entero', () => {
    const cuerpos = cuerposDe(doblado).map(hazDe);
    // El doblez va por dentro de la esquina, y ahorra un poco de papel: menos de un 2 %.
    const papel = cuerpos.reduce((total, { mide }) => total + mide, 0);
    expect(papel).toBeLessThanOrEqual(48);
    expect(papel).toBeGreaterThan(48 * 0.98);
    // Lo que gira se reparte por la franja: las dos paredes quedan a escuadra.
    const paredes = cuerpos.filter(({ mide }) => mide > 10);
    const [una, otra] = paredes;
    if (una === undefined || otra === undefined) throw new Error('El recorte doblado no tiene dos paredes');
    expect(paredes).toHaveLength(2);
    expect(punto(una.normal, otra.normal)).toBeCloseTo(0, 6);
  });

  it('cada pared lleva su letra, y mira hacia donde mira ella', () => {
    const paredes = cuerposDe(doblado).filter(({ letras }) => letras.length > 0);
    expect(paredes.map(({ letras }) => letras.map(({ impreso }) => impreso.texto)).toSorted()).toEqual([
      ['A'],
      ['B'],
    ]);
    for (const { letras, caras } of paredes)
      for (const { normal, derecha, abajo } of letras) {
        expect(punto(normal, caras[0]?.normal ?? [0, 0, 0])).toBeCloseTo(1, 6);
        expect([largo(derecha), largo(abajo)]).toEqual([casi(1, 6), casi(1, 6)]);
        expect(punto(derecha, normal)).toBeCloseTo(0, 6);
      }
  });
});

describe('la letra impresa', () => {
  const chip: Solido = {
    ...comun,
    forma: 'caja',
    en: [1, 2, 3],
    mide: [6, 1, 4],
    impresos: [{ texto: 'A', en: [2, -1], cuerpo: 0.5 }],
  };

  it('está en la cara de arriba, donde se pidió, y gira con ella', () => {
    expect(uno(chip).letras).toEqual([
      {
        impreso: { texto: 'A', en: [2, -1], cuerpo: 0.5 },
        centro: [3, 3, 2],
        derecha: [0.5, 0, 0],
        abajo: [0, 0, 0.5],
        normal: [0, 1, 0],
        extremos: [[3, 3, 2]],
      },
    ]);
    const [girada] = uno({ ...chip, giro: [0, 90, 0] }).letras;
    expect(girada?.centro).toEqual([0, 3, 1].map((n) => casi(n, 9)));
    expect(girada?.derecha).toEqual([0, 0, -0.5].map((n) => casi(n, 9)));
  });

  it('cada copia lleva la suya', () => {
    const copias = { cuantas: [3, 1, 1], paso: [7, 1, 1] } as const;
    expect(cuerposDe({ ...chip, copias }).map(({ letras }) => letras[0]?.centro[0])).toEqual([3, 10, 17]);
  });
});

it('no se graban más copias de las que caben en una página', () => {
  const copias = (n: number) => ({ cuantas: [n, 100, 1], paso: [1, 1, 1] }) as const;
  const punto_ = { ...comun, id: 'bits', forma: 'caja', en: [0, 0, 0], mide: [1, 1, 1] } as const;
  expect(cuerposDe({ ...punto_, copias: copias(200) })).toHaveLength(20_000);
  expect(() => cuerposDe({ ...punto_, copias: copias(201) })).toThrow('«bits» tiene 20100 copias');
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
