/**
 * Una caja que se muda, y cinco tarjetas atadas con hilo a la partícula que se quiere volver a encontrar.
 *
 * Todo es de papel. Los dos bloques son bandejas con casillas, y la nueva sale de encima de la vieja. Los hilos de
 * la dirección, el puntero y la referencia están atados a la casilla vieja, y se quedan. El del índice va a la
 * casilla que toque de la bandeja nueva, y el del handle pasa antes por la tabla. Las letras, las direcciones y la
 * tabla salen del mismo cálculo que usa el instrumento `ins-cinco-maneras-de-llegar`.
 *
 * El motor mueve cada hilo entero y no puede seguir a dos piezas que se apartan de manera distinta. Por eso, al
 * soltar la lámina, lo que está atado se queda en su sitio y se aparta lo demás.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel. En una
 * hoja puesta de pie, lo que en su plano está en z = −3 queda a tres unidades del suelo.
 */
import { anadir, empezar, llevaA } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import type { Bloque, Manera } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** De 0 a 1: cuánto se ha apartado el bloque nuevo del viejo. */
  readonly mudanza: number;
}

/** Como está en el papel: la caja ya se ha mudado. */
export const REPOSO: Estado = { mudanza: 1 };

/** Cuánto se ha apartado el bloque nuevo en cada paso de cada recorrido. A medias ya deja ver el viejo. */
const PASOS = {
  'los-que-se-quedan': [0.5, 0.5, 0.5, 0.5, 1],
  'los-que-la-siguen': [0, 1, 1, 1, 1],
} as const satisfies Readonly<Record<string, readonly number[]>>;

export const estadoDelPaso = ((recorrido, paso) => ({
  mudanza: suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso),
})) satisfies EstadoDelPaso<Estado>;

/** La caja después de la mudanza. Es la que se dibuja. */
const { mundo } = anadir(empezar('abcd', 4));

const LADO = 3;
const IZQUIERDA = -12;
/** Hasta dónde se va el bloque nuevo, y a qué altura empieza sobre el viejo: deja pasar los hilos por debajo. */
const FONDO = 8;
const ALTURA = 2.4;

export const xDeCasilla = (posicion: number): number => IZQUIERDA + (posicion + 0.5) * LADO;

const VACIO: Bloque = { id: 0, base: 0, duena: null, casillas: [] };
const viejo = mundo.bloques.find(({ id }) => id !== mundo.caja) ?? VACIO;
const nuevo = mundo.bloques.find(({ id }) => id === mundo.caja) ?? VACIO;

const enHexadecimal = (direccion: number): string => `0x${direccion.toString(16)}`;

/** Dónde está el bloque nuevo con esa mudanza: sube, se va hacia el fondo y baja. */
export function sitioDelNuevo({ mudanza }: Estado): readonly [y: number, z: number] {
  const cuanto = Math.min(Math.max(mudanza, 0), 1);
  return [ALTURA * (1 - cuanto) + 4 * cuanto * (1 - cuanto), 0 - FONDO * cuanto];
}

const rectangulo = (
  desde: number,
  hasta: number,
  atras: number,
  delante: number,
): readonly (readonly [number, number])[] => [
  [desde, atras],
  [hasta, atras],
  [hasta, delante],
  [desde, delante],
];

/** Una bandeja con sus casillas y, en cada una, la letra de la partícula. */
function bandeja(
  cual: 'viejo' | 'nuevo',
  { base, casillas }: Bloque,
  [y, z]: readonly [number, number],
): readonly Solido[] {
  const pieza = `bloque-${cual}`;
  const laBuscada = cual === 'viejo' ? 'copia-vieja' : 'particula';
  const apagada = cual === 'viejo';
  const ancho = casillas.length * LADO;
  return [
    {
      id: pieza,
      pieza,
      forma: 'caja',
      en: [IZQUIERDA + ancho / 2, y, z],
      mide: [ancho + 0.4, 0.3, LADO + 1.8],
      material: 'carton',
      tono: apagada ? -0.5 : 0.2,
      impresos: [
        {
          texto: enHexadecimal(base),
          en: [1.6 - ancho / 2, LADO / 2 + 0.45],
          cuerpo: 0.7,
          letra: 'codigo',
        },
      ],
    },
    ...casillas.map((letra, posicion): Solido => ({
      id: `casilla-${cual}-${String(posicion)}`,
      pieza: letra === 'c' ? laBuscada : letra === null ? 'libres' : pieza,
      forma: 'caja',
      en: [xDeCasilla(posicion), y + 0.3, z],
      mide: [LADO * 0.9, letra === null ? 0.1 : 0.7, LADO * 0.9],
      material: 'papel',
      tono: (letra === 'c' ? 0.6 : 0) - (apagada ? 0.6 : 0),
      impresos: letra === null ? [] : [{ texto: letra, en: [0, 0], cuerpo: 1.7, letra: 'codigo' }],
      ...(letra === 'c' ? {} : { aparte: [0, apagada ? 1.5 : 4, 0], turno: apagada ? 0 : 0.3 }),
    })),
  ];
}

