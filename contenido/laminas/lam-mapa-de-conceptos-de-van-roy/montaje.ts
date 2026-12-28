/**
 * Una estantería. Cada estilo es una columna de libros tumbados, uno por concepto, con su nombre en el lomo. El de más
 * arriba es el que lo separa del estilo del que sale. Un concepto es del mismo material en todas las columnas.
 *
 * En la balda de arriba están los siete estilos en los que nada cambia a la vista de otros, y en la de abajo, los siete
 * en los que sí. Encima de los cuatro que pueden dar otro resultado al repetirlos hay un dado. Del canto de la balda
 * cuelga el nombre de cada uno y, debajo, los lenguajes que pone Van Roy. En un caso, en el sitio de los lenguajes sale
 * lo que da la cuenta hecha con lo que hay en esa columna.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  caja,
  conCamara,
  dePie,
  flecha,
  flechaConCodos,
  type Mas,
  pasosDe,
  type Placa,
} from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

interface Concepto {
  readonly dice: string;
  readonly material: Material;
  readonly tono?: number;
  /** El que está en varias columnas es una pieza. El que solo está en una se cuenta con su estilo. */
  readonly pieza?: string;
}

const CONCEPTOS = {
  registros: { dice: 'registros', material: 'papel', pieza: 'registros' },
  procedimientos: { dice: 'procedimientos', material: 'carton', tono: -0.2, pieza: 'procedimientos' },
  clausuras: { dice: 'clausuras', material: 'cobre', pieza: 'clausuras' },
  variables: { dice: 'variables', material: 'laca', pieza: 'variables' },
  hilos: { dice: 'hilos', material: 'oxido', tono: -0.7, pieza: 'hilos' },
  canal: { dice: 'canal', material: 'oro', pieza: 'canal' },
  unificacion: { dice: 'unificación', material: 'silicio', pieza: 'unificacion' },
  busqueda: { dice: 'búsqueda', material: 'papel', tono: -0.25 },
  pereza: { dice: 'pereza', material: 'papel', tono: -0.25 },
  'valor-unico': { dice: 'valor único', material: 'papel', tono: -0.25 },
  eleccion: { dice: 'elección', material: 'papel', tono: -0.25 },
  deshacer: { dice: 'deshacer', material: 'papel', tono: -0.25 },
} as const satisfies Readonly<Record<string, Concepto>>;
type IdConcepto = keyof typeof CONCEPTOS;

interface Estilo {
  readonly dice: string;
  readonly balda: 'arriba' | 'abajo';
  readonly columna: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  readonly tiene: readonly IdConcepto[];
  /** Los que pone Van Roy debajo de esa casilla. Hay dos que no llevan ninguno. */
  readonly lenguajes: string;
}

const FUNCIONAL = ['registros', 'procedimientos', 'clausuras'] as const;
const CON_OBJETOS = ['registros', 'procedimientos', 'variables', 'clausuras'] as const;

const ESTILOS = {
  datos: { dice: 'datos', balda: 'arriba', columna: 0, tiene: ['registros'], lenguajes: 'XML' },
  'primer-orden': {
    dice: 'primer orden',
    balda: 'arriba',
    columna: 1,
    tiene: ['registros', 'procedimientos'],
    lenguajes: '',
  },
  funcional: {
    dice: 'funcional',
    balda: 'arriba',
    columna: 2,
    tiene: FUNCIONAL,
    lenguajes: 'Scheme, ML',
  },
  perezosa: {
    dice: 'perezosa',
    balda: 'arriba',
    columna: 3,
    tiene: [...FUNCIONAL, 'pereza'],
    lenguajes: 'Haskell',
  },
  flujo: {
    dice: 'flujo de datos',
    balda: 'arriba',
    columna: 4,
    tiene: [...FUNCIONAL, 'hilos', 'valor-unico'],
    lenguajes: 'MapReduce',
  },
  'logica-sin-busqueda': {
    dice: 'sin búsqueda',
    balda: 'arriba',
    columna: 5,
    tiene: [...FUNCIONAL, 'unificacion'],
    lenguajes: '',
  },
  logica: {
    dice: 'lógica',
    balda: 'arriba',
    columna: 6,
    tiene: [...FUNCIONAL, 'unificacion', 'busqueda'],
    lenguajes: 'Prolog, SQL',
  },
  guardas: {
    dice: 'guardas',
    balda: 'abajo',
    columna: 0,
    tiene: ['registros', 'procedimientos', 'variables', 'eleccion'],
    lenguajes: 'GCL de Dijkstra',
  },
  imperativa: {
    dice: 'imperativa',
    balda: 'abajo',
    columna: 1,
    tiene: ['registros', 'procedimientos', 'variables'],
    lenguajes: 'Pascal, C',
  },
  objetos: {
    dice: 'objetos',
    balda: 'abajo',
    columna: 2,
    tiene: CON_OBJETOS,
    lenguajes: 'Java, OCaml',
  },
  compartido: {
    dice: 'compartido',
    balda: 'abajo',
    columna: 3,
    tiene: [...CON_OBJETOS, 'hilos'],
    lenguajes: 'Smalltalk, Java',
  },
  transacciones: {
    dice: 'transacciones',
    balda: 'abajo',
    columna: 4,
    tiene: [...CON_OBJETOS, 'hilos', 'deshacer'],
    lenguajes: 'SQL',
  },
  eventos: { dice: 'eventos', balda: 'abajo', columna: 5, tiene: [...FUNCIONAL, 'canal'], lenguajes: 'E' },
  mensajes: {
    dice: 'mensajes',
    balda: 'abajo',
    columna: 6,
    tiene: [...FUNCIONAL, 'canal', 'hilos'],
    lenguajes: 'Erlang',
  },
} as const satisfies Readonly<Record<string, Estilo>>;
type IdEstilo = keyof typeof ESTILOS;

