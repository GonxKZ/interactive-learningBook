/**
 * La arena: un puntero que avanza. Pedir es sumar y liberar un bloque suelto no hace nada; se libera
 * todo junto, llevando el puntero al principio (Hanson 1988).
 */
import { redondear } from './terreno.ts';
import type { Asignador, IdDeBloque, Movimiento, Trozo } from './terreno.ts';

const ALINEACION = 16;

interface BloqueDeArena {
  readonly id: IdDeBloque;
  readonly desde: number;
  readonly bytes: number;
  readonly vivo: boolean;
}

export interface EstadoDeArena {
  readonly clase: 'arena';
  readonly terreno: number;
  /** Primer byte que no se ha entregado. */
  readonly avance: number;
  readonly bloques: readonly BloqueDeArena[];
}

export const crearArena = (terreno: number): EstadoDeArena => ({
  clase: 'arena',
  terreno,
  avance: 0,
  bloques: [],
});

/** Lleva el puntero al principio: libera todos los bloques a la vez, vivos o no. */
export function rebobinar(estado: EstadoDeArena): readonly Movimiento<EstadoDeArena>[] {
  return [
    {
      estado: { ...estado, avance: 0, bloques: [] },
      hecho: {
        tipo: 'rebobina',
        bloques: estado.bloques.filter(({ vivo }) => vivo).length,
        bytes: estado.avance,
      },
    },
  ];
}

export const arena: Asignador<EstadoDeArena> = {
  pedir: (estado, { id, bytes }) => {
    const desde = redondear(estado.avance, ALINEACION);
    if (desde + bytes > estado.terreno) {
      const mayor = Math.max(0, estado.terreno - desde);
      const libres = estado.terreno - estado.avance;
      return [
        {
          estado,
          hecho: {
            tipo: 'no-cabe',
            id,
            pedidos: bytes,
            necesita: bytes,
            libres,
            mayor,
            porque: 'sin-sitio',
          },
        },
      ];
    }
    return [
      {
        estado: {
          ...estado,
          avance: desde + bytes,
          bloques: [...estado.bloques, { id, desde, bytes, vivo: true }],
        },
        hecho: { tipo: 'entrega', id, desde, bytes, cabecera: 0, pedidos: bytes },
      },
    ];
  },
  liberar: (estado, id) => {
    const bloque = estado.bloques.find((uno) => uno.id === id && uno.vivo);
    if (bloque === undefined) return [{ estado, hecho: { tipo: 'no-lo-tiene', id, porque: 'no-existe' } }];
    return [
      {
        estado: {
          ...estado,
          bloques: estado.bloques.map((uno) => (uno === bloque ? { ...uno, vivo: false } : uno)),
        },
        hecho: { tipo: 'muere', id, desde: bloque.desde, bytes: bloque.bytes },
      },
    ];
  },
  trozos: ({ terreno, avance, bloques }) => {
    const trozos: Trozo[] = [];
    let hasta = 0;
    for (const { id, desde, bytes, vivo } of bloques) {
      if (desde > hasta) {
        trozos.push({ clase: 'gestion', uso: 'alineacion', desde: hasta, bytes: desde - hasta });
      }
      trozos.push(
        vivo
          ? { clase: 'bloque', id, desde, bytes, cabecera: 0, pedidos: bytes }
          : { clase: 'muerto', id, desde, bytes },
      );
      hasta = desde + bytes;
    }
    return avance === terreno
      ? trozos
      : [...trozos, { clase: 'hueco', desde: avance, bytes: terreno - avance }];
  },
  mayorPeticion: ({ terreno, avance }) => Math.max(0, terreno - redondear(avance, ALINEACION)),
  alineacion: () => ALINEACION,
};
