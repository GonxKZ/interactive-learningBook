/**
 * Detrás, en un atril, lo que hay al escribir la tubería: tres fichas de papel, cada una enganchada a la anterior, y la
 * tecla de `forEach`. Delante, lo que se construye al pulsarla: la tubería de verdad, por la que pasan los números. La
 * lista y quien la recorre están a la izquierda, y no se mueven hasta entonces.
 *
 * El 3 pasa el filtro y sale convertido en 30. El 1 y el 2 caen en la caja de delante del filtro.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  construir: ['etapas/cabeza', 'etapas/filtro', 'etapas/mapa', 'fuente'],
  recorrer: [
    'terminal',
    'receptores/mapa',
    'receptores/filtro',
    'spliterator/todos',
    'receptores/filtro',
    'receptores/mapa',
    'receptores/ultimo',
    'receptores/filtro',
  ],
} as const;
type Recorrido = keyof typeof RECORRIDOS;
type Tocada = (typeof RECORRIDOS)[Recorrido][number];

/** Por dónde va el 3: en la lista, saliendo de ella, en cada receptor. */
const PARADAS = ['lista', 'salida', 'filtro', 'mapa', 'ultimo'] as const;
type Parada = (typeof PARADAS)[number];

export interface Estado {
  /** Las etapas que ya se han escrito. */
  readonly etapas: number;
  readonly pulsada: boolean;
  /** Los receptores que ya se han hecho, contando desde el último. */
  readonly receptores: number;
  readonly va: Parada;
  /** El 1 y el 2 ya se han quedado en el filtro. */
  readonly caidos: boolean;
  readonly toca: Tocada | null;
}
const ESCRITA: Estado = {
  etapas: 3,
  pulsada: false,
  receptores: 0,
  va: 'lista',
  caidos: false,
  toca: null,
};
export const REPOSO: Estado = { ...ESCRITA, pulsada: true, receptores: 3, va: 'ultimo', caidos: true };
export const estadoDelPaso = ((nombre, paso) => {
  const recorrido = suRecorrido(RECORRIDOS, nombre);
  const toca = suPaso(RECORRIDOS[recorrido], paso);
  if (recorrido === 'construir') return { ...ESCRITA, etapas: Math.min(3, paso + 1), toca };
  return {
    ...ESCRITA,
    pulsada: true,
    receptores: Math.min(3, paso + 1),
    va: suPaso(PARADAS, Math.min(PARADAS.length - 1, Math.max(0, paso - 2))),
    caidos: paso === 7,
    toca,
  };
}) satisfies EstadoDelPaso<Estado>;

/* ---- Los números ---- */

const LISTA = [3, 1, 2] as const;
const TOPE = 2;
const VECES = 10;
const pasa = (n: number): boolean => n > TOPE;

/* ---- Dónde va cada cosa ---- */

const EN_X = { fuente: -15.4, spliterator: -7.6, filtro: 0, mapa: 7.6, ultimo: 15.9 } as const;
const [SUELO, ANCHO, FONDO, ALTO] = [0.5, 6.4, 5.4, 1.4] as const;
/** El eje de la tubería, y la fila de los números, un poco más cerca. */
const [EJE, FILA_DE_NUMEROS] = [4, 5.35] as const;
/** El último receptor, que lleva una palabra más larga, es más ancho. */
const DEL_ULTIMO = 7.8;
const CUERPO = 1.75;

/** El atril: un tablero inclinado hacia quien mira. */
const ATRIL = { inclinado: 36, y: 3.1, z: -4.4, hondo: 6.4 } as const;
const [SENO, COSENO] = [Math.sin, Math.cos].map((f) => f((ATRIL.inclinado * Math.PI) / 180));
/** Un punto del tablero: a cuánto está de su centro hacia abajo, y cuánto levanta sobre él. */
const enElAtril = (x: number, baja: number, sube: number): V3 => {
  const [s, c] = [SENO ?? 0, COSENO ?? 1];
  return [x, ATRIL.y - baja * s + sube * c, ATRIL.z + baja * c + sube * s];
};
/** Lo que mide una ficha a lo ancho. */
const FICHA = 6.9;
/** Al despiezarla, el atril se va hacia atrás, y lo que lo une con la tubería se queda a medio camino. */
const [DETRAS, A_MEDIAS]: readonly [V3, V3] = [
  [0, 0.6, -1.8],
  [0, 0.3, -0.9],
];
const DEL_ATRIL: Mas = { giro: [ATRIL.inclinado, 0, 0], aparte: DETRAS, turno: 0.4 };

