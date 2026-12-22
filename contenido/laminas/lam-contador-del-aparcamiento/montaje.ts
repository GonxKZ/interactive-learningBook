/**
 * El letrero del aparcamiento como una escalera de cartón. Cada estado es un peldaño con el aparcamiento encima,
 * sus tres plazas y su letrero, y cada coche de más lo sube. Las guardas son dos barreras de cartón con dos solapas,
 * una por cada cámara, y de cada barrera salen los hilos de las flechas que gobierna.
 *
 * Una solapa se levanta cuando es cierto lo que dice. Con las dos levantadas se sigue la flecha del peldaño en el que
 * está la máquina, si la hay. Qué flecha se sigue lo calcula `seSigue`, también cuando el lector quita una solapa.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const PLAZAS = 3;
export type Coches = 0 | 1 | 2 | 3;

/** Las cuatro mitades de las guardas: qué cámara miran y si piden que haya un coche o que no lo haya. */
const MITADES = [
  { id: 'guarda-de-entrada/entra', guarda: 'guarda-de-entrada', camara: 'entra', pide: true },
  { id: 'guarda-de-entrada/y-no-sale', guarda: 'guarda-de-entrada', camara: 'sale', pide: false },
  { id: 'guarda-de-salida/sale', guarda: 'guarda-de-salida', camara: 'sale', pide: true },
  { id: 'guarda-de-salida/y-no-entra', guarda: 'guarda-de-salida', camara: 'entra', pide: false },
] as const;
export type Mitad = (typeof MITADES)[number]['id'];

export interface Estado {
  /** Lo que recuerda el letrero. */
  readonly coches: Coches;
  /** Lo que ven las dos cámaras en este instante. */
  readonly entra: boolean;
  readonly sale: boolean;
  /** La mitad de una guarda que el lector ha quitado, si ha quitado alguna. */
  readonly quitada: Mitad | null;
  /** Si acaba de abrir. Es cuando se sigue la flecha del inicio. */
  readonly abriendo?: true;
  /** Si el letrero cuenta un coche que no está. Del último de su peldaño se ve solo el contorno. */
  readonly sobraUno?: true;
}

export const REPOSO: Estado = { coches: 0, entra: false, sale: false, quitada: null };

const seCumple = (estado: Estado, { id, camara, pide }: (typeof MITADES)[number]): boolean =>
  id === estado.quitada || estado[camara] === pide;

const seAbre = (estado: Estado, guarda: string): boolean =>
  MITADES.filter((mitad) => mitad.guarda === guarda).every((mitad) => seCumple(estado, mitad));

/** Las flechas que se siguen en este instante, que son una o ninguna. */
export function seSigue(estado: Estado): readonly string[] {
  const { coches } = estado;
  return [
    ...(coches < PLAZAS && seAbre(estado, 'guarda-de-entrada') ? [`sube-${coches}`] : []),
    ...(coches > 0 && seAbre(estado, 'guarda-de-salida') ? [`baja-${coches}`] : []),
  ];
}

const ENTRE_PELDANOS = 8.4;
const ALTO_DE_PELDANO = 2.1;
const BASE = { ancho: 7, alto: 0.4, fondo: 6.4 };
const PLAZA = 2.1;

const estados = [0, 1, 2, 3] as const satisfies readonly Coches[];
const xDe = (n: number): number => (n - PLAZAS / 2) * ENTRE_PELDANOS;
/** La altura a la que está el suelo del aparcamiento con `n` coches. */
const alturaDe = (n: number): number => (n + 1) * ALTO_DE_PELDANO;

/** Al separar las piezas, los suelos, las flechas, las barreras y sus hilos suben juntos, y ninguno queda suelto. */
const SUBE_TODO = 1.6;
const QUIETO: V3 = [0, 0, 0];
const CON_TODO: V3 = [0, SUBE_TODO, 0];

type Puntos = readonly (readonly [x: number, z: number])[];

const rectangulo = (x: number, z: number, ancho: number, alto: number): Puntos => [
  [x - ancho / 2, z - alto / 2],
  [x + ancho / 2, z - alto / 2],
  [x + ancho / 2, z + alto / 2],
  [x - ancho / 2, z + alto / 2],
];

