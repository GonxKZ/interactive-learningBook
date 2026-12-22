/** Las situaciones preparadas de la mesa, en el orden en que las encuentra quien lee los dos capítulos. */
import { BIBLIOTECA, enCascada, tablero } from '../../circuitos/biblioteca.ts';
import { bitDe, TENSIONES } from '../../circuitos/conduccion.ts';
import type { Tablero } from '../../circuitos/red.ts';
import { aEntero, deEntero } from '../../circuitos/tabla.ts';
import type { Escenario } from '../../laboratorios/nucleo/motor.ts';
import { redDe } from './circuito.ts';
import { gasta } from './piezas.ts';
import { voltios } from './textos.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const con = (circuito: Tablero, cambios: Partial<Configuracion> = {}): Configuracion => ({
  tablero: circuito,
  cajas: [],
  entradas: Object.fromEntries(circuito.entradas.map((entrada) => [entrada, 0])),
  averias: {},
  guion: [],
  filas: Array.from({ length: 2 ** circuito.entradas.length - 1 }, (_, i) => i + 1),
  ...cambios,
});

const ESCALERA = tablero(
  'a b → s',
  {
    'a-reposo': ['reposo', 2, 1],
    'a-trabajo': ['trabajo', 2, 3],
    'b-trabajo': ['trabajo', 6, 1],
    'b-reposo': ['reposo', 6, 3],
    bombilla: ['resistencia', 9, 2],
  },
  [
    'a a-reposo/mando a-trabajo/mando',
    'b b-trabajo/mando b-reposo/mando',
    'vdd a-reposo/arriba a-trabajo/arriba',
    'a-reposo/abajo b-trabajo/arriba',
    'a-trabajo/abajo b-reposo/arriba',
    's b-trabajo/abajo b-reposo/abajo bombilla/arriba',
    'gnd bombilla/abajo',
  ],
);

const TRES_RELLANOS = tablero(
  'a b c → s',
  {
    'a-reposo': ['reposo', 2, 1],
    'a-trabajo': ['trabajo', 2, 4],
    'b-recto-1': ['reposo', 5, 1],
    'b-cruza-1': ['trabajo', 5, 2],
    'b-cruza-2': ['trabajo', 5, 3],
    'b-recto-2': ['reposo', 5, 4],
    'c-trabajo': ['trabajo', 8, 1],
    'c-reposo': ['reposo', 8, 4],
    bombilla: ['resistencia', 11, 3],
  },
  [
    'a a-reposo/mando a-trabajo/mando',
    'b b-recto-1/mando b-cruza-1/mando b-cruza-2/mando b-recto-2/mando',
    'c c-trabajo/mando c-reposo/mando',
    'vdd a-reposo/arriba a-trabajo/arriba',
    'a-reposo/abajo b-recto-1/arriba b-cruza-1/arriba',
    'a-trabajo/abajo b-recto-2/arriba b-cruza-2/arriba',
    'c-trabajo/arriba b-recto-1/abajo b-cruza-2/abajo',
    'c-reposo/arriba b-recto-2/abajo b-cruza-1/abajo',
    's c-trabajo/abajo c-reposo/abajo bombilla/arriba',
    'gnd bombilla/abajo',
  ],
);

const dosContactos = (redes: readonly string[]): Tablero =>
  tablero('x y → s', { x1: ['trabajo', 3, 1], y1: ['trabajo', 5, 2], bombilla: ['resistencia', 8, 2] }, [
    'x x1/mando',
    'y y1/mando',
    'gnd bombilla/abajo',
    ...redes,
  ]);
const EN_SERIE = dosContactos(['vdd x1/arriba', 'x1/abajo y1/arriba', 's y1/abajo bombilla/arriba']);
const EN_PARALELO = dosContactos(['vdd x1/arriba y1/arriba', 's x1/abajo y1/abajo bombilla/arriba']);

