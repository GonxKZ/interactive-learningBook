import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { antes, estaEn, indexar, salto, van } from './indice.ts';
import type { Indice } from './indice.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';

export interface Accion {
  readonly tipo: 'leer';
}

export interface Configuracion {
  readonly texto: string;
  readonly patron: string;
}

export interface Estado {
  readonly indice: Indice;
  readonly patron: string;
  /** Cuántas letras del patrón se han leído, desde el final. */
  readonly leidas: number;
  /** Las filas que empiezan por lo que se ha leído: de `desde` a `hasta`, sin contar esta. */
  readonly desde: number;
  readonly hasta: number;
}

/** Una letra de L que salta a su fila de F. */
export interface Salto {
  readonly de: number;
  readonly a: number;
}

export type Hecho =
  | {
      readonly tipo: 'lee';
      readonly letra: string;
      /** Lo que se lleva leído del patrón, con esta. */
      readonly trozo: string;
      readonly desde: number;
      readonly hasta: number;
      /** Las letras que saltan. Las que hay entre los dos extremos y son esa. */
      readonly saltos: readonly Salto[];
      /** Si era la última que quedaba por leer. */
      readonly acaba: boolean;
    }
  | { readonly tipo: 'no-esta'; readonly letra: string }
  | { readonly tipo: 'acabado' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

/** La letra que toca: la que hay delante de las leídas. */
export const laQueToca = ({ patron, leidas }: Estado): string | null => patron.at(-1 - leidas) ?? null;

export const seAcabo = (estado: Estado): boolean =>
  laQueToca(estado) === null || estado.desde >= estado.hasta;

function leer(estado: Estado): { readonly estado: Estado; readonly hecho: Hecho } {
  const { indice, patron, leidas, desde, hasta } = estado;
  const letra = laQueToca(estado);
  if (letra === null || desde >= hasta) return { estado, hecho: { tipo: 'acabado' } };
  if (!estaEn(indice, letra)) {
    return {
      estado: { ...estado, leidas: leidas + 1, desde: 0, hasta: 0 },
      hecho: { tipo: 'no-esta', letra },
    };
  }
  const empieza = antes(indice, letra);
  const [nuevoDesde, nuevoHasta] = [empieza + van(indice, letra, desde), empieza + van(indice, letra, hasta)];
  const saltos = indice.ultima.flatMap((otra, fila) =>
    otra === letra && fila >= desde && fila < hasta ? [{ de: fila, a: salto(indice, fila) }] : [],
  );
  return {
    estado: { ...estado, leidas: leidas + 1, desde: nuevoDesde, hasta: nuevoHasta },
    hecho: {
      ...{ tipo: 'lee', letra, trozo: patron.slice(-1 - leidas), saltos },
      ...{ desde: nuevoDesde, hasta: nuevoHasta, acaba: leidas + 1 === patron.length },
    },
  };
}

function reducir(estado: Estado): Transicion<Estado, Suceso> {
  const { estado: ahora, hecho } = leer(estado);
  const cambian = piezas().filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id)));
  return { estado: ahora, sucesos: [{ ...hecho, piezas: cambian }] };
}

/** Cuántas veces está un trozo en el texto, contadas mirando el texto y no el índice. */
const vecesQueSale = (texto: string, trozo: string): number =>
  Array.from(texto).filter((_, lugar) => texto.startsWith(trozo, lugar)).length;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-busqueda-hacia-atras',
  iniciar: ({ texto, patron }) => ({
    indice: indexar(texto),
    ...{ patron, leidas: 0, desde: 0, hasta: texto.length + 1 },
  }),
  reducir,
  siguiente: (estado) => (seAcabo(estado) ? null : { tipo: 'leer' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'las filas que quedan son tantas como veces sale en el texto lo que se ha leído',
      seCumple: ({ indice, patron, leidas, desde, hasta }) =>
        leidas === 0 || hasta - desde === vecesQueSale(indice.texto, patron.slice(patron.length - leidas)),
    },
    {
      nombre: 'todas las filas que quedan empiezan por la última letra que se ha leído',
      seCumple: ({ indice, patron, leidas, desde, hasta }) =>
        leidas === 0 || indice.primera.slice(desde, hasta).every((letra) => letra === patron.at(-leidas)),
    },
  ],
};