const COCHE = { ancho: 1.4, alto: 0.65, largo: 3.1 };

/** El hueco de un coche que no está: su contorno, recortado en papel y puesto en el suelo. */
const contornoDeCoche = (n: Coches, lugar: number, [x, y, z]: V3): Solido => ({
  id: `contorno-${n}-${lugar}`,
  pieza: `estado-${n}`,
  forma: 'hoja',
  en: [x, y + 0.02, z],
  hoja: {
    contorno: rectangulo(0, 0, COCHE.ancho, COCHE.largo),
    huecos: [rectangulo(0, 0, COCHE.ancho - 0.4, COCHE.largo - 0.4)],
  },
  grosor: 0.08,
  material: 'papel',
  tono: -0.7,
});

/** El peldaño, las tres plazas con sus coches y el letrero de pie. */
function peldano(n: Coches, encendido: boolean, sobraUno: boolean): readonly Solido[] {
  const pieza = `estado-${n}`;
  const [x, suelo] = [xDe(n), alturaDe(n)];
  const plaza = (lugar: number): number => x + (lugar - (PLAZAS - 1) / 2) * PLAZA;
  const lleno = n === PLAZAS;
  const solidos: readonly Solido[] = [
    {
      id: `peldano-${n}`,
      pieza,
      forma: 'caja',
      en: [x, 0, 0],
      mide: [BASE.ancho, suelo - BASE.alto, BASE.fondo],
      material: 'carton',
      tono: -0.1,
    },
    {
      id: `suelo-${n}`,
      pieza,
      forma: 'caja',
      en: [x, suelo - BASE.alto, 0],
      mide: [BASE.ancho, BASE.alto, BASE.fondo],
      material: 'papel',
    },
    ...[-1, 1].map((lado): Solido => ({
      id: `raya-${n}-${lado}`,
      pieza,
      forma: 'caja',
      en: [x + (lado * PLAZA) / 2, suelo, 0.5],
      mide: [0.12, 0.05, 4.2],
      material: 'carton',
      tono: -0.6,
    })),
    ...Array.from({ length: n }, (_, lugar): readonly Solido[] => {
      const en: V3 = [plaza(lugar), suelo, 0.5];
      if (sobraUno && lugar === n - 1) return [contornoDeCoche(n, lugar, en)];
      return [
        {
          id: `coche-${n}-${lugar}`,
          pieza,
          forma: 'caja',
          en,
          mide: [COCHE.ancho, COCHE.alto, COCHE.largo],
          canto: 0.2,
          material: 'carton',
          tono: 0.35 - lugar * 0.3,
          aparte: [0, SUBE_TODO + 0.45, 0],
        },
        {
          id: `techo-${n}-${lugar}`,
          pieza,
          forma: 'caja',
          en: [plaza(lugar), suelo + COCHE.alto, 0.3],
          mide: [1.2, 0.5, 1.5],
          canto: 0.18,
          material: 'papel',
          aparte: [0, SUBE_TODO + 0.95, 0],
        },
      ];
    }).flat(),
    {
      id: `letrero-${n}`,
      pieza,
      forma: 'hoja',
      en: [x, suelo, -2.6],
      giro: [82, 0, 0],
      hoja: {
        contorno: rectangulo(0, -2, lleno ? 6 : 3.4, 4),
        impresos: lleno
          ? [
              { texto: String(n), en: [0, -2.7], cuerpo: 2.1 },
              { texto: 'COMPLETO', en: [0, -0.8], cuerpo: 0.9 },
            ]
          : [{ texto: String(n), en: [0, -2], cuerpo: 2.6 }],
      },
      grosor: 0.12,
      material: 'papel',
      luz: encendido ? 1 : 0,
      aparte: [0, SUBE_TODO + 0.9, 0],
    },
  ];
  // El peldaño se queda en la mesa, y lo que lleva encima sube con las flechas que llegan a él.
  return solidos.map((solido, capa) => ({
    aparte: capa === 0 ? QUIETO : CON_TODO,
    ...solido,
    turno: 0.5,
  }));
}

const centro = (desde: V3, hasta: V3, arco: number): V3 => [
  (desde[0] + hasta[0]) / 2,
  (desde[1] + hasta[1]) / 2 + arco,
  (desde[2] + hasta[2]) / 2,
];

