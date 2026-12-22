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
/** Hasta dónde llegan los condensadores, con su base. */
const ALTO_DE_LOS_VASOS = 43.5;
/** El 1 de la H por el que se baja: el quinto de sus ocho bits. */
export const COLUMNA = LETRA.columna + 4;
export const VASO_EN: V3 = [COLUMNA * PASO[0], 9, LETRA.fila * PASO[1]];
/** El centro de los ocho vasos de la H. */
export const LETRA_EN: V3 = [(LETRA.columna + 3.5) * PASO[0], 26, LETRA.fila * PASO[1]];
/** Lo que hay de la fila al borde de delante. El corte entra por ahí y barre las filas: si no, se irían todas de golpe. */
const HASTA_EL_BORDE = (LADO - LETRA.fila) * PASO[1] + 20;
/** Lo que cierra la tesela por detrás y por el lado al que mira el corte. Sin esto se vería la página entre los vasos. */
const PAREDES: readonly Solido[] = (
  [
    ['lado', [LADO * PASO[0] + 20, -12, (LADO * PASO[1]) / 2], [20, 80, LADO * PASO[1]]],
    ['detras', [(LADO * PASO[0]) / 2, -12, -24], [LADO * PASO[0], 80, 20]],
  ] as const
).map(([cual, en, mide]) => ({
  id: `pared-${cual}`,
  pieza: 'tesela',
  forma: 'caja',
  en,
  mide,
  material: 'oxido',
  tono: -0.9,
}));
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

/**
 * Lo que mide el cuadro mientras la fila cambia de dibujo. De lejos la marcan unas barras que están en el chip y en el
 * banco; antes de llegar a los vasos encogen y se van, porque el corte no las parte y la cámara pasaría por dentro.
 */
const DE_LAS_MARCAS_A_LA_LINEA = [1.6e-6, 4.5e-6] as const;
const MARCAS_DE_LA_FILA: ReadonlySet<string> = new Set(['fila-en-el-chip', 'fila-abierta']);
/** Sobre la tesela, la fila pasa por debajo de los condensadores: la marca va encima, hasta que el corte los enseña. */
const SOBRE_LOS_VASOS = [6e-6, 1.6e-5] as const;
/** Mientras la línea de palabra deja de ser una marca de luz y se queda en metal. */
const DE_CERCA = [5e-7, 1.2e-6] as const;
/** Y mientras se apaga del todo, porque se está entrando en ella. */
const DENTRO = [1.25e-7, 5.8e-7] as const;
const entre = ([a, b]: readonly [number, number], v: number): number => {
  const u = limite((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};

function marcaDeLosVasos({ ancho, fila }: Pick<EstadoDeLaBajada, 'ancho' | 'fila'>): readonly Solido[] {
  const cuanto = fila * entre(SOBRE_LOS_VASOS, ancho);
  if (cuanto === 0) return [];
  return [
    {
      id: 'fila-sobre-los-vasos',
      pieza: 'fila',
      forma: 'caja',
      en: [((LADO - 1) * PASO[0]) / 2, ALTO_DE_LOS_VASOS, LETRA.fila * PASO[1]],
      mide: [LADO * PASO[0], 1, 4 * cuanto],
      minimo: 3 * cuanto,
      material: 'tungsteno',
      luz: fila,
    },
  ];
}

/**
 * De lejos, la línea de palabra es la marca que se sigue. Junto a los vasos lo que brilla es la carga, y la línea solo
 * se tiñe con su tensión.
 */
function atenuarLaLinea(
  montaje: Montaje,
  estado: Pick<EstadoDeLaBajada, 'ancho' | 'fila' | 'palabra'>,
): Montaje {
  const { ancho, fila, palabra } = estado;
  const { dentro } = montaje;
  const marca = entre(DE_LAS_MARCAS_A_LA_LINEA, ancho);
  // Al lado de los vasos alumbra la mitad: ahí lo que se mira es la carga.
  const luz = Math.max(
    palabra * 0.3 * entre(DENTRO, ancho),
    fila * (0.5 + 0.5 * marca) * entre(DE_CERCA, ancho),
  );
  return {
    ...montaje,
    ...(montaje.corte !== undefined && { corte: { ...montaje.corte, recorrido: HASTA_EL_BORDE } }),
    solidos: montaje.solidos.flatMap((solido): readonly Solido[] => {
      if (solido.id === `palabra-${LETRA.fila}`)
        return [{ ...solido, luz }, ...PAREDES, ...marcaDeLosVasos(estado)];
      if (marca === 1 || solido.forma !== 'caja' || !MARCAS_DE_LA_FILA.has(solido.id)) return [solido];
      if (marca === 0) return [];
      const [largo, alto, hondo] = solido.mide;
      return [
        {
          ...solido,
          mide: [largo, alto * marca, hondo * marca],
          minimo: (solido.minimo ?? 0) * marca,
        },
      ];
    }),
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
