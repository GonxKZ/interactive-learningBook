/** El `wc` del capítulo: qué suma cada cuenta con cada letra, y en qué orden se miran según cómo esté escrito. */
export const PARTES = ['letras', 'lineas', 'palabras'] as const;
export type Parte = (typeof PARTES)[number];
export const MANERAS = ['a-mano', 'tres-vueltas', 'de-una-vez'] as const;
export type Manera = (typeof MANERAS)[number];

/** Lo que cabe en el dibujo, con los espacios y los saltos de línea. */
export const MAXIMO = 14;

const BLANCOS: ReadonlySet<string> = new Set([' ', '\n', '\t']);
export const esBlanco = (letra: string): boolean => BLANCOS.has(letra);
export const letrasDelTexto = (texto: string): readonly string[] => Array.from(texto);

/** Si después de mirar la letra que hay en un sitio se está dentro de una palabra. Antes de la primera, no. */
export const dentro = (letras: readonly string[], sitio: number): boolean =>
  sitio >= 0 && !esBlanco(letras[sitio] ?? ' ');

/** Lo que suma una cuenta al mirar la letra que hay en un sitio. */
export function suma(parte: Parte, letras: readonly string[], sitio: number): 0 | 1 {
  switch (parte) {
    case 'letras':
      return 1;
    case 'lineas':
      return letras[sitio] === '\n' ? 1 : 0;
    case 'palabras':
      return dentro(letras, sitio) && !dentro(letras, sitio - 1) ? 1 : 0;
  }
}

/** Una letra que se mira, y las cuentas que la miran. */
export interface Mirada {
  readonly sitio: number;
  readonly partes: readonly Parte[];
}
export function miradasDe(manera: Manera, cuantas: number): readonly Mirada[] {
  const sitios = Array.from({ length: cuantas }, (_, sitio) => sitio);
  return manera === 'tres-vueltas'
    ? PARTES.flatMap((parte) => sitios.map((sitio) => ({ sitio, partes: [parte] })))
    : sitios.map((sitio) => ({ sitio, partes: PARTES }));
}

/** Cuántas letras ha mirado ya una cuenta, si en total se han dado `dadas` miradas. */
export function vistasPor(parte: Parte, manera: Manera, cuantas: number, dadas: number): number {
  const antes = manera === 'tres-vueltas' ? PARTES.indexOf(parte) * cuantas : 0;
  return Math.min(cuantas, Math.max(0, dadas - antes));
}
/** Lo que lleva una cuenta después de mirar las `vistas` primeras letras. */
export const lleva = (parte: Parte, letras: readonly string[], vistas: number): number =>
  letras.slice(0, vistas).reduce((van, _, sitio) => van + suma(parte, letras, sitio), 0);

/** Lo que se midió en el capítulo por cada mil letras, en un texto de un millón. */
export const MEDIDAS: Readonly<Record<Manera, { readonly instrucciones: number; readonly lineas: number }>> =
  {
    'a-mano': { instrucciones: 12_450, lineas: 15.6 },
    'tres-vueltas': { instrucciones: 13_979, lineas: 31.3 },
    'de-una-vez': { instrucciones: 17_333, lineas: 15.6 },
  };
