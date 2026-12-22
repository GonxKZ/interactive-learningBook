/** `dram()` del equipo Motor, con lo que la película le añade: una tapa que se aparta, letras en los chips y el canal. */
import { dram, enReposo, LADO, LETRA } from '#contenido/laminas/lam-organizacion-de-la-dram/montaje.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { cristal } from './montajes/cristal.ts';

export interface EstadoDeLaBajada {
  /** Tensión de la línea de palabra, lo que se ha movido la de bit y lo que queda en un condensador que guarda un 1. */
  readonly palabra: number;
  readonly bit: number;
  readonly carga: number;
  /** La fila que se sigue, encendida para no perderla. */
  readonly fila: number;
  /** Lo que miden cuatro píxeles donde se mira, en metros. */
  readonly grosor: number;
  readonly chips: readonly number[];
  /** De 0, cerrada, a 1, apartada: la tapa del chip en el que se entra. */
  readonly tapa: number;
  /** Lo que lleva cada chip en sus patas, para imprimirlo en su lomo. */
  readonly letras: readonly string[] | null;
  /** Parte de la carga que ha cruzado el transistor. */
  readonly pasada: number;
  /** De 0 a 1: cuánto sobresalen del corte los átomos del canal. */
  readonly cristal: number;
}

const PASO: readonly [x: number, z: number] = [10.5, 7];
/** El 1 de la H por el que se baja: el quinto de sus ocho bits. */
export const COLUMNA = LETRA.columna + 4;
export const VASO_EN: V3 = [COLUMNA * PASO[0], 9, LETRA.fila * PASO[1]];
/** El centro de los ocho vasos de la H. */
export const LETRA_EN: V3 = [(LETRA.columna + 3.5) * PASO[0], 26, LETRA.fila * PASO[1]];
/** La cara de abajo de la puerta, que está hundida en el silicio. */
const CANAL_EN: V3 = [VASO_EN[0], -6.4, VASO_EN[2]];

const reposo = enReposo();
const LLENA = reposo.carga.slice();
const viva = reposo.carga;

/** La fila abierta pierde y recupera la carga entera, no solo la letra que se sigue. */
function cargar(cuanto: number): number {
  const nivel = Math.round(limite(cuanto) * 255);
  const desde = LETRA.fila * LADO;
  for (let i = desde; i < desde + LADO; i += 1) viva[i] = Math.round(((LLENA[i] ?? 0) * nivel) / 255);
  // El contenido depende solo de `nivel`, así que sirve para saber si ha cambiado.
  return nivel + 1;
}
const limite = (v: number): number => Math.min(1, Math.max(0, v));

/** Los grosores de la fila, en metros, entre los que deja de ser una marca de luz y se queda en metal. */
const DE_CERCA = [2.6e-9, 1.2e-8] as const;
/** Y entre los que se apaga del todo, porque se está entrando en ella. */
const DENTRO = [2.6e-10, 1.2e-9] as const;
const entre = ([a, b]: readonly [number, number], v: number): number => {
  const u = limite((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/**
 * De lejos, la línea de palabra es la marca que se sigue. Junto a los vasos lo que brilla es la carga, y la línea solo
 * se tiñe con su tensión.
 */
function atenuarLaLinea(
  montaje: Montaje,
  { grosor, fila, palabra }: Pick<EstadoDeLaBajada, 'grosor' | 'fila' | 'palabra'>,
): Montaje {
  const { dentro } = montaje;
  const luz = Math.max(palabra * 0.3 * entre(DENTRO, grosor), fila * entre(DE_CERCA, grosor));
  return {
    ...montaje,
    solidos: montaje.solidos.map((solido) =>
      solido.id === `palabra-${LETRA.fila}` ? { ...solido, luz } : solido,
    ),
    ...(dentro !== undefined && {
      dentro: { ...dentro, montaje: atenuarLaLinea(dentro.montaje, { grosor, fila, palabra }) },
    }),
  };
}

/** Pone lo más hondo dentro del último nivel. */
function alFondo(montaje: Montaje, fondo: NonNullable<Montaje['dentro']>): Montaje {
  const { dentro } = montaje;
  return dentro === undefined
    ? { ...montaje, dentro: fondo }
    : { ...montaje, dentro: { ...dentro, montaje: alFondo(dentro.montaje, fondo) } };
}

export function bajada(estado: EstadoDeLaBajada): Montaje {
  const { tapa, letras, chips } = estado;
  const montaje = atenuarLaLinea(
    dram({
      fila: LETRA.fila,
      abre: Math.max(estado.fila, estado.palabra),
      carga: viva,
      edicion: cargar(estado.carga),
      bit: estado.bit,
      chips,
    }),
    estado,
  );
  const solidos = montaje.solidos.map((solido): Solido => {
    const [, cual] = /^capsula-(\d)$/u.exec(solido.id) ?? [];
    if (cual === undefined) return solido;
    const letra = letras?.[Number(cual)];
    const escrita: Solido =
      letra === undefined
        ? solido
        : {
            ...solido,
            impresos: [{ texto: letra, en: [0, 0], cuerpo: 6, letra: 'codigo', tinta: 'acento' }],
          };
    if (Number(cual) !== 4 || tapa === 0) return escrita;
    // Se despega y se va hacia lo alto del módulo, para no pasar por delante de la cámara.
    const [x, y, z] = solido.en;
    return {
      ...escrita,
      en: [x, y + Math.sin(Math.PI * Math.min(1, tapa * 1.2)) * 1.4 + tapa * 0.8, z - 15 * tapa * tapa],
      giro: [-24 * tapa, 0, 0],
    };
  });
  return alFondo(
    { ...montaje, solidos },
    {
      pieza: 'transistor',
      en: CANAL_EN,
      montaje: cristal({ palabra: estado.palabra, pasada: estado.pasada, sale: estado.cristal }),
    },
  );
}
