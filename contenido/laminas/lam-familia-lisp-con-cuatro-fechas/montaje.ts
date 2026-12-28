/**
 * Los años van de izquierda a derecha, y cada Lisp es una tira que llega desde la primera de sus fechas hasta la última. Las
 * fechas son fichas de cuatro formas, una por cada cosa que puede querer decir que un lenguaje empieza. La que falta en
 * una tira es la que no dan las fuentes.
 *
 * Los hilos dicen de cuál salió cada uno. A Common Lisp llegan tres.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** En el orden en que se cuentan, que es también el de sus fechas. */
const CUENTA = ['lisp', 'maclisp', 'interlisp', 'maquinas-lisp', 'scheme', 'common-lisp'] as const;
type Cual = (typeof CUENTA)[number];

export interface Estado {
  /** Los que ya están. */
  readonly hay: readonly Cual[];
  readonly habla?: Cual;
}
export const REPOSO: Estado = { hay: CUENTA };
export const estadoDelPaso = pasosDe<Estado>({
  'separarse-y-juntarse': CUENTA.map((habla, i) => ({ hay: CUENTA.slice(0, i + 1), habla })),
}) satisfies EstadoDelPaso<Estado>;

/* — Las fechas ——————————————————————————————————————————————————————————————————— */

type Que = 'piensa' | 'hace' | 'escribe' | 'usa';
interface Fecha {
  readonly que: Que;
  readonly en: number;
  /** Si dura, desde cuándo y hasta cuándo. La ficha va encima, donde quepa. */
  readonly dura?: readonly [desde: number, hasta: number];
  /** Lo que pone. Sin ella, las fuentes no dan el año justo. */
  readonly pone?: string;
  /** Todavía no ha salido. */
  readonly falta?: true;
}
interface Tira {
  readonly nombre: string;
  /** Su fila, contada desde atrás. */
  readonly fila: number;
  readonly desde: number;
  readonly hasta: number;
  readonly fechas: readonly Fecha[];
}
/** Los meses, en décimas de año: abril es ,3 y otoño, ,8. */
const TIRAS: Readonly<Record<Cual, Tira>> = {
  interlisp: { nombre: 'Interlisp', fila: 0, desde: 1973, hasta: 1978, fechas: [] },
  lisp: {
    nombre: 'LISP',
    fila: 1,
    desde: 1955.4,
    hasta: 1965,
    fechas: [
      { que: 'piensa', en: 1956.4, dura: [1956, 1958], pone: '56' },
      { que: 'hace', en: 1958.8, pone: '58' },
      { que: 'escribe', en: 1960.3, pone: '60' },
      { que: 'usa', en: 1962.2, dura: [1960, 1965], pone: '60' },
    ],
  },
  maclisp: {
    nombre: 'MacLisp',
    fila: 2,
    desde: 1967.6,
    hasta: 1982,
    fechas: [
      { que: 'usa', en: 1968.4, dura: [1968.4, 1982] },
      { que: 'escribe', en: 1974.3, pone: '74' },
    ],
  },
  'maquinas-lisp': {
    nombre: 'máquinas Lisp',
    fila: 4,
    desde: 1973.3,
    hasta: 1982,
    fechas: [
      { que: 'hace', en: 1974.1, pone: '74' },
      { que: 'usa', en: 1981.2, pone: '81' },
    ],
  },
  'common-lisp': {
    nombre: 'Common Lisp',
    fila: 3,
    desde: 1980.4,
    hasta: 1986.8,
    fechas: [
      { que: 'piensa', en: 1981.2, pone: '81' },
      { que: 'hace', en: 1982.8, pone: '83' },
      { que: 'escribe', en: 1984.4, pone: '84' },
      { que: 'escribe', en: 1985.95, pone: '85', falta: true },
    ],
  },
  scheme: {
    nombre: 'Scheme',
    fila: 5,
    desde: 1974.1,
    hasta: 1991.8,
    fechas: [
      { que: 'piensa', en: 1975 },
      { que: 'hace', en: 1975, pone: '75' },
      { que: 'escribe', en: 1976.45, pone: '75' },
      { que: 'escribe', en: 1991, pone: '90' },
    ],
  },
};

const SUELO = 0.4;
const POR_ANO = 1.24;
const xDe = (ano: number): number => (ano - 1974) * POR_ANO;
const FILA = 3.85;
const zDe = (cual: Cual): number => -8.2 + TIRAS[cual].fila * FILA;
const EJE = 13.6;
const CUERPO = 1.3;
const DE_NOMBRE = 1.37;
const LADO = 1.7;
const SUBE: Mas = { aparte: [0, 0.9, 0.9], turno: 0.3 };