/* ---- Lo que se escribe ---- */

const ETAPAS = [
  { pieza: 'etapas/cabeza', x: EN_X.spliterator, nombre: 'Head', guarda: 'stream()', cuerpo: 1.36 },
  { pieza: 'etapas/filtro', x: EN_X.filtro, nombre: 'filter', guarda: `n > ${String(TOPE)}`, cuerpo: 1.6 },
  { pieza: 'etapas/mapa', x: EN_X.mapa, nombre: 'map', guarda: `n * ${String(VECES)}`, cuerpo: 1.6 },
] as const;

/** Se le acaba de poner algo detrás: otra etapa, o la operación terminal. */
const acabaDeUsarse = (cual: number, { toca, etapas }: Estado): boolean =>
  toca === 'terminal' ? cual === etapas - 1 : toca === ETAPAS[cual + 1]?.pieza;

function atril(estado: Estado): readonly Solido[] {
  const { toca, etapas, pulsada } = estado;
  const [izquierda, derecha] = [EN_X.fuente - 3.7, EN_X.ultimo + DEL_ULTIMO / 2 + 0.4];
  const medio = (izquierda + derecha) / 2;
  const [, y, z] = enElAtril(0, 0, -0.4);
  return [
    caja('etapas/tablero', 'etapas', [medio, y, z], [derecha - izquierda, 0.4, ATRIL.hondo], 'carton', {
      ...DEL_ATRIL,
      // Cuándo se hace cada fila es lo que pregunta la lámina.
      impresos: ['al', 'escribir'].map((texto, i) =>
        letra(texto, 1.4, [EN_X.fuente - medio, -0.95 + i * 1.8], { letra: 'interfaz' }),
      ),
    }),
    caja(
      'etapas/pie',
      'etapas',
      [medio, 0, ATRIL.z - 1.2],
      [derecha - izquierda - 2, y - 0.6, 0.8],
      'carton',
      {
        tono: -0.25,
        aparte: DETRAS,
        turno: 0.4,
      },
    ),
    ...ETAPAS.slice(0, etapas).flatMap(({ pieza, x, nombre, guarda, cuerpo }, i) => {
      const luz = toca === pieza ? 1 : 0;
      const anterior = ETAPAS[i - 1];
      const usada = i < etapas - 1 || pulsada;
      return [
        caja(pieza, pieza, enElAtril(x, 0, 0), [FICHA, 0.4, 4.9], 'papel', {
          ...DEL_ATRIL,
          luz,
          impresos: [letra(nombre, 1.65, [0, -0.75]), letra(guarda, cuerpo, [0, 1.35])],
        }),
        // Una luz en la esquina: encendida, ya no admite nada más detrás.
        {
          id: `etapas/usada/${String(i)}`,
          pieza: 'etapas/usada',
          forma: 'esfera',
          en: enElAtril(x + FICHA / 2 - 0.7, -1.85, 0.4),
          mide: [0.9, 0.9, 0.9],
          material: usada ? 'oro' : 'vidrio',
          luz: acabaDeUsarse(i, estado) ? 1 : 0,
          aparte: DETRAS,
          turno: 0.4,
        } satisfies Solido,
        // Cada una sabe cuál es la anterior.
        ...(anterior === undefined
          ? []
          : flecha(
              `${pieza}/anterior`,
              pieza,
              enElAtril(x - FICHA / 2 + 0.35, 0.35, 0.4),
              enElAtril(anterior.x + FICHA / 2 - 0.3, 0.35, 0.7),
              { radio: 0.18, arco: 0.9 },
              { luz, aparte: DETRAS, turno: 0.4 },
            )),
      ];
    }),
    // La cabeza guarda a quien va a recorrer la lista.
    ...flecha(
      'etapas/cabeza/al-spliterator',
      'etapas/cabeza',
      enElAtril(EN_X.spliterator - 2.2, 2.2, 0.4),
      [EN_X.spliterator - 2.2, SUELO + ALTO + 0.35, EJE - 2.4],
      { radio: 0.18, arco: 0.9, tendida: etapas > 0 },
      { luz: toca === 'etapas/cabeza' ? 1 : 0, aparte: A_MEDIAS },
    ),
  ];
}

