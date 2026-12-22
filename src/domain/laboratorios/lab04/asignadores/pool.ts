/**
 * El pool: el terreno cortado en casillas iguales. Las libres forman una lista guardada dentro de ellas
 * mismas, así que pedir es quitar la primera y liberar es ponerla.
 */
import type { Asignador, IdDeBloque, Trozo } from './terreno.ts';

export interface EstadoDePool {
  readonly clase: 'pool';
  readonly terreno: number;
  /** Lo que mide cada casilla, múltiplo de 16. */
  readonly casilla: number;
  /** Las libres, por su número: la primera es la próxima que se entrega. */
  readonly libres: readonly number[];
  readonly bloques: readonly {
    readonly id: IdDeBloque;
    readonly indice: number;
    readonly pedidos: number;
  }[];
}

export function crearPool(terreno: number, casilla: number): EstadoDePool {
  const cuantas = Math.floor(terreno / casilla);
  return {
    clase: 'pool',
    terreno,
    casilla,
    libres: Array.from({ length: cuantas }, (_, indice) => indice),
    bloques: [],
  };
}

export const pool: Asignador<EstadoDePool> = {
  pedir: (estado, { id, bytes }) => {
    const { casilla, libres, bloques } = estado;
    const [indice, ...resto] = libres;
    if (bytes > casilla || indice === undefined) {
      return [
        {
          estado,
          hecho: {
            tipo: 'no-cabe',
            id,
            pedidos: bytes,
            necesita: bytes,
            libres: libres.length * casilla,
            mayor: indice === undefined ? 0 : casilla,
            porque: bytes > casilla ? 'talla' : 'sin-sitio',
          },
        },
      ];
    }
    return [
      {
        estado: { ...estado, libres: resto, bloques: [...bloques, { id, indice, pedidos: bytes }] },
        hecho: {
          tipo: 'entrega',
          id,
          desde: indice * casilla,
          bytes: casilla,
          cabecera: 0,
          pedidos: bytes,
        },
      },
    ];
  },
  liberar: (estado, id) => {
    const bloque = estado.bloques.find((uno) => uno.id === id);
    if (bloque === undefined) return [{ estado, hecho: { tipo: 'no-lo-tiene', id, porque: 'no-existe' } }];
    const { casilla } = estado;
    return [
      {
        estado: {
          ...estado,
          libres: [bloque.indice, ...estado.libres],
          bloques: estado.bloques.filter((uno) => uno !== bloque),
        },
        hecho: { tipo: 'suelta', id, desde: bloque.indice * casilla, bytes: casilla },
      },
    ];
  },
  trozos: ({ terreno, casilla, bloques }) => {
    const cuantas = Math.floor(terreno / casilla);
    const casillas = Array.from({ length: cuantas }, (_, indice): Trozo => {
      const suyo = bloques.find((bloque) => bloque.indice === indice);
      const sitio = { desde: indice * casilla, bytes: casilla };
      return suyo === undefined
        ? { clase: 'hueco', ...sitio }
        : { clase: 'bloque', id: suyo.id, ...sitio, cabecera: 0, pedidos: suyo.pedidos };
    });
    const hasta = cuantas * casilla;
    return hasta === terreno
      ? casillas
      : [...casillas, { clase: 'gestion', uso: 'sobra', desde: hasta, bytes: terreno - hasta }];
  },
  mayorPeticion: ({ casilla, libres }) => (libres.length > 0 ? casilla : 0),
  alineacion: () => 16,
};
