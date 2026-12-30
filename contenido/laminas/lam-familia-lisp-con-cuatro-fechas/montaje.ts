/**
 * Los años van de izquierda a derecha, y cada Lisp es una tira que empieza en la primera de sus fechas. Las fechas son
 * fichas de cuatro formas, una por cada cosa que puede querer decir que un lenguaje empieza, y la que lleva un sello es
 * una norma. La que falta en una tira es la que no dan las fuentes.
 *
 * La hoja se puede ver hasta un año, y entonces las tiras no han llegado más allá. También con una sola clase de fechas: el
 * Lisp que no la tiene se queda sin tira, y donde estaba la leyenda salen los seis por orden. En los casos en los que se
 * les pregunta algo, cada uno contesta con una tarjeta.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** De atrás adelante, como están en la hoja. */
const TODOS = ['interlisp', 'lisp', 'maquinas-lisp', 'maclisp', 'common-lisp', 'scheme'] as const;
type Cual = (typeof TODOS)[number];
type Que = 'pensado' | 'hecho' | 'escrito' | 'usado';

/* — Las fechas ——————————————————————————————————————————————————————————————————— */

interface Fecha {
  readonly que: Que;
  /** Los meses, en décimas de año: abril es ,3 y otoño, ,8. */
  readonly ano: number;
  /** Si dura, hasta cuándo. */
  readonly hasta?: number;
  /** Lo que pone. Sin ello, las fuentes no dan el año justo. */
  readonly pone?: string;
  /** Lo que se corre la ficha hacia la derecha para no pisar a la de antes. */
  readonly corre?: number;
  /** Una norma votada, o la que todavía no ha salido. */
  readonly norma?: 'votada' | 'pendiente';
}
interface Tira {
  readonly nombre: string;
  /** Su fila, contada desde atrás. */
  readonly fila: number;
  readonly desde: number;
  readonly hasta: number;
  /** El año en el que cae el centro de su nombre. Si la tira todavía no llega hasta ahí, el nombre va detrás de ella. */
  readonly rotulo: number;
  /** El año en el que cae el centro de lo que contesta. */
  readonly contesta: number;
  readonly fechas: readonly Fecha[];
}
const TIRAS: Readonly<Record<Cual, Tira>> = {
  interlisp: {
    nombre: 'Interlisp',
    fila: 0,
    desde: 1973,
    hasta: 1989,
    rotulo: 1985.9,
    contesta: 1978.2,
    fechas: [{ que: 'escrito', ano: 1974.5, pone: '74' }],
  },
  lisp: {
    nombre: 'LISP',
    fila: 1,
    desde: 1955.5,
    hasta: 1965,
    rotulo: 1957.5,
    contesta: 1960.2,
    fechas: [
      { que: 'pensado', ano: 1956.2, hasta: 1958, pone: '56' },
      { que: 'hecho', ano: 1958.8, pone: '58' },
      { que: 'escrito', ano: 1960.3, pone: '60' },
      { que: 'usado', ano: 1960.4, hasta: 1965, pone: '60', corre: 1.5 },
    ],
  },
  'maquinas-lisp': {
    nombre: 'máquinas Lisp',
    fila: 1,
    desde: 1973.3,
    hasta: 1982,
    rotulo: 1986.3,
    contesta: 1977.7,
    fechas: [
      { que: 'hecho', ano: 1974.1, pone: '74' },
      { que: 'escrito', ano: 1978.8, pone: '78' },
      { que: 'usado', ano: 1981.2, pone: '81' },
    ],
  },
  maclisp: {
    nombre: 'MacLisp',
    fila: 2,
    desde: 1967.6,
    hasta: 1982,
    rotulo: 1978.7,
    contesta: 1972,
    fechas: [
      { que: 'usado', ano: 1968.4, hasta: 1982 },
      { que: 'escrito', ano: 1974.3, pone: '74' },
    ],
  },
  'common-lisp': {
    nombre: 'Common Lisp',
    fila: 3,
    desde: 1980.5,
    hasta: 1989.4,
    rotulo: 1976.9,
    contesta: 1985,
    fechas: [
      { que: 'pensado', ano: 1981.3, hasta: 1983.1, pone: '81' },
      { que: 'escrito', ano: 1984.2, pone: '84' },
      { que: 'usado', ano: 1985.7, hasta: 1989.4, pone: '85' },
      { que: 'escrito', ano: 1988.4, norma: 'pendiente' },
    ],
  },
  scheme: {
    nombre: 'Scheme',
    fila: 4,
    desde: 1974.1,
    hasta: 1992,
    rotulo: 1980,
    contesta: 1986.2,
    fechas: [
      { que: 'pensado', ano: 1975, pone: '75' },
      { que: 'hecho', ano: 1975, pone: '75' },
      { que: 'escrito', ano: 1975.9, pone: '75', corre: 0.6 },
      { que: 'escrito', ano: 1990.9, pone: '90', norma: 'votada' },
    ],
  },
};