/** Una ficha con la forma de lo que dice: redonda, cuadrada, una página con la esquina cortada o de seis lados. */
function ficha(
  id: string,
  pieza: string | null,
  que: Que,
  [x, y, z]: V3,
  texto: string,
  mas: Mas = {},
): Solido {
  const impresos = texto === '' ? [] : [letra(texto, CUERPO)];
  const comun = {
    id,
    ...(pieza !== null && { pieza }),
    en: [x, y, z] satisfies V3,
    material: 'papel' as const,
    ...SUBE,
    ...mas,
  };
  const alto = 0.4;
  const [m, q] = [LADO / 2, LADO * 0.27];
  if (que === 'piensa') return { ...comun, forma: 'cilindro', mide: [LADO, alto, LADO], impresos };
  if (que === 'hace')
    return { ...comun, forma: 'caja', mide: [LADO - 0.1, alto + 0.25, LADO - 0.1], impresos };
  const contorno =
    que === 'escribe'
      ? ([
          [-m * 0.9, -m],
          [m * 0.9 - q, -m],
          [m * 0.9, -m + q],
          [m * 0.9, m],
          [-m * 0.9, m],
        ] as const)
      : ([
          [-m * 1.12, 0],
          [-m * 0.56, -m],
          [m * 0.56, -m],
          [m * 1.12, 0],
          [m * 0.56, m],
          [-m * 0.56, m],
        ] as const);
  return { ...comun, forma: 'hoja', grosor: alto, hoja: { contorno, impresos } };
}

function tira(cual: Cual, luz: number): readonly Solido[] {
  const { nombre, desde, hasta, fechas } = TIRAS[cual];
  const z = zDe(cual) + 0.55;
  const [x0, x1] = [xDe(desde), xDe(hasta)];
  const ancho = 0.5 * DE_NOMBRE * nombre.length + 0.8;
  const arriba = SUELO + 0.25;
  return [
    caja(`tira-${cual}`, cual, [(x0 + x1) / 2, SUELO, z], [x1 - x0, 0.25, 2], 'papel', {
      tono: -0.1,
      luz: luz * 0.4,
      // El que cambió de nombre no tiene ninguna de las cuatro.
      impresos: fechas.length === 0 ? [letra('73', CUERPO, [1.1 - (x1 - x0) / 2, 0])] : [],
    }),
    caja(`nombre-${cual}`, cual, [x0 + ancho / 2 + 1.6, SUELO, z - 2.1], [ancho, 0.12, 1.4], 'carton', {
      tono: 0.35,
      luz: luz * 0.4,
      impresos: [letra(nombre, DE_NOMBRE, [0, 0], { letra: 'interfaz' })],
    }),
    ...fechas.flatMap(({ que, en, dura, pone = '', falta = false }, i): readonly Solido[] => {
      const x = xDe(en);
      // La que se piensa y se hace a la vez: la cuadrada, encima de la redonda.
      const debajo = fechas.some((otra, j) => j < i && otra.en === en);
      return [
        ...(dura === undefined
          ? []
          : [
              caja(
                `dura-${cual}-${que}`,
                cual,
                [(xDe(dura[0]) + xDe(dura[1])) / 2, arriba, z],
                [xDe(dura[1]) - xDe(dura[0]), 0.14, 0.5],
                'papel',
                { tono: -0.35, luz: luz * 0.4 },
              ),
            ]),
        falta
          ? ficha(`fecha-${cual}-${String(i)}`, cual, que, [x, arriba - 0.35, z], pone, {
              tono: -0.5,
              aparte: [0, 0, 0],
            })
          : ficha(`fecha-${cual}-${String(i)}`, cual, que, [x, arriba + (debajo ? 0.4 : 0), z], pone, {
              luz,
            }),
      ];
    }),
  ];
}

/* — De cuál salió cada uno —————————————————————————————————————————————————————————— */

