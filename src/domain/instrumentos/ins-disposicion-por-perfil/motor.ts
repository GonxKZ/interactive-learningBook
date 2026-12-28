import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { compilada, lineasDeTodos, PRINCIPIO, saltosDe, tramoDesde } from './funcion.ts';
import type { Sitio, Tramo } from './funcion.ts';
import { describir, narrar } from './palabras.ts';
import { COSAS } from './perfil.ts';
import type { Pedido, Perfil } from './perfil.ts';
import { examinar, piezas } from './piezas.ts';

export interface Accion {
  readonly tipo: 'seguir';
}

export interface Configuracion {
  /** Con el que se compiló, o `null` si se compiló sin ninguno. */
  readonly perfil: Perfil | null;
  readonly pedido: Pedido;
}

export interface Estado extends Configuracion {
  /** Lo que se ha ejecutado, de salto en salto. */
  readonly tramos: readonly Tramo[];
  /** Por dónde se va a seguir. `null` cuando la función ha acabado. */
  readonly sitio: Sitio | null;
}

export type Hecho =
  | {
      readonly tipo: 'tramo';
      readonly tramo: Tramo;
      /** Cuando acaba, lo que ha costado en total. */
      readonly fin: { readonly saltos: number; readonly lineas: number } | null;
    }
  | { readonly tipo: 'acabada' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

function reducir(estado: Estado): Transicion<Estado, Suceso> {
  const { perfil, pedido, tramos, sitio } = estado;
  const tramo = sitio === null ? null : tramoDesde(compilada(perfil), sitio, pedido);
  if (tramo === null) return { estado, sucesos: [{ tipo: 'acabada', piezas: [] }] };
  const ahora: Estado = { ...estado, tramos: [...tramos, tramo], sitio: tramo.salto.adonde };
  return {
    estado: ahora,
    sucesos: [
      {
        ...{ tipo: 'tramo', tramo },
        fin:
          ahora.sitio === null
            ? { saltos: saltosDe(ahora.tramos), lineas: lineasDeTodos(ahora.tramos).length }
            : null,
        piezas: piezas().filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id))),
      },
    ],
  };
}

/** Si al pedido le pasa justo lo que el perfil dice que pasa casi siempre. */
const esElEsperado = (perfil: Perfil, pedido: Pedido): boolean =>
  COSAS.every((cosa) => pedido[cosa] === (perfil[cosa] === 99));

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-disposicion-por-perfil',
  iniciar: ({ perfil, pedido }) => ({ perfil, pedido, tramos: [], sitio: PRINCIPIO }),
  reducir,
  siguiente: ({ sitio }) => (sitio === null ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'cada tramo empieza donde llevó el salto de antes',
      seCumple: ({ tramos }) =>
        tramos.every(({ desde }, cual) => {
          const llega = cual === 0 ? PRINCIPIO : tramos[cual - 1]?.salto.adonde;
          return llega?.parte === desde.parte && llega.byte === desde.byte;
        }),
    },
    {
      nombre: 'el pedido que esperaba el perfil no da ningún salto',
      seCumple: ({ perfil, pedido, tramos }) =>
        perfil === null || !esElEsperado(perfil, pedido) || saltosDe(tramos) === 0,
    },
  ],
};