/* — Los casos ———————————————————————————————————————————————————————————————————— */

/** Los cuatro grupos que venían de MacLisp en 1981. */
const GRUPOS = ['máquinas', 'Spice', 'NIL', 'S-1'] as const;

interface Contesta {
  readonly texto: string;
  /** No es código: se para, o no tiene esa fecha. */
  readonly no?: true;
}
/** Cada uno con su puesto. El que no lo tiene lleva un signo de interrogación si no se sabe, y un «no» si no la tuvo. */
export type Orden = readonly (readonly [Cual, string])[];
export interface Estado {
  readonly hay: readonly Cual[];
  /** Hasta qué año ha pasado. */
  readonly ano: number;
  readonly habla?: Cual;
  /** Qué fechas se ven. Sin ellas, todas. */
  readonly fechas?: Que | 'norma' | 'ninguna';
  readonly contesta?: Readonly<Partial<Record<Cual, Contesta>>>;
  /** Lo que se les da a todos, en dos renglones como mucho. */
  readonly programa?: readonly string[];
  /** Los seis, del primero al último, si solo valiera esa clase de fechas. */
  readonly orden?: Orden;
  readonly grupos?: 'separados' | 'en-uno';
}
const HOY = 1993;
export const REPOSO: Estado = { hay: TODOS, ano: HOY };

const no = (texto: string): Contesta => ({ texto, no: true });
const si = (texto: string): Contesta => ({ texto });

/** El año del libro del que salen las respuestas de Common Lisp, que es el último de los que se han usado. */
const PREGUNTAN = 1990;
/** Una pregunta que se les hace a todos. En cada paso contesta uno más, y los de antes se quedan. */
const preguntar = (
  programa: readonly string[],
  contestan: readonly (readonly [Cual, Contesta])[],
): readonly Estado[] =>
  contestan.map(([habla], i) => ({
    hay: TODOS,
    ano: PREGUNTAN,
    habla,
    programa,
    fechas: 'ninguna',
    contesta: Object.fromEntries(contestan.slice(0, i + 1)),
  }));

const porOrden = (fechas: Que | 'norma', orden: Orden): Estado => ({ ...REPOSO, fechas, orden });

