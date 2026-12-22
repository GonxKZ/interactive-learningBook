/** Cómo se lee el mapa de arriba abajo: qué región va en cada fila, de quién es y cuánto hueco queda entre dos. */
import type { Estado } from '#dominio/instrumentos/ins-mapa-del-proceso/instrumento.ts';
import type { Region } from '#dominio/instrumentos/ins-mapa-del-proceso/memoria.ts';
import { duenoDe, grupoDe } from '#dominio/instrumentos/ins-mapa-del-proceso/nombres.ts';
import type { Dueno } from '#dominio/instrumentos/ins-mapa-del-proceso/nombres.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

export interface Fila {
  readonly region: Region;
  /** `null` si el lector todavía no lo ha dicho. */
  readonly dueno: Dueno | null;
  /** Los bytes que no son de nadie hasta la región que va debajo. En la última, 0. */
  readonly hueco: number;
}

/** Las regiones, con las direcciones altas arriba. */
export function filasDe({ regiones, adivinar, nombrados }: Estado): readonly Fila[] {
  return regiones
    .map((region, lugar) => ({
      region,
      dueno: adivinar && !nombrados.includes(grupoDe(region)) ? null : duenoDe(region.id),
      hueco: lugar === 0 ? 0 : region.desde - (regiones[lugar - 1]?.hasta ?? 0),
    }))
    .toReversed();
}

const UNIDADES = ['KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB'] as const;

/** Lo que mide un hueco, en la unidad más grande en la que pasa de uno. Si se redondea, lo dice. */
export function anchoDe(bytes: number): string {
  let cuantos = bytes / 1024;
  let unidad = 0;
  while (cuantos >= 1024 && unidad < UNIDADES.length - 1) {
    cuantos /= 1024;
    unidad += 1;
  }
  const redondo = Math.round(cuantos);
  return `${redondo === cuantos ? '' : 'unos '}${numeroEscrito(redondo)} ${UNIDADES[unidad] ?? ''}`;
}

const PARTES: Readonly<Record<string, string>> = {
  '0': 'cabeceras',
  '1': 'código',
  '2': 'constantes',
  '3': 'datos',
  '3-cerrada': 'tablas',
  ceros: 'ceros',
  '0-resto': 'reserva',
  trabajo: 'trabajo',
  cache: 'lista',
  hilo: 'hilo',
  monton: 'montón',
  pila: 'pila',
  vvar: 'reloj',
  'vvar-reloj': 'relojes',
  vdso: 'vDSO',
  vsyscall: 'vsyscall',
};

/** En una palabra, qué hay en una región. El nombre entero está en su nota. */
export function queGuarda(id: string): string {
  return PARTES[id] ?? PARTES[id.replace(/^(?:programa|biblioteca|enlazador)-/u, '')] ?? id;
}

/** La primera región que sigue sin nombre, de abajo arriba, que es la que se pregunta si el lector no elige otra. */
export const porNombrar = (filas: readonly Fila[]): Region | undefined =>
  filas.findLast(({ dueno }) => dueno === null)?.region;

interface Franja {
  readonly arriba: number;
  readonly abajo: number;
}

/** Cuánto hay que correr el mapa, y nada más, para que se vea lo que ha cambiado. Si no cabe, desde su principio. */
export function asomar(corrida: number, { arriba, abajo }: Franja, alto: number): number {
  if (arriba < corrida || abajo - arriba > alto) return Math.max(0, arriba);
  return Math.max(corrida, abajo - alto);
}
