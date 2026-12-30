/** Qué se ve en cada carril. Dónde va cada columna lo decide la hoja de estilos. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { funcionDeFallo, idDeLetra, idDePatron } from '#dominio/instrumentos/ins-kmp-paso-a-paso/motor.ts';
import type { Carril, Estado, Manera } from '#dominio/instrumentos/ins-kmp-paso-a-paso/motor.ts';

/** Lo que le ha pasado a una letra en la última mirada. */
export type Ahora = 'casa' | 'falla';

export interface LetraDelTexto {
  readonly id: IdPieza;
  readonly letra: string;
  readonly veces: number;
  readonly ahora: Ahora | undefined;
}

export interface LetraDelPatron {
  readonly letra: string;
  /** `sabida`: casa y no se ha mirado en este sitio. */
  readonly como: Ahora | 'casaba' | 'sabida' | 'sin-mirar';
  /** Cuántas siguen valiendo si falla esta. Solo con KMP. */
  readonly quedan: string | null;
}

export interface CarrilDibujado {
  readonly manera: Manera;
  readonly texto: readonly LetraDelTexto[];
  readonly patron: readonly LetraDelPatron[];
  readonly idDelPatron: IdPieza;
  readonly sitio: number;
  readonly sitioDeAntes: number;
  readonly fin: Carril['fin'];
}

function comoEsta(
  { manera, casan, sabidas, ultima }: Carril,
  largo: number,
  j: number,
): LetraDelPatron['como'] {
  if (ultima?.casilla === j) return ultima.casa ? 'casa' : 'falla';
  if (j < sabidas) return 'sabida';
  return (manera === 'horspool' ? j >= largo - casan : j < casan) ? 'casaba' : 'sin-mirar';
}

/** Con un signo menos de verdad, que mide lo que una cifra. */
const conSigno = (numero: number): string => (numero < 0 ? `−${String(-numero)}` : String(numero));

export function carrilesDe(
  { configuracion, carriles }: Estado,
  anterior: Estado | null,
): readonly CarrilDibujado[] {
  const patron = Array.from(configuracion.patron);
  const fallo = funcionDeFallo(configuracion.patron);
  return carriles.map((carril, i) => ({
    manera: carril.manera,
    texto: Array.from(configuracion.texto).map((letra, lugar) => ({
      id: idDeLetra(carril.manera, lugar),
      letra,
      veces: carril.miradas[lugar] ?? 0,
      ahora: carril.ultima?.letra === lugar ? (carril.ultima.casa ? 'casa' : 'falla') : undefined,
    })),
    patron: patron.map((letra, j) => ({
      letra,
      como: comoEsta(carril, patron.length, j),
      quedan: carril.manera === 'kmp' ? conSigno(fallo[j] ?? 0) : null,
    })),
    idDelPatron: idDePatron(carril.manera),
    sitio: carril.sitio,
    sitioDeAntes: anterior?.carriles[i]?.sitio ?? carril.sitio,
    fin: carril.fin,
  }));
}
