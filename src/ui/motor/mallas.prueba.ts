import { describe, expect, it } from 'vitest';
import type { Hoja } from '#dominio/montaje/montaje.ts';
import { mallaDeHoja } from './hojas.ts';
import { MALLAS } from './mallas.ts';
import type { Malla } from './mallas.ts';

type Punto = readonly [number, number, number];
const CANTO = 0.2;

/** Los vértices donde los pone la tarjeta gráfica con un semiancho de 1. `normal` y `signo` van de siete en siete. */
function puestos({ vertices }: Malla): readonly { readonly p: Punto; readonly n: Punto }[] {
  return Array.from({ length: vertices.length / 7 }, (_, i) => {
    const [x = NaN, y = NaN, z = NaN, , nx = NaN, ny = NaN, nz = NaN] = vertices.subarray(i * 7, i * 7 + 7);
    const en = (s: number, n: number): number => s * (1 - CANTO) + n * CANTO;
    return { p: [en(x, nx), en(y, ny), en(z, nz)], n: [nx, ny, nz] } as const;
  });
}

function triangulos(malla: Malla, puntos: readonly Punto[]): readonly (readonly [Punto, Punto, Punto])[] {
  const salida: (readonly [Punto, Punto, Punto])[] = [];
  for (let i = 0; i < malla.indices.length; i += 3) {
    const [a, b, c] = Array.from(malla.indices.subarray(i, i + 3), (k) => puntos[k]);
    if (a === undefined || b === undefined || c === undefined)
      throw new Error('Un índice no lleva a ninguna parte');
    salida.push([a, b, c]);
  }
  return salida;
}

/** Seis veces el volumen de cada tetraedro con el origen. Sale negativo si los triángulos miran hacia dentro. */
const volumen = (caras: readonly (readonly [Punto, Punto, Punto])[]): number =>
  caras.reduce(
    (t, [a, b, c]) =>
      t +
      (a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])) /
        6,
    0,
  );

const clave = (p: Punto): string => p.map((x) => (Math.round(x * 1e4) / 1e4 + 0).toFixed(4)).join();

/** Aristas que no comparten justo dos triángulos, con la altura a la que están: por ahí se vería el hueco. */
function rendijas(caras: readonly (readonly [Punto, Punto, Punto])[]): readonly number[] {
  const veces = new Map<string, number>();
  for (const cara of caras) {
    cara.forEach((p, i) => {
      const [a, b] = [clave(p), clave(cara[(i + 1) % 3] ?? p)];
      if (a === b) return;
      const arista = [a, b].sort().join('|');
      veces.set(arista, (veces.get(arista) ?? 0) + 1);
    });
  }
  return [...veces].flatMap(([arista, n]) => (n % 2 === 0 ? [] : [Number(arista.split(',')[1])]));
}

