/** Un programa evaluado paso a paso. Se ve en dos historias: por necesidad y de otra manera. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import { arrancar, darPaso, vivas } from './maquina.ts';
import type { Estado } from './maquina.ts';
import { examinar, piezas, todasLasPiezas } from './piezas.ts';
import { contar, loQueToca } from './textos.ts';

export type { Estado } from './maquina.ts';

export interface Configuracion {
  readonly programa: string;
  /** La `una` va siempre por necesidad, y la `otra`, como diga `rival`. */
  readonly papel: 'una' | 'otra';
  readonly rival: 'valor' | 'nombre';
}

export interface Accion {
  readonly tipo: 'seguir';
}

export interface Suceso {
  readonly texto: string;
  readonly piezas: readonly IdPieza[];
}

function reducir(antes: Estado): Transicion<Estado, Suceso> {
  const { estado, hechos } = darPaso(antes);
  if (hechos.length === 0)
    return {
      estado: antes,
      sucesos: [{ texto: 'Ya está hecho. Cambia el programa para repetir.', piezas: [] }],
    };
  const ids = new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)]);
  const cambiadas = [...ids].filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ texto: contar(antes, hechos, estado), piezas: cambiadas }] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-thunks-y-pereza',
  iniciar: ({ programa, papel, rival }) => arrancar(programa, papel === 'una' ? 'necesidad' : rival),
  reducir,
  siguiente: ({ acabado }) => (acabado ? null : { tipo: 'seguir' }),
  describir: (_, estado) => loQueToca(estado),
  narrar: ({ texto, piezas: cuales }) => (cuales.length === 0 ? { texto } : { texto, piezas: cuales }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'por valor no hay ninguna caja sin hacer',
      seCumple: ({ estrategia, cajas }) =>
        estrategia !== 'valor' || cajas.every(({ valor }) => valor !== null),
    },
    {
      nombre: 'una caja calculada no conserva las que necesitaba',
      seCumple: ({ cajas }) =>
        cajas.every(({ valor, entorno }) => valor === null || Object.keys(entorno).length === 0),
    },
    {
      nombre: 'solo quedan las cajas que todavía pueden hacer falta',
      seCumple: (estado) => vivas(estado).length === estado.cajas.length,
    },
  ],
};