const enCadena = (puerta: string): Tablero =>
  tablero(
    'a b → s1 s2 s3',
    {
      'puerta-1': [puerta, 2, 2],
      'puerta-2': [puerta, 5, 2],
      'puerta-3': [puerta, 8, 2],
    },
    [
      'a puerta-1/a',
      'b puerta-1/b puerta-2/b puerta-3/b',
      's1 puerta-1/s puerta-2/a',
      's2 puerta-2/s puerta-3/a',
      's3 puerta-3/s',
    ],
  );

const LIBRE: Tablero = { entradas: ['a', 'b', 'c'], salidas: ['s', 'acarreo'], piezas: [], cables: [] };
const VACIO: Tablero = { entradas: ['a', 'b'], salidas: ['s'], piezas: [], cables: [] };

const MONTAR_LA_NAND: readonly Accion[] = [
  { tipo: 'coloca', clase: 'nmos', en: [3, 3] },
  { tipo: 'coloca', clase: 'nmos', en: [3, 4] },
  { tipo: 'cablea', desde: 'a', hasta: 'n1/mando' },
  { tipo: 'cablea', desde: 'b', hasta: 'n2/mando' },
  { tipo: 'cablea', desde: 's', hasta: 'n1/arriba' },
  { tipo: 'cablea', desde: 'n1/abajo', hasta: 'n2/arriba' },
  { tipo: 'cablea', desde: 'n2/abajo', hasta: 'gnd' },
  { tipo: 'coloca', clase: 'pmos', en: [2, 1] },
  { tipo: 'coloca', clase: 'pmos', en: [4, 1] },
  { tipo: 'cablea', desde: 'a', hasta: 'p1/mando' },
  { tipo: 'cablea', desde: 'b', hasta: 'p2/mando' },
  { tipo: 'cablea', desde: 'vdd', hasta: 'p1/arriba' },
  { tipo: 'cablea', desde: 'vdd', hasta: 'p2/arriba' },
  { tipo: 'cablea', desde: 'p1/abajo', hasta: 's' },
  { tipo: 'cablea', desde: 'p2/abajo', hasta: 's' },
];

const METER_EN_UNA_CAJA: readonly Accion[] = [
  { tipo: 'encierra', caja: 'mi-nand', nombre: 'Mi NAND' },
  { tipo: 'corta', desde: 's', hasta: 'mi-nand-1/s' },
  { tipo: 'coloca', clase: 'mi-nand', en: [7, 2] },
  { tipo: 'cablea', desde: 'mi-nand-1/s', hasta: 'mi-nand-2/a' },
  { tipo: 'cablea', desde: 'mi-nand-1/s', hasta: 'mi-nand-2/b' },
  { tipo: 'cablea', desde: 'mi-nand-2/s', hasta: 's' },
];

const NUMERALES = ['ninguna', 'una', 'dos', 'tres', 'cuatro'] as const;

/** En cuántas filas apuntadas sale un 1 por la primera salida. */
const cuantosUnos = ({ tabla }: Estado): number =>
  tabla.filter(({ salidas }) => salidas[0]?.bit === 1).length;

const enCuantas = (estado: Estado): string => NUMERALES[cuantosUnos(estado)] ?? String(cuantosUnos(estado));

/** Cuántas salidas seguidas, desde la primera, se leen todavía como un 1. */
function aguanta({ tablero: { salidas }, lecturas }: Estado): number {
  const primera = salidas.findIndex((salida) => bitDe(lecturas[salida]) !== 1);
  return primera === -1 ? salidas.length : primera;
}

/** El número que dicen los sumadores de la ALU, se esté pidiendo una suma o no. */
function loQueSuma(estado: Estado): number {
  const { nodoDe } = redDe(estado);
  const cifras = [0, 1, 2, 3].map((i) => [
    `s${i}`,
    bitDe(estado.lecturas[nodoDe[`cifra-${i}/suma/s`] ?? '']),
  ]);
  return aEntero('s', cifras.length, Object.fromEntries(cifras));
}

