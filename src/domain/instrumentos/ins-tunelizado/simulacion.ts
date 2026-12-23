/** La historia de un cuerpo que va hacia una pared. Cada vez que se le mira es un paso. */
import {
  deDondeSale,
  estaPegado,
  loQueAvanza,
  mirar,
  saleDetras,
  siguienteSitio,
  trozosPorPaso,
} from './trayecto.ts';
import type { Configuracion } from './trayecto.ts';

export type Fase =
  /** Va por el aire. */
  | { readonly tipo: 'vuela' }
  /** Se le ha visto metido en la pared, y falta sacarlo. */
  | { readonly tipo: 'dentro'; readonly porDelante: number; readonly porDetras: number }
  /** Se ha quedado delante, o tocando una de las dos caras. */
  | { readonly tipo: 'parado'; readonly cara: 1 | 2 | null }
  | { readonly tipo: 'al-otro-lado'; readonly sacado: boolean };

export interface Estado {
  readonly configuracion: Configuracion;
  readonly x: number;
  readonly fase: Fase;
  /** Todos los sitios en los que se ha mirado. El primero es el de salida. */
  readonly miradas: readonly [number, ...number[]];
}

export type Lance =
  /** No toca nada. */
  | { readonly tipo: 'nada'; readonly avanza: number }
  | { readonly tipo: 'cara'; readonly cual: 1 | 2; readonly avanza: number }
  | {
      readonly tipo: 'dentro';
      readonly porDelante: number;
      readonly porDetras: number;
      readonly avanza: number;
    }
  | { readonly tipo: 'sacado'; readonly detras: boolean; readonly cuanto: number }
  /** Solo ha avanzado el hueco que tenía delante. */
  | { readonly tipo: 'frenado'; readonly avanza: number; readonly queria: number }
  | { readonly tipo: 'pasado'; readonly avanza: number }
  | { readonly tipo: 'nada-que-hacer' };

export interface Paso {
  readonly estado: Estado;
  readonly lance: Lance;
}

/** En qué paso de la simulación se hizo una mirada, si en cada uno se mira una vez por trozo. */
export const pasoDe = (configuracion: Configuracion, mirada: number): number =>
  Math.ceil(mirada / trozosPorPaso(configuracion));

export function empezar(configuracion: Configuracion): Estado {
  const x = deDondeSale(configuracion);
  return { configuracion, x, fase: { tipo: 'vuela' }, miradas: [x] };
}

function avanzar(antes: Estado): Paso {
  const { configuracion } = antes;
  const x = siguienteSitio(configuracion, antes.x);
  const avanza = x - antes.x;
  const estado: Estado = { ...antes, x, miradas: [...antes.miradas, x] };
  if (estaPegado(configuracion, x)) {
    const queria = loQueAvanza(configuracion);
    return {
      estado: { ...estado, fase: { tipo: 'parado', cara: null } },
      lance: { tipo: 'frenado', avanza, queria },
    };
  }
  const encuentro = mirar(configuracion, x);
  switch (encuentro.tipo) {
    case 'nada':
      return { estado, lance: { tipo: 'nada', avanza } };
    case 'cara':
      return {
        estado: { ...estado, fase: { tipo: 'parado', cara: encuentro.cual } },
        lance: { ...encuentro, avanza },
      };
    case 'dentro':
      return { estado: { ...estado, fase: encuentro }, lance: { ...encuentro, avanza } };
    case 'pasado':
      return {
        estado: { ...estado, fase: { tipo: 'al-otro-lado', sacado: false } },
        lance: { tipo: 'pasado', avanza },
      };
  }
}

export function seguir(estado: Estado): Paso {
  const { fase, configuracion } = estado;
  if (fase.tipo === 'vuela') return avanzar(estado);
  if (fase.tipo !== 'dentro') return { estado, lance: { tipo: 'nada-que-hacer' } };
  const { radio, grosor } = configuracion;
  const detras = saleDetras(fase);
  return {
    estado: {
      ...estado,
      x: detras ? grosor + radio : -radio,
      fase: detras ? { tipo: 'al-otro-lado', sacado: true } : { tipo: 'parado', cara: null },
    },
    lance: { tipo: 'sacado', detras, cuanto: detras ? fase.porDetras : fase.porDelante },
  };
}

export const haAcabado = ({ fase }: Estado): boolean =>
  fase.tipo === 'parado' || fase.tipo === 'al-otro-lado';
