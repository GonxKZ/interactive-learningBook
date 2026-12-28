/** Las casillas de ocho en ocho trozos y las ventanas que se han mirado. Todo sale del estado: aquí solo se junta. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  caben,
  CASILLAS,
  clavesDe,
  MAYOR,
  PISOS,
  TROZO,
} from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import type { Casilla, Estado } from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import type { Suceso } from '#dominio/instrumentos/ins-archivo-ordenado/motor.ts';

export interface CasillaDibujada {
  readonly clave: Casilla;
  /** De cero a uno, para que se vea que van de menor a mayor. */
  readonly alto: number;
  /** Se ha escrito en la última que ha entrado, o estaba en la ventana que se ha repartido. */
  readonly tocada: boolean;
  /** Es la que acaba de entrar. */
  readonly nueva: boolean;
}

export interface TrozoDibujado {
  readonly id: IdPieza;
  readonly casillas: readonly CasillaDibujada[];
}

export const idDeTrozo = (casilla: number): IdPieza => `array/trozo-${Math.floor(casilla / TROZO)}`;

/** La clave que acaba de entrar, si en este paso ha entrado alguna. */
export const laQueEntra = (sucesos: readonly Suceso[]): number | null =>
  sucesos.findLast((suceso) => suceso.tipo === 'metida')?.clave ?? null;

export function trozos({ casillas, ultima }: Estado, sucesos: readonly Suceso[]): readonly TrozoDibujado[] {
  const nueva = laQueEntra(sucesos);
  const dibujadas = casillas.map((clave, donde) => ({
    clave,
    alto: clave === null ? 0 : (clave + 1) / (MAYOR + 1),
    tocada: ultima !== null && donde >= ultima.desde && donde < ultima.desde + ultima.cuantas,
    nueva: clave !== null && clave === nueva,
  }));
  return Array.from({ length: CASILLAS / TROZO }, (_, cual) => ({
    id: idDeTrozo(cual * TROZO),
    casillas: dibujadas.slice(cual * TROZO, (cual + 1) * TROZO),
  }));
}

export interface VentanaMirada {
  readonly cuantas: number;
  readonly como: 'llena' | 'repartida' | 'sin-mirar';
  /** Las claves que tiene ahora, en la que se ha repartido. */
  readonly tiene: number;
  readonly caben: number;
}

/** Las cuatro ventanas, de menor a mayor. Se reparte la primera con sitio, y las de antes estaban llenas. */
export function ventanas({ casillas, ultima }: Estado, sucesos: readonly Suceso[]): readonly VentanaMirada[] {
  const noCabe = sucesos.some(({ tipo }) => tipo === 'lleno');
  const como = (cuantas: number): VentanaMirada['como'] => {
    if (noCabe) return 'llena';
    if (ultima === null || cuantas > ultima.cuantas) return 'sin-mirar';
    return cuantas === ultima.cuantas ? 'repartida' : 'llena';
  };
  const tiene =
    ultima === null ? 0 : clavesDe(casillas.slice(ultima.desde, ultima.desde + ultima.cuantas)).length;
  return Array.from({ length: PISOS + 1 }, (_, piso) => {
    const cuantas = TROZO * 2 ** piso;
    return { cuantas, como: como(cuantas), tiene, caben: caben(piso) };
  });
}

/** Cuántos elementos se han escrito por cada uno que ha entrado, con un decimal. */
export const porCadaUna = ({ movidas, metidas }: Estado): number =>
  metidas === 0 ? 0 : Math.round((10 * movidas) / metidas) / 10;