/** El número de cuatro cifras que se lee en `s3 s2 s1 s0`. */
const numeroEnLaSalida = ({ lecturas }: Estado): number =>
  aEntero('s', 4, Object.fromEntries([0, 1, 2, 3].map((i) => [`s${i}`, bitDe(lecturas[`s${i}`])])));

const saleComoUnaNand = ({ tabla }: Estado): boolean =>
  tabla.length === 4 && tabla.every(({ fila, salidas }) => salidas[0]?.bit === (fila === 3 ? 0 : 1));

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'luz-de-la-escalera',
    titulo: 'La luz de la escalera',
    invitacion:
      'Hay un interruptor abajo, `a`, y otro arriba, `b`. Acciona uno, luego el otro, y mira por qué camino llega la corriente a la bombilla.',
    configuracion: con(ESCALERA),
    horizonte: 11,
    fotogramas: [0, 4, 11],
    prediccion: {
      pregunta: '¿En cuántas de las cuatro posiciones de los dos interruptores se enciende la bombilla?',
      opciones: ['En una', 'En dos', 'En tres'],
      segun: 'esta-historia',
      correcta: ([final]) => cuantosUnos(final.estado) - 1,
      explicacion: ([final]) =>
        `Se enciende en ${enCuantas(final.estado)}: cuando los dos están en posiciones distintas. Por eso accionar cualquiera de los dos cambia siempre la luz, esté como esté el otro.`,
    },
  },
  {
    id: 'tres-rellanos',
    titulo: 'La misma luz desde tres rellanos',
    invitacion:
      'El interruptor de en medio, `b`, no corta la corriente: deja los dos hilos rectos o los cruza. Cuenta cuántos hay accionados cada vez que la bombilla se enciende.',
    configuracion: con(TRES_RELLANOS),
    horizonte: 23,
    fotogramas: [0, 11, 23],
  },
  {
    id: 'serie-y-paralelo',
    titulo: 'Dos contactos en serie o en paralelo',
    invitacion: 'Los mismos dos contactos, puestos uno detrás de otro o uno al lado del otro.',
    configuracion: con(EN_SERIE),
    comparar: { rotulos: ['En serie', 'En paralelo'], configuracion: con(EN_PARALELO) },
    horizonte: 11,
    fotogramas: [0, 11],
  },
  {
    id: 'inversor',
    titulo: 'Un inversor de dos transistores',
    invitacion:
      'Los dos transistores tienen el mismo mando. Cambia la entrada y mira cuál de los dos conduce. Prueba después con una tensión intermedia.',
    configuracion: con(BIBLIOTECA.no.tablero),
    horizonte: 5,
    fotogramas: [0, 2, 5],
  },
  {
    id: 'con-resistencia',
    titulo: 'El mismo inversor con una resistencia',
    invitacion:
      'En una de las dos mesas, el transistor de arriba se ha cambiado por una resistencia. Las dos tablas salen iguales. Fíjate en qué pasa cuando la salida vale 0.',
    configuracion: con(BIBLIOTECA.no.tablero),
    comparar: {
      rotulos: ['Con dos transistores', 'Con una resistencia'],
      configuracion: con(BIBLIOTECA['no-con-resistencia'].tablero),
    },
    horizonte: 5,
    fotogramas: [0, 5],
    prediccion: {
      pregunta: '¿Por cuál de los dos sigue pasando corriente con la entrada a 1 y todo quieto?',
      opciones: [
        'Por ninguno',
        'Solo por el de dos transistores',
        'Solo por el de la resistencia',
        'Por los dos',
      ],
      segun: 'las-dos-historias',
      correcta: ([uno, otro]) => (gasta(uno.estado) ? 1 : 0) + (gasta(otro.estado) ? 2 : 0),
      explicacion: ([uno, otro]) =>
        `Con dos transistores ${gasta(uno.estado) ? 'pasa' : 'no pasa'}, porque uno de los dos está siempre cortado. Con la resistencia ${gasta(otro.estado) ? 'sí' : 'no'}: el transistor de abajo une la salida con tierra y la resistencia la sigue uniendo con la alimentación.`,
    },
  },
  {
    id: 'construir-una-nand',
    titulo: 'Construir una NAND con cuatro transistores',
    invitacion:
      'La mesa coloca las piezas una a una. Párala cuando quieras y sigue tú, o prueba las entradas antes de que esté acabada.',
    configuracion: con(VACIO, { guion: MONTAR_LA_NAND }),
    horizonte: 26,
    fotogramas: [0, 7, 15, 26],
  },
  {
    id: 'nor',
    titulo: 'Los mismos cuatro transistores, colocados al revés',
    invitacion:
      'Los de arriba están ahora en serie y los de abajo en paralelo. ¿Qué fila es la única que da un 1?',
    configuracion: con(BIBLIOTECA.nand.tablero),
    comparar: { rotulos: ['NAND', 'NOR'], configuracion: con(BIBLIOTECA.nor.tablero) },
    horizonte: 11,
    fotogramas: [0, 11],
  },
  {
    id: 'y-del-reves',
    titulo: 'Los transistores, donde no van',
    invitacion:
      'Los nMOS están arriba, para que pase el 1 cuando los dos conducen. La lógica es correcta. Mira cuántos voltios salen.',
    configuracion: con(BIBLIOTECA['y-al-reves'].tablero),
    comparar: { rotulos: ['Con cuatro, del revés', 'Con seis'], configuracion: con(BIBLIOTECA.y.tablero) },
    horizonte: 13,
    fotogramas: [0, 11],
  },
  {
    id: 'tres-del-reves',
    titulo: 'Tres puertas del revés, una detrás de otra',
    invitacion: 'La salida de cada puerta es la entrada de la siguiente. Entra un 1 perfecto por la primera.',
    configuracion: con(enCadena('y-al-reves'), { entradas: { a: 1, b: 1 }, filas: [] }),
    comparar: {
      rotulos: ['Del revés', 'Como deben ir'],
      configuracion: con(enCadena('y'), { entradas: { a: 1, b: 1 }, filas: [] }),
    },
    horizonte: 8,
    fotogramas: [0, 3],
    prediccion: {
      pregunta: '¿A la salida de cuántas puertas del revés se sigue leyendo un 1?',
      opciones: ['De ninguna', 'Solo de la primera', 'De las dos primeras', 'De las tres'],
      segun: 'esta-historia',
      correcta: ([final]) => aguanta(final.estado),
      explicacion: ([final]) =>
        `De la primera salen ${voltios(final.estado.lecturas['s1']?.mv ?? 0)} y de la segunda, ${voltios(final.estado.lecturas['s2']?.mv ?? 0)}. Cada una le quita al 1 los ${voltios(TENSIONES.umbral)} del umbral, y por debajo de ${voltios(TENSIONES.vih)} ya no se lee como un 1.`,
    },
  },
  {
    id: 'meter-en-una-caja',
    titulo: 'La NAND entra en una caja',
    invitacion:
      'La puerta terminada pasa a ser una sola pieza, y con dos copias se hace otra. Abre cualquiera de las dos cajas: los cuatro transistores siguen dentro.',
    configuracion: con(BIBLIOTECA.nand.tablero, { guion: METER_EN_UNA_CAJA }),
    horizonte: 19,
    fotogramas: [0, 1, 6, 19],
  },
  {
    id: 'xor-con-cuatro',
    titulo: 'Cuatro NAND y una sola pregunta',
    invitacion: 'La misma puerta cuatro veces. Sigue un 1 desde la entrada `a` y mira por dónde se pierde.',
    configuracion: con(BIBLIOTECA.xor.tablero),
    horizonte: 16,
    fotogramas: [0, 16],
  },
  {
    id: 'averia-escondida',
    titulo: 'Una NAND rota que pasa la prueba',
    invitacion:
      'Al transistor `p1` se le ha roto un contacto y no conduce nunca. Las dos mesas prueban las mismas cuatro filas de la misma puerta rota, en distinto orden.',
    configuracion: con(BIBLIOTECA.nand.tablero, { averias: { p1: 'abierto' } }),
    comparar: {
      rotulos: ['En el orden de siempre', 'En otro orden'],
      configuracion: con(BIBLIOTECA.nand.tablero, { averias: { p1: 'abierto' }, filas: [2, 3, 1] }),
    },
    horizonte: 11,
    fotogramas: [0, 10],
    prediccion: {
      pregunta: '¿En qué mesa sale la tabla de una NAND que funciona?',
      opciones: ['En ninguna', 'Solo en el orden de siempre', 'Solo en el otro orden', 'En las dos'],
      segun: 'las-dos-historias',
      correcta: ([uno, otro]) =>
        (saleComoUnaNand(uno.estado) ? 1 : 0) + (saleComoUnaNand(otro.estado) ? 2 : 0),
      explicacion: ([uno, otro]) =>
        `Con \`a\` = 0 y \`b\` = 1 nadie sujeta la salida, que se queda con la carga de la fila anterior. En el orden de siempre lo anterior era un ${uno.estado.tabla[1]?.salidas[0]?.bit ?? 'x'}, justo lo que tocaba; en el otro, un ${otro.estado.tabla[1]?.salidas[0]?.bit ?? 'x'}.`,
    },
  },
  {
    id: 'media-suma',
    titulo: 'Sumar dos cifras',
    invitacion: 'Lee las dos salidas juntas, primero el acarreo y luego `s`. ¿Qué número forman?',
    configuracion: con(BIBLIOTECA.semisumador.tablero),
    horizonte: 16,
    fotogramas: [0, 16],
  },
  {
    id: 'sumador-completo',
    titulo: 'Sumar tres cifras con nueve NAND',
    invitacion:
      'Las salidas cuentan cuántas de las tres entradas valen 1. Abre `m1` y luego una de sus puertas, hasta llegar al transistor que conduce.',
    configuracion: con(BIBLIOTECA['sumador-completo'].tablero),
    horizonte: 41,
    fotogramas: [0, 20, 41],
  },
  {
    id: 'sumador-de-cuatro',
    titulo: 'Siete más uno',
    invitacion:
      'Cuatro sumadores completos en fila. Había un 7 más 0 y acaba de llegar un 1 a la cifra de la derecha. Mira en qué orden cambian las cifras del resultado.',
    configuracion: con(enCascada(4), {
      entradas: { ...deEntero('a', 4, 7), ...deEntero('b', 4, 0), entra: 0 },
      filas: [],
    }),
    preparacion: [{ tipo: 'asienta' }, { tipo: 'entrada', entrada: 'b0', mv: TENSIONES.vdd }],
    horizonte: 8,
    fotogramas: [0, 4, 8],
  },
  {
    id: 'restar-con-el-mismo',
    titulo: 'De sumar a restar cambiando un hilo',
    invitacion:
      'La mesa tenía hecha la suma 5 + 3 y acaba de ponerse `resta` a 1. Ese hilo entra en las cuatro XOR y también en el acarreo de la primera cifra.',
    configuracion: con(BIBLIOTECA['sumador-restador-4'].tablero, {
      entradas: { ...deEntero('a', 4, 5), ...deEntero('b', 4, 3), resta: 0 },
      filas: [],
    }),
    preparacion: [{ tipo: 'asienta' }, { tipo: 'entrada', entrada: 'resta', mv: TENSIONES.vdd }],
    horizonte: 10,
    fotogramas: [0, 5, 10],
  },
  {
    id: 'multiplexor',
    titulo: 'Elegir uno de dos',
    invitacion:
      '`elige` decide qué entrada llega a la salida. Fíjate en las dos NAND de en medio: una deja pasar su entrada y la otra se queda en 1 haga lo que haga la suya.',
    configuracion: con(BIBLIOTECA['mux-2'].tablero, { filas: [4, 5, 2, 3] }),
    horizonte: 20,
    fotogramas: [0, 7, 20],
  },
  {
    id: 'decodificador',
    titulo: 'Un número que enciende un solo hilo',
    invitacion:
      'Pon en `a1` y `a0` un número del 0 al 3 en binario y mira qué salida se enciende. Las otras tres están apagadas.',
    configuracion: con(BIBLIOTECA['decodificador-2'].tablero, { filas: [2, 1, 3] }),
    horizonte: 19,
    fotogramas: [0, 4, 19],
  },
  {
    id: 'iguales',
    titulo: 'Son el mismo número',
    invitacion:
      'Las dos entradas valían 9 y acaba de cambiar la cifra de la derecha de `b`. Cada XOR señala si su pareja de cifras es distinta.',
    configuracion: con(BIBLIOTECA['iguales-4'].tablero, {
      entradas: { ...deEntero('a', 4, 9), ...deEntero('b', 4, 9) },
      filas: [],
    }),
    preparacion: [{ tipo: 'asienta' }, { tipo: 'entrada', entrada: 'b0', mv: 0 }],
    horizonte: 6,
    fotogramas: [0, 6],
  },
  {
    id: 'desplazador',
    titulo: 'Tres sitios en dos capas',
    invitacion:
      'Entra un 0011 y hay que moverlo tres sitios. La capa de arriba mueve uno y la de abajo dos. Sigue a cada 1 por los multiplexores.',
    configuracion: con(BIBLIOTECA['desplazador-4'].tablero, {
      entradas: { ...deEntero('a', 4, 3), mueve0: 0, mueve1: 0 },
      filas: [],
    }),
    preparacion: [
      { tipo: 'asienta' },
      { tipo: 'entrada', entrada: 'mueve0', mv: TENSIONES.vdd },
      { tipo: 'entrada', entrada: 'mueve1', mv: TENSIONES.vdd },
    ],
    horizonte: 5,
    fotogramas: [0, 5],
  },
  {
    id: 'alu',
    titulo: 'De sumar a hacer la Y',
    invitacion:
      'Con 6 y 3 en las entradas, el código de operación acaba de pasar de 00, que suma, a 10, que hace la Y. Abre una cifra y busca qué hace ahora el sumador.',
    configuracion: con(BIBLIOTECA['alu-4'].tablero, {
      entradas: { ...deEntero('a', 4, 6), ...deEntero('b', 4, 3), op0: 0, op1: 0 },
      filas: [],
    }),
    preparacion: [{ tipo: 'asienta' }, { tipo: 'entrada', entrada: 'op1', mv: TENSIONES.vdd }],
    horizonte: 5,
    fotogramas: [0, 5],
    prediccion: {
      pregunta: 'Se ha pedido la Y de 6 y 3. ¿Qué hace mientras tanto el sumador de la ALU?',
      opciones: ['Se para y sus salidas quedan a 0', 'Sigue dando la suma, 9', 'Da también la Y, 2'],
      segun: 'esta-historia',
      correcta: ([final]) => [0, 9, 2].indexOf(loQueSuma(final.estado)),
      explicacion: ([final]) =>
        `Sus salidas dicen ${loQueSuma(final.estado)}. El bit que ha cambiado no llega al sumador, solo a los multiplexores que eligen qué resultado sale. Las cuatro cuentas se siguen haciendo, y por la salida se ve la de la Y, ${numeroEnLaSalida(final.estado)}.`,
    },
  },
  {
    id: 'libre',
    titulo: 'La mesa vacía',
    invitacion:
      'En el cajón están los dos transistores, los contactos de un relé y todas las cajas ya hechas, de la NAND a la ALU. Construye lo que quieras y mételo en una caja tuya.',
    configuracion: con(LIBRE, { filas: [] }),
    horizonte: 20,
    fotogramas: [0],
  },
];
