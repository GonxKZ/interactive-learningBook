/**
 * A la izquierda, el texto: tres bloques, uno dentro de otro. A la derecha, la pila: cada llamada se apoya en la de quien
 * la ha hecho, y del marco de abajo asoma lo que lleva escrito. Los dos enlaces de `escribe` salen de su marco.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Bloque = 'programa' | 'baja' | 'escribe';

export interface Estado {
  /** Cuántas llamadas hay a medias, contando el programa. */
  readonly vivas: 1 | 2 | 3 | 4 | 5;
  readonly recien?: boolean;
  readonly bloque?: Bloque;
  /** Los tres marcos que salen del bloque de `baja`. */
  readonly suyos?: boolean;
  readonly control?: boolean;
  readonly acceso?: boolean;
  readonly sigue?: 'control' | 'acceso';
  readonly impresa?: boolean;
}

export const REPOSO: Estado = { vivas: 5, control: true, acceso: true };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'como-se-ha-llegado': ([1, 2, 3, 4, 5] as const).map((vivas) => ({ vivas, recien: true })),
  'que-n-es': [
    { vivas: 5, bloque: 'escribe' },
    { vivas: 5, bloque: 'baja', suyos: true },
    { vivas: 5, control: true, sigue: 'control' },
    { vivas: 5, control: true, acceso: true, sigue: 'acceso' },
    { vivas: 5, control: true, acceso: true, sigue: 'acceso', impresa: true },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.27;
const TEXTO_X = -11.2;
const GRUESO = 0.6;
/** Lo que avanza cada letra, en cuerpos: 0,6 de su tamaño, que es 0,86 del cuerpo. */
const AVANCE = 0.516;

/** Un renglón que empieza en `x`, como en una página. */
const renglon = (texto: string, x: number, z: number, cuerpo = CUERPO): Impreso =>
  letra(texto, cuerpo, [x + (texto.length * cuerpo * AVANCE) / 2, z]);

/**
 * Un bloque del texto: desde qué z hasta cuál, y sus renglones con lo que se meten hacia dentro. Al despiezarlo sube
 * hacia quien mira, y no le tapa ningún renglón al que tiene debajo.
 */
const BLOQUES = {
  programa: {
    ancho: 21,
    z: [-10, 9.2],
    sube: [0, 0, 0],
    renglones: [
      ['procedure baja(n, hazlo);', 0, -8.9],
      ['procedure nada; ;', 0, 5.95],
      ['baja(3, nada)', 0, 7.85],
    ],
  },
  baja: {
    ancho: 19.4,
    z: [-6.9, 4.1],
    sube: [0, 1.1, 0.5],
    renglones: [
      ['if n = 1 then', 0, -0.6],
      ['begin hazlo; escribe end', 1.3, 1.15],
      ['else baja(n - 1, escribe)', 0, 2.9],
    ],
  },
  escribe: {
    ancho: 17.8,
    z: [-6.4, -2.55],
    sube: [0, 1.8, 1.5],
    renglones: [
      ['procedure escribe;', 0, -5.4],
      ['imprime(n);', 1.3, -3.6],
    ],
  },
} as const satisfies Record<
  Bloque,
  {
    readonly ancho: number;
    readonly z: readonly [number, number];
    readonly sube: V3;
    readonly renglones: readonly (readonly [string, number, number])[];
  }
>;

function texto({ bloque, impresa = false }: Estado): readonly Solido[] {
  const suyos = (['programa', 'baja', 'escribe'] as const).map((cual, nivel) => {
    const { ancho, z, sube, renglones } = BLOQUES[cual];
    const centro = (z[0] + z[1]) / 2;
    return caja(
      `bloque-${cual}`,
      `bloque-${cual}`,
      [TEXTO_X, SUELO + nivel * GRUESO, centro],
      [ancho, GRUESO, z[1] - z[0]],
      nivel === 1 ? 'carton' : 'papel',
      {
        luz: bloque === cual || (cual === 'escribe' && impresa) ? 1 : 0,
        tono: nivel === 0 ? -0.1 : 0,
        aparte: sube,
        turno: 1 - nivel / 2,
        impresos: renglones.map(([suyo, entra, donde]) =>
          renglon(suyo, -ancho / 2 + 0.7 + entra, donde - centro),
        ),
      },
    );
  });
  return [bandeja('mesa-del-texto', 'texto', suyos.slice(0, 1), { margen: 0.5, grosor: SUELO }), ...suyos];
}

const MARCOS = [
  { pieza: 'marco-programa', nombre: 'programa' },
  { pieza: 'marco-3', nombre: 'baja', n: '3', hazlo: 'nada' },
  { pieza: 'marco-2', nombre: 'baja', n: '2', hazlo: 'escribe' },
  { pieza: 'marco-1', nombre: 'baja', n: '1', hazlo: 'escribe' },
  { pieza: 'marco-escribe', nombre: 'escribe' },
] as const;
const PILA_X = 11.6;
const ANCHO = 21.2;
const ALTO = 1.1;
/** Lo que asoma de cada marco por delante del que tiene encima. */
const ASOMA = 3.3;
const FONDO = -8.7;
/** El centro de lo que asoma del marco `i`, contando desde abajo, y a esa altura. */
const asoma = (i: number, x: number): V3 => [
  PILA_X + x,
  SUELO + (i + 1) * ALTO,
  FONDO + (MARCOS.length - i - 0.5) * ASOMA,
];

function pila(estado: Estado): readonly Solido[] {
  const { vivas, recien = false, suyos = false, control = false, acceso = false, sigue, impresa } = estado;
  const encima = (i: number): Mas => ({ aparte: [0, i * 1.1, 0], turno: 0 });
  const marcos = MARCOS.slice(0, vivas).flatMap((marco, i): readonly Solido[] => {
    const fondo = (MARCOS.length - i) * ASOMA;
    const deBaja = 'n' in marco;
    const nLuce = (i === 2 && sigue === 'acceso') || (i === 3 && sigue === 'control');
    return [
      caja(
        marco.pieza,
        marco.pieza,
        [PILA_X, SUELO + i * ALTO, FONDO + fondo / 2],
        [ANCHO, ALTO, fondo],
        i % 2 === 0 ? 'papel' : 'carton',
        {
          ...encima(i),
          luz: (recien && i === vivas - 1) || (suyos && deBaja) ? 0.8 : 0,
          impresos: [renglon(marco.nombre, -ANCHO / 2 + 0.7, (fondo - ASOMA) / 2)],
        },
      ),
      ...(deBaja
        ? [
            tarjeta(
              `${marco.pieza}/n`,
              marco.pieza,
              asoma(i, -2.05),
              { renglones: [`n ${marco.n}`], cuerpo: 1.25, ancho: 3.8, fondo: 2.3, grosor: 0.4 },
              { ...encima(i), luz: nLuce ? (impresa === true ? 1 : 0.6) : 0 },
            ),
            caja(`${marco.pieza}/hazlo`, marco.pieza, asoma(i, 5.15), [10.4, 0.4, 2.3], 'papel', {
              ...encima(i),
              impresos: [letra(`hazlo ${marco.hazlo}`, 1.22)],
            }),
          ]
        : []),
    ];
  });
  const enlaces = vivas < 5 ? [] : [...enlace('acceso', acceso, sigue), ...enlace('control', control, sigue)];
  return [
    caja(
      'suelo-de-la-pila',
      'pila',
      [PILA_X, 0, FONDO + (MARCOS.length * ASOMA) / 2],
      [ANCHO + 1, SUELO, MARCOS.length * ASOMA + 1],
      'carton',
      { tono: -0.2 },
    ),
    ...marcos,
    ...enlaces,
    ...(suyos ? deCadaBloque() : []),
  ];
}

/**
 * El de acceso acaba en el canto de la `n` del marco en el que se creó `escribe`, y baja por el pasillo que queda entre
 * los nombres y las variables. El de control acaba en el marco de quien ha llamado.
 */
const ENLACES = {
  acceso: { x: -1.25, sale: -3, marco: 2, llega: -3.9, alto: 0.4 },
  control: { x: 6.3, sale: 2.85, marco: 3, llega: 10.2, alto: 0 },
} as const;

function enlace(cual: keyof typeof ENLACES, tendido: boolean, sigue: Estado['sigue']): readonly Solido[] {
  const { x, sale, marco, llega, alto } = ENLACES[cual];
  const pieza = `enlace-de-${cual}`;
  const mas: Mas = { aparte: [0, 4.4, 0], turno: 0, luz: sigue === cual ? 1 : 0 };
  const en = asoma(4, x);
  const [hastaX, hastaY, hastaZ] = asoma(marco, llega);
  return [
    tarjeta(
      pieza,
      pieza,
      en,
      { renglones: [cual], cuerpo: 1.22, ancho: 6.2, fondo: 2.3, grosor: 0.4, material: 'carton' },
      { ...mas, tono: 0.35 },
    ),
    ...flecha(
      `hilo-${cual}`,
      pieza,
      [en[0] + sale, en[1] + 0.35, en[2] + 1],
      [hastaX, hastaY + alto, hastaZ],
      { tendida: tendido, arco: 0.9, radio: 0.1 },
      mas,
    ),
  ];
}

/** Del bloque de `baja` salen tres marcos iguales, cada uno con sus valores. */
const deCadaBloque = (): readonly Solido[] =>
  [1, 2, 3].flatMap((i) =>
    flecha(
      `de-baja-${String(i)}`,
      null,
      [TEXTO_X + 9.4, SUELO + 2 * GRUESO, 2.4 - i * 1.3],
      asoma(i, -ANCHO / 2 + 0.35),
      { arco: 1.4, radio: 0.09 },
    ),
  );

const POSE = conCamara([...texto(REPOSO), ...pila(REPOSO)], { grados: -6, altura: 53 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  // La misma en todos los pasos, para que el dibujo no dé saltos.
  pose: POSE,
  solidos: [...texto(estado), ...pila(estado)],
});