describe('las formas', () => {
  const mallas = Object.fromEntries([...MALLAS].map(([nombre, crear]) => [nombre, crear()]));
  const de = (nombre: string): Malla => {
    const malla = mallas[nombre];
    if (malla === undefined) throw new Error(`Falta la malla «${nombre}»`);
    return malla;
  };

  it('todas las normales miden uno y ningún índice se sale', () => {
    for (const [nombre, malla] of Object.entries(mallas)) {
      const puntos = puestos(malla);
      expect(malla.indices.length % 3, nombre).toBe(0);
      expect(Math.max(...malla.indices), nombre).toBeLessThan(puntos.length);
      // Las de la sombra no se iluminan: ahí la normal es la esquina a la que llega el vértice.
      if (nombre.startsWith('hilo') || ['cajaSombra', 'cilindroSombra'].includes(nombre)) continue;
      for (const { n } of puntos) expect(Math.hypot(...n), nombre).toBeCloseTo(1, 5);
    }
  });

  it('la caja y los cilindros están cerrados y miran hacia fuera', () => {
    // Una caja de lado 2 con los cantos achaflanados pierde menos de lo que quitaría un canto recto entero.
    const esperado = {
      caja: [7.5, 8],
      cilindro: [5.6, Math.PI * 2],
      cilindroLejos: [4.6, Math.PI * 2],
    } as const;
    for (const [nombre, [menos, mas]] of Object.entries(esperado)) {
      const malla = de(nombre);
      const caras = triangulos(
        malla,
        puestos(malla).map(({ p }) => p),
      );
      expect(rendijas(caras), nombre).toEqual([]);
      expect(volumen(caras), nombre).toBeGreaterThan(menos);
      expect(volumen(caras), nombre).toBeLessThan(mas);
    }
  });

  it('a lo más pequeño solo le falta lo que nunca se ve, y cuesta mucho menos', () => {
    const caras = (nombre: string) =>
      triangulos(
        de(nombre),
        puestos(de(nombre)).map(({ p }) => p),
      );
    // Al cilindro, la base. A lo que llena un vaso, también la pared: se ve su superficie, y el resto lo tapa el vaso.
    const abiertas = { cilindroMinimo: -1 + CANTO, superficieMinimo: 1 - CANTO } as const;
    for (const [nombre, altura] of Object.entries(abiertas)) {
      const huecos = rendijas(caras(nombre));
      expect(huecos.length, nombre).toBeGreaterThan(3);
      for (const y of huecos) expect(y, nombre).toBeCloseTo(altura, 5);
      expect(caras(nombre).length, nombre).toBeLessThan(caras('cilindroLejos').length / 2.5);
    }
    expect(caras('vasoMinimo').length).toBeLessThan(caras('vasoLejos').length / 1.6);
  });

  it('la de la sombra llega hasta el borde del sólido, tenga el canto que tenga, y está cerrada', () => {
    for (const [forma, entera] of [
      ['caja', 'caja'],
      ['cilindro', 'cilindroLejos'],
    ] as const) {
      const malla = de(`${forma}Sombra`);
      const caras = triangulos(
        malla,
        puestos(malla).map(({ p }) => p),
      );
      const esquinas = caras.flat();
      for (const eje of [0, 1, 2] as const)
        expect(Math.max(...esquinas.map((p) => p[eje])), `${forma} ${String(eje)}`).toBeCloseTo(
          1,
          eje === 2 ? 1 : 5,
        );
      expect(rendijas(caras), forma).toEqual([]);
      expect(malla.indices.length, forma).toBeLessThan(de(entera).indices.length / 2);
    }
  });

  it('lo que llena un vaso tiene los lados de su vaso, para no dejar rendijas', () => {
    for (const cual of ['', 'Medio', 'Lejos', 'Minimo']) {
      const lados = (nombre: string): number =>
        new Set(puestos(de(`${nombre}${cual}`)).map(({ p: [x, , z] }) => Math.atan2(z, x).toFixed(4))).size;
      expect(lados('superficie'), cual).toBe(lados('vaso'));
    }
  });
});

describe('la hoja de papel', () => {
  const hoja: Hoja = {
    contorno: [
      [0, 0],
      [4, 0],
      [4, 3],
      [0, 3],
    ],
    huecos: [
      [
        [1, 1],
        [1, 2],
        [2, 2],
        [2, 1],
      ],
    ],
  };
  const puntosDe = (malla: Malla): readonly Punto[] =>
    Array.from({ length: malla.vertices.length / 7 }, (_, i) => {
      const [x = NaN, y = NaN, z = NaN] = malla.vertices.subarray(i * 7, i * 7 + 3);
      return [x, y, z] as const;
    });

  it('con su ventana ocupa lo que tiene que ocupar, y mira hacia fuera', () => {
    const malla = mallaDeHoja(hoja, 0.5);
    expect(volumen(triangulos(malla, puntosDe(malla)))).toBeCloseTo((12 - 1) * 0.5, 5);
  });

  it('doblada sigue siendo la misma cantidad de papel', () => {
    const doblada = mallaDeHoja({ ...hoja, pliegues: [{ de: [2.5, 3], a: [2.5, 0], grados: 80 }] }, 0.05);
    expect(volumen(triangulos(doblada, puntosDe(doblada)))).toBeCloseTo(11 * 0.05, 3);
  });
});