/** Los que Van Roy dibuja con el borde grueso: con lo mismo, dos ejecuciones pueden dar resultados distintos. */
const CON_DADO = [
  'guardas',
  'compartido',
  'transacciones',
  'mensajes',
] as const satisfies readonly IdEstilo[];
type ConDado = (typeof CON_DADO)[number];

const esEstilo = (id: string): id is IdEstilo => id in ESTILOS;
const LOS_ESTILOS: readonly IdEstilo[] = Object.keys(ESTILOS).filter(esEstilo);
const cuantosTiene = (id: IdEstilo): number => ESTILOS[id].tiene.length;

type PorEstilo<Dato> = Readonly<Partial<Record<IdEstilo, Dato>>>;

export interface Estado {
  /** Los conceptos que aún no están en una columna, contando desde arriba. */
  readonly faltan?: PorEstilo<number>;
  /** El orden en el que se han puesto, si no es el de siempre. */
  readonly orden?: PorEstilo<readonly IdConcepto[]>;
  readonly mira?: IdEstilo;
  readonly viene?: IdEstilo;
  /** El concepto que asoma en todas las columnas que lo tienen. */
  readonly asoma?: IdConcepto;
  /** Lo que da la cuenta con lo que hay en esa columna. */
  readonly sale?: PorEstilo<string>;
  /** Los dados que cuentan en este momento. */
  readonly dados?: readonly ConDado[];
}

export const REPOSO: Estado = {};

interface MasDeLaParada {
  /** Lo que todavía no ha caído sobre la columna al pararse en ella. */
  readonly faltan?: number;
  /** El resultado depende de algo que nadie ha escrito: el dado se enciende. */
  readonly dado?: ConDado;
}
type Parada = readonly [estilo: IdEstilo, sale?: string, mas?: MasDeLaParada];

/**
 * Un estado por parada. A los estilos a los que aún no se ha llegado les falta lo que los separa del anterior, y lo que ha
 * salido en uno se queda a la vista, para compararlo con lo que sale en el siguiente.
 */
function caminar(...camino: readonly Parada[]): readonly Estado[] {
  const sinRepetir = [...new Set(camino.map(([estilo]) => estilo))];
  return camino.map(([mira, , { faltan = 0, dado } = {}], i): Estado => {
    const hechas = camino.slice(0, i + 1);
    const vistos = new Set(hechas.map(([estilo]) => estilo));
    const viene = sinRepetir[sinRepetir.indexOf(mira) - 1];
    const porLlegar = sinRepetir.flatMap((estilo, lugar): readonly (readonly [IdEstilo, number])[] => {
      const antes = sinRepetir[lugar - 1];
      return antes === undefined || vistos.has(estilo)
        ? []
        : [[estilo, cuantosTiene(estilo) - cuantosTiene(antes)]];
    });
    return {
      mira,
      ...(viene !== undefined && { viene }),
      faltan: { ...Object.fromEntries(porLlegar), [mira]: faltan },
      sale: Object.fromEntries(
        hechas.flatMap(([estilo, sale]) => (sale === undefined ? [] : [[estilo, sale]])),
      ),
      ...(dado !== undefined && { dados: [dado] }),
    };
  });
}

