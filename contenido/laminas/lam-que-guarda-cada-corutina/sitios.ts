/** Dónde va cada cosa: los cuatro planos en cuesta, los tableros que llevan encima y los renglones de cada tablero. */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Los planos ---- */

const CUESTA = 35;
const [SENO, COSENO] = [Math.sin((CUESTA * Math.PI) / 180), Math.cos((CUESTA * Math.PI) / 180)] as const;
/** Lo que se corre desde el medio, lo que sube desde el borde de delante y lo que sale del plano. */
export type EnElPlano = readonly [corre: number, sube: number, sale: number];
const desde = ([x, y, z]: V3, [corre, sube, sale]: EnElPlano): V3 => [
  x + corre,
  y + sube * SENO + sale * COSENO,
  z - sube * COSENO + sale * SENO,
];

/** De delante a atrás, lo hondo que es cada uno. */
const LARGO = { pagina: 1.9, delante: 4.9, detras: 8.2, programa: 4.5 } as const;
export type Plano = keyof typeof LARGO;
const PLANOS: readonly Plano[] = ['pagina', 'delante', 'detras', 'programa'];
/** Lo que hay entre un plano y el siguiente, hacia arriba y hacia atrás. */
const ESCALON = 0.35;
const PIES = PLANOS.reduce<Readonly<Record<Plano, V3>>>(
  (van, plano, i) => {
    const anterior = PLANOS[i - 1];
    if (anterior === undefined) return van;
    const [x, y, z] = desde(van[anterior], [0, LARGO[anterior], 0]);
    return { ...van, [plano]: [x, y + ESCALON, z - ESCALON] };
  },
  { pagina: [0, 0.3, 0], delante: [0, 0, 0], detras: [0, 0, 0], programa: [0, 0, 0] },
);
export const punto = (plano: Plano, en: EnElPlano): V3 => desde(PIES[plano], en);

/** Al separar las piezas, cada una se despega de su plano hacia quien mira, y las de fuera, además, hacia fuera. */
const hacia = (corre: number, sale: number, sube = 0): V3 => desde([0, 0, 0], [corre, sube, sale]);
const APARTE: Readonly<Record<string, V3>> = {
  programa: hacia(0, 0.6, 0.6),
  hilo: hacia(0, 0.3),
  puntero: hacia(0, 2),
  'pila-propia': hacia(0.6, 0.3),
  marcos: hacia(0.6, 1.1),
  registros: hacia(0.6, 1.9),
  'sin-usar': hacia(0.6, 1.1),
  trozo: hacia(-0.6, 0.9),
  generador: hacia(0, 0.9),
  delegado: hacia(0.6, 1.4),
  maquina: hacia(-0.6, 0.5),
  numero: hacia(-0.6, 1.7),
  vivas: hacia(-0.6, 1.1),
  escala: hacia(0, 0.6, -0.4),
};
export const loQueSeAparta = (pieza: string): V3 => APARTE[pieza] ?? [0, 0, 0];

/** Una caja tumbada en su plano. `en` es el centro de su base. */
export const enElPlano = (
  id: string,
  pieza: string | null,
  plano: Plano,
  en: EnElPlano,
  mide: V3,
  material: Material,
  mas: Mas = {},
): Solido =>
  caja(id, pieza, punto(plano, en), mide, material, {
    ...(pieza !== null && { aparte: loQueSeAparta(pieza) }),
    ...mas,
    giro: [CUESTA, 0, 0],
  });

/* ---- Los tableros ---- */

export const CUERPO = 1.15;
export const TABLA = 0.3;
export const FICHA = { alto: 1.3, grueso: 0.3 } as const;
const RENGLON = 1.42;
export const CLARO = { tinta: 'claro' } as const;
export const loQueMide = (texto: string, cuerpo = CUERPO, aire = 0.32): number =>
  anchoDeLetra(texto, cuerpo) + aire;
export const escrito = (texto: string, mas: Partial<Impreso> = {}, cuerpo = CUERPO): Mas =>
  texto === '' ? {} : { impresos: [{ ...letra(texto, cuerpo), ...mas }] };

/** Tres tableros a lo ancho, y lo que queda entre uno y otro. */
export const ANCHO = 9.8;
const ENTRE = 0.7;
export const COLUMNA = { izquierda: -(ANCHO + ENTRE), medio: 0, derecha: ANCHO + ENTRE } as const;
export const MITAD = 1.5 * ANCHO + ENTRE;
/** Lo que queda libre a cada lado de un renglón. */
const MARGEN = 0.12;
export const UTIL = ANCHO - 2 * MARGEN;

/** Lo que sube el medio de un renglón. El 0 es el de más arriba. */
export const alRenglon = (plano: 'delante' | 'detras', cual: number): number =>
  LARGO[plano] - 0.2 - FICHA.alto / 2 - cual * RENGLON;
/** Lo que ocupa un tablero que va de un renglón a otro. */
export const deRenglonARenglon = (
  plano: 'delante' | 'detras',
  primero: number,
  ultimo: number,
): readonly [medio: number, largo: number] => {
  const [arriba, abajo] = [alRenglon(plano, primero), alRenglon(plano, ultimo)];
  return [(arriba + abajo) / 2, arriba - abajo + FICHA.alto + 0.2];
};
export const hastaAbajo = (plano: Plano): readonly [medio: number, largo: number] => [
  LARGO[plano] / 2,
  LARGO[plano] - 0.2,
];

/* ---- La mesa ---- */

/** Cada plano es un atril tan ancho como la lámina, y detrás se levanta el siguiente. */
export const laMesa: readonly Solido[] = PLANOS.flatMap((plano) => {
  const [, y, z] = PIES[plano];
  const [, , fondo] = punto('programa', [0, LARGO.programa, 0]);
  return [
    enElPlano(
      `mesa/${plano}`,
      null,
      plano,
      [0, LARGO[plano] / 2, -0.3],
      [2 * MITAD + 0.8, 0.3, LARGO[plano] + 0.1],
      'carton',
      { canto: 0.08 },
    ),
    caja(
      `mesa/${plano}/pie`,
      null,
      [0, 0, (z - 0.3 + fondo) / 2],
      [2 * MITAD + 0.6, y - 0.28, z - 0.3 - fondo],
      'carton',
      { canto: 0.08, tono: -0.12 },
    ),
  ];
});