function terminal({ toca, pulsada }: Estado): readonly Solido[] {
  const luz = toca === 'terminal' ? 1 : 0;
  const x = EN_X.ultimo;
  return [
    caja('terminal', 'terminal', enElAtril(x, 0, 0), [ANCHO + 0.4, pulsada ? 0.6 : 1.5, 4.9], 'oxido', {
      ...DEL_ATRIL,
      luz,
      impresos: [letra('forEach', 1.55, [0, -0.5])],
    }),
    // Hace los receptores empezando por el suyo, y le dice al bucle que empiece.
    ...flecha(
      'terminal/hace',
      'terminal',
      enElAtril(x, 2, pulsada ? 0.6 : 0.2),
      [x, SUELO + ALTO + 0.4, EJE - FONDO / 2 + 0.5],
      { radio: 0.18, arco: 0.9, tendida: pulsada, material: 'laca' },
      { luz, aparte: A_MEDIAS },
    ),
    ...flecha(
      'terminal/empieza',
      'terminal',
      enElAtril(x - 2.8, 2.2, pulsada ? 0.6 : 0.2),
      [EN_X.spliterator + 2.2, SUELO + ALTO + 0.3, EJE - 2.4],
      { radio: 0.14, arco: 0.4, tendida: pulsada, material: 'laca' },
      { luz, aparte: A_MEDIAS },
    ),
  ];
}

/* ---- La lista y quien la recorre ---- */

const CELDA = 2.2;
const CELDAS_EN = EJE - 0.75;
const enLaLista = (i: number): number => EN_X.fuente + (i - 1) * (CELDA + 0.1);

function fuente({ toca }: Estado): readonly Solido[] {
  const luz = toca === 'fuente' ? 1 : 0;
  const mas: Mas = { aparte: [-3, 0, 0], turno: 0.6 };
  return [
    caja('fuente', 'fuente', [EN_X.fuente, 0, EJE], [7.4, SUELO, FONDO], 'carton', {
      ...mas,
      luz,
      impresos: [letra('lista', 1.8, [0, 1.75], { letra: 'interfaz' })],
    }),
    ...LISTA.map((n, i) =>
      caja(`fuente/${String(i)}`, 'fuente', [enLaLista(i), SUELO, CELDAS_EN], [CELDA, 0.8, 2.8], 'oro', {
        ...mas,
        luz,
        impresos: [letra(String(n), 2)],
      }),
    ),
  ];
}

const TECLAS = [
  { pieza: 'spliterator/todos', texto: 'todos', z: -1.15 },
  { pieza: 'spliterator/uno', texto: 'uno', z: 0.5 },
  { pieza: 'spliterator/partir', texto: 'partir', z: 2.15 },
] as const;

