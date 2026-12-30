/**
 * La misma función a medias, guardada de cuatro maneras, en una mesa con cuatro atriles. Al fondo, el programa. Delante de
 * él, la pila del hilo, con los marcos de Java a un lado y la pila de C al otro. En el atril siguiente, las que se guardan
 * función a función, el `struct` escrito a mano y los dos generadores de Python. Y en el borde, una página de memoria, en
 * la que se compara lo que ocupa cada una.
 *
 * En las cuatro se leen las mismas dos variables. Las fichas de cobre son por dónde hay que seguir. Lo que corre está en la
 * pila del hilo, salvo en C, que lo que cambia es la pila a la que señala `%rsp`.
 */
import { conCamara, flecha, flechaConCodos, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';
import {
  alRenglon,
  ANCHO,
  CLARO,
  COLUMNA,
  deRenglonARenglon,
  enElPlano,
  escrito,
  FICHA,
  hastaAbajo,
  laMesa,
  loQueMide,
  loQueSeAparta,
  MITAD,
  punto,
  TABLA,
  UTIL,
} from './sitios.ts';
import type { EnElPlano } from './sitios.ts';
import { LINEA, PROGRAMA, REPOSO } from './situaciones.ts';
import type { Estado, Manera, Marco } from './situaciones.ts';

export { estadoDelPaso, REPOSO } from './situaciones.ts';
export type { Estado } from './situaciones.ts';

/** Si algo está encendido: basta con que se nombre el principio de su `id`. */
const luzDe =
  ({ luce }: Estado) =>
  (id: string): number =>
    luce.some((una) => id === una || id.startsWith(`${una}/`)) ? 1 : 0;
type Luz = ReturnType<typeof luzDe>;

/* ---- Tableros, renglones y fichas ---- */

/** Un renglón de un tablero: en qué atril está, el medio del tablero y cuál es, contando desde arriba. */
interface Renglon {
  readonly plano: 'delante' | 'detras';
  readonly centro: number;
  readonly cual: number;
}
interface Tablero extends Omit<Renglon, 'cual'> {
  readonly ocupa: readonly [medio: number, largo: number];
  /** El rótulo, y el renglón en el que va. */
  readonly rotulo?: readonly [texto: string, cual: number];
  readonly material?: Material;
}
const ROTULO = 1.3;
function tablero(
  id: string,
  pieza: string | null,
  { plano, centro, ocupa: [medio, largo], rotulo, material = 'plastico' }: Tablero,
  mas: Mas = {},
): Solido {
  const impresos: readonly Impreso[] =
    rotulo === undefined
      ? []
      : [
          {
            ...letra(rotulo[0], ROTULO, [
              (loQueMide(rotulo[0], ROTULO) - UTIL) / 2,
              medio - alRenglon(plano, rotulo[1]),
            ]),
            ...CLARO,
          },
        ];
  return enElPlano(id, pieza, plano, [centro, medio, 0], [ANCHO, TABLA, largo], material, {
    impresos,
    ...mas,
  });
}

interface Ficha {
  /** Lo que se corre su medio desde el del tablero. */
  readonly corre: number;
  readonly ancho: number;
  readonly material: Material;
  readonly sale?: number;
  readonly ocupa?: number;
  /** Lo que tiene menos de alto que las demás, si va en un hueco. */
  readonly mengua?: number;
}
const ficha = (
  id: string,
  pieza: string,
  { plano, centro, cual }: Renglon,
  { corre, ancho, material, sale = 0, ocupa = 1, mengua = 0 }: Ficha,
  mas: Mas,
): Solido => {
  const [medio, largo] = deRenglonARenglon(plano, cual, cual + ocupa - 1);
  return enElPlano(
    id,
    pieza,
    plano,
    [centro + corre, medio, TABLA + sale],
    [ancho, FICHA.grueso, largo - 0.2 - mengua],
    material,
    mas,
  );
};
/** Pegada al borde derecho del tablero. */
const aLaDerecha = (ancho: number): number => (UTIL - ancho) / 2;
const aLaIzquierda = (ancho: number): number => (ancho - UTIL) / 2;

/** De qué son las tres fichas de un marco. Las de uno que ya no es de nadie son de cartón, como la mesa. */
const DE_QUE = {
  suyo: { nombre: 'papel', variable: 'resina', sigue: 'cobre' },
  ajeno: { nombre: 'silicio', variable: 'resina', sigue: 'cobre' },
  pisado: { nombre: 'oxido', variable: 'oxido', sigue: 'oxido' },
  libre: { nombre: 'carton', variable: 'carton', sigue: 'carton' },
} as const satisfies Readonly<Record<string, Readonly<Record<string, Material>>>>;
/** Sobre papel y sobre cartón se escribe en negro. */
const seEscribe = (material: Material): Partial<Impreso> =>
  material === 'papel' || material === 'carton' ? {} : CLARO;
const ENTRE_FICHAS = 0.06;
/** El ancho de una ficha de cobre. En casi todas cabe una cifra, y en alguna no hay nada que escribir. */
const DE_COBRE = loQueMide('3');

interface DeMarco {
  readonly pieza: string;
  readonly piezaDeVariable?: string;
  readonly piezaDeSigue?: string;
  readonly sale?: number;
  readonly mengua?: number;
  /** Lo que se añade al nombre de sus fichas, si puede haber otro igual. */
  readonly cual?: string;
  readonly deSigue?: string;
}
/** El marco de una función: su nombre, su variable y, a la derecha, por dónde sigue. */
function elMarco(
  id: string,
  en: Renglon,
  { nombre, variable, sigue, clase, ocupa = 1 }: Marco,
  {
    pieza,
    piezaDeVariable = pieza,
    piezaDeSigue = pieza,
    sale = 0,
    mengua = 0,
    cual = '',
    deSigue = 'sigue',
  }: DeMarco,
  luz: Luz,
): readonly Solido[] {
  const deNombre = loQueMide(nombre);
  const deVariable = variable === undefined ? 0 : loQueMide(variable);
  const deQue = DE_QUE[clase ?? 'suyo'];
  const poner = (que: string, suya: string, donde: Ficha, texto: string): Solido => {
    const suyo = `${id}/${que}${cual}`;
    return ficha(
      suyo,
      suya,
      en,
      { sale, mengua, ocupa, ...donde },
      { luz: luz(suyo), ...escrito(texto, seEscribe(donde.material)) },
    );
  };
  return [
    poner(
      'nombre',
      pieza,
      { corre: aLaIzquierda(deNombre), ancho: deNombre, material: deQue.nombre },
      nombre,
    ),
    ...(variable === undefined
      ? []
      : [
          poner(
            'variable',
            piezaDeVariable,
            {
              corre: aLaIzquierda(deVariable) + deNombre + ENTRE_FICHAS,
              ancho: deVariable,
              material: deQue.variable,
            },
            variable,
          ),
        ]),
    ...(sigue === undefined
      ? []
      : [
          poner(
            deSigue,
            piezaDeSigue,
            {
              corre: aLaDerecha(DE_COBRE),
              ancho: DE_COBRE,
              material: deQue.sigue,
            },
            sigue,
          ),
        ]),
  ];
}

/** Lo que ocupa cada uno de los dos generadores. */
export const DE_PYTHON = { tabla: 208, cuenta: 200 } as const;
/** Los bytes de cada una, en el rótulo de su tablero. */
export const BYTES = {
  pila: 4096,
  java: 816,
  python: DE_PYTHON.tabla + DE_PYTHON.cuenta,
  mano: 16,
} as const satisfies Readonly<Record<Manera, number>>;
function losBytes(id: string, pieza: string, bytes: number, en: Renglon, luz: Luz): Solido {
  const texto = String(bytes);
  const ancho = loQueMide(texto);
  return ficha(
    `bytes/${id}`,
    pieza,
    en,
    { corre: aLaDerecha(ancho), ancho, material: 'oro' },
    { luz: luz(`bytes/${id}`), ...escrito(texto) },
  );
}

/* ---- El programa ---- */

const DEL_PROGRAMA = 1.4;
/** Lo que sube cada renglón del programa, y dónde empieza cada función. */
const LINEAS = [3.55, 2.2, 0.85] as const;
const EMPIEZA = { tabla: -MITAD + 0.5, cuenta: 0.8 } as const;
function elPrograma(luz: Luz): readonly Solido[] {
  const [medio, largo] = hastaAbajo('programa');
  const renglones = (['tabla', 'cuenta'] as const).flatMap((funcion, va) =>
    PROGRAMA[funcion].map((dice, i) => ({
      numero: va * 3 + i + 1,
      x: EMPIEZA[funcion],
      sube: LINEAS[i] ?? 0,
      dice,
    })),
  );
  /** Alineado a la izquierda, con su sangría. */
  const impreso = (dice: string, x: number, sube: number): Impreso => {
    const texto = dice.trimStart();
    const sangria = loQueMide(' '.repeat(dice.length - texto.length), DEL_PROGRAMA, 0);
    return letra(texto, DEL_PROGRAMA, [x + sangria + loQueMide(texto, DEL_PROGRAMA, 0) / 2, medio - sube]);
  };
  const conFicha: readonly number[] = [LINEA.tabla, LINEA.cuenta];
  return [
    enElPlano(
      'programa/hoja',
      'programa',
      'programa',
      [0, medio, 0],
      [2 * MITAD - 0.2, 0.25, largo],
      'papel',
      {
        impresos: renglones.flatMap(({ numero, x, sube, dice }) => [
          ...(conFicha.includes(numero)
            ? []
            : [letra(String(numero), DEL_PROGRAMA, [x + 0.7, medio - sube])]),
          impreso(dice, x + 2, sube),
        ]),
      },
    ),
    ...renglones
      .filter(({ numero }) => conFicha.includes(numero))
      .map(({ numero, x, sube }) =>
        enElPlano(
          `programa/${String(numero)}`,
          'programa',
          'programa',
          [x + 0.7, sube, 0.25],
          [1.3, FICHA.grueso, 1.25],
          'cobre',
          { luz: luz(`programa/${String(numero)}`), ...escrito(String(numero), CLARO, DEL_PROGRAMA) },
        ),
      ),
  ];
}

/* ---- La pila del hilo ---- */

const DEL_HILO = { plano: 'detras', centro: COLUMNA.medio } as const;
const MAIN: Marco = { nombre: 'main' };
/** El primer renglón que queda libre en la pila del hilo, debajo de `main` y de todo lo demás. */
const libreEnElHilo = ({ pila, java, mano, debajoDeMain }: Estado): number =>
  2 +
  (pila.losDeMain ? 1 : 0) +
  (java.estan === 'hilo' ? java.marcos.length : 0) +
  mano.corren.length +
  (mano.borrador ? 1 : 0) +
  debajoDeMain.reduce((van, { ocupa = 1 }) => van + ocupa, 0);
const laPilaDelHilo = ({ debajoDeMain, masAlla }: Estado, luz: Luz): readonly Solido[] => [
  tablero('hilo/tablero', 'hilo', {
    ...DEL_HILO,
    ocupa: hastaAbajo('detras'),
    rotulo: ['el hilo', 0],
    material: 'laca',
  }),
  ...elMarco('hilo/main', { ...DEL_HILO, cual: 1 }, MAIN, { pieza: 'hilo' }, luz),
  ...[...debajoDeMain, ...masAlla].flatMap((marco, i) =>
    elMarco(`hilo/${marco.nombre}`, { ...DEL_HILO, cual: 2 + i }, marco, { pieza: 'hilo' }, luz),
  ),
];

/* ---- C, con su propia pila ---- */

const DE_LA_PILA = { plano: 'detras', centro: COLUMNA.derecha } as const;
/** En el orden en que se meten, con la dirección delante. */
const REGISTROS = ['direccion', 'rbp', 'rbx', 'r12', 'r13', 'r14', 'r15'] as const;
/** Más ancha que un registro, para que se vea cuál es sin letrero. */
const DE_LA_DIRECCION = 1.8;
interface LosSiete {
  readonly rbx?: number | null;
  /** La primera vez, la dirección es la de una función. */
  readonly arranca?: boolean;
}
function losRegistros(
  id: string,
  en: Renglon,
  { rbx = null, arranca = false }: LosSiete,
  luz: Luz,
): readonly Solido[] {
  const deLaDireccion = arranca ? loQueMide('arranca') : DE_LA_DIRECCION;
  const deUno = (UTIL - deLaDireccion - ENTRE_FICHAS) / 6;
  return REGISTROS.map((cual, i) => {
    const direccion = cual === 'direccion';
    const ancho = direccion ? deLaDireccion : deUno - ENTRE_FICHAS;
    const corre = direccion
      ? aLaIzquierda(ancho)
      : -UTIL / 2 + deLaDireccion + ENTRE_FICHAS + (i - 0.5) * deUno;
    const dice = direccion && arranca ? 'arranca' : cual === 'rbx' && rbx !== null ? String(rbx) : '';
    return ficha(
      `${id}/${cual}`,
      'registros',
      en,
      { corre, ancho, material: direccion ? 'cobre' : 'aluminio' },
      { luz: luz(`${id}/${cual}`), ...escrito(dice, direccion ? CLARO : {}) },
    );
  });
}

const PAGINAS = 16;
/** Lo que mide a lo ancho el sitio de una página. Son diecisiete, para que quepa lo que hay detrás de la última. */
const DE_PAGINA = UTIL / (PAGINAS + 1);
const DETRAS = {
  vecina: 'laca',
  pisada: 'oxido',
  prohibida: 'tungsteno',
  tocada: 'oxido',
} as const satisfies Readonly<Record<string, Material>>;
function lasPaginas({ tocadas, detras }: Estado['pila'], luz: Luz): readonly Solido[] {
  const una = (id: string, cual: number, grueso: number, material: Material, mas: Mas = {}): Solido =>
    enElPlano(
      id,
      'sin-usar',
      'detras',
      [COLUMNA.derecha - UTIL / 2 + (cual + 0.5) * DE_PAGINA, 0.55, TABLA],
      [DE_PAGINA - 0.07, grueso, 0.7],
      material,
      { luz: luz(id), ...mas },
    );
  return [
    ...Array.from({ length: PAGINAS }, (_, cual) =>
      cual < tocadas
        ? una(`pagina-suya/${String(cual)}`, cual, 0.45, 'oro')
        : una(`pagina-suya/${String(cual)}`, cual, 0.06, 'papel', { tono: -0.2 }),
    ),
    ...(detras === null ? [] : [una('detras', PAGINAS, 0.45, DETRAS[detras])]),
  ];
}

const AL_MONTON: EnElPlano = [COLUMNA.derecha + 1.1, alRenglon('delante', 0), 0];
function losPedidos({ pedidos }: Estado['pila'], luz: Luz): readonly Solido[] {
  if (pedidos === null) return [];
  const texto = '1000 bytes';
  const ancho = loQueMide(texto);
  const [x, sube] = AL_MONTON;
  const mas = { aparte: loQueSeAparta('marcos') };
  return [
    enElPlano(
      'pedidos/bloque',
      'marcos',
      'delante',
      AL_MONTON,
      [ancho, 0.6, FICHA.alto],
      pedidos === 'suyos' ? 'silicio' : 'oxido',
      { luz: luz('pedidos'), ...escrito(texto, CLARO) },
    ),
    ...(pedidos === 'suyos'
      ? flechaConCodos(
          'pedidos/flecha',
          'marcos',
          [
            punto('detras', [COLUMNA.derecha + UTIL / 2, alRenglon('detras', 2), TABLA + 0.2]),
            punto('detras', [MITAD + 0.2, alRenglon('detras', 2), TABLA + 0.2]),
            punto('delante', [MITAD + 0.2, sube, 0.3]),
            punto('delante', [x + ancho / 2, sube, 0.3]),
          ],
          {},
          mas,
        )
      : []),
  ];
}

function laDeC({ pila }: Estado, luz: Luz): readonly Solido[] {
  const { hay, marcos, registros, rbx, losDeMain } = pila;
  const deMain = losDeMain ? losRegistros('de-main', { ...DEL_HILO, cual: 2 }, {}, luz) : [];
  if (!hay) return [...deMain, ...losPedidos(pila, luz)];
  return [
    ...deMain,
    tablero('pila/tablero', 'pila-propia', {
      ...DE_LA_PILA,
      ocupa: hastaAbajo('detras'),
      rotulo: ['C con pila', 0],
    }),
    ...marcos.flatMap((marco, i) =>
      elMarco(`pila/${marco.nombre}`, { ...DE_LA_PILA, cual: 1 + i }, marco, { pieza: 'marcos' }, luz),
    ),
    ...(registros === null
      ? []
      : losRegistros(
          'registros',
          { ...DE_LA_PILA, cual: 1 + marcos.length },
          { rbx, arranca: registros === 'de la primera vez' },
          luz,
        )),
    ...lasPaginas(pila, luz),
    ...losPedidos(pila, luz),
    ...(pila.detras === 'tocada'
      ? [
          ficha(
            'pila/SIGSEGV',
            'sin-usar',
            { ...DE_LA_PILA, cual: 3 },
            { corre: aLaDerecha(loQueMide('SIGSEGV')), ancho: loQueMide('SIGSEGV'), material: 'oxido' },
            { luz: 1, ...escrito('SIGSEGV', CLARO) },
          ),
        ]
      : []),
  ];
}

/** El primer renglón libre de su pila. */
const libreEnLaSuya = ({ marcos, registros }: Estado['pila']): number =>
  1 + marcos.length + (registros === null ? 0 : 1);
/** El puntero de pila, y una flecha que sube entre las dos y dobla hacia donde acaba la que se está usando. */
function elPuntero(estado: Estado, luz: Luz): readonly Solido[] {
  const { senala } = estado.pila;
  /** El medio del pasillo que dejan los dos tableros. */
  const x = COLUMNA.derecha / 2;
  const sube = alRenglon('delante', 0);
  const [hasta, cual] =
    senala === 'hilo'
      ? [ANCHO / 2 - 0.6, libreEnElHilo(estado)]
      : [COLUMNA.derecha - ANCHO / 2 + 0.6, libreEnLaSuya(estado.pila)];
  const arriba = Math.max(0.3, alRenglon('detras', cual) + 0.4);
  const suena = luz('rsp');
  return [
    enElPlano(
      'rsp/ficha',
      'puntero',
      'delante',
      [x, sube, 0],
      [loQueMide('%rsp'), 0.45, FICHA.alto],
      'estaño',
      {
        luz: suena,
        ...escrito('%rsp'),
      },
    ),
    ...flechaConCodos(
      'rsp/flecha',
      'puntero',
      [
        punto('delante', [x, sube + FICHA.alto / 2, 0.3]),
        punto('detras', [x, arriba, TABLA + 0.15]),
        punto('detras', [hasta, arriba, TABLA + 0.15]),
      ],
      { radio: 0.11 },
      { luz: suena, aparte: loQueSeAparta('puntero') },
    ),
  ];
}

/* ---- Java ---- */

const DEL_OBJETO = { plano: 'detras', centro: COLUMNA.izquierda } as const;
function laDeJava({ java }: Estado, luz: Luz): readonly Solido[] {
  const { marcos, estan, objeto, anclada } = java;
  const donde = estan === 'hilo' ? DEL_HILO : DEL_OBJETO;
  return [
    ...(objeto
      ? [
          tablero(
            'java/objeto',
            'trozo',
            { ...DEL_OBJETO, ocupa: deRenglonARenglon('detras', 1, 3), rotulo: ['Java', 1] },
            { luz: luz('java/objeto') },
          ),
          losBytes('java', 'trozo', BYTES.java, { ...DEL_OBJETO, cual: 1 }, luz),
        ]
      : []),
    ...marcos.flatMap((marco, i) =>
      elMarco(`java/${marco.nombre}`, { ...donde, cual: 2 + i }, marco, { pieza: 'trozo' }, luz),
    ),
    // Al lado del marco que no se puede mover, que es el del medio.
    ...(anclada
      ? [
          ficha(
            'java/anclada',
            'trozo',
            { ...DEL_HILO, cual: 3 },
            { corre: aLaDerecha(loQueMide('anclada')), ancho: loQueMide('anclada'), material: 'oxido' },
            { luz: luz('java/anclada'), ...escrito('anclada', CLARO) },
          ),
        ]
      : []),
  ];
}

/* ---- Python ---- */

const DE_FUERA = { plano: 'delante', centro: COLUMNA.medio } as const;
const DE_DENTRO = { plano: 'delante', centro: COLUMNA.derecha } as const;
const UN_OBJETO = deRenglonARenglon('delante', 1, 2);
/** Lo lleva el de fuera. Si `tabla` no es un generador, el de dentro. */
const ROTULO_DE_PYTHON = { rotulo: ['Python', 1] } as const;
function laDePython({ python }: Estado, luz: Luz): readonly Solido[] {
  const { tabla, cuenta, ejemplar, delega, vuelven, salta } = python;
  const cual = `/${String(ejemplar)}`;
  const arriba = alRenglon('delante', 2) + FICHA.alto / 2;
  const encima = TABLA + FICHA.grueso / 2;
  const deLasFlechas = (id: string, pieza: string): Mas => ({
    luz: Math.max(0.4, luz(id)),
    aparte: loQueSeAparta(pieza),
  });
  const excepcion = (donde: Omit<Renglon, 'cual'>, pieza: string): Solido =>
    ficha(
      'salta/GeneratorExit',
      pieza,
      { ...donde, cual: 1 },
      { corre: 0, ancho: Math.min(UTIL, loQueMide('GeneratorExit')), material: 'oxido', sale: 0.05 },
      { luz: luz('salta'), ...escrito('GeneratorExit', CLARO) },
    );
  return [
    ...(tabla === null
      ? []
      : [
          tablero('python/tabla/objeto', 'generador', {
            ...DE_FUERA,
            ocupa: UN_OBJETO,
            ...(salta !== 'tabla' && ROTULO_DE_PYTHON),
          }),
          ...elMarco('python/tabla', { ...DE_FUERA, cual: 2 }, tabla, { pieza: 'generador' }, luz),
          ...(cuenta === null && salta === null
            ? [losBytes('python/tabla', 'generador', DE_PYTHON.tabla, { ...DE_FUERA, cual: 1 }, luz)]
            : []),
        ]),
    ...(cuenta === null
      ? []
      : [
          tablero(`python/cuenta/objeto${cual}`, 'delegado', {
            ...DE_DENTRO,
            ocupa: UN_OBJETO,
            ...(tabla === null && ROTULO_DE_PYTHON),
          }),
          ...elMarco('python/cuenta', { ...DE_DENTRO, cual: 2 }, cuenta, { pieza: 'delegado', cual }, luz),
          ...(salta === null
            ? [
                losBytes(
                  'python',
                  'delegado',
                  tabla === null ? DE_PYTHON.cuenta : BYTES.python,
                  { ...DE_DENTRO, cual: 1 },
                  luz,
                ),
              ]
            : []),
        ]),
    ...(delega
      ? flecha(
          'delega',
          'delegado',
          punto('delante', [UTIL / 2 - 0.2, arriba - FICHA.alto / 2, TABLA + FICHA.grueso]),
          punto('delante', [COLUMNA.derecha - UTIL / 2 - 0.02, arriba - FICHA.alto / 2, encima]),
          { arco: 0.35 },
          deLasFlechas('delega', 'delegado'),
        )
      : []),
    ...(vuelven.includes('cuenta')
      ? flecha(
          'vuelve/cuenta',
          'delegado',
          punto('delante', [COLUMNA.derecha - UTIL / 2 + 1.4, arriba, encima]),
          punto('delante', [2.4, arriba, encima]),
          { arco: 1.5, material: 'oro' },
          deLasFlechas('vuelve/cuenta', 'delegado'),
        )
      : []),
    ...(vuelven.includes('tabla')
      ? flechaConCodos(
          'vuelve/tabla',
          'generador',
          [
            punto('delante', [1.1, arriba, encima]),
            punto('detras', [1.1, alRenglon('detras', 1), encima]),
            punto('detras', [loQueMide('main') - UTIL / 2, alRenglon('detras', 1), encima]),
          ],
          { material: 'oro' },
          deLasFlechas('vuelve/tabla', 'generador'),
        )
      : []),
    ...(salta === null
      ? []
      : [salta === 'cuenta' ? excepcion(DE_DENTRO, 'delegado') : excepcion(DE_FUERA, 'generador')]),
  ];
}

/* ---- C, a mano ---- */

const DEL_STRUCT = { plano: 'delante', centro: COLUMNA.izquierda } as const;
const SOCALO = 0.14;
/** Las llamadas que están corriendo en la pila del hilo, cada una con la dirección de su parte del `struct`. */
function lasLlamadas({ mano }: Estado, luz: Luz): readonly Solido[] {
  const { corren, borrador } = mano;
  const llamadas = corren.flatMap((funcion, i) => {
    const id = `mano/llama/${funcion}`;
    const en = { ...DEL_HILO, cual: 2 + i };
    const pasillo = -ANCHO / 2 - 0.2 - i * 0.28;
    const hasta = alRenglon('delante', 1 + i);
    return [
      ...elMarco(id, en, { nombre: `sigue_${funcion}` }, { pieza: 'maquina' }, luz),
      ...flechaConCodos(
        `${id}/flecha`,
        'maquina',
        [
          punto('detras', [-UTIL / 2, alRenglon('detras', en.cual), TABLA + 0.15]),
          punto('detras', [pasillo, alRenglon('detras', en.cual), TABLA + 0.15]),
          punto('delante', [pasillo, hasta, TABLA + 0.15]),
          punto('delante', [COLUMNA.izquierda + UTIL / 2 + 0.05, hasta, TABLA + 0.15]),
        ],
        {},
        { luz: Math.max(0.4, luz(id)), aparte: loQueSeAparta('maquina') },
      ),
    ];
  });
  return borrador
    ? [
        ...llamadas,
        ...elMarco(
          'mano/borrador',
          { ...DEL_HILO, cual: 2 + corren.length },
          { nombre: '1000 bytes', clase: 'ajeno' },
          { pieza: 'vivas' },
          luz,
        ),
      ]
    : llamadas;
}
function laEscritaAMano(estado: Estado, luz: Luz): readonly Solido[] {
  const { va, estados } = estado.mano;
  const suyos = {
    pieza: 'maquina',
    piezaDeVariable: 'vivas',
    piezaDeSigue: 'numero',
    deSigue: 'estado',
  } as const;
  const [medio, largo] = deRenglonARenglon('delante', 2, 2);
  return [
    tablero('mano/tabla/struct', 'maquina', {
      ...DEL_STRUCT,
      ocupa: deRenglonARenglon('delante', 0, 2),
      rotulo: ['C a mano', 0],
    }),
    losBytes('mano', 'maquina', BYTES.mano, { ...DEL_STRUCT, cual: 0 }, luz),
    ...elMarco(
      'mano/tabla',
      { ...DEL_STRUCT, cual: 1 },
      { nombre: 'tabla', variable: `fila ${String(va.fila)}`, sigue: String(estados.tabla) },
      suyos,
      luz,
    ),
    // El de dentro es parte del de fuera, y va en un hueco suyo.
    enElPlano(
      'mano/cuenta/struct',
      'maquina',
      'delante',
      [COLUMNA.izquierda, medio, TABLA],
      [ANCHO - 0.1, SOCALO, largo - 0.06],
      'aluminio',
    ),
    ...elMarco(
      'mano/cuenta',
      { ...DEL_STRUCT, cual: 2 },
      { nombre: 'cuenta', variable: `i ${String(va.i)}`, sigue: String(estados.cuenta) },
      { ...suyos, sale: SOCALO, mengua: 0.1 },
      luz,
    ),
    ...lasLlamadas(estado, luz),
  ];
}

/* ---- Una página ---- */

const DE_LA_PAGINA = 2 * MITAD - 0.2;
const loQueMiden = (bytes: number): number => (bytes / BYTES.pila) * DE_LA_PAGINA;
/** La letra más grande con la que «408» cabe en su trozo. */
const DE_LOS_TROZOS = 1.4;
/** Lo que se usa de verdad de la página de la de C. */
export const USADOS = 184;
function laPagina({ llena }: Estado, luz: Luz): readonly Solido[] {
  const [medio, largo] = hastaAbajo('pagina');
  const suelo = 0.25;
  /** Un trozo que empieza en un byte, con lo que mide escrito a su derecha. */
  const trozo = (
    id: string,
    [desde, bytes]: readonly [number, number],
    alto: number,
    texto: string,
    mas: Mas = {},
  ): Solido => {
    const ancho = loQueMiden(bytes);
    return enElPlano(
      id,
      'escala',
      'pagina',
      [loQueMiden(desde) + ancho / 2 - DE_LA_PAGINA / 2, medio, suelo],
      [ancho, alto, largo - 0.2],
      'oro',
      {
        ...mas,
        ...(texto !== '' && {
          impresos: [letra(texto, DE_LOS_TROZOS, [(ancho - loQueMide(texto, DE_LOS_TROZOS)) / 2, 0])],
        }),
      },
    );
  };
  const todas = (de: 'java' | 'python'): readonly Solido[] => {
    const cuantas = Math.floor(BYTES.pila / BYTES[de]);
    return Array.from({ length: cuantas }, (_, i) =>
      trozo(`llena/${de}/${String(i)}`, [i * BYTES[de], BYTES[de]], 0.5, String(BYTES[de]), {
        tono: i % 2 === 0 ? 0 : -0.18,
        luz: luz('llena') * 0.3,
      }),
    );
  };
  const lleva: Readonly<Record<Manera | 'ninguna', () => readonly Solido[]>> = {
    // Una encima de otra, desde el mismo borde.
    ninguna: () => [
      trozo('empezada/java', [0, BYTES.java], 0.25, String(BYTES.java)),
      trozo('empezada/python', [0, BYTES.python], 0.5, String(BYTES.python), { tono: 0.12 }),
      trozo('empezada/mano', [0, BYTES.mano], 0.8, '', { tono: 0.25 }),
    ],
    pila: () => [trozo('llena/pila', [0, USADOS], 0.5, '', { luz: luz('llena') })],
    java: () => todas('java'),
    python: () => todas('python'),
    mano: () => {
      const paso = loQueMiden(BYTES.mano);
      const primera = trozo('llena/mano', [0, BYTES.mano], 0.5, '', { luz: luz('llena') * 0.3 });
      return [
        {
          ...primera,
          ...(primera.forma === 'caja' && { mide: [paso * 0.7, 0.5, largo - 0.2] }),
          copias: { cuantas: [BYTES.pila / BYTES.mano, 1, 1], paso: [paso, 0, 0] },
        },
      ];
    },
  };
  const texto = `${String(BYTES.pila)} bytes`;
  /** Llena de trozos no queda sitio para decir cuánto mide. */
  const libre = llena === null || llena === 'pila';
  return [
    enElPlano('pagina', 'escala', 'pagina', [0, medio, 0], [DE_LA_PAGINA, suelo, largo], 'silicio', {
      impresos: libre
        ? [{ ...letra(texto, ROTULO, [(DE_LA_PAGINA - loQueMide(texto, ROTULO)) / 2, 0]), ...CLARO }]
        : [],
    }),
    ...lleva[llena ?? 'ninguna'](),
  ];
}

/* ---- Todo junto ---- */

const solidosDe = (estado: Estado): readonly Solido[] => {
  const luz = luzDe(estado);
  return [
    ...laMesa,
    ...elPrograma(luz),
    ...laPilaDelHilo(estado, luz),
    ...laDeC(estado, luz),
    ...elPuntero(estado, luz),
    ...laDeJava(estado, luz),
    ...laDePython(estado, luz),
    ...laEscritaAMano(estado, luz),
    ...laPagina(estado, luz),
  ];
};
const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 42 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