const AL_REVES = { objetos: [...FUNCIONAL, 'variables'] } as const;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'hasta-los-objetos': caminar(
    ['datos', '3, −1, 4, …'],
    ['primer-orden', '54'],
    ['imperativa', '54'],
    ['objetos', '54 y luego 58'],
    ['compartido', '54, 29 o 25', { dado: 'compartido' }],
  ),
  'dos-caminos': [
    { mira: 'funcional', faltan: { objetos: 1 }, orden: AL_REVES },
    { mira: 'objetos', viene: 'funcional', orden: AL_REVES },
    { mira: 'imperativa', faltan: { objetos: 1 } },
    { mira: 'objetos', viene: 'imperativa' },
  ],
  'sin-variables': [
    { mira: 'imperativa', sale: { imperativa: '54' } },
    { mira: 'imperativa', faltan: { imperativa: 1 }, sale: { imperativa: '¿suma?' } },
    {
      mira: 'primer-orden',
      viene: 'imperativa',
      faltan: { imperativa: 1 },
      sale: { imperativa: '¿suma?', 'primer-orden': '…' },
    },
    {
      mira: 'primer-orden',
      viene: 'imperativa',
      faltan: { imperativa: 1 },
      sale: { imperativa: '¿suma?', 'primer-orden': '54' },
    },
  ],
  'quien-lo-tiene': [
    { asoma: 'registros' },
    { asoma: 'procedimientos' },
    { asoma: 'clausuras' },
    { asoma: 'variables' },
    { asoma: 'hilos' },
    { asoma: 'canal' },
    { asoma: 'unificacion' },
    { dados: CON_DADO },
  ],
  'solo-lo-que-se-pide': caminar(
    ['funcional', '8 cuadrados'],
    ['perezosa', '1 cuadrado'],
    ['perezosa', '3 cuadrados'],
  ),
  'hilos-que-esperan': caminar(
    ['funcional', '54'],
    ['flujo', 'a + b', { faltan: 1 }],
    ['flujo', '25 + ?'],
    ['flujo', '25 + 29 = 54'],
  ),
  'hasta-prolog': caminar(
    ['funcional', '[1, 2]'],
    ['logica-sin-busqueda', 'Y = [2]'],
    ['logica', '[] y [1, 2]'],
    ['logica', '[1] y [2]'],
    ['logica', '[1, 2] y []'],
  ),
  'da-igual-cual': caminar(['imperativa', '4'], ['guardas', '4'], ['guardas', 'x o y', { dado: 'guardas' }]),
  'hilos-que-se-pisan': caminar(
    ['objetos', 'total 0'],
    ['compartido', 'total 0'],
    ['compartido', 'total 25'],
    ['compartido', 'total 29', { dado: 'compartido' }],
  ),
  'el-segundo-repite': caminar(
    ['compartido', 'total 29'],
    ['transacciones', 'total 25'],
    ['transacciones', 'leyó 0, hay 25'],
    ['transacciones', 'total 54'],
  ),
  'hasta-erlang': caminar(['funcional', '54'], ['eventos', '5 o 4'], ['mensajes', '25 + 29 = 54']),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Dónde va cada cosa ---- */

const ENTRE = 7.2;
const ANCHO = 6.9;
const LIBRO = 0.95;
const FONDO = 2.4;
/** La cara de arriba de cada balda. */
const BALDAS = { abajo: 2.5, arriba: 12.3 } as const;
const GROSOR = 0.45;
/** El canto de las baldas, del que cuelgan los nombres. */
const CANTO = 1.75;
const NOMBRE = 1.2;
const FICHA = 1;
const DADO = 0.85;
/** El rótulo de cada balda está a la izquierda, y tapa ese extremo. */
const ROTULO = 5.3;
const IZQUIERDA = -3 * ENTRE - ENTRE / 2 - ROTULO;
const DERECHA = 3 * ENTRE + ENTRE / 2;

const xDe = (id: IdEstilo): number => (ESTILOS[id].columna - 3) * ENTRE;
const baldaDe = (id: IdEstilo): number => BALDAS[ESTILOS[id].balda];
const puestos = (id: IdEstilo, { faltan }: Estado): number => cuantosTiene(id) - (faltan?.[id] ?? 0);
const cimaDe = (id: IdEstilo, estado: Estado): number => baldaDe(id) + puestos(id, estado) * LIBRO;