function spliterator({ toca, receptores }: Estado): readonly Solido[] {
  const x = EN_X.spliterator;
  const arriba = SUELO + ALTO;
  const hayTuberia = receptores === 3;
  const enElLado = EN_X.filtro - ANCHO / 2;
  /** Por dónde entrega cada tecla: todos seguidos, por el tubo grueso, y de uno en uno, por el fino. */
  const tubo = (pieza: string, z: number, radio: number, luz: number): readonly Solido[] =>
    hayTuberia
      ? [
          {
            id: `${pieza}/tubo`,
            pieza,
            forma: 'hilo',
            en: [x + ANCHO / 2 - 0.2, SUELO + ALTO / 2, EJE + z],
            hasta: [enElLado + 0.2, SUELO + ALTO / 2, EJE + z],
            radio,
            material: 'cobre',
            luz,
          },
        ]
      : [];
  return [
    caja('spliterator', 'spliterator', [x, 0, EJE], [ANCHO, SUELO + ALTO, FONDO + 0.4], 'silicio', {
      aparte: [-1.5, 0, 0],
      turno: 0.6,
    }),
    // Llega a la lista por debajo de sus celdas.
    {
      id: 'spliterator/brazo',
      pieza: 'spliterator',
      forma: 'hilo',
      en: [x - ANCHO / 2 + 0.2, SUELO + 0.5, CELDAS_EN],
      hasta: [EN_X.fuente + 3.2, SUELO + 0.5, CELDAS_EN],
      radio: 0.4,
      material: 'silicio',
    },
    ...TECLAS.map(({ pieza, texto, z }) =>
      caja(pieza, pieza, [x, arriba, EJE + z], [ANCHO, 0.6, 1.55], 'papel', {
        aparte: [-1.5, 1, 0],
        turno: 0.6,
        luz: toca === pieza ? 1 : 0,
        impresos: [letra(texto, 1.7)],
      }),
    ),
    ...tubo('spliterator/todos', -1.15, 0.45, toca === 'spliterator/todos' ? 1 : 0),
    ...tubo('spliterator/uno', 0.5, 0.2, 0),
    // Por aquí se parte una lista de tres: el primero, a un lado, y los otros dos, al otro.
    caja(
      'spliterator/partir/corte',
      'spliterator/partir',
      [(enLaLista(0) + enLaLista(1)) / 2, SUELO, CELDAS_EN],
      [0.16, 1.5, 3.3],
      'electrodo',
      { aparte: [-3, 0, 0], turno: 0.6 },
    ),
  ];
}

/* ---- Lo que se construye al llamar a la última ---- */

const RECEPTORES = [
  { pieza: 'receptores/ultimo', x: EN_X.ultimo, texto: 'escribe', cuerpo: 1.78, ancho: DEL_ULTIMO },
  { pieza: 'receptores/mapa', x: EN_X.mapa, texto: `× ${String(VECES)}`, cuerpo: 2, ancho: ANCHO },
  { pieza: 'receptores/filtro', x: EN_X.filtro, texto: `> ${String(TOPE)}`, cuerpo: 2, ancho: ANCHO },
] as const;

const CAJON = { z: 9.1, ancho: 5.8, hondo: 3.2 } as const;

