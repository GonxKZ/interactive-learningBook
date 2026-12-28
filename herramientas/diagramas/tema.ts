/** Las tintas de los diagramas: las del libro, en claro y en oscuro, escritas como las entiende cualquier visor. */

export type Volumen = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Tinta =
  | 'papel'
  | 'elevado'
  | 'hundido'
  | 'tinta'
  | 'secundaria'
  | 'linea'
  | 'firme'
  | 'acento'
  | 'suave'
  | 'sobre'
  | 'sombra'
  | `v${Volumen}`
  | `v${Volumen}suave`;

export type Tema = 'claro' | 'oscuro';
type Lch = readonly [luz: number, croma: number, tono: number];

const LIMITE = 0.0031308;
/** Un color OKLCH en `#rrggbb`. Lo que se sale de lo que enseña una pantalla corriente se queda en el borde. */
export function deOklch([luz, croma, tono]: Lch): string {
  const angulo = (tono * Math.PI) / 180;
  const [a, b] = [croma * Math.cos(angulo), croma * Math.sin(angulo)];
  const l = (luz + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (luz - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (luz - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lineal = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return `#${lineal
    .map((canal) => (canal <= LIMITE ? 12.92 * canal : 1.055 * canal ** (1 / 2.4) - 0.055))
    .map((canal) => Math.round(Math.min(1, Math.max(0, canal)) * 255))
    .map((canal) => canal.toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Los tonos de `src/ui/estilo/tokens.css`: cada volumen tiene el suyo. */
const TONOS: Readonly<Record<Volumen, number>> = {
  1: 155,
  2: 255,
  3: 75,
  4: 30,
  5: 315,
  6: 205,
  7: 5,
  8: 120,
};
const DEL_LIBRO = 255;

const BASE: Readonly<Record<Tema, Readonly<Record<Exclude<Tinta, `v${string}`>, Lch>>>> = {
  claro: {
    papel: [0.977, 0.005, 95],
    elevado: [0.995, 0.003, 95],
    hundido: [0.945, 0.008, 95],
    tinta: [0.26, 0.015, 265],
    secundaria: [0.43, 0.014, 265],
    linea: [0.86, 0.008, 95],
    firme: [0.62, 0.012, 265],
    acento: [0.47, 0.078, DEL_LIBRO],
    suave: [0.92, 0.035, DEL_LIBRO],
    sobre: [0.985, 0.005, 95],
    sombra: [0.4, 0.02, 80],
  },
  oscuro: {
    papel: [0.205, 0.008, 265],
    elevado: [0.26, 0.011, 265],
    hundido: [0.17, 0.008, 265],
    tinta: [0.92, 0.008, 90],
    secundaria: [0.82, 0.01, 90],
    linea: [0.36, 0.01, 265],
    firme: [0.58, 0.012, 265],
    acento: [0.8, 0.1, DEL_LIBRO],
    suave: [0.33, 0.05, DEL_LIBRO],
    sobre: [0.19, 0.02, DEL_LIBRO],
    sombra: [0.05, 0.005, 265],
  },
};

const esDeVolumen = (tinta: string): tinta is `v${Volumen}` | `v${Volumen}suave` =>
  /^v[1-8](?:suave)?$/u.test(tinta);

export function color(tema: Tema, tinta: Tinta): string {
  if (!esDeVolumen(tinta)) return deOklch(BASE[tema][tinta]);
  const numero = VOLUMENES.find((uno) => tinta[1] === String(uno)) ?? 1;
  const tono = TONOS[numero];
  if (tinta.endsWith('suave')) return deOklch(tema === 'claro' ? [0.9, 0.045, tono] : [0.32, 0.045, tono]);
  return deOklch(tema === 'claro' ? [0.47, 0.078, tono] : [0.8, 0.1, tono]);
}

export const VOLUMENES: readonly Volumen[] = [1, 2, 3, 4, 5, 6, 7, 8];
