/** Unos bytes que bajan por una cadena de capas hasta el disco, de llamada en llamada. */
import { alCerrar, capaNueva, pasarPor } from './capas.ts';
import type { Capa, Clase } from './capas.ts';

export interface Configuracion {
  /** De fuera adentro. La última le pasa los bytes al disco. */
  readonly clases: readonly Clase[];
  readonly datos: readonly number[];
  /** Los bytes que van en cada llamada. */
  readonly bloque: number;
}

/** Lo que va de camino: unos bytes, o el aviso de que no hay más. */
export interface EnCamino {
  readonly que: 'bytes' | 'cierra';
  readonly bytes: readonly number[];
  /** La capa a la que llega. Si es una más que la última, el disco. */
  readonly a: number;
}

export interface Estado {
  readonly capas: readonly Capa[];
  readonly datos: readonly number[];
  readonly bloque: number;
  /** Los que ya se han mandado. */
  readonly mandados: number;
  readonly cerrado: boolean;
  /** Las llamadas que hay por hacer, la que toca delante. */
  readonly enCamino: readonly EnCamino[];
  readonly disco: readonly number[];
  /** Las llamadas que se han hecho a un objeto, sean para pasar bytes o para cerrar. */
  readonly llamadas: number;
  /** Lo último que le pasó cada capa a la siguiente. */
  readonly pasaron: readonly (readonly number[])[];
  /** A quién se acaba de llamar. Con una más que la última capa, al disco. */
  readonly ultima: number | null;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | {
      readonly tipo: 'pasa';
      readonly cual: number;
      readonly clase: Clase;
      readonly llegan: readonly number[];
      readonly pasa: readonly number[];
      readonly capa: Capa;
    }
  | {
      readonly tipo: 'cierra';
      readonly cual: number;
      readonly clase: Clase;
      readonly pasa: readonly number[];
    }
  | { readonly tipo: 'disco'; readonly bytes: readonly number[]; readonly total: number }
  | { readonly tipo: 'disco-cerrado'; readonly total: number }
  | { readonly tipo: 'nada' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export const iniciar = ({ clases, datos, bloque }: Configuracion): Estado => ({
  capas: clases.map(capaNueva),
  datos,
  bloque,
  mandados: 0,
  cerrado: false,
  enCamino: [],
  disco: [],
  llamadas: 0,
  pasaron: clases.map(() => []),
  ultima: null,
});

/** Hace falta cerrar si alguna capa puede tener algo guardado. En las de C++ no hay `cierra`. */
const hayQueCerrar = ({ capas }: Estado): boolean => capas.some(({ clase }) => clase === 'comprime');

/** La llamada que toca: la que esté a medias, o el bloque siguiente, o cerrar. */
export function laQueToca(estado: Estado): EnCamino | null {
  const { enCamino, mandados, datos, bloque, cerrado } = estado;
  const [aMedias] = enCamino;
  if (aMedias !== undefined) return aMedias;
  if (mandados < datos.length) return { que: 'bytes', bytes: datos.slice(mandados, mandados + bloque), a: 0 };
  return !cerrado && hayQueCerrar(estado) ? { que: 'cierra', bytes: [], a: 0 } : null;
}

/** Deja apuntado que esa llamada sale ya, si es de las que empiezan. */
function salir(estado: Estado, { que, bytes, a }: EnCamino): Estado {
  const [, ...resto] = estado.enCamino;
  if (estado.enCamino.length > 0) return { ...estado, enCamino: resto };
  return que === 'cierra'
    ? { ...estado, cerrado: true }
    : { ...estado, mandados: estado.mandados + (a === 0 ? bytes.length : 0) };
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(antes: Estado, _accion: Accion): Paso {
  const toca = laQueToca(antes);
  if (toca === null) return { estado: antes, sucesos: [{ tipo: 'nada' }] };
  const { que, bytes, a } = toca;
  const estado = { ...salir(antes, toca), llamadas: antes.llamadas + 1, ultima: a };
  const capa = estado.capas[a];
  if (capa === undefined) {
    const disco = [...estado.disco, ...bytes];
    return que === 'cierra'
      ? { estado, sucesos: [{ tipo: 'disco-cerrado', total: disco.length }] }
      : { estado: { ...estado, disco }, sucesos: [{ tipo: 'disco', bytes, total: disco.length }] };
  }
  const { capa: despues, pasa } = que === 'cierra' ? alCerrar(capa) : pasarPor(capa, bytes);
  const siguen: readonly EnCamino[] = [
    // Si no hay nada que pasar no se llama a la siguiente.
    ...(pasa.length > 0 ? [{ que: 'bytes', bytes: pasa, a: a + 1 } as const] : []),
    ...(que === 'cierra' ? [{ que: 'cierra', bytes: [], a: a + 1 } as const] : []),
  ];
  return {
    estado: {
      ...estado,
      capas: estado.capas.with(a, despues),
      pasaron: pasa.length > 0 ? estado.pasaron.with(a, pasa) : estado.pasaron,
      enCamino: [...siguen, ...estado.enCamino],
    },
    sucesos: [
      que === 'cierra'
        ? { tipo: 'cierra', cual: a, clase: capa.clase, pasa }
        : { tipo: 'pasa', cual: a, clase: capa.clase, llegan: bytes, pasa, capa: despues },
    ],
  };
}

export const siguiente = (estado: Estado): Accion | null =>
  laQueToca(estado) === null ? null : { tipo: 'seguir' };