function receptores({ toca, receptores: hechos }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 0, 1.5], turno: 0.2 };
  const [izquierda, derecha] = [EN_X.filtro - ANCHO / 2 - 0.4, EN_X.ultimo + DEL_ULTIMO / 2 + 0.4];
  return [
    caja(
      'receptores',
      'receptores',
      [(izquierda + derecha) / 2, 0, EJE],
      [derecha - izquierda, SUELO, FONDO + 0.8],
      'carton',
      mas,
    ),
    caja(
      'receptores/letrero',
      'receptores',
      [12.2, 0, EJE + FONDO / 2 + 1.75],
      [14.8, SUELO, 2.3],
      'carton',
      {
        ...mas,
        impresos: [letra('al llamar', 1.7, [0, 0], { letra: 'interfaz' })],
      },
    ),
    ...RECEPTORES.slice(0, hechos).flatMap(({ pieza, x, texto, cuerpo, ancho }, i) => {
      const luz = toca === pieza ? 1 : 0;
      const siguiente = RECEPTORES[i - 1];
      return [
        caja(pieza, pieza, [x, SUELO, EJE], [ancho, ALTO, FONDO], 'aluminio', {
          ...mas,
          luz,
          impresos: [letra(texto, cuerpo, [0, -1.6], i === 0 ? { letra: 'interfaz' } : {})],
        }),
        // Donde se para el número mientras le toca.
        caja(`${pieza}/plato`, pieza, [x, SUELO + ALTO, FILA_DE_NUMEROS], [3.4, 0.15, 2.9], 'papel', {
          ...mas,
          luz,
        }),
        ...(siguiente === undefined
          ? []
          : [
              {
                ...mas,
                id: `${pieza}/tubo`,
                pieza,
                forma: 'hilo',
                en: [x + ANCHO / 2 - 0.2, SUELO + ALTO / 2, EJE],
                hasta: [siguiente.x - siguiente.ancho / 2 + 0.2, SUELO + ALTO / 2, EJE],
                radio: 0.45,
                material: 'cobre',
                luz,
              } satisfies Solido,
            ]),
      ];
    }),
    // Los que no cumplen la condición se acaban aquí.
    ...(hechos === 3
      ? [
          {
            ...mas,
            id: 'receptores/filtro/caida',
            pieza: 'receptores/filtro',
            forma: 'hilo',
            en: [EN_X.filtro, SUELO + 0.6, EJE + FONDO / 2 - 0.3],
            hasta: [EN_X.filtro, 0.55, CAJON.z - CAJON.hondo / 2 + 0.3],
            radio: 0.4,
            material: 'cobre',
          } satisfies Solido,
          caja(
            'receptores/filtro/cajon',
            'receptores/filtro',
            [EN_X.filtro, 0, CAJON.z],
            [CAJON.ancho, 0.3, CAJON.hondo],
            'aluminio',
            mas,
          ),
          ...[-1, 1].map((lado) =>
            caja(
              `receptores/filtro/cajon/${String(lado)}`,
              'receptores/filtro',
              [EN_X.filtro + lado * (CAJON.ancho / 2), 0, CAJON.z],
              [0.3, 1, CAJON.hondo + 0.3],
              'aluminio',
              mas,
            ),
          ),
          caja(
            'receptores/filtro/cajon/delante',
            'receptores/filtro',
            [EN_X.filtro, 0, CAJON.z + CAJON.hondo / 2],
            [CAJON.ancho, 0.7, 0.3],
            'aluminio',
            mas,
          ),
        ]
      : []),
  ];
}

/* ---- Lo que pasa ---- */

const GRANDE: V3 = [2.6, 0.6, 2.6];
const sobrePlato = (x: number): V3 => [x, SUELO + ALTO + 0.15, FILA_DE_NUMEROS];
const SITIO: Readonly<Record<Exclude<Parada, 'lista'>, V3>> = {
  salida: [-3, SUELO + ALTO + 0.3, EJE - 1.15],
  filtro: sobrePlato(EN_X.filtro),
  mapa: sobrePlato(EN_X.mapa),
  ultimo: sobrePlato(EN_X.ultimo),
};

/** Lo que se entrega de la lista. Hasta que le toca, cada número espera dentro de su celda. */
function datos({ va, caidos, toca }: Estado): readonly Solido[] {
  let enElCajon = 0;
  return LISTA.map((n, i): Solido => {
    const enSuCelda: V3 = [enLaLista(i), SUELO + 0.1, CELDAS_EN];
    const cayo = !pasa(n) && caidos;
    const donde = pasa(n) && va !== 'lista' ? SITIO[va] : null;
    const cual = pasa(n) && (va === 'mapa' || va === 'ultimo') ? n * VECES : n;
    const en: V3 = cayo ? [EN_X.filtro - 1.35 + 2.7 * enElCajon++, 0.3, CAJON.z] : (donde ?? enSuCelda);
    const fuera = cayo || donde !== null;
    return {
      id: `dato/${String(n)}`,
      forma: 'cilindro',
      en,
      mide: fuera ? (cayo ? [2.3, 0.6, 2.3] : GRANDE) : [1.4, 0.3, 1.4],
      material: 'oro',
      // Cuando caen los otros, del 30 ya no se habla.
      luz: toca !== null && (cayo || (donde !== null && !caidos)) ? 1 : 0,
      impresos: fuera ? [letra(String(cual), CUERPO)] : [],
      aparte: cayo ? [0, 0, 1.5] : [0, 0.6, 1.5],
      turno: 0.2,
    };
  });
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...atril(estado),
  ...terminal(estado),
  ...fuente(estado),
  ...spliterator(estado),
  ...receptores(estado),
  ...datos(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 48 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