const ANCHO_DE_TARJETA = 5.6;
const ALTO_DE_TARJETA = 4;
const FILA_DE_TARJETAS = 8;

interface Tarjeta {
  readonly manera: Manera;
  readonly titulo: string;
  readonly escrito: string;
}

const { guardado } = mundo;
const TARJETAS: readonly Tarjeta[] = [
  { manera: 'direccion', titulo: 'dirección', escrito: enHexadecimal(guardado.direccion) },
  { manera: 'puntero', titulo: 'puntero', escrito: '' },
  { manera: 'referencia', titulo: 'referencia', escrito: 'c' },
  { manera: 'indice', titulo: 'índice', escrito: String(guardado.indice) },
  { manera: 'handle', titulo: 'handle', escrito: '' },
];

const xDeTarjeta = (lugar: number): number => (lugar - (TARJETAS.length - 1) / 2) * (ANCHO_DE_TARJETA + 0.9);

/** Las tarjetas se echan hacia atrás para que les dé la luz: de pie del todo, el papel sale gris. */
const INCLINACION = 60;
const SENO = Math.sin((INCLINACION * Math.PI) / 180);
const COSENO = Math.cos((INCLINACION * Math.PI) / 180);

/** Un punto de una tarjeta: a esa altura del papel y separado de él. */
const enLaTarjeta = (lugar: number, altura: number, separado = 0, aUnLado = 0): V3 => [
  xDeTarjeta(lugar) + aUnLado,
  altura * SENO + separado * COSENO,
  FILA_DE_TARJETAS - altura * COSENO + separado * SENO,
];

/** Una hoja apoyada, con el borde de abajo en `en`. */
const dePie = (
  id: string,
  pieza: string,
  en: V3,
  [ancho, alto]: readonly [number, number],
  impresos: readonly Impreso[],
): Solido => ({
  id,
  pieza,
  forma: 'hoja',
  en,
  giro: [INCLINACION, 0, 0],
  hoja: { contorno: rectangulo(-ancho / 2, ancho / 2, -alto, 0), impresos },
  material: 'papel',
});

/** Las cinco tarjetas, delante de la caja. */
const DE_PIE = TARJETAS.map(({ manera, titulo, escrito }, lugar) =>
  dePie(
    `tarjeta-${manera}`,
    manera,
    enLaTarjeta(lugar, 0),
    [ANCHO_DE_TARJETA, ALTO_DE_TARJETA],
    [
      { texto: titulo, en: [0, -3.3], cuerpo: 0.8 },
      ...(escrito === ''
        ? []
        : [{ texto: escrito, en: [0, -1.5], cuerpo: 1.5, letra: 'codigo' } satisfies Impreso]),
    ],
  ),
);

/** Un papelito pegado a la tarjeta `lugar`, un poco por delante. */
const papelito = (pieza: string, lugar: number, texto: string, altura: number): Solido =>
  dePie(
    `papelito-${pieza}`,
    pieza,
    enLaTarjeta(lugar, altura, 0.2),
    [ANCHO_DE_TARJETA - 0.8, 1.1],
    [{ texto, en: [0, -0.55], cuerpo: 0.75, letra: 'codigo' }],
  );

const { lugar: lugarDelHandle, generacion } = guardado.handle;
const PAPELITOS: readonly Solido[] = [
  papelito('numero', 1, enHexadecimal(guardado.direccion), 1.6),
  papelito('origen', 1, `de ${enHexadecimal(viejo.base)}`, 0.3),
  papelito('lugar', 4, `lugar ${String(lugarDelHandle)}`, 1.6),
  {
    ...papelito('generacion', 4, `gen. ${String(generacion)}`, 0.3),
    aparte: [0, 2.5 * COSENO, 2.5 * SENO],
    turno: 0.9,
  },
];