/** Lo que ocupa de ancho una letra de cuerpo 1. En la de código todas miden lo mismo, y en la otra es la media. */
const POR_LETRA = { codigo: 0.43, interfaz: 0.42 } as const;
/** El cuerpo más grande con el que cabe, sin pasar del que se quiere. */
const queQuepa = (texto: string, cuerpo: number, letra: keyof typeof POR_LETRA): number =>
  Math.min(cuerpo, (ANCHO - 0.7) / (texto.length * POR_LETRA[letra]));

const NADA: V3 = [0.002, 0.002, 0.002];
/** En el despiece se levanta el que distingue a cada estilo, y con él lo que lleve encima. */
const SE_LEVANTA: Mas = { aparte: [0, 0.6, 0.5], turno: 0.4 };

function columna(id: IdEstilo, estado: Estado): readonly Solido[] {
  const { mira, viene, asoma } = estado;
  const orden: readonly IdConcepto[] = estado.orden?.[id] ?? ESTILOS[id].tiene;
  const cuantos = puestos(id, estado);
  return orden.map((concepto, i) => {
    const { dice, material, tono = 0, pieza = id }: Concepto = CONCEPTOS[concepto];
    const ultimo = i === cuantos - 1;
    const y = baldaDe(id) + i * LIBRO;
    // El que falta espera encima, tan pequeño que no se ve, y cae al llegar.
    if (i >= cuantos) return dePie(`${id}/${concepto}`, pieza, [xDe(id), y + 2, 0], NADA, material, { tono });
    const fuera = asoma === concepto ? 0.3 : 0;
    const alLlegar = viene !== undefined && mira === id && ultimo;
    return dePie(
      `${id}/${concepto}`,
      pieza,
      [xDe(id) + (i % 2 === 0 ? 0.07 : -0.07), y, -FONDO / 2 + fuera],
      [ANCHO - 0.3, LIBRO - 0.04, FONDO],
      material,
      {
        tono,
        renglones: [dice],
        cuerpo: queQuepa(dice, 0.88, 'codigo'),
        luz: alLlegar || asoma === concepto ? 1 : mira === id ? 0.3 : 0,
        ...(ultimo && SE_LEVANTA),
      },
    );
  });
}

function carteles(id: IdEstilo, estado: Estado): readonly Solido[] {
  const { dice, lenguajes } = ESTILOS[id];
  const luz = estado.mira === id ? 1 : 0;
  const deNombre = baldaDe(id) - NOMBRE;
  const sale = estado.sale?.[id];
  const pone = sale ?? lenguajes;
  const ficha: Placa =
    pone === ''
      ? {}
      : { renglones: [pone], cuerpo: queQuepa(pone, 0.88, 'codigo'), tono: sale === undefined ? -0.1 : 0.1 };
  return [
    dePie(`${id}/nombre`, id, [xDe(id), deNombre, CANTO], [ANCHO, NOMBRE - 0.06, 0.16], 'papel', {
      renglones: [dice],
      cuerpo: queQuepa(dice, 1.1, 'interfaz'),
      letra: 'interfaz',
      tono: 0.1,
      luz: luz * 0.6,
    }),
    // La que no lleva nada escrito está metida detrás del nombre.
    dePie(
      `${id}/ficha`,
      id,
      [xDe(id), deNombre - (pone === '' ? 0 : FICHA), CANTO - (pone === '' ? 0.02 : 0)],
      pone === '' ? [ANCHO - 0.6, FICHA - 0.1, 0.02] : [ANCHO - 0.6, FICHA - 0.06, 0.1],
      sale === undefined ? 'carton' : 'papel',
      { ...ficha, luz: sale === undefined ? 0 : luz },
    ),
  ];
}

/** El dado que hay encima de una columna. Mientras le falte un libro no está: cae con el último. */
function dadoDe(id: ConDado, estado: Estado): Solido {
  const completo = puestos(id, estado) === cuantosTiene(id);
  return dePie(
    `${id}/dado`,
    'no-determinismo',
    [xDe(id), cimaDe(id, estado) + (completo ? 0 : 2), -DADO / 2],
    completo ? [DADO, DADO, DADO] : NADA,
    'papel',
    {
      tono: 0.3,
      renglones: completo ? ['?'] : [],
      cuerpo: 0.8,
      letra: 'interfaz',
      tinta: 'acento',
      luz: estado.dados?.includes(id) === true ? 1 : 0,
      ...SE_LEVANTA,
    },
  );
}