/** Los que ya había cuando se juntan, en abril de 1981. */
const LOS_CINCO = ['lisp', 'maclisp', 'interlisp', 'maquinas-lisp', 'scheme'] as const;
const LA_REUNION = 1981.4;
export const estadoDelPaso = pasosDe<Estado>({
  'separarse-y-juntarse': [
    { hay: ['lisp'], ano: 1965, habla: 'lisp' },
    { hay: ['lisp', 'maclisp'], ano: 1973, habla: 'maclisp' },
    { hay: ['lisp', 'maclisp', 'interlisp'], ano: 1974, habla: 'interlisp' },
    { hay: ['lisp', 'maclisp', 'interlisp', 'maquinas-lisp'], ano: 1975, habla: 'maquinas-lisp' },
    { hay: LOS_CINCO, ano: 1980, habla: 'scheme' },
    { ...REPOSO, habla: 'common-lisp' },
  ],
  'cuatro-direcciones': [
    {
      hay: LOS_CINCO,
      ano: LA_REUNION,
      habla: 'interlisp',
      fechas: 'ninguna',
      contesta: { interlisp: no('un grupo') },
    },
    {
      hay: LOS_CINCO,
      ano: LA_REUNION,
      habla: 'maclisp',
      fechas: 'ninguna',
      grupos: 'separados',
      contesta: { interlisp: no('un grupo'), maclisp: no('cuatro grupos') },
    },
    { hay: TODOS, ano: 1983.1, habla: 'common-lisp', fechas: 'ninguna', grupos: 'en-uno' },
    { hay: TODOS, ano: 1985.2, habla: 'common-lisp' },
  ],
  'un-dato-de-menos': preguntar(
    ['(F 1 2)'],
    [
      ['lisp', no('sin valor')],
      ['interlisp', si('(1 2 NIL)')],
      ['maclisp', no('es un error')],
      ['maquinas-lisp', si('(1 2 NIL)')],
      ['scheme', no('es un error')],
      ['common-lisp', si('(1 2 NIL)')],
    ],
  ),
  'de-quien-es-la-x': [
    ...preguntar(
      ['donde se escribe, X es 1', 'en quien la llama, X es 2'],
      [
        ['lisp', si('2')],
        ['maclisp', si('2')],
      ],
    ),
    ...preguntar(
      ['donde se escribe, X es 1', 'en quien la llama, X es 2'],
      [
        ['lisp', si('2')],
        ['maclisp', no('no la ve')],
        ['maquinas-lisp', si('1')],
        ['scheme', si('1')],
        ['common-lisp', si('1')],
      ],
    ).slice(1),
  ],
  'recorrer-una-lista': preguntar(
    ['una lista, L', 'y una función, F'],
    [
      ['interlisp', si('(MAPCAR L F)')],
      ['maclisp', si('(MAPCAR F L)')],
      ['common-lisp', si('(MAPCAR F L)')],
      ['scheme', si('(MAP F L)')],
    ],
  ),
  'una-errata': [
    ...preguntar(['ESLE'], [['interlisp', si('¿ESLE?')]]),
    ...preguntar(['ELSE'], [['interlisp', si('ELSE')]]),
    ...preguntar(
      ['ESLE'],
      [
        ['interlisp', si('ELSE')],
        ['maclisp', no('se para')],
      ],
    ).slice(1),
  ],
  'una-sola-fecha': [
    porOrden('pensado', [
      ['lisp', '1.º'],
      ['scheme', '2.º'],
      ['common-lisp', '3.º'],
      ['maclisp', '?'],
      ['interlisp', '?'],
      ['maquinas-lisp', '?'],
    ]),
    porOrden('hecho', [
      ['lisp', '1.º'],
      ['maquinas-lisp', '2.º'],
      ['scheme', '3.º'],
      ['maclisp', '?'],
      ['interlisp', '?'],
      ['common-lisp', '?'],
    ]),
    porOrden('escrito', [
      ['lisp', '1.º'],
      ['maclisp', '2.º'],
      ['interlisp', '2.º'],
      ['scheme', '4.º'],
      ['maquinas-lisp', '5.º'],
      ['common-lisp', '6.º'],
    ]),
    porOrden('usado', [
      ['lisp', '1.º'],
      ['maclisp', '2.º'],
      ['maquinas-lisp', '3.º'],
      ['common-lisp', '4.º'],
      ['interlisp', '?'],
      ['scheme', '?'],
    ]),
    porOrden('norma', [
      ['scheme', '1.º'],
      ['common-lisp', '?'],
      ['lisp', 'no'],
      ['maclisp', 'no'],
      ['interlisp', 'no'],
      ['maquinas-lisp', 'no'],
    ]),
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — Las tiras ———————————————————————————————————————————————————————————————————— */

const SUELO = 0.4;
const POR_ANO = 1.3;
const xDe = (ano: number): number => (ano - 1974) * POR_ANO;
const FILA = 3.15;
const zDe = (fila: number): number => (fila - 2) * FILA - 0.5;
const EJE = zDe(4) + 2.35;
const GRUESO = 0.22;
const CUERPO = 1.28;
const DE_NOMBRE = 1.46;
const DE_RESPUESTA = 1.4;
const LADO = 1.69;
/** Cuando de cada uno se ve una sola fecha hay sitio de sobra, y la ficha crece para que se lea también en el teléfono. */
const SOLA = 1.15;
const SUBE: Mas = { aparte: [0, 0.9, 0.9], turno: 0.3 };

/** Una ficha con la forma de lo que dice: redonda, cuadrada, una página con la esquina cortada o de seis lados. */
function ficha(
  id: string,
  pieza: string,
  que: Que,
  en: V3,
  { pone: texto, veces = 1 }: { readonly pone: string; readonly veces?: number },
  mas: Mas = {},
): Solido {
  const impresos = texto === '' ? [] : [letra(texto, CUERPO * veces)];
  const comun = { id, pieza, en, material: 'papel' as const, ...SUBE, ...mas };
  const lado = LADO * veces;
  const [m, q, alto] = [lado / 2, lado * 0.27, 0.4];
  if (que === 'pensado') return { ...comun, impresos, forma: 'cilindro', mide: [lado, alto, lado] };
  if (que === 'hecho')
    return { ...comun, impresos, forma: 'caja', mide: [lado - 0.1, alto + 0.25, lado - 0.1] };
  const contorno: readonly (readonly [number, number])[] =
    que === 'escrito'
      ? [
          [-m * 0.9, -m],
          [m * 0.9 - q, -m],
          [m * 0.9, -m + q],
          [m * 0.9, m],
          [-m * 0.9, m],
        ]
      : [
          [-m * 1.12, 0],
          [-m * 0.56, -m],
          [m * 0.56, -m],
          [m * 1.12, 0],
          [m * 0.56, m],
          [-m * 0.56, m],
        ];
  return { ...comun, forma: 'hoja', grosor: alto, hoja: { contorno, impresos } };
}

/** El sello dorado de una norma votada, en la esquina de su página. `en` es el centro de la página. */
const sello = (id: string, pieza: string, [x, y, z]: V3, veces = 1): Solido => ({
  id,
  pieza,
  forma: 'cilindro',
  en: [x + 0.5 * veces, y, z + 0.62 * veces],
  mide: [0.55, 0.12, 0.55],
  material: 'oro',
  ...SUBE,
});

/** Las fechas que se ven de una tira, ya en su sitio. Sola, una ficha no tiene a quién pisar y va en su año. */
function fechasDe(cual: Cual, { ano, fechas: clase }: Estado): readonly (Fecha & { readonly x: number })[] {
  if (clase === 'ninguna') return [];
  return TIRAS[cual].fechas
    .filter((una) => una.ano <= ano)
    .filter(({ que, norma }) =>
      clase === undefined
        ? true
        : clase === 'norma'
          ? norma === 'votada'
          : que === clase && norma === undefined,
    )
    .map((una) => ({ ...una, x: xDe(una.ano + (clase === undefined ? (una.corre ?? 0) : 0)) }));
}

const anchoDelNombre = (nombre: string): number => 0.5 * DE_NOMBRE * nombre.length + 0.8;
/** Dónde va un nombre cuando su tira llega hasta ese año. */
function xDelNombre({ nombre, desde, rotulo }: Tira, hasta: number): number {
  const medio = anchoDelNombre(nombre) / 2;
  const cabe = rotulo < desde || xDe(rotulo) + medio <= xDe(hasta);
  return cabe ? xDe(rotulo) : xDe(hasta) + 0.35 + medio;
}

function tira(cual: Cual, estado: Estado): readonly Solido[] {
  const { nombre, fila } = TIRAS[cual];
  const luz = estado.habla === cual ? 1 : 0;
  const [z, arriba] = [zDe(fila), SUELO + GRUESO];
  const suyas = fechasDe(cual, estado);
  const porUna = estado.fechas !== undefined && estado.fechas !== 'ninguna';
  const veces = porUna ? SOLA : 1;
  const desde = porUna ? suyas[0]?.ano : TIRAS[cual].desde;
  const hasta = Math.min(TIRAS[cual].hasta, estado.ano);
  // El nombre de LISP va detrás de la tira, porque encima lleva sus cuatro fechas.
  const zNombre = cual === 'lisp' ? z - 2.3 : z;
  return [
    ...(desde === undefined
      ? []
      : [
          caja(
            `tira-${cual}`,
            cual,
            [xDe((desde + hasta) / 2), SUELO, z],
            [xDe(hasta) - xDe(desde), GRUESO, 2],
            'papel',
            {
              tono: -0.12,
              luz: luz * 0.4,
            },
          ),
        ]),
    caja(
      `nombre-${cual}`,
      cual,
      [xDelNombre(TIRAS[cual], hasta), SUELO, zNombre],
      [anchoDelNombre(nombre), 0.4, 1.55],
      'carton',
      { tono: 0.35, luz: luz * 0.4, impresos: [letra(nombre, DE_NOMBRE, [0, 0], { letra: 'interfaz' })] },
    ),
    ...suyas.flatMap(({ que, ano, hasta: acaba, pone = '', norma, x }): readonly Solido[] => {
      const id = `${cual}-${que}${norma === undefined ? '' : '-norma'}`;
      // La que se piensa y se hace a la vez: la cuadrada, encima de la redonda, que entonces no enseña su número.
      const conOtra = (una: Que): boolean => suyas.some((otra) => otra.que === una && otra.ano === ano);
      const y = arriba + (que === 'hecho' && conOtra('pensado') ? 0.4 : 0);
      const tapada = que === 'pensado' && conOtra('hecho');
      return [
        ...(acaba === undefined
          ? []
          : [
              caja(
                `dura-${id}`,
                cual,
                [xDe((ano + Math.min(acaba, estado.ano)) / 2), arriba, z],
                [xDe(Math.min(acaba, estado.ano)) - xDe(ano), 0.14, 0.5],
                'papel',
                { tono: -0.4, luz: luz * 0.4 },
              ),
            ]),
        ficha(
          `fecha-${id}`,
          cual,
          que,
          [x, y, z],
          { pone: norma === 'pendiente' ? '?' : tapada ? '' : pone, veces },
          { tono: norma === 'pendiente' ? -0.5 : 0, luz: porUna ? 1 : luz },
        ),
        ...(norma === 'votada' ? [sello(`sello-${id}`, cual, [x, y + 0.4, z], veces)] : []),
      ];
    }),
  ];
}

/** Lo que contesta cada uno, encima de su tira y casi tan grande como su nombre, para poder comparar. */
function contestaciones({ contesta = {}, habla }: Estado): readonly Solido[] {
  return TODOS.flatMap((cual) => {
    const suya = contesta[cual];
    if (suya === undefined) return [];
    const { texto, no: esAviso = false } = suya;
    return caja(
      `contesta-${cual}`,
      cual,
      [xDe(TIRAS[cual].contesta), SUELO + GRUESO, zDe(TIRAS[cual].fila)],
      [anchoDeLetra(texto, DE_RESPUESTA) * (esAviso ? 0.85 : 1) + 0.7, 0.45, 1.8],
      esAviso ? 'carton' : 'papel',
      {
        impresos: [letra(texto, DE_RESPUESTA, [0, 0], { letra: esAviso ? 'interfaz' : 'codigo' })],
        luz: habla === cual && !esAviso ? 1 : 0,
        ...SUBE,
      },
    );
  });
}

/* — De cuál salió cada uno —————————————————————————————————————————————————————————— */

interface Salida {
  readonly de: Cual;
  readonly a: Cual;
  /** En qué año sale, y a qué altura de la otra tira llega. */
  readonly sale: number;
  readonly llega: number;
}
const SALEN: readonly Salida[] = [
  { de: 'lisp', a: 'interlisp', sale: 1964.6, llega: 1973.2 },
  { de: 'lisp', a: 'maclisp', sale: 1964.6, llega: 1967.9 },
  { de: 'maclisp', a: 'maquinas-lisp', sale: 1972.6, llega: 1973.6 },
  { de: 'maclisp', a: 'scheme', sale: 1970.4, llega: 1974.4 },
  { de: 'maclisp', a: 'common-lisp', sale: 1981, llega: 1981.2 },
  { de: 'maquinas-lisp', a: 'common-lisp', sale: 1981.8, llega: 1983.6 },
  { de: 'scheme', a: 'common-lisp', sale: 1981.9, llega: 1982.4 },
];
const hilos = ({ hay, habla, ano, programa, fechas = 'ninguna' }: Estado): readonly Solido[] =>
  SALEN.flatMap(({ de, a, sale, llega }) => {
    // Con una sola clase de fechas las tiras empiezan en otro sitio, y ya no salen unas de otras.
    if (!hay.includes(de) || !hay.includes(a) || fechas !== 'ninguna') return [];
    const [z0, z1] = [zDe(TIRAS[de].fila), zDe(TIRAS[a].fila)];
    const baja = Math.sign(z1 - z0);
    // Mientras se les pregunta algo, de dónde venían da igual: solo se enciende el que contesta.
    const encendido = habla === a && programa === undefined;
    return flecha(
      `sale-${de}-${a}`,
      programa === undefined ? a : null,
      [xDe(Math.min(sale, ano)), SUELO + GRUESO, z0 + baja * 0.95],
      [xDe(Math.min(llega, ano)), SUELO + GRUESO, z1 - baja * 0.95],
      { arco: 0.4 + Math.abs(z1 - z0) * 0.09, radio: encendido ? 0.13 : 0.08 },
      { luz: encendido ? 1 : 0 },
    );
  });

/* — Los cuatro grupos de 1981 ————————————————————————————————————————————————————————— */

const DE_GRUPO = 1.15;
const anchoDeGrupo = (nombre: string): number => anchoDeLetra(nombre, DE_GRUPO) + 0.35;
/** En cuatro direcciones, desde donde acaba la tira de MacLisp. */
const SE_VAN: Readonly<Record<(typeof GRUPOS)[number], readonly [ano: number, z: number]>> = {
  máquinas: [1985.4, zDe(2) - 0.9],
  Spice: [1986.1, zDe(2) + 0.95],
  NIL: [1986.2, zDe(3) - 0.3],
  'S-1': [1982.6, zDe(3) + 0.25],
};
function grupos({ grupos: como, habla }: Estado): readonly Solido[] {
  if (como === undefined) return [];
  // Al ponerse de acuerdo dejan de ser de MacLisp.
  const pieza = como === 'en-uno' ? 'common-lisp' : 'maclisp';
  const punta: V3 = [xDe(1981.4), SUELO + GRUESO, zDe(2)];
  const anchos = GRUPOS.map(anchoDeGrupo);
  const enFila = (i: number): number =>
    anchos.slice(0, i).reduce((suma, ancho) => suma + ancho + 0.2, 0) + (anchos[i] ?? 0) / 2;
  return GRUPOS.flatMap((nombre, i): readonly Solido[] => {
    const [ano, z] = SE_VAN[nombre];
    const ancho = anchos[i] ?? 0;
    const en: V3 =
      como === 'separados' ? [xDe(ano), SUELO, z] : [xDe(1980.4) + enFila(i), SUELO + GRUESO, zDe(3)];
    // Al S-1, que es el que sale hacia delante, la flecha le llega por detrás.
    const hasta: V3 = nombre === 'S-1' ? [en[0], SUELO + 0.2, z - 0.75] : [en[0] - ancho / 2, SUELO + 0.2, z];
    return [
      caja(`grupo-${nombre}`, pieza, en, [ancho, 0.3, 1.5], 'papel', {
        tono: -0.05 * i,
        luz: habla === pieza ? 0.6 : 0,
        impresos: [letra(nombre, DE_GRUPO)],
      }),
      ...flecha(`va-${nombre}`, pieza, punta, hasta, { tendida: como === 'separados', arco: 0.5 }),
    ];
  });
}

/* — La hoja ————————————————————————————————————————————————————————————————————— */

const LUSTROS = [1955, 1960, 1965, 1970, 1975, 1980, 1985, 1990] as const;
const [IZQUIERDA, DERECHA] = [xDe(1955) - 2, xDe(1993)];
const DETRAS = zDe(0) - 1.7;
const DELANTE = EJE + 1;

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

/** Una de las cuatro clases de fecha, con su nombre al lado. */
const clase = (que: Que, [x, y, z]: V3, dice: string, luz: 0 | 1 = 0): readonly Solido[] => {
  const ancho = 0.5 * DE_NOMBRE * dice.length;
  return [
    ficha(`leyenda-${que}`, que, que, [x, y, z], { pone: '' }, { luz }),
    caja(`leyenda-${que}-dice`, que, [x + 1.5 + ancho / 2, y, z], [ancho, 0.02, 1.5], 'carton', {
      tono: 0.4,
      impresos: [letra(dice, DE_NOMBRE, [0, 0], { letra: 'interfaz' })],
      ...SUBE,
    }),
  ];
};

/** Qué quiere decir cada forma. Va en la esquina en la que no hay ningún Lisp. */
function leyenda(): readonly Solido[] {
  const [x, z] = [xDe(1960.4), zDe(3.55)];
  return [
    caja('leyenda', null, [x, SUELO, z], [15.6, 0.15, 4.9], 'carton', { tono: 0.4 }),
    ...(['pensado', 'hecho', 'escrito', 'usado'] as const).flatMap((que, i) =>
      clase(que, [x + (i % 2) * 8 - 6.5, SUELO + 0.15, z + Math.floor(i / 2) * 2.3 - 1.15], que),
    ),
  ];
}

/**
 * Los seis por orden, en dos columnas que se leen de arriba abajo, con la clase de fecha que cuenta encima. Al pasar a otra
 * clase, cada nombre se va a su puesto nuevo. En la línea de los años queda un punto por cada una de sus fechas.
 */
function puestos(orden: Orden, estado: Estado): readonly Solido[] {
  const { fechas } = estado;
  const que = fechas === undefined || fechas === 'ninguna' || fechas === 'norma' ? 'escrito' : fechas;
  const [ancho, entre, izquierda, y] = [12, 0.3, xDe(1955) - 0.9, SUELO + 0.15];
  const arriba: V3 = [izquierda + 1.3, y, 1.28];
  return [
    caja(
      'leyenda',
      null,
      [izquierda + ancho + entre / 2, SUELO, 3.7],
      [2 * ancho + 3 * entre, 0.15, 6.6],
      'carton',
      { tono: 0.4 },
    ),
    ...clase(que, arriba, fechas === 'norma' ? 'norma votada' : que, 1),
    ...(fechas === 'norma' ? [sello('sello-leyenda', que, [arriba[0], y + 0.4, arriba[2]])] : []),
    ...orden.map(([cual, puesto], i) => {
      const [columna, fila] = [Math.floor(i / 3), i % 3];
      return caja(
        `puesto-${cual}`,
        que,
        [izquierda + ancho * (columna + 0.5) + entre * columna, y, 3.12 + fila * 1.52],
        [ancho, 0.22, 1.3],
        puesto.endsWith('.º') ? 'papel' : 'carton',
        {
          impresos: [
            letra(puesto, CUERPO, [1.7 - ancho / 2, 0]),
            letra(TIRAS[cual].nombre, CUERPO, [1.3, 0], { letra: 'interfaz' }),
          ],
          ...SUBE,
        },
      );
    }),
    ...TODOS.flatMap((cual) =>
      fechasDe(cual, estado).map(({ x }): Solido => ({
        id: `punto-${cual}`,
        pieza: que,
        forma: 'esfera',
        en: [x, SUELO, EJE - 0.92],
        mide: [0.42, 0.42, 0.42],
        material: 'papel',
        luz: 1,
      })),
    ),
  ];
}

/** Lo que se les da a todos, entre LISP y la leyenda. */
const elPrograma = ({ programa }: Estado): readonly Solido[] =>
  programa === undefined
    ? []
    : [
        tarjeta('programa', null, [xDe(1960.4), SUELO, zDe(2) + 0.1], {
          renglones: programa,
          cuerpo: programa.length === 1 ? 1.3 : 1,
          letra: programa.length === 1 ? 'codigo' : 'interfaz',
          fondo: 2.2,
        }),
      ];

function todos(estado: Estado): readonly Solido[] {
  return [
    ...hoja(),
    ...(estado.orden === undefined ? leyenda() : puestos(estado.orden, estado)),
    ...estado.hay.flatMap((cual) => tira(cual, estado)),
    ...contestaciones(estado),
    ...hilos(estado),
    ...grupos(estado),
    ...elPrograma(estado),
  ];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -3, altura: 56 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
