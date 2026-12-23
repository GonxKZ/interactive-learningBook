/** Qué copias de una retícula se dibujan, y cuáles de ellas con todo su detalle. */
import { limitar } from '#dominio/montaje/algebra.ts';
import type { V3 } from '#dominio/montaje/montaje.ts';

/** Primera columna, primera fila, cuántas columnas y cuántas filas. */
export type Ventana = readonly [columna: number, fila: number, columnas: number, filas: number];

export interface Reticula {
  /** Dónde está la primera copia, en unidades de su nivel. */
  readonly primera: readonly [x: number, z: number];
  readonly paso: readonly [x: number, z: number];
}

/** Lo que cae a menos de `radio` de un punto. Si no llega a ninguna, sale vacía. */
export function alrededorDe(
  [x, z]: readonly [x: number, z: number],
  radio: number,
  { primera, paso }: Reticula,
  [columna, fila, columnas, filas]: Ventana,
): Ventana {
  if (!(radio > 0)) return [columna, fila, 0, 0];
  const x0 = limitar(Math.floor((x - radio - primera[0]) / paso[0]), columna, columna + columnas);
  const x1 = limitar(Math.ceil((x + radio - primera[0]) / paso[0]) + 1, columna, columna + columnas);
  const z0 = limitar(Math.floor((z - radio - primera[1]) / paso[1]), fila, fila + filas);
  const z1 = limitar(Math.ceil((z + radio - primera[1]) / paso[1]) + 1, fila, fila + filas);
  return x1 > x0 && z1 > z0 ? [x0, z0, x1 - x0, z1 - z0] : [columna, fila, 0, 0];
}

/** Una ventana sin el trozo que tiene dentro: hasta cuatro, que no se pisan. */
export function alrededor(entera: Ventana, dentro: Ventana): readonly Ventana[] {
  const [x0, z0, ancho, fondo] = entera;
  const [a0, b0, w, h] = dentro;
  const [x1, z1, a1, b1] = [x0 + ancho, z0 + fondo, a0 + w, b0 + h];
  const trozos: readonly Ventana[] =
    w * h === 0
      ? [entera]
      : [
          [x0, z0, ancho, b0 - z0],
          [x0, b1, ancho, z1 - b1],
          [x0, b0, a0 - x0, h],
          [a1, b0, x1 - a1, h],
        ];
  return trozos.filter(([, , columnas, filas]) => columnas > 0 && filas > 0);
}

/** `x·a + y·b + z·c + d ≥ 0` en lo que queda a su lado bueno. */
export type Plano = readonly [a: number, b: number, c: number, d: number];

export interface Caja {
  readonly desde: V3;
  readonly hasta: V3;
}

/** Los planos que encierran lo que una matriz de proyección llega a pintar, sin contar el del fondo. */
export function planosDe(vp: Float32Array): readonly Plano[] {
  const m = (fila: number, columna: number): number => vp[columna * 4 + fila] ?? 0;
  const plano = (fila: number, signo: number): Plano => [
    m(3, 0) + signo * m(fila, 0),
    m(3, 1) + signo * m(fila, 1),
    m(3, 2) + signo * m(fila, 2),
    m(3, 3) + signo * m(fila, 3),
  ];
  return [plano(0, 1), plano(0, -1), plano(1, 1), plano(1, -1), plano(2, 1)];
}

/** Un trozo con las copias enteras, o con las que el corte parte por la mitad. */
export interface Trozo {
  readonly ventana: Ventana;
  readonly partidas: boolean;
}

/**
 * Un trozo de la retícula sin las copias que nadie va a ver, partido en tiras de filas. `caja` es lo que ocupa la
 * copia de la primera columna y la primera fila. Puede sobrar alguna; no falta ninguna que asome. Con `corte`, separa
 * las que quedan enteras de las que el plano toca, que hay que dibujar de otra manera.
 */
export function loQueAsoma(
  [columna, fila, columnas, filas]: Ventana,
  { desde, hasta }: Caja,
  [pasoX, pasoZ]: readonly [x: number, z: number],
  planos: readonly Plano[],
  corte: Plano | null = null,
): readonly Trozo[] {
  /** Entre qué columnas llega una tira al lado bueno de un plano: con algo, o con todo lo que ocupa cada copia. */
  const alcanza = (
    [a, b, c, d]: Plano,
    f0: number,
    f1: number,
    cual: (x: number, y: number) => number,
    holgura: number,
  ): readonly [number, number] => {
    const [z0, z1] = [f0 * pasoZ, (f1 - 1) * pasoZ];
    const llega =
      d +
      cual(a * desde[0], a * hasta[0]) +
      cual(b * desde[1], b * hasta[1]) +
      cual(c * desde[2], c * hasta[2]) +
      cual(c * z0, c * z1);
    const porColumna = a * pasoX;
    if (porColumna > 0) return [Math.ceil(-llega / porColumna - holgura), Infinity];
    if (porColumna < 0) return [-Infinity, Math.floor(-llega / porColumna + holgura)];
    return llega < 0 ? [Infinity, -Infinity] : [-Infinity, Infinity];
  };
  const partir = (f0: number, f1: number, hondo: number): readonly Trozo[] => {
    let [primera, ultima] = [columna, columna + columnas - 1];
    for (const plano of corte === null ? planos : [...planos, corte]) {
      const [desdeAqui, hastaAqui] = alcanza(plano, f0, f1, Math.max, HOLGURA);
      primera = Math.max(primera, desdeAqui);
      ultima = Math.min(ultima, hastaAqui);
    }
    if (ultima < primera) return [];
    const [e0, e1] = corte === null ? [primera, ultima] : alcanza(corte, f0, f1, Math.min, -HOLGURA);
    const [entera0, entera1] = [Math.max(e0, primera), Math.min(e1, ultima)];
    const enteras = Math.max(0, entera1 - entera0 + 1);
    const todas = ultima - primera + 1;
    if (enteras < todas * 0.8 && f1 - f0 > 1 && hondo > 0) {
      const medio = (f0 + f1) >> 1;
      return [...partir(f0, medio, hondo - 1), ...partir(medio, f1, hondo - 1)];
    }
    const trozo = (x0: number, x1: number, partidas: boolean): readonly Trozo[] =>
      x1 < x0 ? [] : [{ ventana: [x0, f0, x1 - x0 + 1, f1 - f0], partidas }];
    if (enteras === 0) return trozo(primera, ultima, true);
    return [
      ...trozo(primera, entera0 - 1, true),
      ...trozo(entera0, entera1, false),
      ...trozo(entera1 + 1, ultima, true),
    ];
  };
  const tiras = Math.min(filas, limitar(Math.round((columnas * filas) / POR_TIRA), 1, TIRAS));
  return Array.from({ length: tiras }, (_, i) =>
    partir(fila + Math.floor((i * filas) / tiras), fila + Math.floor(((i + 1) * filas) / tiras), PARTIR),
  ).flat();
}
/** Copias por tira, y cuántas tiras como mucho: cada una es un dibujo más. */
const POR_TIRA = 300;
const TIRAS = 8;
/** Cuántas veces se parte una tira que el corte cruza: ocho filas se quedan en una. */
const PARTIR = 5;
/** En copias: la tarjeta cuenta con menos cifras que nosotros. */
const HOLGURA = 0.05;