/** De un estilo al que sale de él, y por dónde. */
const CAMINOS = [
  ['datos', 'primer-orden', 'al-lado'],
  ['primer-orden', 'funcional', 'al-lado'],
  ['funcional', 'perezosa', 'al-lado'],
  ['funcional', 'flujo', 'por-encima'],
  ['funcional', 'logica-sin-busqueda', 'por-encima'],
  ['logica-sin-busqueda', 'logica', 'al-lado'],
  ['primer-orden', 'imperativa', 'abajo'],
  ['imperativa', 'guardas', 'al-lado'],
  ['imperativa', 'objetos', 'al-lado'],
  ['funcional', 'objetos', 'abajo'],
  ['objetos', 'compartido', 'al-lado'],
  ['compartido', 'transacciones', 'al-lado'],
  ['funcional', 'eventos', 'entre-baldas'],
  ['eventos', 'mensajes', 'al-lado'],
] as const satisfies readonly (readonly [IdEstilo, IdEstilo, string])[];
/** Por dónde va el cordel que pasa entre las dos baldas. */
const PASILLO = BALDAS.abajo + 6 * LIBRO + DADO + 0.45;

const losCordeles = (estado: Estado): readonly Solido[] =>
  CAMINOS.flatMap(([de, a, por]): readonly Solido[] => {
    const id = `${de}/hasta/${a}`;
    const encendido =
      (estado.mira === a && estado.viene === de) || (estado.mira === de && estado.viene === a);
    const luz = encendido ? 1 : 0.1;
    const [x0, x1, sale, llega] = [xDe(de), xDe(a), cimaDe(de, estado), cimaDe(a, estado)];
    const lado = Math.sign(x1 - x0);
    const debajo = baldaDe(de) - NOMBRE - FICHA;
    switch (por) {
      case 'al-lado':
        return flecha(
          id,
          a,
          [x0 + lado * 2.4, sale, 0],
          [x1 - lado * 2.4, llega, 0],
          { arco: 0.55, radio: 0.13 },
          { luz },
        );
      case 'por-encima': {
        const lejos = (x1 - x0) / ENTRE;
        return flecha(
          id,
          a,
          [x0 + 2.6 - lejos * 0.9, sale, -0.3],
          [x1 - 2.4, llega, 0],
          { arco: 0.3 + lejos * 0.65, radio: 0.13 },
          { luz },
        );
      }
      case 'abajo':
        return flecha(
          id,
          a,
          [x0 - 2.4, debajo, CANTO],
          [x1 - 2.4, llega, 0.6],
          { arco: 0, radio: 0.13 },
          { luz },
        );
      case 'entre-baldas':
        return flechaConCodos(
          id,
          a,
          [
            [x0 + 2.4, debajo, CANTO],
            [x0 + 2.4, PASILLO, 0.9],
            [x1 - 2.4, PASILLO, 0.9],
            [x1 - 2.4, llega, 0.6],
          ],
          { radio: 0.13 },
          { luz },
        );
    }
  });

const REGIONES = [
  { id: 'sin-nombre', balda: 'arriba', dice: 'sin estado', tono: 0 },
  { id: 'con-nombre', balda: 'abajo', dice: 'con estado', tono: -0.3 },
] as const;

const lasBaldas = (): readonly Solido[] => {
  const ancho = DERECHA - IZQUIERDA;
  const centro = (DERECHA + IZQUIERDA) / 2;
  const pata = (x: number): Solido =>
    caja(
      `pata/${x < 0 ? 'izquierda' : 'derecha'}`,
      'con-nombre',
      [x, 0, 0.1],
      [0.5, BALDAS.arriba - GROSOR, 3.2],
      'carton',
      { tono: -0.4 },
    );
  return [
    ...REGIONES.flatMap(({ id, balda, dice, tono }) => [
      caja(`${id}/balda`, id, [centro, BALDAS[balda] - GROSOR, 0.15], [ancho, GROSOR - 0.02, 3.3], 'carton', {
        tono,
      }),
      dePie(
        `${id}/rotulo`,
        id,
        [IZQUIERDA + ROTULO / 2, BALDAS[balda], -0.6],
        [ROTULO - 0.3, 2.9, 1.2],
        'resina',
        { renglones: [dice, 'con nombre'], cuerpo: 0.94, letra: 'interfaz', tinta: 'claro' },
      ),
    ]),
    pata(IZQUIERDA - 0.25),
    pata(DERECHA + 0.25),
  ];
};

const todo = (estado: Estado): readonly Solido[] => [
  ...lasBaldas(),
  ...LOS_ESTILOS.flatMap((id) => [...columna(id, estado), ...carteles(id, estado)]),
  ...CON_DADO.map((id) => dadoDe(id, estado)),
  ...losCordeles(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 13 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
