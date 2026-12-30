/**
 * Dos placas y ocho carriles entre ellas. En la de la izquierda, la RAM tiene tres búferes. El de malloc son ocho páginas
 * desperdigadas entre las de otros programas, y las de los otros dos llevan cada una su clavo dorado. Lo que sale del de
 * malloc baja antes por la CPU, y lo del fijado va derecho al bus.
 */
import type { EstadoDelPaso, LaLuzEs } from '#dominio/montaje/contrato.ts';
import {
  caja,
  cartela,
  conCamara,
  enFila,
  flecha,
  flechaConCodos,
  letra,
  pasosDe,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const LA_LUZ_ES: LaLuzEs = {
  'gpu/nucleos': 'Encendidos, están ejecutando un kernel.',
};

type Bufer = 'paginable' | 'intermedio' | 'fijada';
/**
 * Dónde puede estar un cubo de los que se copian. `media` es la primera mitad del búfer intermedio; `ida` y `vuelta`, los
 * dos sentidos del bus cuando se usan a la vez; `marco`, debajo de la página que se va a leer sin mirar la tabla, y
 * `otra-vez`, dentro del primero del búfer fijado, del que saldrá más tarde.
 */
type Sitio =
  Bufer | 'media' | 'bus' | 'ida' | 'vuelta' | 'motor' | 'memoria' | 'nucleos' | 'marco' | 'otra-vez';
type Hilo =
  | 'malloc-cpu'
  | 'cpu-intermedio'
  | 'cpu-fijada'
  | 'intermedio-bus'
  | 'fijada-bus'
  | 'bus-fijada'
  | 'malloc-bus'
  | 'motor-memoria'
  | 'memoria-motor'
  | 'bus-nucleos';
/** Lo que hay escrito en los ocho sitios de un búfer, o `null` en los que todavía no hay nada. */
type Dentro = readonly (string | null)[];

export interface Estado {
  /** De dónde salen los datos. */
  readonly de?: 'paginable' | 'fijada' | 'memoria';
  /** Dónde está cada cubo de la copia. Los que no están aquí no se copian. */
  readonly copia?: readonly (Sitio | null)[];
  /** Lo que lleva escrito cada uno, si no es su letra. */
  readonly lleva?: Dentro;
  readonly malloc?: Dentro;
  readonly fijada?: Dentro;
  readonly memoria?: Dentro;
  readonly trabajan?: readonly ('cpu' | 'sube' | 'baja' | 'nucleos' | 'un-nucleo')[];
  readonly hilos?: readonly Hilo[];
  /** Los que pasan por la CPU van al revés. */
  readonly vuelve?: boolean;
  /** Cuánto manda copiar la orden, mientras la GPU la tiene pendiente. */
  readonly orden?: string;
  /** Cuántas se han dado como esa. Las demás van detrás, en un montón. */
  readonly ordenes?: number;
  readonly reloj?: string;
  /** Cuántas páginas de malloc están ya fijadas. */
  readonly clavadas?: number;
  /** Lo que ha pasado con la página G: se la han llevado a otro marco, y después el suyo lo ha cogido otro programa. */
  readonly mudada?: 'mudada' | 'y-ocupado';
  /** Si la GPU tiene apuntado en qué marco está la G. */
  readonly apuntada?: boolean;
}

const CUBOS = 8;
const de8 = <Uno>(uno: Uno): readonly Uno[] => Array.from({ length: CUBOS }, () => uno);
const mitades = <Uno>(una: Uno, otra: Uno): readonly Uno[] =>
  Array.from({ length: CUBOS }, (_, i) => (i < CUBOS / 2 ? una : otra));
/** Las páginas llevan letra para no confundirlas con los marcos, que van por su número. */
const LETRAS: Dentro = Array.from('ABCDEFGH');
const NADA: Dentro = de8(null);

const LADO = 1.24;
const PASO = LADO + 0.16;
const GRUESO = 0.36;
/** Una página sin nada escrito. */
const VACIA = 0.12;
/** La cara de arriba de los chips, que es donde se apoyan los datos. */
const CHIP = 0.5;
const CUERPO = 1.3;
const CUERPO_DE_LETRERO = 0.9;

const BUFER: Readonly<Record<Bufer, { readonly en: V3; readonly mide: V3; readonly nombre: string }>> = {
  paginable: { en: [-15.6, CHIP, -3.4], mide: [7.3, CHIP, 4.5], nombre: 'malloc' },
  intermedio: { en: [-8.2, CHIP, 2.2], mide: [5.9, CHIP, 3.1], nombre: 'intermedio' },
  fijada: { en: [-8.2, CHIP, -3.4], mide: [5.9, CHIP, 3.1], nombre: 'cudaMallocHost' },
};
const CPU: V3 = [-15.6, 0, 2.4];
/** Dónde empieza y dónde acaba el bus. */
const [BUS_DE, BUS_A] = [-4, 4.4];
const ENTRE_CARRILES = 0.78;
/** Cada carril lleva unos cables para ir y otros para volver, a un lado y a otro de su centro. */
const CABLE = 0.18;
const MOTOR_X = 6.8;
const MOTORES = [-2.4, 1.2] as const;
const MEMORIA_X = 15.5;
const enLaMemoria = (chip: number): number => -4.4 + chip * 2.3;
/** El primero de los núcleos, lo que hay de uno a otro y cuál es el que lee la RAM por su cuenta. */
const NUCLEOS = {
  en: [8.6, 0.35, -3.4],
  mide: [0.52, 0.22, 0.56],
  paso: [0.75, 1, 0.8],
  lee: [1, 0, 3],
} as const;
const NUCLEO: V3 = [
  NUCLEOS.en[0] + NUCLEOS.lee[0] * NUCLEOS.paso[0],
  NUCLEOS.en[1],
  NUCLEOS.en[2] + NUCLEOS.lee[2] * NUCLEOS.paso[2],
];

/** Los marcos del chip de malloc, en filas de cinco. En los que no son de nadie se lee su número. */
const POR_FILA = 5;
const MARCOS = 15;
const MARCO_DE = [1, 3, 5, 6, 8, 9, 10, 12] as const;
const DE_OTROS = [0, 7, 11] as const;
/** La página que se muda, de qué marco y a cuál. */
const MUDADA = { pagina: 6, de: 10, a: 14 } as const;

const elMarco = (marco: number): V3 => {
  const [x, y, z] = BUFER.paginable.en;
  return [x + ((marco % POR_FILA) - 2) * PASO, y, z + (Math.floor(marco / POR_FILA) - 1) * PASO];
};
const marcoDe = (pagina: number, { mudada }: Estado): number =>
  pagina === MUDADA.pagina && mudada !== undefined ? MUDADA.a : (MARCO_DE[pagina] ?? 0);

/** El sitio de cada página en un búfer fijado: dos filas de cuatro. */
const enElBufer = (cual: Exclude<Bufer, 'paginable'>, i: number): V3 => {
  const [x, y, z] = BUFER[cual].en;
  return [x + ((i % 4) - 1.5) * PASO, y, z + (i < 4 ? -0.5 : 0.5) * PASO];
};
const enLaGlobal = (i: number): V3 => [
  MEMORIA_X + ((i % 2) - 0.5) * 1.7,
  CHIP,
  enLaMemoria(Math.floor(i / 2)),
];
const elCarril = (carril: number, sentido: 'va' | 'vuelve'): number =>
  (carril - (CUBOS - 1) / 2) * ENTRE_CARRILES + (sentido === 'va' ? -CABLE : CABLE);

/** Lo que suben los datos al separarse, para que se vea en qué chip estaban. */
const SUBE: V3 = [0, 1.6, 0];

const ORDEN: V3 = [7.3, 0, 4.6];

function clavo(cual: Bufer, i: number, [x, , z]: V3, puesto = true): Solido {
  return {
    id: `clavo-${cual}/${String(i)}`,
    pieza: `cpu/${cual}`,
    forma: 'cilindro',
    // En la esquina de su página. Sin poner, espera dentro del chip.
    en: [x - PASO / 2, puesto ? CHIP : 0.1, z - PASO / 2],
    mide: [0.24, puesto ? 0.62 : 0.2, 0.24],
    material: 'oro',
  };
}

function bufer(cual: Bufer, encendido: boolean): readonly Solido[] {
  const { en, mide, nombre } = BUFER[cual];
  const pieza = `cpu/${cual}`;
  /** El suyo va delante, y si subiera con los datos los taparía. */
  const delante = cual === 'intermedio';
  return [
    caja(`chip-${cual}`, pieza, [en[0], 0, en[2]], mide, 'plastico'),
    ...cartela(
      `nombre-${cual}`,
      pieza,
      [en[0], 0, delante ? en[2] + 3 : -6.5],
      { renglones: [nombre], cuerpo: CUERPO_DE_LETRERO, ancho: 4.6, alza: delante ? 0 : 0.6 },
      // Los de atrás suben con los datos, que si no los tapan.
      { luz: encendido ? 0.35 : 0, aparte: delante ? [0, 0, 1.4] : SUBE, turno: 0 },
    ),
  ];
}

/** Una página de un búfer: con lo que lleva escrito o, si todavía no hay nada, en blanco. */
const pagina = (id: string, pieza: string, en: V3, dice: string | null, mas: Mas = {}): Solido =>
  caja(id, pieza, en, [LADO, dice === null ? VACIA : GRUESO, LADO], dice === null ? 'carton' : 'papel', {
    impresos: dice === null || dice === '' ? [] : [letra(dice, CUERPO)],
    aparte: SUBE,
    turno: 0,
    ...mas,
  });

/** Lo que alumbra una página: entera mientras no han salido sus datos, y después un poco, porque siguen ahí. */
const luzDe = (sitio: 'paginable' | 'fijada' | 'memoria', i: number, { de, copia = [] }: Estado): number => {
  const suya = copia[i];
  // Antes de pedir nada, en los dos búferes están los datos que se van a copiar.
  if (de === undefined) return 1;
  if (de !== sitio || suya === undefined || suya === null) return 0;
  return suya === sitio || suya === 'marco' ? 1 : 0.35;
};

/** Lo que se tuerce cada una de las de malloc, en grados. */
const TORCIDAS = [5, -7, 4, -3, -6, 6, -4, 8] as const;

/** Si lo que llevan las páginas son números, los de los marcos parecerían datos. */
const conCifras = ({ malloc = [], fijada = [], lleva = [] }: Estado): boolean =>
  [...malloc, ...fijada, ...lleva].some((dice) => dice !== null && /\d/u.test(dice));

function deMalloc(estado: Estado): readonly Solido[] {
  const { malloc = LETRAS, mudada, clavadas = 0 } = estado;
  const seNumeran = !conCifras(estado);
  const deNadie = (marco: number): boolean =>
    !DE_OTROS.some((uno) => uno === marco) &&
    !malloc.some((_, i) => marcoDe(i, estado) === marco) &&
    !(marco === MUDADA.de && mudada === 'y-ocupado');
  const [x, y, z] = elMarco(MUDADA.de);
  return [
    ...Array.from({ length: MARCOS }, (_, marco) =>
      caja(`marco/${String(marco)}`, 'cpu', elMarco(marco), [LADO, 0.04, LADO], 'resina', {
        impresos: seNumeran && deNadie(marco) ? [letra(String(marco), 0.95, [0, 0], { tinta: 'claro' })] : [],
      }),
    ),
    ...DE_OTROS.map((marco) =>
      caja(`de-otro/${String(marco)}`, 'cpu', elMarco(marco), [LADO, GRUESO, LADO], 'carton', {
        tono: -0.3,
        aparte: SUBE,
        turno: 0,
      }),
    ),
    // La que ocupa el marco de la G. Hasta entonces espera dentro del chip.
    caja(
      'de-otro/nueva',
      'cpu',
      mudada === 'y-ocupado' ? [x, y, z] : [x, 0.1, z],
      [LADO, mudada === 'y-ocupado' ? GRUESO : 0.05, LADO],
      'carton',
      { tono: -0.3, aparte: SUBE, turno: 0 },
    ),
    ...malloc.map((dice, i) =>
      pagina(`dato-paginable/${String(i)}`, 'cpu/paginable', elMarco(marcoDe(i, estado)), dice, {
        luz: luzDe('paginable', i, estado),
        giro: [0, TORCIDAS[i] ?? 0, 0],
      }),
    ),
    ...malloc.map((_, i) => clavo('paginable', i, elMarco(marcoDe(i, estado)), i < clavadas)),
  ];
}

interface Puesto {
  readonly pieza: string;
  readonly en: V3;
  readonly mide: V3;
  /** Si ahí hay sitio para que se le lea lo que lleva escrito. */
  readonly seLee?: boolean;
}

/** Dentro de otra cosa, de la que saldrá. */
const escondido = (pieza: string, [x, , z]: V3, y: number): Puesto => ({
  pieza,
  en: [x, y, z],
  mide: [LADO * 0.8, 0.2, LADO * 0.8],
});

/** Dónde está cada cubo de la copia, qué pieza es allí y cuánto mide. `turno` es el que hace en ese sitio. */
function puestoDe(sitio: Sitio, i: number, turno: number, estado: Estado): Puesto {
  const { malloc = LETRAS, fijada = LETRAS, memoria = NADA } = estado;
  /** Dentro del original, si es de ahí de donde sale, o encima de una página en blanco. */
  const en = (pieza: string, donde: V3, hay: string | null | undefined, lado = LADO): Puesto =>
    typeof hay === 'string'
      ? escondido(pieza, donde, donde[1] + 0.05)
      : {
          pieza,
          en: [donde[0], donde[1] + (sitio === 'memoria' ? 0 : VACIA), donde[2]],
          mide: [lado, GRUESO, lado],
          seLee: true,
        };
  switch (sitio) {
    case 'paginable':
      return en('cpu/paginable', elMarco(marcoDe(i, estado)), malloc[i]);
    case 'fijada':
      return en('cpu/fijada', enElBufer('fijada', i), fijada[i]);
    case 'memoria':
      return en('gpu/memoria', enLaGlobal(i), memoria[i], 1.4);
    case 'intermedio':
    case 'media':
      return {
        pieza: 'cpu/intermedio',
        en: enElBufer('intermedio', sitio === 'media' ? i % 4 : i),
        mide: [LADO, GRUESO, LADO],
        seLee: true,
      };
    case 'marco':
      return escondido('cpu/paginable', elMarco(MUDADA.de), 0.15);
    case 'otra-vez':
      return escondido('cpu/fijada', enElBufer('fijada', 0), CHIP + 0.05);
    case 'bus':
      return {
        pieza: 'bus',
        en: [BUS_DE + 1 + i * 0.92, 0.28, elCarril(i, 'va')],
        mide: [1.1, 0.34, 0.34],
      };
    case 'ida':
      return {
        pieza: 'bus',
        en: [BUS_DE + 1 + turno * 0.92, 0.28, elCarril(turno * 2, 'va')],
        mide: [1.1, 0.34, 0.34],
      };
    case 'vuelta':
      return {
        pieza: 'bus',
        en: [BUS_A - 1 - turno * 0.92, 0.28, elCarril(turno * 2, 'vuelve')],
        mide: [1.1, 0.34, 0.34],
      };
    case 'motor':
      return {
        pieza: 'gpu/motor',
        en: [MOTOR_X + ((turno % 2) - 0.5) * 0.7, 1.12 + Math.floor(turno / 2) * 0.27, MOTORES[0]],
        mide: [0.62, 0.26, 1.2],
      };
    case 'nucleos':
      return {
        pieza: 'gpu/nucleos',
        en: [NUCLEO[0], NUCLEO[1] + NUCLEOS.mide[1], NUCLEO[2]],
        mide: [1, 0.36, 1],
        seLee: true,
      };
  }
}

function copia(estado: Estado): readonly Solido[] {
  const { copia: cubos = [], lleva = LETRAS } = estado;
  return cubos.flatMap((sitio, i) => {
    if (sitio === null) return [];
    const turno = cubos.slice(0, i).filter((otro) => otro === sitio).length;
    const { pieza, en, mide, seLee = false } = puestoDe(sitio, i, turno, estado);
    const dice = lleva[i] ?? null;
    return [
      caja(`copia/${String(i)}`, pieza, en, mide, dice === null ? 'carton' : 'dato', {
        // Lo que no es nuestro no lleva letra, y no alumbra.
        ...(dice === null ? { tono: -0.3 } : { luz: 1 }),
        impresos: seLee && dice !== null ? [letra(dice, CUERPO)] : [],
        aparte: sitio === 'bus' || sitio === 'ida' || sitio === 'vuelta' ? [0, 1.5, 0] : SUBE,
        turno: 0,
      }),
    ];
  });
}

/** Un letrero con dos renglones: qué página es y dónde dice esa tabla que está. */
const tabla = (id: string, pieza: string, en: V3, dice: string, alza: number, luz: number) =>
  cartela(id, pieza, en, { renglones: ['página G', dice], cuerpo: CUERPO_DE_LETRERO, alza }, { luz });

function placaDeLaCpu(estado: Estado): readonly Solido[] {
  const {
    de,
    trabajan = [],
    hilos = [],
    fijada = LETRAS,
    mudada,
    vuelve = false,
    copia: cubos = [],
  } = estado;
  const van = (hilo: Hilo): boolean => hilos.includes(hilo);
  const comun = { arco: 0.6, radio: 0.13 };
  /** Un cable que está siempre, y que puede ir en los dos sentidos. */
  const cable = (hilo: Hilo, pieza: string, una: V3, otra: V3): readonly Solido[] =>
    flecha(hilo, pieza, vuelve ? otra : una, vuelve ? una : otra, comun, { luz: van(hilo) ? 1 : 0 });
  /** Uno que solo está cuando se usa. */
  const aRatos = (hilo: Hilo, pieza: string, una: V3, otra: V3): readonly Solido[] =>
    flecha(hilo, pieza, una, otra, { ...comun, tendida: van(hilo) });
  const enElIntermedio = cubos.some((sitio) => sitio === 'intermedio' || sitio === 'media');
  return [
    caja('placa-cpu', 'cpu', [-11.85, -0.5, 0.15], [15.5, 0.5, 15.5], 'laca', { tono: 0.1 }),
    ...bufer('paginable', de === 'paginable'),
    ...bufer('intermedio', enElIntermedio),
    ...bufer('fijada', de === 'fijada'),
    ...deMalloc(estado),
    ...fijada.map((dice, i) =>
      pagina(`dato-fijada/${String(i)}`, 'cpu/fijada', enElBufer('fijada', i), dice, {
        luz: luzDe('fijada', i, estado),
      }),
    ),
    ...(['intermedio', 'fijada'] as const).flatMap((cual) =>
      Array.from({ length: CUBOS }, (_, i) => clavo(cual, i, enElBufer(cual, i))),
    ),
    caja('cpu-zocalo', 'cpu/procesador', CPU, [4.8, 0.4, 3.8], 'ceramica'),
    caja('cpu-tapa', 'cpu/procesador', [CPU[0], 0.4, CPU[2]], [3.6, 0.45, 2.8], 'aluminio', {
      luz: trabajan.includes('cpu') ? 1 : 0,
      impresos: [letra('CPU', 1.4)],
    }),
    ...tabla(
      'tabla-cpu',
      'cpu/tabla',
      [CPU[0], 0, 6.3],
      `marco ${String(mudada === undefined ? MUDADA.de : MUDADA.a)}`,
      0,
      mudada === undefined ? 0 : 0.35,
    ),
    ...cable('malloc-cpu', 'cpu/procesador', [-15.6, 0.5, -1.1], [-15.6, 0.85, 0.9]),
    ...cable('cpu-intermedio', 'cpu/procesador', [-13.1, 0.6, 2.2], [-11.1, 0.7, 2.2]),
    ...cable('intermedio-bus', 'cpu/intermedio', [-5.3, 0.5, 2.2], [BUS_DE + 0.2, 0.6, 1.5]),
    ...flecha('fijada-bus', 'cpu/fijada', [-5.3, 0.5, -3.6], [BUS_DE + 0.2, 0.6, -2.2], comun, {
      luz: van('fijada-bus') ? 1 : 0,
    }),
    ...aRatos('bus-fijada', 'cpu/fijada', [BUS_DE + 0.2, 0.6, -0.6], [-5.3, 0.5, -2.4]),
    ...aRatos('cpu-fijada', 'cpu/procesador', [-13.3, 0.85, 1.4], [-10.8, 0.6, -2]),
    // Por en medio de la placa, sin pasar por la CPU.
    ...flechaConCodos(
      'malloc-bus',
      'cpu/paginable',
      [
        [-12.3, 0.55, -1.5],
        [-11.5, 0.3, -0.5],
        [-4.6, 0.3, -0.5],
        [BUS_DE + 0.2, 0.6, -0.5],
      ],
      { radio: 0.13, tendida: van('malloc-bus') },
    ),
  ];
}

function bus({ hilos = [], copia: cubos = [] }: Estado): readonly Solido[] {
  const largo = BUS_A - BUS_DE;
  const medio = (BUS_DE + BUS_A) / 2;
  const [va, vuelve] = [
    cubos.some((sitio) => sitio === 'bus' || sitio === 'ida') || hilos.includes('fijada-bus'),
    cubos.includes('vuelta') || hilos.includes('memoria-motor'),
  ];
  return [
    caja('ranura', 'bus', [medio, -0.35, 0], [largo, 0.35, 7], 'plastico'),
    ...enFila(CUBOS, ENTRE_CARRILES, [medio, 0, 0], 'z').flatMap(([x, y, z], i) =>
      ([-CABLE, CABLE] as const).map((lado) =>
        caja(
          `carril/${String(i)}/${lado < 0 ? 'va' : 'vuelve'}`,
          'bus',
          [x, y, z + lado],
          [largo - 0.3, 0.28, 0.26],
          lado < 0 ? 'cobre' : 'estaño',
          { luz: (lado < 0 ? va : vuelve) ? 0.7 : 0, aparte: [0, 1.5, 0], turno: 0.4 },
        ),
      ),
    ),
    ...[BUS_DE + 0.3, BUS_A - 0.3].map((x, i) =>
      caja(`contactos/${String(i)}`, 'bus', [x, 0, 0], [0.5, 0.5, 6.6], 'oro'),
    ),
    ...cartela('caudal', 'bus', [medio, -0.35, 5], { renglones: ['13,4 GB/s'], cuerpo: 1.15 }),
  ];
}

function placaDeLaGpu(estado: Estado): readonly Solido[] {
  const { trabajan = [], hilos = [], memoria = NADA, apuntada = false, copia: cubos = [] } = estado;
  const [todos, uno] = [trabajan.includes('nucleos'), trabajan.includes('un-nucleo')];
  return [
    caja('placa-gpu', 'gpu', [11.4, -0.5, 0.15], [13.6, 0.5, 15.5], 'laca', {
      tono: -0.35,
    }),
    caja('chip-gpu', 'gpu', [8.6, 0, -0.6], [6.2, 0.35, 7], 'silicio'),
    {
      ...caja('nucleos', 'gpu/nucleos', NUCLEOS.en, NUCLEOS.mide, 'electrodo', { luz: todos ? 1 : 0 }),
      copias: { cuantas: [4, 1, 8], paso: NUCLEOS.paso, menos: NUCLEOS.lee },
    },
    caja('nucleo', 'gpu/nucleos', NUCLEO, NUCLEOS.mide, 'electrodo', { luz: todos || uno ? 1 : 0 }),
    ...MOTORES.flatMap((z, i): readonly Solido[] => [
      caja(`motor/${String(i)}`, 'gpu/motor', [MOTOR_X, 0.35, z], [2, 0.5, 2], 'aluminio'),
      {
        id: `rueda/${String(i)}`,
        pieza: 'gpu/motor',
        forma: 'cilindro',
        en: [MOTOR_X, 0.85, z],
        mide: [1.7, 0.27, 1.7],
        material: 'cobre',
        luz: trabajan.includes(i === 0 ? 'sube' : 'baja') ? 1 : 0,
      },
    ]),
    ...Array.from({ length: 4 }, (_, chip) =>
      caja(
        `gddr/${String(chip)}`,
        'gpu/memoria',
        [MEMORIA_X, 0, enLaMemoria(chip)],
        [3.8, CHIP, 2],
        'plastico',
        { tono: 0.15 },
      ),
    ),
    ...memoria.flatMap((dice, i) =>
      dice === null
        ? []
        : [
            caja(`dato-memoria/${String(i)}`, 'gpu/memoria', enLaGlobal(i), [1.4, GRUESO, 1.4], 'papel', {
              luz: luzDe('memoria', i, estado),
              impresos: [letra(dice, CUERPO)],
              aparte: SUBE,
              turno: 0,
            }),
          ],
    ),
    ...flecha(
      'motor-memoria',
      'gpu/motor',
      [MOTOR_X + 0.9, 1, MOTORES[0]],
      [MEMORIA_X - 1.9, 0.6, enLaMemoria(1)],
      { arco: 0.8, radio: 0.13 },
      { luz: hilos.includes('motor-memoria') ? 1 : 0 },
    ),
    ...flecha(
      'memoria-motor',
      'gpu/motor',
      [MEMORIA_X - 1.9, 0.6, enLaMemoria(3)],
      [MOTOR_X + 0.9, 1, MOTORES[1]],
      { arco: 0.8, radio: 0.13, tendida: hilos.includes('memoria-motor') },
    ),
    ...flecha('bus-nucleos', 'gpu/nucleos', [BUS_A + 0.2, 0.6, -0.6], [NUCLEO[0] - 0.5, 0.75, NUCLEO[2]], {
      arco: 1,
      radio: 0.13,
      tendida: hilos.includes('bus-nucleos'),
    }),
    ...tabla(
      'tabla-gpu',
      'gpu/tabla',
      [8.6, 0, -6.2],
      apuntada ? `marco ${String(MUDADA.de)}` : 'no está',
      0.6,
      apuntada ? 0.35 : 0,
    ),
    ...cartela(
      'caudal-de-la-memoria',
      'gpu/memoria',
      [15.1, 0, 6],
      { renglones: ['250 GB/s'], cuerpo: 1 },
      { luz: cubos.includes('memoria') ? 0.35 : 0 },
    ),
  ];
}

/** Una orden más. Asoma por la derecha de la primera, justo detrás, y mientras no se da está dentro de ella. */
function otraOrden(primera: Solido, cual: number, dada: boolean): readonly Solido[] {
  if (primera.forma !== 'caja') return [];
  const [x, y, z] = primera.en;
  const [ancho, grueso, fondo] = primera.mide;
  return [
    {
      ...primera,
      id: `orden/${String(cual)}`,
      en: dada ? [x + cual * 0.42, y - cual * 0.05, z - cual * 0.035] : primera.en,
      mide: dada ? [ancho, 0.05, fondo] : [ancho * 0.8, grueso / 2, fondo * 0.8],
      luz: 0,
      impresos: [],
    },
  ];
}

/** La orden de copiar. Mientras no se da, espera dentro de la CPU. */
function laOrden({ orden, ordenes = 1 }: Estado): readonly Solido[] {
  const letrero =
    orden === undefined
      ? cartela('orden', 'orden', [CPU[0], 0.42, CPU[2] + 0.4], { renglones: [], cuerpo: 0.3, grosor: 0.05 })
      : cartela(
          'orden',
          'orden',
          ORDEN,
          {
            renglones: ['copiar', orden],
            cuerpo: CUERPO_DE_LETRERO,
            ancho: 5,
            alza: 0.4,
            material: 'cobre',
          },
          { luz: 0.35 },
        );
  return [
    ...letrero,
    ...letrero
      .slice(0, 1)
      .flatMap((primera) =>
        Array.from({ length: CUBOS - 1 }, (_, i) => otraOrden(primera, i + 1, i + 1 < ordenes)).flat(),
      ),
  ];
}

/** Lo que ha pasado desde que se pide la copia. Si no se cuenta, espera dentro de la ranura del bus. */
function reloj({ reloj: dice }: Estado): readonly Solido[] {
  const medio = (BUS_DE + BUS_A) / 2;
  if (dice === undefined)
    return cartela('reloj', 'reloj', [medio, -0.3, 0], { renglones: [], cuerpo: 0.3, grosor: 0.05 });
  return cartela('reloj', 'reloj', [medio, -0.5, -4.9], {
    renglones: [dice],
    cuerpo: 1.45,
    ancho: 7.6,
    alza: 0.8,
  });
}

function solidos(estado: Estado): readonly Solido[] {
  return [
    ...placaDeLaCpu(estado),
    ...bus(estado),
    ...placaDeLaGpu(estado),
    ...laOrden(estado),
    ...reloj(estado),
    ...copia(estado),
  ];
}

export const REPOSO: Estado = { orden: '256 MiB', reloj: '0 ms' };
/** La cámara no se mueve en ningún caso. */
const POSE = conCamara(solidos(REPOSO), { grados: -16, altura: 42 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });

const POR_LA_CPU: readonly Hilo[] = ['malloc-cpu', 'cpu-intermedio'];
const DESDE_MALLOC = { de: 'paginable', copia: de8('paginable') } as const satisfies Estado;
const DESDE_FIJADA = { de: 'fijada', copia: de8('fijada') } as const satisfies Estado;
const TODOS = { orden: '256 MiB' } as const satisfies Estado;
const UNOS: Dentro = de8('1');
const DOSES: Dentro = de8('2');
/** Lo que llega si se lee el marco de la G cuando ya es de otro. */
const CON_UNA_AJENA: Dentro = LETRAS.map((dice, i) => (i === MUDADA.pagina ? null : dice));
const ESPERAN: readonly Sitio[] = ['paginable', 'paginable', 'marco', 'paginable'];
const aCiegas = (primeras: Sitio): readonly Sitio[] => [
  ...mitades(primeras, primeras).slice(0, 4),
  ...ESPERAN,
];
const YA = { orden: '32 bytes', reloj: '0,04 ms' } as const satisfies Estado;
const IDA_Y_VUELTA = {
  de: 'fijada',
  fijada: LETRAS.map((dice, i) => (i < 4 ? dice : null)),
  memoria: LETRAS.map((dice, i) => (i < 4 ? null : dice)),
  orden: '128 MiB',
} as const satisfies Estado;
const UN_NUMERO: Dentro = LETRAS.map((_, i) => (i === 0 ? '7' : null));
/** Ocho trozos, recogidos por la CPU en el búfer fijado. */
const JUNTOS = { de: 'paginable', fijada: NADA, copia: de8('fijada') } as const satisfies Estado;

export const estadoDelPaso = pasosDe<Estado>({
  'con-rodeo': [
    { ...DESDE_MALLOC, reloj: '0 ms' },
    { de: 'paginable', copia: de8('intermedio'), trabajan: ['cpu'], hilos: POR_LA_CPU, reloj: '44 ms' },
    { ...TODOS, de: 'paginable', copia: de8('bus'), hilos: ['intermedio-bus'], reloj: '44 ms' },
    {
      ...TODOS,
      de: 'paginable',
      copia: mitades('memoria', 'motor'),
      trabajan: ['sube'],
      hilos: ['intermedio-bus', 'motor-memoria'],
      reloj: '55 ms',
    },
    { de: 'paginable', copia: de8('memoria'), reloj: '65 ms' },
  ],
  'sin-rodeo': [
    { ...DESDE_FIJADA, reloj: '0 ms' },
    { ...DESDE_FIJADA, ...TODOS, reloj: '0,02 ms' },
    {
      ...TODOS,
      de: 'fijada',
      copia: mitades('memoria', 'bus'),
      trabajan: ['sube'],
      hilos: ['fijada-bus', 'motor-memoria'],
      reloj: '10 ms',
    },
    { de: 'fijada', copia: de8('memoria'), reloj: '21 ms' },
  ],
  'se-muda': [
    { de: 'paginable', copia: aCiegas('paginable') },
    { de: 'paginable', copia: aCiegas('paginable'), apuntada: true },
    {
      de: 'paginable',
      copia: aCiegas('motor'),
      trabajan: ['sube'],
      hilos: ['malloc-bus'],
      apuntada: true,
    },
    { de: 'paginable', copia: aCiegas('memoria'), mudada: 'mudada', apuntada: true },
    { de: 'paginable', copia: aCiegas('memoria'), mudada: 'y-ocupado', apuntada: true },
    {
      de: 'paginable',
      copia: mitades('memoria', 'bus'),
      lleva: CON_UNA_AJENA,
      trabajan: ['sube'],
      hilos: ['malloc-bus'],
      mudada: 'y-ocupado',
      apuntada: true,
    },
    {
      de: 'paginable',
      copia: de8('memoria'),
      lleva: CON_UNA_AJENA,
      mudada: 'y-ocupado',
      apuntada: true,
    },
  ],
  clavar: [
    { ...DESDE_MALLOC, trabajan: ['cpu'], clavadas: 4, reloj: '46 ms' },
    { ...DESDE_MALLOC, trabajan: ['cpu'], clavadas: CUBOS, apuntada: true, reloj: '92 ms' },
    {
      ...TODOS,
      de: 'paginable',
      copia: mitades('memoria', 'bus'),
      trabajan: ['sube'],
      hilos: ['malloc-bus', 'motor-memoria'],
      clavadas: CUBOS,
      apuntada: true,
      reloj: '102 ms',
    },
    { de: 'paginable', copia: de8('memoria'), clavadas: CUBOS, apuntada: true, reloj: '112 ms' },
  ],
  'por-turnos': [
    {
      de: 'paginable',
      copia: mitades('media', 'paginable'),
      trabajan: ['cpu'],
      hilos: POR_LA_CPU,
      reloj: '22 ms',
    },
    {
      de: 'paginable',
      copia: mitades('memoria', 'paginable'),
      trabajan: ['sube'],
      hilos: ['intermedio-bus', 'motor-memoria'],
      orden: '128 MiB',
      reloj: '33 ms',
    },
    {
      de: 'paginable',
      copia: mitades('memoria', 'media'),
      trabajan: ['cpu'],
      hilos: POR_LA_CPU,
      reloj: '55 ms',
    },
    {
      de: 'paginable',
      copia: de8('memoria'),
      trabajan: ['sube'],
      hilos: ['intermedio-bus', 'motor-memoria'],
      orden: '128 MiB',
      reloj: '65 ms',
    },
  ],
  'a-la-vez': [
    {
      de: 'paginable',
      copia: mitades('intermedio', 'paginable'),
      trabajan: ['cpu'],
      hilos: POR_LA_CPU,
      reloj: '22 ms',
    },
    {
      de: 'paginable',
      copia: ['memoria', 'memoria', 'bus', 'bus', 'intermedio', 'paginable', 'paginable', 'paginable'],
      trabajan: ['cpu', 'sube'],
      hilos: [...POR_LA_CPU, 'intermedio-bus', 'motor-memoria'],
      orden: '128 MiB',
      reloj: '28 ms',
    },
    {
      de: 'paginable',
      copia: mitades('memoria', 'intermedio'),
      trabajan: ['cpu'],
      hilos: POR_LA_CPU,
      reloj: '44 ms',
    },
    {
      de: 'paginable',
      copia: de8('memoria'),
      trabajan: ['sube'],
      hilos: ['intermedio-bus', 'motor-memoria'],
      orden: '128 MiB',
      reloj: '55 ms',
    },
  ],
  juntar: [
    { ...DESDE_MALLOC, reloj: '0 µs' },
    {
      de: 'paginable',
      copia: LETRAS.map((_, i) => (i === 0 ? 'memoria' : 'paginable')),
      trabajan: ['sube'],
      hilos: ['malloc-cpu', 'cpu-intermedio', 'intermedio-bus', 'motor-memoria'],
      orden: '4 KiB',
      reloj: '8,3 µs',
    },
    { de: 'paginable', copia: de8('memoria'), orden: '4 KiB', ordenes: CUBOS, reloj: '67 µs' },
    { ...JUNTOS, trabajan: ['cpu'], hilos: ['malloc-cpu', 'cpu-fijada'], reloj: '6 µs' },
    { ...JUNTOS, orden: '32 KiB', reloj: '11 µs' },
    { de: 'paginable', copia: de8('memoria'), orden: '32 KiB', reloj: '17 µs' },
  ],
  'un-dos-fijada': [
    { ...DESDE_FIJADA, fijada: UNOS, trabajan: ['nucleos'], reloj: '0 ms' },
    { ...DESDE_FIJADA, ...YA, fijada: UNOS, trabajan: ['nucleos'] },
    { ...DESDE_FIJADA, ...YA, fijada: DOSES, trabajan: ['cpu', 'nucleos'], hilos: ['cpu-fijada'] },
    {
      ...YA,
      de: 'fijada',
      fijada: DOSES,
      copia: de8('motor'),
      lleva: DOSES,
      trabajan: ['sube'],
      hilos: ['fijada-bus'],
      reloj: '20 ms',
    },
    { de: 'fijada', fijada: DOSES, copia: de8('memoria'), lleva: DOSES, reloj: '20 ms' },
  ],
  'un-dos-malloc': [
    { ...DESDE_MALLOC, malloc: UNOS, trabajan: ['nucleos'], reloj: '0 ms' },
    {
      ...YA,
      de: 'paginable',
      malloc: UNOS,
      copia: de8('intermedio'),
      lleva: UNOS,
      trabajan: ['cpu', 'nucleos'],
      hilos: POR_LA_CPU,
    },
    {
      ...YA,
      de: 'paginable',
      malloc: DOSES,
      copia: de8('intermedio'),
      lleva: UNOS,
      trabajan: ['cpu', 'nucleos'],
      hilos: ['malloc-cpu'],
      vuelve: true,
    },
    {
      ...YA,
      de: 'paginable',
      malloc: DOSES,
      copia: de8('motor'),
      lleva: UNOS,
      trabajan: ['sube'],
      hilos: ['intermedio-bus'],
      reloj: '20 ms',
    },
    { de: 'paginable', malloc: DOSES, copia: de8('memoria'), lleva: UNOS, reloj: '20 ms' },
  ],
  traer: [
    { de: 'memoria', malloc: NADA, trabajan: ['nucleos'], orden: '4 KiB', reloj: '0 ms', vuelve: true },
    {
      de: 'memoria',
      malloc: NADA,
      memoria: LETRAS,
      copia: de8('memoria'),
      orden: '4 KiB',
      reloj: '20 ms',
      vuelve: true,
    },
    {
      de: 'memoria',
      malloc: NADA,
      memoria: LETRAS,
      copia: de8('intermedio'),
      trabajan: ['baja'],
      hilos: ['memoria-motor', 'intermedio-bus'],
      reloj: '20 ms',
      vuelve: true,
    },
    {
      de: 'memoria',
      malloc: NADA,
      memoria: LETRAS,
      copia: de8('paginable'),
      trabajan: ['cpu'],
      hilos: POR_LA_CPU,
      reloj: '20 ms',
      vuelve: true,
    },
  ],
  'ida-y-vuelta': [
    {
      ...IDA_Y_VUELTA,
      copia: mitades('ida', 'memoria'),
      trabajan: ['sube'],
      hilos: ['fijada-bus'],
      reloj: '0 ms',
    },
    {
      ...IDA_Y_VUELTA,
      copia: mitades('ida', 'vuelta'),
      trabajan: ['sube', 'baja'],
      hilos: ['fijada-bus', 'memoria-motor', 'bus-fijada'],
      reloj: '0 ms',
    },
    {
      ...IDA_Y_VUELTA,
      copia: ['memoria', 'memoria', 'ida', 'ida', 'fijada', 'fijada', 'vuelta', 'vuelta'],
      trabajan: ['sube', 'baja', 'nucleos'],
      hilos: ['fijada-bus', 'motor-memoria', 'memoria-motor', 'bus-fijada'],
      reloj: '6 ms',
    },
    { ...IDA_Y_VUELTA, copia: mitades('memoria', 'fijada'), reloj: '12,3 ms' },
  ],
  'cuatro-bytes': [
    {
      de: 'memoria',
      memoria: UN_NUMERO,
      fijada: NADA,
      copia: ['memoria'],
      lleva: UN_NUMERO,
      trabajan: ['cpu'],
      orden: '4 bytes',
      reloj: '4,7 µs',
    },
    {
      de: 'memoria',
      memoria: UN_NUMERO,
      fijada: NADA,
      copia: ['fijada'],
      lleva: UN_NUMERO,
      trabajan: ['baja'],
      hilos: ['memoria-motor', 'bus-fijada'],
      orden: '4 bytes',
      reloj: '6,4 µs',
    },
    {
      de: 'memoria',
      memoria: UN_NUMERO,
      fijada: NADA,
      copia: ['fijada'],
      lleva: UN_NUMERO,
      trabajan: ['cpu'],
      reloj: '8 µs',
    },
    {
      de: 'memoria',
      memoria: LETRAS,
      fijada: NADA,
      copia: de8('fijada'),
      trabajan: ['baja'],
      hilos: ['memoria-motor', 'bus-fijada'],
      orden: '1 MiB',
      reloj: '86 µs',
    },
  ],
  'sin-copia': [
    { de: 'fijada', copia: ['fijada', 'otra-vez'], trabajan: ['un-nucleo'], reloj: '0 µs' },
    {
      de: 'fijada',
      copia: ['bus', 'otra-vez'],
      trabajan: ['un-nucleo'],
      hilos: ['fijada-bus', 'bus-nucleos'],
      reloj: '0 µs',
    },
    { de: 'fijada', copia: ['nucleos', 'otra-vez'], trabajan: ['un-nucleo'], reloj: '1,4 µs' },
    {
      de: 'fijada',
      copia: [null, 'bus'],
      trabajan: ['un-nucleo'],
      hilos: ['fijada-bus', 'bus-nucleos'],
      reloj: '1,4 µs',
    },
  ],
}) satisfies EstadoDelPaso<Estado>;
