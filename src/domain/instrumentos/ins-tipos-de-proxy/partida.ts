/** Lo que se va llamando en uno de los tres, con una línea por llamada. */
import type { Avance, Llamada } from './llamada.ts';
import { avanzarMochila, losQuePueden } from './mochila.ts';
import type { Mochila } from './mochila.ts';
import { avanzarRetratos, delMenu } from './retratos.ts';
import type { DelMenu, Retratos } from './retratos.ts';
import { mandar, PERDIDAS, volver } from './tienda.ts';
import type { Tienda } from './tienda.ts';

export type Mundo = Retratos | Mochila | Tienda;
export interface Configuracion {
  readonly mundo: Mundo;
}
export interface Estado {
  readonly mundo: Mundo;
  readonly llamadas: readonly Llamada[];
}

/** El menú hace algo, un hilo sigue, el juego manda una llamada, o la respuesta de la tienda llega o se pierde. */
export type Accion =
  | { readonly tipo: 'menu'; readonly que: DelMenu }
  | { readonly tipo: 'hilo'; readonly cual: number }
  | { readonly tipo: 'manda' }
  | { readonly tipo: 'vuelve'; readonly llega: boolean };

export interface Suceso {
  readonly texto: string;
  /** La llamada que empieza o sigue, y si es nueva. `null` si no ha pasado nada. */
  readonly llamada: Llamada | null;
  readonly nueva: boolean;
}
export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export const iniciar = ({ mundo }: Configuracion): Estado => ({ mundo, llamadas: [] });

function avanzar(mundo: Mundo, accion: Accion): Avance<Mundo> | null {
  switch (accion.tipo) {
    case 'menu':
      return mundo.clase === 'retratos' ? avanzarRetratos(mundo, accion.que) : null;
    case 'hilo':
      return mundo.clase === 'mochila' ? avanzarMochila(mundo, accion.cual) : null;
    case 'manda':
      return mundo.clase === 'tienda' ? mandar(mundo) : null;
    case 'vuelve':
      return mundo.clase === 'tienda' ? volver(mundo, accion.llega) : null;
  }
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, accion: Accion): Paso {
  const avance = avanzar(estado.mundo, accion);
  if (avance === null)
    return { estado, sucesos: [{ texto: 'Ahora no se puede hacer eso.', llamada: null, nueva: false }] };
  const { mundo, llamada, nueva, texto } = avance;
  const { llamadas } = estado;
  // Con dos hilos, la que ese dejó a medias puede no ser la última.
  const cual = nueva
    ? llamadas.length
    : llamadas.findLastIndex(({ quien, como }) => quien === llamada.quien && como === 'a-medias');
  return {
    estado: { mundo, llamadas: llamadas.toSpliced(cual, nueva ? 0 : 1, llamada) },
    sucesos: [{ texto, llamada, nueva }],
  };
}

export function alternativas({ mundo }: Estado): readonly Accion[] {
  switch (mundo.clase) {
    case 'retratos':
      return delMenu(mundo).map((que) => ({ tipo: 'menu', que }));
    case 'mochila':
      return losQuePueden(mundo).map((cual) => ({ tipo: 'hilo', cual }));
    case 'tienda': {
      if (mundo.acabado) return [];
      if (!mundo.deCamino) return [{ tipo: 'manda' }];
      const llega = { tipo: 'vuelve', llega: true } as const;
      return mundo.perdidas < PERDIDAS ? [llega, { tipo: 'vuelve', llega: false }] : [llega];
    }
  }
}

/** Lo que dice el guion, y si no, la primera que se pueda. */
export function siguiente(estado: Estado): Accion | null {
  const { mundo } = estado;
  const pueden = alternativas(estado);
  const [primera = null] = pueden;
  const toca = (accion: Accion): boolean => {
    switch (accion.tipo) {
      case 'menu':
        return mundo.clase === 'retratos' && accion.que === mundo.guion[0];
      case 'hilo':
        return mundo.clase === 'mochila' && accion.cual === mundo.guion[0];
      case 'manda':
        return true;
      case 'vuelve':
        return mundo.clase === 'tienda' && accion.llega !== mundo.sePierden.includes(mundo.viajes);
    }
  };
  return pueden.find(toca) ?? primera;
}