const X_DE_LA_TABLA = 17.1;
const ANCHO_DE_LA_FILA = 7.6;
const FILA_DE_LA_TABLA = 1.5;
const zDeFila = (fila: number): number => -5 + fila * FILA_DE_LA_TABLA;

/** La tabla de los handles, tumbada a la derecha, con una tira por lugar. */
const TABLA: readonly Solido[] = [
  {
    id: 'tabla',
    pieza: 'tabla',
    forma: 'caja',
    en: [X_DE_LA_TABLA, 0, zDeFila((mundo.tabla.length - 1) / 2)],
    mide: [ANCHO_DE_LA_FILA + 0.4, 0.3, mundo.tabla.length * FILA_DE_LA_TABLA + 0.4],
    material: 'carton',
  },
  ...mundo.tabla.map(({ posicion, generacion: gen }, fila): Solido => ({
    id: `fila-${String(fila)}`,
    pieza: fila === lugarDelHandle ? 'fila' : 'tabla',
    forma: 'caja',
    en: [X_DE_LA_TABLA, 0.3, zDeFila(fila)],
    mide: [ANCHO_DE_LA_FILA, 0.2, FILA_DE_LA_TABLA * 0.88],
    material: 'papel',
    tono: fila === lugarDelHandle ? 0.6 : 0,
    impresos: [
      {
        texto: `${String(fila)}: casilla ${String(posicion)}, gen. ${String(gen)}`,
        // A la izquierda queda sitio para el hilo que llega.
        en: [0.35, 0],
        cuerpo: 0.55,
        letra: 'codigo',
      },
    ],
    // Las de delante no se levantan: taparían la fila a la que llega el hilo.
    ...(fila < lugarDelHandle ? { aparte: [0, 1.5, -1], turno: 0.6 } : {}),
  })),
];

const hilo = (id: string, pieza: string, en: V3, hasta: V3, arco: number): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.07,
  arco,
  material: 'papel',
  turno: 0.85,
});

/** Un hilo por cada manera, atado donde dice el instrumento que lleva ahora. */
function hilos(estado: Estado): readonly Solido[] {
  const [y, z] = sitioDelNuevo(estado);
  /** En el borde de la casilla, para que se siga leyendo la letra. */
  const nudo = (manera: Manera, aUnLado: number, delante = 1.1): V3 => {
    const { donde } = llevaA(mundo, manera);
    const x = xDeCasilla(donde?.posicion ?? 0) + aUnLado;
    return donde?.bloque === nuevo.id ? [x, y + 1, z + delante] : [x, 1, delante];
  };
  const desde = (lugar: number, aUnLado = 0): V3 => enLaTarjeta(lugar, ALTO_DE_TARJETA, 0, aUnLado);
  const enLaFila: V3 = [X_DE_LA_TABLA - ANCHO_DE_LA_FILA / 2 + 0.2, 0.5, zDeFila(lugarDelHandle)];
  // Mientras el bloque nuevo está en el aire, este hilo pasa por encima.
  const porEncima = 0.6 + 7 * Math.min(1, 2 * (1 - estado.mudanza));
  const orilla: V3 = [IZQUIERDA + viejo.casillas.length * LADO + 0.2, 0.2, LADO / 2 + 0.6];
  return [
    hilo('hilo-direccion', 'direccion', desde(0), nudo('direccion', -0.9), 0.4),
    hilo('hilo-puntero', 'numero', desde(1), nudo('puntero', 0), 0.4),
    hilo('hilo-origen', 'origen', enLaTarjeta(1, 0.9, 0.2, 2.4), orilla, 0.3),
    hilo('hilo-referencia', 'referencia', desde(2), nudo('referencia', 0.9), 0.4),
    hilo('hilo-indice', 'indice', desde(3), nudo('indice', -0.6), 1),
    hilo('hilo-lugar', 'lugar', desde(4, -1.5), enLaFila, 0.5),
    hilo('hilo-fila', 'fila', enLaFila, nudo('handle', 0.8), porEncima),
  ];
}

export function montaje(estado: Estado): Montaje {
  return {
    metros: 0.01,
    pose: { mira: [0.5, 4, 5], distancia: 60, grados: -16, altura: 38 },
    solidos: [
      ...bandeja('viejo', viejo, [0, 0]),
      ...bandeja('nuevo', nuevo, sitioDelNuevo(estado)),
      ...DE_PIE,
      ...PAPELITOS,
      ...TABLA,
      ...hilos(estado),
    ],
  };
}
