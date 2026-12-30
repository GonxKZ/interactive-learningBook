/**
 * Qué se dibuja de un banco de 32 768 filas: las que están en juego, en su orden, con un corte donde se saltan
 * otras. Los estados y los tiempos son los del motor.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelBanco } from '#dominio/instrumentos/ins-banco-de-dram/instrumento.ts';
import {
  FILAS,
  FILAS_POR_SUBARRAY,
  UMBRAL,
  subarrayDe,
  vecinasDe,
} from '#dominio/instrumentos/ins-banco-de-dram/motor.ts';
import { filaDeMas } from '#dominio/instrumentos/ins-banco-de-dram/piezas.ts';
import type {
  Accion,
  Atendida,
  Configuracion,
  Estado,
  Tiempos,
} from '#dominio/instrumentos/ins-banco-de-dram/tipos.ts';

export const nombreDelBufer = ({ bufer }: Pick<Configuracion, 'bufer'>, fila: number): IdPieza =>
  bufer === 'uno-por-banco' ? 'bufer' : `bufer-${subarrayDe(fila)}`;

export interface FilaDibujada {
  readonly id: IdPieza;
  readonly fila: number;
  readonly abierta: boolean;
  /** Es una de las que abre sin descanso el programa que golpea. */
  readonly golpea: boolean;
  /** Lo que lleva recibido, de 0 a 1 sobre lo que la estropea. `null` si aquí nadie golpea. */
  readonly golpes: number | null;
  readonly rota: boolean;
  /** Si entre la de encima y ella hay otras que no se dibujan. */
  readonly corte: boolean;
}

/** Las filas que comparten un búfer. */
export interface Bloque {
  readonly bufer: IdPieza;
  readonly llena: boolean;
  readonly filas: readonly FilaDibujada[];
  /** Si después de la última hay otras que no se dibujan. */
  readonly corte: boolean;
}

/** Los números de las filas en juego, de menor a mayor: son las que el motor da como partes del banco. */
const filasDe = (estado: Estado): readonly number[] =>
  (mesaDelBanco.motor.examinar(estado, 'banco')?.partes ?? []).flatMap((id) =>
    id.startsWith('fila-') ? [Number(id.slice('fila-'.length))] : [],
  );

export function bloquesDe(estado: Estado): readonly Bloque[] {
  const { configuracion, abiertas, golpes, estropeadas } = estado;
  const { golpeo } = configuracion;
  const porBufer = new Map<IdPieza, number[]>();
  for (const fila of filasDe(estado)) {
    const suyo = nombreDelBufer(configuracion, fila);
    porBufer.set(suyo, [...(porBufer.get(suyo) ?? []), fila]);
  }
  return [...porBufer].map(([bufer, filas]): Bloque => {
    const [primera = 0] = filas;
    const deTodoElBanco = configuracion.bufer === 'uno-por-banco';
    const empieza = deTodoElBanco ? 0 : subarrayDe(primera) * FILAS_POR_SUBARRAY;
    const acaba = deTodoElBanco ? FILAS : empieza + FILAS_POR_SUBARRAY;
    return {
      bufer,
      llena: abiertas.some(({ fila }) => filas.includes(fila)),
      corte: (filas.at(-1) ?? 0) < acaba - 1,
      filas: filas.map((fila, lugar) => {
        const golpea = golpeo?.filas.includes(fila) === true;
        const recibidos = golpes.find((golpe) => golpe.fila === fila)?.cuantos ?? 0;
        return {
          id: `fila-${fila}`,
          fila,
          abierta: abiertas.some((abierta) => abierta.fila === fila),
          golpea,
          golpes: golpeo === null || golpea ? null : Math.min(1, recibidos / UMBRAL),
          rota: estropeadas.includes(fila),
          corte: (filas[lugar - 1] ?? empieza - 1) !== fila - 1,
        };
      }),
    };
  });
}

/** Lo más que puede tardar una petición: esperar a que la otra fila se rellene, cerrarla, abrir la suya y leer. */
const loPeor = ({ abrir, leer, cerrar, rellenar }: Tiempos): number =>
  Math.max(0, rellenar - abrir) + cerrar + abrir + leer;

/** Lo que mide la barra de una petición atendida, de 0 a 1. */
export const altoDe = ({ configuracion }: Pick<Estado, 'configuracion'>, { tardo }: Atendida): number =>
  Math.min(1, tardo / loPeor(configuracion.tiempos));

/** En qué se le va el tiempo a una petición, por orden. */
export interface Tramo {
  readonly que: 'espera' | 'cierra' | 'abre' | 'lee';
  readonly ns: number;
}

/** Leer siempre hace falta. Si no hay fila abierta hay que abrir la suya, y si la hay de otro, antes se cierra. */
export function tramosDe(
  { configuracion: { tiempos } }: Pick<Estado, 'configuracion'>,
  { caso, tardo }: Pick<Atendida, 'caso' | 'tardo'>,
): readonly Tramo[] {
  const suyos: readonly Tramo[] = [
    ...(caso === 'conflicto' ? [{ que: 'cierra', ns: tiempos.cerrar } as const] : []),
    ...(caso === 'acierto' ? [] : [{ que: 'abre', ns: tiempos.abrir } as const]),
    { que: 'lee', ns: tiempos.leer },
  ];
  const espera = tardo - suyos.reduce((suma, { ns }) => suma + ns, 0);
  return espera > 0 ? [{ que: 'espera', ns: espera }, ...suyos] : suyos;
}

/** Lo que falta para el próximo repaso, y qué parte de la espera ha pasado ya. `null` si no se repasa. */
export function repasoDe({
  configuracion: { refresco },
  proximoRepaso,
  momento,
}: Estado): { readonly falta: number; readonly pasado: number } | null {
  if (refresco === null || proximoRepaso === null) return null;
  const falta = Math.max(0, proximoRepaso - momento);
  return { falta, pasado: 1 - Math.min(1, falta / refresco.cada) };
}

/** Las que se golpean y a quién, para que se vea de dónde sale el daño. */
export const golpeadas = (filas: readonly number[]): readonly (readonly [number, number])[] =>
  filas.flatMap((fila) =>
    vecinasDe(fila)
      .filter((vecina) => !filas.includes(vecina))
      .map((vecina) => [fila, vecina] as const),
  );

/** Con una cola corta se pueden pedir más líneas: de las filas que ya están, y de una que nadie ha pedido. */
export function acciones(estado: Estado): readonly Accion[] {
  const deMas = filaDeMas(estado.configuracion);
  if (deMas === null) return [];
  return [...new Set([...estado.configuracion.cola, deMas])]
    .sort((una, otra) => una - otra)
    .map((fila): Accion => ({ tipo: 'pedir', fila }))
    .filter((accion) => mesaDelBanco.motor.reducir(estado, accion).estado !== estado);
}