interface Flecha {
  readonly id: string;
  readonly desde: V3;
  readonly hasta: V3;
  readonly arco: number;
}

/** Un hilo en arco con su punta de papel, que sigue la dirección con la que el hilo llega. */
function flecha({ id, desde, hasta, arco }: Flecha, encendida: boolean): readonly Solido[] {
  const [dx, dy] = [hasta[0] - desde[0], hasta[1] - desde[1]];
  const luz = encendida ? 1 : 0;
  return [
    {
      id: `hilo-${id}`,
      pieza: id,
      forma: 'hilo',
      en: desde,
      hasta,
      arco,
      radio: encendida ? 0.17 : 0.11,
      material: 'papel',
      tono: -0.7,
      luz,
      aparte: CON_TODO,
      turno: 0,
    },
    {
      id: `punta-${id}`,
      pieza: id,
      forma: 'hoja',
      en: hasta,
      giro: [90, 0, (Math.atan2(dy - 4 * arco, dx) * 180) / Math.PI],
      hoja: {
        contorno: [
          [0.35, 0],
          [-1.2, 0.65],
          [-0.8, 0],
          [-1.2, -0.65],
        ],
      },
      grosor: 0.12,
      material: 'papel',
      tono: -0.7,
      luz,
      aparte: CON_TODO,
      turno: 0,
    },
  ];
}

/** Las que suben van por detrás y las que bajan por delante, y ninguna cruza un letrero. */
const SUBIDAS: readonly Flecha[] = estados.slice(0, -1).map((n) => ({
  id: `sube-${n}`,
  desde: [xDe(n) + 2.6, alturaDe(n) + 0.2, -1.6],
  hasta: [xDe(n + 1) - 3, alturaDe(n + 1) + 0.5, -1.6],
  arco: 2.4,
}));
const BAJADAS: readonly Flecha[] = estados.slice(1).map((n) => ({
  id: `baja-${n}`,
  desde: [xDe(n) - 2.6, alturaDe(n) + 0.2, 2.6],
  hasta: [xDe(n - 1) + 3, alturaDe(n - 1) + 0.5, 2.6],
  arco: 1.7,
}));
const INICIO: Flecha = {
  id: 'inicio',
  desde: [xDe(0) - 6.8, alturaDe(0) + 1.4, 0],
  hasta: [xDe(0) - 3.7, alturaDe(0) + 0.4, 0],
  arco: 1.2,
};

const BARRERA = { ancho: 13.6, alto: 5.4 };
const VENTANA = { ancho: 5.6, alto: 2.2, cae: 1.4 };

interface Sitio {
  readonly id: 'guarda-de-entrada' | 'guarda-de-salida';
  readonly en: V3;
  readonly titulo: string;
  /** Lo que dice cada solapa, en dos renglones. */
  readonly textos: readonly [readonly [string, string], readonly [string, string]];
  readonly flechas: readonly Flecha[];
}

const BARRERAS: readonly Sitio[] = [
  {
    id: 'guarda-de-entrada',
    en: [-8.8, 7.6, -6.5],
    titulo: 'Para sumar uno',
    textos: [
      ['entra', 'un coche'],
      ['y no sale', 'ninguno'],
    ],
    flechas: SUBIDAS,
  },
  {
    id: 'guarda-de-salida',
    en: [8.2, 0, 8.5],
    titulo: 'Para restar uno',
    textos: [
      ['sale', 'un coche'],
      ['y no entra', 'ninguno'],
    ],
    flechas: BAJADAS,
  },
];

