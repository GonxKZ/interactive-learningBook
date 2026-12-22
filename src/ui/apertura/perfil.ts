/**
 * El perfil de la inmersión: hasta dónde se baja en cada momento, dibujado como un corte geológico.
 *
 * En horizontal, los segundos de la película. En vertical, lo que mide el cuadro de lado a lado, en escala
 * logarítmica: cada raya es diez veces más pequeña que la de encima. No se dibuja a mano: se le pregunta a la película.
 */
import { cuadro, T } from './pelicula.ts';

export interface Estrato {
  readonly nombre: string;
  /** Lo que mide de lado a lado lo más ancho que se ve en él, en metros. */
  readonly desde: number;
}

/** De arriba abajo. Cada estrato llega hasta donde empieza el siguiente. */
export const ESTRATOS: readonly Estrato[] = [
  { nombre: 'mesa', desde: 10 },
  { nombre: 'placa', desde: 0.3 },
  { nombre: 'módulo', desde: 0.15 },
  { nombre: 'chip', desde: 0.03 },
  { nombre: 'banco', desde: 2e-3 },
  { nombre: 'tesela', desde: 6e-5 },
  { nombre: 'celdas', desde: 3e-6 },
  { nombre: 'cristal', desde: 4e-8 },
];
const FONDO = 5e-9;

export interface Perfil {
  readonly ancho: number;
  readonly alto: number;
  readonly inicio: number;
  readonly fin: number;
  readonly puntos: readonly (readonly [x: number, y: number])[];
}

export const xDe = ({ ancho, inicio, fin }: Perfil, t: number): number =>
  ((t - inicio) / (fin - inicio)) * ancho;
export const tDe = ({ ancho, inicio, fin }: Perfil, x: number): number =>
  inicio + (Math.min(ancho, Math.max(0, x)) / ancho) * (fin - inicio);
/** La altura a la que cae un tamaño, en metros. */
export const yDe = ({ alto }: Pick<Perfil, 'alto'>, metros: number): number => {
  const arriba = Math.log10(ESTRATOS[0]?.desde ?? 1);
  return ((arriba - Math.log10(metros)) / (arriba - Math.log10(FONDO))) * alto;
};

export function perfil(ancho: number, alto: number, pasos = 240): Perfil {
  const vacio: Perfil = { ancho, alto, inicio: 0, fin: T.fin, puntos: [] };
  return {
    ...vacio,
    puntos: Array.from({ length: pasos + 1 }, (_, i) => {
      const t = (i / pasos) * T.fin;
      return [xDe(vacio, t), yDe(vacio, cuadro(t).ancho)] as const;
    }),
  };
}

const SUBIDO: Readonly<Record<string, string>> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};
export const exponente = (n: number): string =>
  Array.from(String(n), (cifra) => SUBIDO[cifra] ?? cifra).join('');

const UNIDADES = [
  [1, 'm'],
  [1e-2, 'cm'],
  [1e-3, 'mm'],
  [1e-6, 'µm'],
  [0, 'nm'],
] as const;
/** Un tamaño con dos cifras y su unidad, como se escribe en español: «1,3 µm». */
export function medida(metros: number): string {
  const [, unidad] = UNIDADES.find(([desde]) => metros >= desde * 0.9995) ?? [0, 'nm'];
  const valor = metros / { m: 1, cm: 1e-2, mm: 1e-3, µm: 1e-6, nm: 1e-9 }[unidad];
  const cifras = valor >= 9.95 ? 0 : 1;
  return `${valor.toFixed(cifras).replace('.', ',').replace(/,0$/u, '')} ${unidad}`;
}
