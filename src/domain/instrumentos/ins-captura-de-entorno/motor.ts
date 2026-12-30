/** Un programa de L, paso a paso, con la pila y los enlaces por los que se comparten sus variables. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import { arrancar, darPaso, programaDe } from './ejecucion.ts';
import type { Estado } from './ejecucion.ts';
import { examinar, piezas, todasLasPiezas } from './piezas.ts';
import { anunciar, contar } from './textos.ts';

export type { Estado } from './ejecucion.ts';
export { leer } from './textos.ts';

export interface Configuracion {
  readonly fuente: string;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export interface Suceso {
  readonly texto: string;
  readonly piezas: readonly IdPieza[];
}

function describir(estado: Estado): string {
  const { hecho } = darPaso(estado);
  return hecho === null ? 'No queda nada que hacer' : anunciar(hecho);
}

function reducir(antes: Estado): Transicion<Estado, Suceso> {
  const { estado, hecho } = darPaso(antes);
  if (hecho === null)
    return {
      estado: antes,
      sucesos: [{ texto: 'El programa ya ha acabado. Cambia algo para volver a ejecutarlo.', piezas: [] }],
    };
  const ids = new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)]);
  const cambiadas = [...ids].filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ texto: contar(programaDe(antes), hecho), piezas: cambiadas }] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-captura-de-entorno',
  iniciar: ({ fuente }) => arrancar(fuente),
  reducir,
  siguiente: ({ acabado }) => (acabado ? null : { tipo: 'seguir' }),
  describir: (_, estado) => describir(estado),
  narrar: ({ texto, piezas: cuales }) => (cuales.length === 0 ? { texto } : { texto, piezas: cuales }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'un enlace abierto mira una ranura que existe',
      seCumple: ({ ejecucion: { nucleo } }) =>
        nucleo.celdas.every((celda) => celda.clase === 'cerrada' || celda.lugar < nucleo.pila.length),
    },
    {
      nombre: 'a cada ranura la mira un enlace como mucho',
      seCumple: ({ ejecucion: { nucleo } }) => {
        const miradas = nucleo.celdas.flatMap((celda) => (celda.clase === 'abierta' ? [celda.lugar] : []));
        return new Set(miradas).size === miradas.length;
      },
    },
    {
      nombre: 'cada enlace guarda el nombre de su variable',
      seCumple: ({ ejecucion: { nucleo }, nombres }) =>
        nombres.length === nucleo.celdas.length && nombres.every((nombre) => nombre !== ''),
    },
  ],
};