function barrera({ id, en, titulo, textos, flechas }: Sitio, estado: Estado): readonly Solido[] {
  const [x, y, z] = en;
  const mitades = MITADES.filter(({ guarda }) => guarda === id);
  const sitio = (lado: number): number => (lado === 0 ? -1 : 1) * 3.2;
  const abierta = seAbre(estado, id);
  return [
    {
      id: `barrera-${id}`,
      pieza: id,
      forma: 'hoja',
      en,
      giro: [90, 0, 0],
      hoja: {
        contorno: rectangulo(0, -BARRERA.alto / 2, BARRERA.ancho, BARRERA.alto),
        huecos: mitades.map((_, lado) =>
          rectangulo(
            sitio(lado),
            -VENTANA.cae - VENTANA.alto / 2 + 0.4,
            VENTANA.ancho - 0.4,
            VENTANA.alto - 0.4,
          ),
        ),
        impresos: [{ texto: titulo, en: [0, -BARRERA.alto + 0.9], cuerpo: 0.95 }],
      },
      grosor: 0.2,
      material: 'carton',
      aparte: CON_TODO,
      turno: 0,
    },
    ...mitades.flatMap((mitad, lado): readonly Solido[] => {
      if (mitad.id === estado.quitada) return [];
      const cierta = seCumple(estado, mitad);
      const solapa: Solido = {
        id: mitad.id,
        pieza: mitad.id,
        forma: 'hoja',
        en: [x + sitio(lado), y + VENTANA.cae + VENTANA.alto, z + 0.25],
        // La solapa cuelga de su bisagra, y levantada mira hacia quien lee.
        giro: [cierta ? 38 : 90, 0, 0],
        hoja: {
          contorno: rectangulo(0, VENTANA.alto / 2, VENTANA.ancho, VENTANA.alto),
          impresos: (textos[lado] ?? []).map((texto, renglon) => ({
            texto,
            en: [0, VENTANA.alto / 2 + (renglon - 0.5) * 0.92] as const,
            cuerpo: 0.74,
          })),
        },
        material: 'papel',
        luz: cierta ? 0.8 : 0,
        aparte: [0, SUBE_TODO, 1.4],
        turno: 0,
      };
      return [solapa];
    }),
    ...flechas.map(({ id: suya, desde, hasta, arco }, lugar): Solido => ({
      id: `mando-${suya}`,
      pieza: id,
      forma: 'hilo',
      // De la esquina de abajo o del canto de arriba, para que ninguno pase por delante de una solapa.
      en: id === 'guarda-de-entrada' ? [x + BARRERA.ancho / 2 - 0.2, y + 0.2, z] : [x, y + BARRERA.alto, z],
      hasta: centro(desde, hasta, arco),
      radio: 0.045,
      // Los que van más lejos suben más, y pasan por encima de los letreros.
      arco: 0.6 + lugar * 1.1,
      material: 'papel',
      tono: -0.4,
      luz: abierta ? 0.5 : 0,
      aparte: CON_TODO,
      turno: 0,
    })),
  ];
}

export function montaje(estado: Estado): Montaje {
  const seguidas = seSigue(estado);
  return {
    metros: 0.01,
    pose: { mira: [-0.9, 5.5, 0], distancia: 75, grados: -14, altura: 24 },
    solidos: [
      ...flecha(INICIO, estado.abriendo === true),
      ...estados.flatMap((n) =>
        peldano(n, n === estado.coches, n === estado.coches && estado.sobraUno === true),
      ),
      ...BARRERAS.flatMap((una) => [
        ...una.flechas.flatMap((suya) => flecha(suya, seguidas.includes(suya.id))),
        ...barrera(una, estado),
      ]),
    ],
  };
}

/** Lo que recuerda el letrero y lo que ven las cámaras en cada instante de la mañana. */
const MANANA: readonly Estado[] = [
  { ...REPOSO, abriendo: true },
  { ...REPOSO, entra: true },
  { ...REPOSO, coches: 1, entra: true },
  { ...REPOSO, coches: 2, entra: true, sale: true },
  { ...REPOSO, coches: 2, sale: true },
  { ...REPOSO, coches: 1 },
  { ...REPOSO, coches: 1, entra: true },
];

/** Con 2 coches dentro y uno en cada puerta, si la guarda de la entrada no mira la salida. */
const SIN_LA_SALIDA: Estado = { ...REPOSO, coches: 2, quitada: 'guarda-de-entrada/y-no-sale' };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'la-manana-del-letrero': MANANA,
  'sin-mirar-la-salida': [
    SIN_LA_SALIDA,
    { ...SIN_LA_SALIDA, entra: true, sale: true },
    { ...SIN_LA_SALIDA, coches: 3, sobraUno: true },
  ],
};

/** En qué estado está el dibujo en cada paso de los recorridos. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const estado = PASOS[recorrido]?.[paso];
  if (estado === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return estado;
}
