/**
 * Por dónde va el lector.
 *
 * El texto, la columna que acompaña la lectura, las láminas, el grafo y los cajones de fuentes miran el
 * mismo estado. Por eso, al señalar una pieza en una lámina se ilumina la frase que la nombra, y al
 * cambiar de sentido en mitad de un capítulo nadie pierde el sitio.
 */
import type { IdSeccion } from '#dominio/compartido/identificadores.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Sentido } from '#dominio/conexiones/sentidos.ts';

export interface LecturaActual {
  /** Apartado que el lector tiene delante. `null` antes de empezar. */
  readonly seccion: IdSeccion | null;
  readonly sentido: Sentido;
  /** Lo que está señalando ahora mismo: una pieza, un término, un hito. */
  readonly senalado: Elemento | null;
  /** Fichas abiertas, una desde otra. La última es la que se ve; las demás son el camino de vuelta. */
  readonly abiertos: readonly Elemento[];
}

export const LECTURA_INICIAL: LecturaActual = {
  seccion: null,
  sentido: 'ascendente',
  senalado: null,
  abiertos: [],
};

export type SucesoDeLectura =
  | { readonly tipo: 'llegar'; readonly seccion: IdSeccion }
  | { readonly tipo: 'cambiar-sentido' }
  | { readonly tipo: 'elegir-sentido'; readonly sentido: Sentido }
  | { readonly tipo: 'senalar'; readonly elemento: Elemento | null }
  | { readonly tipo: 'abrir'; readonly elemento: Elemento }
  | { readonly tipo: 'volver' }
  | { readonly tipo: 'cerrar' };

const CONTRARIO: Readonly<Record<Sentido, Sentido>> = {
  ascendente: 'descendente',
  descendente: 'ascendente',
};

/** Abrir algo que ya está en el camino es volver hasta ello: el camino nunca da vueltas. */
function abrir(abiertos: readonly Elemento[], elemento: Elemento): readonly Elemento[] {
  const lugar = abiertos.indexOf(elemento);
  return lugar === -1 ? [...abiertos, elemento] : abiertos.slice(0, lugar + 1);
}

/** Al quitar una ficha de encima, lo que se señalaba en ella ya no está delante. */
function dejarAbiertas(lectura: LecturaActual, cuantas: number): LecturaActual {
  return lectura.abiertos.length === 0
    ? lectura
    : { ...lectura, senalado: null, abiertos: lectura.abiertos.slice(0, cuantas) };
}

export function seguirLectura(lectura: LecturaActual, suceso: SucesoDeLectura): LecturaActual {
  switch (suceso.tipo) {
    case 'llegar':
      return { ...lectura, seccion: suceso.seccion };
    case 'cambiar-sentido':
      return { ...lectura, sentido: CONTRARIO[lectura.sentido] };
    case 'elegir-sentido':
      return { ...lectura, sentido: suceso.sentido };
    case 'senalar':
      return { ...lectura, senalado: suceso.elemento };
    case 'abrir':
      return { ...lectura, abiertos: abrir(lectura.abiertos, suceso.elemento) };
    case 'volver':
      return dejarAbiertas(lectura, -1);
    case 'cerrar':
      return dejarAbiertas(lectura, 0);
    default:
      throw new TypeError(`Suceso de lectura desconocido: ${JSON.stringify(suceso satisfies never)}`);
  }
}

/** Por donde se enteran unos de otros. Uno por página. */
export interface CanalDeLectura {
  readonly actual: () => LecturaActual;
  readonly enviar: (suceso: SucesoDeLectura) => void;
  /** Avisa después de cada cambio. Devuelve cómo dejar de escuchar. */
  readonly escuchar: (oyente: (lectura: LecturaActual, suceso: SucesoDeLectura) => void) => () => void;
}
