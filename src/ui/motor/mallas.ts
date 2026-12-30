/**
 * Las formas con las que se construye todo, menos las hojas de papel, que están en `hojas.ts`.
 *
 * Cada vértice guarda en qué esquina está (`signo`) y hacia dónde mira (`normal`). El tamaño y el canto los
 * pone cada copia al dibujarse: `posición = signo · (semiancho − canto) + normal · canto`. Así una sola caja
 * de 24 vértices sirve para un portátil y para un contacto de medio milímetro, y ningún canto se deforma.
 *
 * El cuarto número de `signo` marca los vértices de dentro de un vaso.
 */
import type { Alcance } from '#dominio/grabado/renglones.ts';
import type { Impreso, V3 } from '#dominio/montaje/montaje.ts';

/** Dónde ha quedado un texto impreso después de doblar la hoja. Esquinas: abajo izquierda, abajo derecha, arriba derecha, arriba izquierda. */
export interface Letrero {
  readonly impreso: Impreso;
  readonly esquinas: readonly [V3, V3, V3, V3];
  readonly normal: V3;
  /** Dónde están los textos del borde de su grupo, que se leen a la vez que él. */
  readonly alcance: Alcance;
  /** Lo que sigue la cara más allá del texto: a la izquierda, a la derecha, abajo y arriba. */
  readonly sobra?: readonly [number, number, number, number];
}

export interface Malla {
  readonly vertices: Float32Array;
  readonly indices: Uint16Array;
  readonly letreros?: readonly Letrero[];
}

const VUELTA = Math.PI * 2;

class Taller {
  private readonly vertices: number[] = [];
  private readonly indices: number[] = [];

  vertice(sx: number, sy: number, sz: number, dentro: number, nx: number, ny: number, nz: number): number {
    this.vertices.push(sx, sy, sz, dentro, nx, ny, nz);
    return this.vertices.length / 7 - 1;
  }

  /** Orienta el triángulo hacia fuera con las normales de sus vértices, para no pensar en el orden. */
  triangulo(a: number, b: number, c: number): void {
    const p = [a, b, c].map((i) => this.vertices.slice(i * 7, i * 7 + 7));
    const [u = [], v = [], w = []] = p;
    const n = (q: readonly number[], k: number): number => q[k] ?? 0;
    // La posición real depende del canto; signo + 0,3·normal basta para saber el sentido.
    const x = (q: readonly number[], k: number): number =>
      n(q, k) * (n(q, 3) > 0.5 ? 0.7 : 1) + n(q, k + 4) * 0.05;
    const e1 = [0, 1, 2].map((k) => x(v, k) - x(u, k));
    const e2 = [0, 1, 2].map((k) => x(w, k) - x(u, k));
    const g = [
      n(e1, 1) * n(e2, 2) - n(e1, 2) * n(e2, 1),
      n(e1, 2) * n(e2, 0) - n(e1, 0) * n(e2, 2),
      n(e1, 0) * n(e2, 1) - n(e1, 1) * n(e2, 0),
    ];
    let sentido = 0;
    for (let k = 0; k < 3; k += 1) sentido += n(g, k) * (n(u, k + 4) + n(v, k + 4) + n(w, k + 4));
    if (sentido >= 0) this.indices.push(a, b, c);
    else this.indices.push(a, c, b);
  }

  cuadro(a: number, b: number, c: number, d: number): void {
    this.triangulo(a, b, c);
    this.triangulo(a, c, d);
  }

  acabar(): Malla {
    return { vertices: new Float32Array(this.vertices), indices: new Uint16Array(this.indices) };
  }
}

