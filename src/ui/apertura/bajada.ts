/** `dram()` del equipo Motor, con lo que la película le añade: una tapa que se aparta, letras en los chips y el canal. */
import { dram, enReposo, LADO, LETRA } from '#contenido/laminas/lam-organizacion-de-la-dram/solidos.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { cristal } from './montajes/cristal.ts';

export interface EstadoDeLaBajada {
  /** Tensión de la línea de palabra, lo que se ha movido la de bit y lo que queda en un condensador que guarda un 1. */
  readonly palabra: number;
  readonly bit: number;
  readonly carga: number;
  /** La fila que se sigue, encendida para no perderla. */
  readonly fila: number;
  /** Lo que mide de lado a lado lo que se ve, en metros. */
  readonly ancho: number;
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
/** El centro de los ocho vasos de la H con sus cifras al pie. */
export const LETRA_EN: V3 = [(LETRA.columna + 3.5) * PASO[0], 21.5, LETRA.fila * PASO[1]];
/**
 * El suelo que hay detrás del corte, entre las filas de vasos. Tan adentro no llega luz, y la sombra que calcula el
 * motor se acaba antes: sin esto, entre dos filas alineadas con la cámara se vería una raya clara.
 */
const FILAS_CON_SOMBRA = 4;
const HONDO = (LETRA.fila - FILAS_CON_SOMBRA) * PASO[1];
const SUELO: Solido = {
  id: 'suelo-del-fondo',
  pieza: 'transistor',
  forma: 'caja',
  en: [(LADO * PASO[0]) / 2, 0, HONDO / 2],
  mide: [LADO * PASO[0], 0.2, HONDO],
  material: 'electrodo',
  tono: -0.9,
};
/** Lo que mide el cuadro mientras salen las cifras, al llegar a los vasos, y mientras se van, al entrar en uno. */
const DE_LEJOS = [2e-6, 4e-6] as const;
const AL_ENTRAR = [7e-7, 1.15e-6] as const;
/**
 * Una chapa al pie de cada vaso de la H, con lo que guarda. De frente se ven más de ocho vasos, y sin ellas no hay manera
 * de saber cuáles son los suyos.
 */
function cifras(ancho: number): readonly Solido[] {
  const cuanto = entre(AL_ENTRAR, ancho) * (1 - entre(DE_LEJOS, ancho));
  if (cuanto < 0.01) return [];
  return Array.from({ length: 8 }, (_, i): Solido => ({
    id: `cifra-${i}`,
    pieza: 'condensador',
    forma: 'caja',
    // Por delante del corte, encima de la línea de palabra, y de cara a quien mira.
    en: [(LETRA.columna + i) * PASO[0], -3.9, LETRA.fila * PASO[1] + 0.06],
    mide: [5.6 * cuanto, 0.3, 5.6 * cuanto],
    giro: [90, 0, 0],
    canto: 0.3,
    material: 'resina',
    tono: -0.9,
    impresos: [
      {
        texto: String((LETRA.byte >> (7 - i)) & 1),
        en: [0, 0],
        cuerpo: 5 * cuanto,
        letra: 'codigo',
        tinta: 'claro',
      },
    ],
  }));
}
/** La cara de abajo de la puerta, que está hundida en el silicio. */
const CANAL_EN: V3 = [VASO_EN[0], -6.4, VASO_EN[2]];

const reposo = enReposo();
const LLENA = reposo.carga.slice();
const viva = reposo.carga;

const LLENO = LLENA.reduce((mayor, carga) => Math.max(mayor, carga), 0);

/**
 * La fila abierta reparte su carga y la recupera entera, no solo la letra que se sigue. Las celdas que guardan un 0
 * hacen lo contrario que las que guardan un 1: ganan algo de carga y luego la pierden.
 */
function cargar(cuanto: number): number {
  const nivel = Math.round(limite(cuanto) * 255);
  const desde = LETRA.fila * LADO;
  for (let i = desde; i < desde + LADO; i += 1)
    viva[i] = Math.round(((LLENA[i] === 0 ? 255 - nivel : nivel) * LLENO) / 255);
  // El contenido depende solo de `nivel`, así que sirve para saber si ha cambiado.
  return nivel + 1;
}
const limite = (v: number): number => Math.min(1, Math.max(0, v));

/** Lo que mide el cuadro mientras las señales de la fila se apagan y toma el relevo su línea de palabra. */
const DE_LAS_SENALES_A_LA_LINEA = [1.6e-6, 4.5e-6] as const;
/** Mientras la línea de palabra deja de ser una marca de luz y se queda en metal. */
const DE_CERCA = [5e-7, 1.2e-6] as const;
/** Y mientras se apaga del todo, porque se está entrando en ella. */
const DENTRO = [1.25e-7, 5.8e-7] as const;
const entre = ([a, b]: readonly [number, number], v: number): number => {
  const u = limite((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};

const LINEA = `palabra-${LETRA.fila}`;

/** Junto a los vasos lo que brilla es la carga, y la línea de palabra solo se tiñe con su tensión. */
function atenuarLaLinea(
  montaje: Montaje,
  estado: Pick<EstadoDeLaBajada, 'ancho' | 'fila' | 'palabra'>,
): Montaje {
  const { ancho, fila, palabra } = estado;
  const { dentro } = montaje;
  // Al lado de los vasos alumbra la mitad: ahí lo que se mira es la carga.
  const luz = Math.max(
    palabra * 0.3 * entre(DENTRO, ancho),
    fila * (0.5 + 0.5 * entre(DE_LAS_SENALES_A_LA_LINEA, ancho)) * entre(DE_CERCA, ancho),
  );
  const esta = montaje.solidos.some(({ id }) => id === LINEA);
  return {
    ...montaje,
    // Los niveles sin ella conservan sus sólidos: el motor ve que son los mismos sin mirarlos por dentro.
    solidos: esta
      ? montaje.solidos.flatMap((solido) =>
          solido.id === LINEA ? [{ ...solido, luz }, SUELO, ...cifras(ancho)] : [solido],
        )
      : montaje.solidos,
    ...(dentro !== undefined && {
      dentro: { ...dentro, montaje: atenuarLaLinea(dentro.montaje, estado) },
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

let ultima: { readonly clave: string; readonly montaje: Montaje } | null = null;

/** La memoria en ese estado. Describirla cuesta, y casi siempre es igual que en la imagen anterior. */
function memoria({ fila, palabra, carga, bit, chips }: EstadoDeLaBajada): Montaje {
  const abre = Math.max(fila, palabra);
  const edicion = cargar(carga);
  const clave = [abre, edicion, bit, ...chips].join(' ');
  if (ultima?.clave !== clave)
    ultima = { clave, montaje: dram({ fila: LETRA.fila, abre, carga: viva, edicion, bit, chips }) };
  return ultima.montaje;
}

export function bajada(estado: EstadoDeLaBajada): Montaje {
  const { tapa, letras } = estado;
  const montaje = atenuarLaLinea(memoria(estado), estado);
  const fondo = {
    pieza: 'transistor',
    en: CANAL_EN,
    montaje: cristal({ palabra: estado.palabra, pasada: estado.pasada, sale: estado.cristal }),
  };
  if (tapa === 0 && letras === null) return alFondo(montaje, fondo);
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
  return alFondo({ ...montaje, solidos }, fondo);
}
