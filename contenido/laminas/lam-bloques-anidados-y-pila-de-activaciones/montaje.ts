/**
 * A la izquierda, el texto: tres bloques, uno dentro de otro. A la derecha, la pila: cada llamada se apoya en la de quien
 * la ha hecho, y del marco de abajo asoma lo que lleva escrito. Los dos enlaces de `escribe` salen de su marco.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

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
const CUERPO = 0.85;
const TEXTO_X = -11.4;
const GRUESO = 0.7;

/** Un bloque del texto, con sus renglones en el margen que deja el de dentro. */
function texto({ bloque, impresa = false }: Estado): readonly Solido[] {
  const uno = (
    cual: Bloque,
    nivel: number,
    z: number,
    mide: readonly [number, number],
    renglones: readonly (readonly [string, number])[],
  ): Solido =>
    caja(
      `bloque-${cual}`,
      `bloque-${cual}`,
      [TEXTO_X, SUELO + nivel * GRUESO, z],
      [mide[0], GRUESO, mide[1]],
      nivel === 1 ? 'carton' : 'papel',
      {
        luz: bloque === cual || (cual === 'escribe' && impresa) ? 1 : 0,
        tono: nivel === 0 ? -0.1 : 0,
        aparte: [0, nivel * 2, 0],
        turno: 1 - nivel / 2,
        impresos: renglones.map(([suyo, donde]) => letra(suyo, CUERPO, [0, donde])),
      },
    );
  const suyos = [
    uno(
      'programa',
      0,
      0,
      [17, 15],
      [
        ['procedure baja(n, hazlo);', -6.5],
        ['procedure nada; ;', 5.2],
        ['baja(3, nada)', 6.5],
      ],
    ),
    uno(
      'baja',
      1,
      -0.7,
      [15, 10],
      [
        ['if n = 1 then', 0.6],
        ['begin hazlo; escribe end', 2],
        ['else baja(n - 1, escribe)', 3.4],
      ],
    ),
    uno(
      'escribe',
      2,
      -3.4,
      [13, 3.4],
      [
        ['procedure escribe;', -0.7],
        ['imprime(n);', 0.7],
      ],
    ),
  ];
  return [bandeja('mesa-del-texto', 'texto', suyos.slice(0, 1), { margen: 0.6, grosor: SUELO }), ...suyos];
}

const MARCOS = [
  { pieza: 'marco-programa', nombre: 'programa' },
  { pieza: 'marco-3', nombre: 'baja', n: '3', hazlo: 'nada' },
  { pieza: 'marco-2', nombre: 'baja', n: '2', hazlo: 'escribe' },
  { pieza: 'marco-1', nombre: 'baja', n: '1', hazlo: 'escribe' },
  { pieza: 'marco-escribe', nombre: 'escribe' },
] as const;
const PILA_X = 9.4;
const ANCHO = 17.6;
const ALTO = 1.1;
/** Lo que asoma de cada marco por delante del que tiene encima. */
const ASOMA = 2.8;
const FONDO = -7.4;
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
          impresos: [letra(marco.nombre, 1, [-6.1, (fondo - ASOMA) / 2])],
        },
      ),
      ...(deBaja
        ? [
            tarjeta(
              `${marco.pieza}/n`,
              marco.pieza,
              asoma(i, -1.4),
              { renglones: [`n  ${marco.n}`], cuerpo: 1.15, ancho: 4, fondo: 1.9, grosor: 0.35 },
              { ...encima(i), luz: nLuce ? (impresa === true ? 1 : 0.6) : 0 },
            ),
            tarjeta(
              `${marco.pieza}/hazlo`,
              marco.pieza,
              asoma(i, 4.1),
              { renglones: [`hazlo  ${marco.hazlo}`], cuerpo: 0.75, ancho: 6.6, fondo: 1.7, grosor: 0.35 },
              encima(i),
            ),
          ]
        : []),
    ];
  });
  const enlaces = vivas < 5 ? [] : [...enlace('acceso', acceso, sigue), ...enlace('control', control, sigue)];
  return [
    caja('suelo-de-la-pila', 'pila', [PILA_X, 0, -0.4], [ANCHO + 1.2, SUELO, 15.2], 'carton', { tono: -0.2 }),
    ...marcos,
    ...enlaces,
    ...(suyos ? deCadaBloque() : []),
  ];
}

/** El de acceso acaba en la `n` del marco en el que se creó `escribe`; el de control, en el marco de quien ha llamado. */
const ENLACES = {
  acceso: { x: -1.4, marco: 2, llega: -1.4, hondo: -1.1 },
  control: { x: 4.6, marco: 3, llega: 8.1, hondo: 0 },
} as const;

function enlace(cual: keyof typeof ENLACES, tendido: boolean, sigue: Estado['sigue']): readonly Solido[] {
  const { x, marco, llega, hondo } = ENLACES[cual];
  const pieza = `enlace-de-${cual}`;
  const mas: Mas = { aparte: [0, 4.4, 0], turno: 0 };
  const en = asoma(4, x);
  const [hastaX, hastaY, hastaZ] = asoma(marco, llega);
  return [
    tarjeta(
      pieza,
      pieza,
      en,
      { renglones: [cual], cuerpo: 0.95, ancho: 5.4, fondo: 1.9, grosor: 0.35, material: 'cobre' },
      { ...mas, luz: sigue === cual ? 1 : 0 },
    ),
    ...flecha(
      `hilo-${cual}`,
      pieza,
      [en[0] + (cual === 'control' ? 2.4 : 0), en[1] + 0.35, en[2] + 0.8],
      [hastaX, hastaY + (cual === 'acceso' ? 0.35 : 0), hastaZ + hondo],
      { tendida: tendido, arco: 1.1, radio: 0.1 },
      { ...mas, luz: sigue === cual ? 1 : 0 },
    ),
  ];
}

/** Del bloque de `baja` salen tres marcos iguales, cada uno con sus valores. */
const deCadaBloque = (): readonly Solido[] =>
  [1, 2, 3].flatMap((i) =>
    flecha(
      `de-baja-${String(i)}`,
      null,
      [TEXTO_X + 7.2, SUELO + 2 * GRUESO, 1 - i * 0.9],
      asoma(i, -ANCHO / 2 + 0.4),
      { arco: 1.4, radio: 0.09 },
    ),
  );

const POSE = conCamara([...texto(REPOSO), ...pila(REPOSO)], { grados: -8, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  // La misma en todos los pasos, para que el dibujo no dé saltos.
  pose: POSE,
  solidos: [...texto(estado), ...pila(estado)],
});