function cajaBiselada(): Malla {
  const t = new Taller();
  const signos = [-1, 1];
  // Índice de cada esquina según el eje al que mira su normal.
  const indice = new Map<string, number>();
  const clave = (x: number, y: number, z: number, eje: number): string => [x, y, z, eje].join();
  for (const x of signos)
    for (const y of signos)
      for (const z of signos) {
        indice.set(clave(x, y, z, 0), t.vertice(x, y, z, 0, x, 0, 0));
        indice.set(clave(x, y, z, 1), t.vertice(x, y, z, 0, 0, y, 0));
        indice.set(clave(x, y, z, 2), t.vertice(x, y, z, 0, 0, 0, z));
      }
  const v = (x: number, y: number, z: number, eje: number): number => indice.get(clave(x, y, z, eje)) ?? 0;
  for (const s of signos) {
    t.cuadro(v(s, -1, -1, 0), v(s, 1, -1, 0), v(s, 1, 1, 0), v(s, -1, 1, 0));
    t.cuadro(v(-1, s, -1, 1), v(1, s, -1, 1), v(1, s, 1, 1), v(-1, s, 1, 1));
    t.cuadro(v(-1, -1, s, 2), v(1, -1, s, 2), v(1, 1, s, 2), v(-1, 1, s, 2));
  }
  for (const a of signos)
    for (const b of signos) {
      t.cuadro(v(a, b, -1, 0), v(a, b, 1, 0), v(a, b, 1, 1), v(a, b, -1, 1));
      t.cuadro(v(a, -1, b, 0), v(a, 1, b, 0), v(a, 1, b, 2), v(a, -1, b, 2));
      t.cuadro(v(-1, a, b, 1), v(1, a, b, 1), v(1, a, b, 2), v(-1, a, b, 2));
      for (const c of signos) t.triangulo(v(a, b, c, 0), v(a, b, c, 1), v(a, b, c, 2));
    }
  return t.acabar();
}

/**
 * La forma sin cantos, que en una sombra no se notan. Cada vértice lleva por normal su esquina: así el canto, que es de
 * cada sólido, no la encoge.
 */
function paraLaSombra(esquinas: readonly (readonly [x: number, z: number])[]): Malla {
  const t = new Taller();
  const anillo = (y: number): number[] => esquinas.map(([x, z]) => t.vertice(x, y, z, 0, x, y, z));
  const [abajo, arriba] = [anillo(-1), anillo(1)];
  const lados = esquinas.length;
  for (let i = 0; i < lados; i += 1) {
    const j = (i + 1) % lados;
    t.cuadro(abajo[i] ?? 0, abajo[j] ?? 0, arriba[j] ?? 0, arriba[i] ?? 0);
    if (i === 0 || j === 0) continue;
    for (const tapa of [abajo, arriba]) t.triangulo(tapa[0] ?? 0, tapa[i] ?? 0, tapa[j] ?? 0);
  }
  return t.acabar();
}

const enRedondo = (lados: number): readonly (readonly [x: number, z: number])[] =>
  Array.from({ length: lados }, (_, i) => [Math.cos((i / lados) * VUELTA), Math.sin((i / lados) * VUELTA)]);

/** Lo que se dibuja de un cilindro: entero, o sin las partes que no se ven desde donde se usa. */
interface Partes {
  readonly pared: boolean;
  readonly base: boolean;
}

function cilindroBiselado(lados: number, { pared, base }: Partes = { pared: true, base: true }): Malla {
  const t = new Taller();
  const anillo = (y: number, axial: boolean): number[] =>
    Array.from({ length: lados }, (_, i) => {
      const x = Math.cos((i / lados) * VUELTA);
      const z = Math.sin((i / lados) * VUELTA);
      return axial ? t.vertice(x, y, z, 0, 0, y, 0) : t.vertice(x, y, z, 0, x, 0, z);
    });
  const tapaAbajo = anillo(-1, true);
  const abajo = anillo(-1, false);
  const arriba = anillo(1, false);
  const tapaArriba = anillo(1, true);
  const banda = (a: readonly number[], b: readonly number[]): void => {
    for (let i = 0; i < lados; i += 1) {
      const j = (i + 1) % lados;
      t.cuadro(a[i] ?? 0, a[j] ?? 0, b[j] ?? 0, b[i] ?? 0);
    }
  };
  if (base) banda(tapaAbajo, abajo);
  if (pared) banda(abajo, arriba);
  banda(arriba, tapaArriba);
  for (let i = 1; i < lados - 1; i += 1) {
    t.triangulo(tapaArriba[0] ?? 0, tapaArriba[i] ?? 0, tapaArriba[i + 1] ?? 0);
    if (base) t.triangulo(tapaAbajo[0] ?? 0, tapaAbajo[i] ?? 0, tapaAbajo[i + 1] ?? 0);
  }
  return t.acabar();
}