interface Salida {
  readonly de: Cual;
  readonly a: Cual;
  /** En qué año sale, y a qué altura de la tira llega. */
  readonly cuando: number;
  readonly llega: number;
  /** Cuánto se aparta del centro de su tira. */
  readonly sale?: number;
}
const SALEN: readonly Salida[] = [
  { de: 'lisp', a: 'maclisp', cuando: 1964.7, llega: 1967.7 },
  { de: 'lisp', a: 'interlisp', cuando: 1964.7, llega: 1973.1 },
  { de: 'maclisp', a: 'maquinas-lisp', cuando: 1972, llega: 1973.4 },
  { de: 'maclisp', a: 'scheme', cuando: 1969.1, llega: 1974.2 },
  { de: 'maclisp', a: 'common-lisp', cuando: 1979.6, llega: 1980.5 },
  // Por el final de la tira: encima lleva su nombre.
  { de: 'maquinas-lisp', a: 'common-lisp', cuando: 1981.95, llega: 1983.1, sale: 0.2 },
  { de: 'scheme', a: 'common-lisp', cuando: 1984.6, llega: 1984.6 },
];
const hilos = ({ hay, habla }: Estado): readonly Solido[] =>
  SALEN.flatMap(({ de, a, cuando, llega, sale = 0.9 }) => {
    if (!hay.includes(de) || !hay.includes(a)) return [];
    const [z0, z1] = [zDe(de) + 0.55, zDe(a) + 0.55];
    const baja = Math.sign(z1 - z0);
    const encendido = habla === a;
    return flecha(
      `sale-${de}-${a}`,
      a,
      [xDe(cuando), SUELO + 0.3, z0 + baja * sale],
      [xDe(llega), SUELO + 0.35, z1 - baja * (baja === 1 ? 0.6 : 0.8)],
      { arco: 0.5 + Math.abs(z1 - z0) * 0.09, radio: encendido ? 0.13 : 0.08 },
      { luz: encendido ? 1 : 0 },
    );
  });

/* — La hoja ————————————————————————————————————————————————————————————————————— */

const LUSTROS = [1955, 1960, 1965, 1970, 1975, 1980, 1985, 1990] as const;
const [IZQUIERDA, DERECHA] = [xDe(1955) - 1.9, xDe(1993)];
const DETRAS = -11.2;
const DELANTE = EJE + 1.1;

const hoja = (): readonly Solido[] => [
  caja(
    'hoja',
    null,
    [(IZQUIERDA + DERECHA) / 2, 0, (DETRAS + DELANTE) / 2],
    [DERECHA - IZQUIERDA, SUELO, DELANTE - DETRAS],
    'carton',
    {
      impresos: LUSTROS.map((ano) =>
        letra(String(ano), CUERPO, [xDe(ano) - (IZQUIERDA + DERECHA) / 2, EJE - (DETRAS + DELANTE) / 2]),
      ),
    },
  ),
  ...LUSTROS.map((ano) =>
    caja(
      `raya-${String(ano)}`,
      null,
      [xDe(ano), SUELO, (DETRAS + EJE - 0.9) / 2],
      [0.07, 0.02, EJE - 0.9 - DETRAS],
      'carton',
      { tono: -0.45 },
    ),
  ),
];

const QUE_DICE: Readonly<Record<Que, string>> = {
  piensa: 'pensado',
  hace: 'hecho',
  escribe: 'escrito',
  usa: 'usado',
};
/** Qué quiere decir cada forma. Va detrás, donde no hay ningún Lisp. */
function leyenda(): readonly Solido[] {
  const [x, z] = [xDe(1986.5), -7.6];
  return [
    caja('leyenda', null, [x, SUELO, z], [15.2, 0.2, 5.4], 'carton', { tono: 0.4 }),
    ...(['piensa', 'hace', 'escribe', 'usa'] as const).flatMap((que, i) => {
      const [dx, dz] = [(i % 2) * 7.4 - 6.4, Math.floor(i / 2) * 2.5 - 1.25];
      const texto = QUE_DICE[que];
      return [
        ficha(`leyenda-${que}`, null, que, [x + dx, SUELO + 0.2, z + dz], '', { aparte: [0, 0, 0] }),
        caja(`leyenda-${que}-dice`, null, [x + dx + 3.6, SUELO + 0.2, z + dz], [4.6, 0.02, 1.5], 'carton', {
          tono: 0.4,
          impresos: [
            letra(texto, DE_NOMBRE, [0.5 * DE_NOMBRE * 0.46 * texto.length - 2.2, 0], { letra: 'interfaz' }),
          ],
        }),
      ];
    }),
  ];
}

function todos(estado: Estado): readonly Solido[] {
  return [
    ...hoja(),
    ...leyenda(),
    ...estado.hay.flatMap((cual) => tira(cual, estado.habla === cual ? 1 : 0)),
    ...hilos(estado),
  ];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -3, altura: 56 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
