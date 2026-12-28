/** Qué se ve en cada casilla. Dónde va lo decide la hoja de estilos, que las reparte en filas de 8 o de 16. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  distanciasDe,
  esPrimero,
  idDeHilo,
  recogidos,
} from '#dominio/instrumentos/ins-tres-procesadores-en-una-maquina/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-tres-procesadores-en-una-maquina/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export interface Casilla {
  readonly numero: number;
  readonly id: IdPieza;
  /** Cuántos números lleva sumados. */
  readonly lleva: number;
  /** El primero de su subgrupo. */
  readonly primero: boolean;
  /** Su número lo lleva ya el primero, así que llegará al total. */
  readonly recogido: boolean;
  /** Lo estaba también antes de este paso. */
  readonly yaRecogido: boolean;
  /** Ha pedido el dato de un hilo que no existe. */
  readonly sinRespuesta: boolean;
  /** El total está hecho y su número no está. */
  readonly perdido: boolean;
}

/** Los hilos, partidos en subgrupos. */
export function subgruposDe(estado: Estado, anterior: Estado | null): readonly (readonly Casilla[])[] {
  const { configuracion, hilos, vueltas, total } = estado;
  const ahora = new Set(recogidos(estado));
  const antes = new Set(recogidos(anterior ?? estado));
  const casillas = hilos.map(({ lleva, pide }, numero): Casilla => ({
    numero,
    id: idDeHilo(numero),
    lleva: lleva.length,
    primero: esPrimero(numero, configuracion),
    recogido: ahora.has(numero),
    yaRecogido: antes.has(numero),
    sinRespuesta: vueltas > 0 && total === null && pide === null,
    perdido: total !== null && !total.includes(numero),
  }));
  return casillas
    .filter(({ primero }) => primero)
    .map(({ numero }) => casillas.slice(numero, numero + configuracion.ancho));
}

export interface Vuelta {
  readonly distancia: number;
  readonly cuando: 'falta' | 'ahora' | 'hecha';
  /** Ya se ha visto que en el subgrupo no hay nadie a esa distancia. */
  readonly enVano: boolean;
}

export const vueltasDe = ({ configuracion, vueltas, total }: Estado): readonly Vuelta[] =>
  distanciasDe(configuracion).map((distancia, lugar) => ({
    distancia,
    cuando: lugar >= vueltas ? 'falta' : lugar === vueltas - 1 && total === null ? 'ahora' : 'hecha',
    enVano: lugar < vueltas && distancia >= configuracion.ancho,
  }));

/** Solo se ve viajar lo que va al primero de cada subgrupo, que es lo que acabará en el total. */
export function viajesDe(estado: Estado, anterior: Estado): readonly Viaje[] {
  const { configuracion, hilos, total } = estado;
  return hilos.flatMap(({ lleva, pide }, numero): readonly Viaje[] => {
    if (!esPrimero(numero, configuracion)) return [];
    if (total !== null) return [{ desde: idDeHilo(numero), hacia: 'total', que: String(lleva.length) }];
    if (pide === null) return [];
    return [
      {
        desde: idDeHilo(pide),
        hacia: idDeHilo(numero),
        que: String(anterior.hilos[pide]?.lleva.length ?? 0),
      },
    ];
  });
}