function vasoHueco(lados: number, conBase = true): Malla {
  const t = new Taller();
  const anillo = (y: number, dentro: number, nr: number, ny: number): number[] =>
    Array.from({ length: lados }, (_, i) => {
      const x = Math.cos((i / lados) * VUELTA);
      const z = Math.sin((i / lados) * VUELTA);
      return t.vertice(x, y, z, dentro, x * nr, ny, z * nr);
    });
  const banda = (a: readonly number[], b: readonly number[]): void => {
    for (let i = 0; i < lados; i += 1) {
      const j = (i + 1) % lados;
      t.cuadro(a[i] ?? 0, a[j] ?? 0, b[j] ?? 0, b[i] ?? 0);
    }
  };
  banda(anillo(-1, 0, 1, 0), anillo(1, 0, 1, 0));
  banda(anillo(1, 0, 0, 1), anillo(1, 1, 0, 1));
  banda(anillo(1, 1, -1, 0), anillo(-1, 1, -1, 0));
  const fondo = anillo(-1, 1, 0, 1);
  const base = anillo(-1, 0, 0, -1);
  for (let i = 1; i < lados - 1; i += 1) {
    t.triangulo(fondo[0] ?? 0, fondo[i] ?? 0, fondo[i + 1] ?? 0);
    if (conBase) t.triangulo(base[0] ?? 0, base[i] ?? 0, base[i + 1] ?? 0);
  }
  return t.acabar();
}

function bola(meridianos: number, paralelos: number): Malla {
  const t = new Taller();
  const filas = Array.from({ length: paralelos + 1 }, (_, p) => {
    const y = Math.cos((p / paralelos) * Math.PI);
    const r = Math.sin((p / paralelos) * Math.PI);
    return Array.from({ length: meridianos }, (__, m) => {
      const x = r * Math.cos((m / meridianos) * VUELTA);
      const z = r * Math.sin((m / meridianos) * VUELTA);
      return t.vertice(x, y, z, 0, x, y, z);
    });
  });
  for (let p = 0; p < paralelos; p += 1)
    for (let m = 0; m < meridianos; m += 1) {
      const n = (m + 1) % meridianos;
      const a = filas[p] ?? [];
      const b = filas[p + 1] ?? [];
      if (p > 0) t.triangulo(a[m] ?? 0, a[n] ?? 0, b[n] ?? 0);
      if (p < paralelos - 1) t.triangulo(a[m] ?? 0, b[n] ?? 0, b[m] ?? 0);
    }
  return t.acabar();
}

/** Tubo recto que cada copia dobla: signo.x va de 0 a 1 a lo largo y la normal da la vuelta. */
function tubo(tramos: number, lados: number): Malla {
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= tramos; i += 1)
    for (let j = 0; j < lados; j += 1) {
      const a = (j / lados) * VUELTA;
      vertices.push(i / tramos, 0, 0, 0, Math.cos(a), Math.sin(a), 0);
    }
  for (let i = 0; i < tramos; i += 1)
    for (let j = 0; j < lados; j += 1) {
      const k = (j + 1) % lados;
      const a = i * lados;
      const b = a + lados;
      indices.push(a + j, a + k, b + k, a + j, b + k, b + j);
    }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

/** Cada malla, y cómo se hace. */
export const MALLAS: ReadonlyMap<string, () => Malla> = new Map([
  ['caja', cajaBiselada],
  [
    'cajaSombra',
    () =>
      paraLaSombra([
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ]),
  ],
  ['cilindro', () => cilindroBiselado(30)],
  ['cilindroMedio', () => cilindroBiselado(14)],
  ['cilindroLejos', () => cilindroBiselado(9)],
  ['cilindroMinimo', () => cilindroBiselado(5, { pared: true, base: false })],
  ['cilindroSombra', () => paraLaSombra(enRedondo(9))],
  ['esfera', () => bola(18, 10)],
  ['esferaMedio', () => bola(10, 6)],
  ['esferaLejos', () => bola(6, 4)],
  ['vaso', () => vasoHueco(26)],
  ['vasoMedio', () => vasoHueco(14)],
  ['vasoLejos', () => vasoHueco(9)],
  ['vasoMinimo', () => vasoHueco(6, false)],
  // De lo que llena un vaso entero solo se ve la superficie. Lleva los mismos lados que su vaso, para no dejar rendijas.
  ['superficie', () => cilindroBiselado(26, { pared: false, base: false })],
  ['superficieMedio', () => cilindroBiselado(14, { pared: false, base: false })],
  ['superficieLejos', () => cilindroBiselado(9, { pared: false, base: false })],
  ['superficieMinimo', () => cilindroBiselado(6, { pared: false, base: false })],
  ['hilo', () => tubo(16, 8)],
  ['hiloLejos', () => tubo(8, 4)],
]);
