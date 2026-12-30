/**
 * Una regla de medir con todas las direcciones del proceso, partida entre la RAM y la tarjeta, que están detrás. Cada
 * puntero es una chincheta con su número, y un cartel dice quién lo ha dado y qué contesta CUDA de él. En pie, sobre cada
 * tramo, está lo que Linux deja hacer a la CPU. Delante van los tres que usan los punteros: la CPU, una copia y un kernel.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  caja,
  cartela,
  conCamara,
  dePie,
  flecha,
  letra,
  medidaDe,
  pasosDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Puntero = 'malloc' | 'registrado' | 'fijado' | 'cudamalloc';

const PUNTEROS = ['malloc', 'registrado', 'fijado', 'cudamalloc'] as const satisfies readonly Puntero[];
const PIEZA: Readonly<Record<Puntero, string>> = {
  malloc: 'proceso/cpu/malloc',
  registrado: 'proceso/cpu/registrado',
  fijado: 'proceso/cpu/fijado',
  cudamalloc: 'proceso/gpu/cudamalloc',
};
const NOMBRE: Readonly<Record<Puntero, string>> = {
  malloc: 'malloc',
  registrado: 'cudaHostRegister',
  fijado: 'cudaMallocHost',
  cudamalloc: 'cudaMalloc',
};
const NUMERO: Readonly<Record<Puntero, number>> = { malloc: 2, registrado: 9, fijado: 19, cudamalloc: 26 };

const AJENA = 'no es de CUDA';
const FIJADA = 'CPU, fijada';
const DE_LA_GPU = 'GPU';
const TODO: Estado['dicho'] = { malloc: AJENA, registrado: FIJADA, fijado: FIJADA, cudamalloc: DE_LA_GPU };

export interface Estado {
  /** Lo que ha contestado CUDA de cada puntero. Del que falta no se le ha preguntado. */
  readonly dicho?: Readonly<Partial<Record<Puntero, string>>>;
  /** La dirección por la que se está preguntando. */
  readonly pregunta?: number;
  /** Los punteros que alguien está usando ahora. */
  readonly usa?: readonly Puntero[];
  /** Las dos memorias, cada una con su cuenta desde 0. */
  readonly partida?: boolean;
  /** `cudaMalloc` todavía no ha devuelto nada. */
  readonly sinPedir?: boolean;
  /** Se ha pedido más memoria con `malloc`. */
  readonly otroMalloc?: boolean;
  /** Si lo que salió de `malloc` está ya registrado. */
  readonly registrada?: boolean;
  /** Dónde hay un 5, por orden de llegada. */
  readonly cincos?: readonly Exclude<Puntero, 'registrado'>[];
  readonly copia?: readonly [llamada: string, sentido: string];
  readonly cpu?: readonly [lee: string, ocurre: string];
  readonly kernel?: readonly [lee: string, ocurre: string];
  /** El permiso del tramo de la tarjeta, dicho con una palabra. */
  readonly prohibido?: boolean;
}

export const REPOSO: Estado = {};

const SUBE = 'cudaMemcpy(26, 2, …)';
const DOS_DOSES = 'cudaMemcpy(2, 2, …)';
const BAJA = 'cudaMemcpy(19, 26, …)';
const DE_LA_CPU = 'de la CPU a la GPU';
const AL_REVES = 'cudaMemcpyDeviceToHost';
const DE_LOS_DOS: Estado['dicho'] = { malloc: AJENA, cudamalloc: DE_LA_GPU };
const HA_SUBIDO: Estado['cincos'] = ['malloc', 'cudamalloc'];

export const estadoDelPaso = pasosDe<Estado>({
  'de-quien-es': [
    { pregunta: 2, dicho: { malloc: AJENA } },
    { pregunta: 9, dicho: { malloc: AJENA, registrado: FIJADA } },
    { pregunta: 19, dicho: { malloc: AJENA, registrado: FIJADA, fijado: FIJADA } },
    { pregunta: 26, dicho: TODO },
    { dicho: TODO, usa: ['malloc', 'cudamalloc'], copia: [SUBE, DE_LA_CPU] },
    { dicho: TODO, usa: ['cudamalloc'], copia: [SUBE, DE_LA_CPU], cincos: HA_SUBIDO },
  ],
  antes: [
    { partida: true, sinPedir: true, copia: ['', ''] },
    { partida: true, copia: ['', ''], usa: ['malloc', 'cudamalloc'] },
    { partida: true, copia: [DOS_DOSES, ''] },
    { partida: true, copia: [DOS_DOSES, 'cudaMemcpyHostToDevice'], cincos: HA_SUBIDO },
    { usa: ['cudamalloc'], copia: [SUBE, ''], cincos: HA_SUBIDO },
  ],
  registrar: [
    { registrada: false, pregunta: 9, dicho: { registrado: AJENA } },
    { usa: ['registrado'] },
    { pregunta: 9, dicho: { registrado: FIJADA } },
    { pregunta: 10, dicho: { registrado: AJENA } },
  ],
  'la-cpu-la-usa': [
    { cpu: ['lee la 26', ''], usa: ['cudamalloc'] },
    { cpu: ['lee la 26', ''], usa: ['cudamalloc'], prohibido: true },
    { cpu: ['lee la 26', 'SEGV_ACCERR'], usa: ['cudamalloc'], prohibido: true },
    { cpu: ['', ''], otroMalloc: true },
  ],
  'desde-un-kernel': [
    { kernel: ['lee la 26', '250 GB/s'], usa: ['cudamalloc'] },
    { kernel: ['lee la 19', '13 GB/s'], usa: ['fijado'] },
    { kernel: ['lee la 9', 'u otro número'], usa: ['registrado'] },
    { kernel: ['lee la 2', 'según cuál'], usa: ['malloc'] },
  ],
  'al-reves': [
    { copia: [SUBE, AL_REVES], usa: ['malloc', 'cudamalloc'] },
    { copia: [SUBE, AL_REVES], pregunta: 26, dicho: DE_LOS_DOS },
    { copia: [SUBE, AL_REVES], dicho: DE_LOS_DOS, usa: ['cudamalloc'], cincos: HA_SUBIDO },
    { copia: [SUBE, 'cudaMemcpyDefault'], dicho: DE_LOS_DOS, cincos: HA_SUBIDO },
  ],
  'la-vuelta': [
    { cincos: ['cudamalloc'], copia: [BAJA, ''], usa: ['fijado', 'cudamalloc'] },
    {
      cincos: ['cudamalloc', 'fijado'],
      copia: [BAJA, 'de la GPU a la CPU'],
      dicho: { fijado: FIJADA, cudamalloc: DE_LA_GPU },
      usa: ['fijado', 'cudamalloc'],
    },
    {
      cincos: ['cudamalloc', 'fijado'],
      copia: ['', ''],
      cpu: ['lee la 19', 'es un 5'],
      usa: ['fijado'],
    },
    {
      cincos: ['cudamalloc', 'fijado', 'malloc'],
      copia: ['cudaMemcpy(2, 19, …)', 'de la CPU a la CPU'],
      usa: ['malloc', 'fijado'],
    },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** El 0 de la RAM, y a cuánto está la primera dirección de la tarjeta cuando la cuenta es una sola. */
const CERO = -15;
const DE_LA_TARJETA = 24;
/** Dónde acaba el trozo de regla de la RAM y empieza el de la tarjeta. */
const BORDE = CERO + DE_LA_TARJETA - 0.6;
/** Lo que se separan los dos cuando cada memoria lleva su cuenta. */
const SEPARADA = 1.1;

const enLaRegla = (numero: number, { partida = false }: Estado): number =>
  CERO + numero + (partida && numero >= DE_LA_TARJETA ? SEPARADA : 0);
/** El número que se lee en una dirección. */
const seLee = (numero: number, { partida = false }: Estado): string =>
  String(partida && numero >= DE_LA_TARJETA ? numero - DE_LA_TARJETA : numero);

const ALTO = 0.7;
/** Lo que se inclinan hacia atrás los letreros que van de pie, en grados. */
const ECHADA = 22;
/** Por dónde pasa cada cosa, a lo hondo. */
const Z = {
  memoria: -4.7,
  permiso: -1.75,
  tramo: -0.8,
  regla: 0.65,
  chincheta: 0.55,
  numeros: 2.2,
  cartel: 5,
  delante: 8.7,
} as const;

const TRAMOS = [
  { id: 'monton', pieza: 'proceso/cpu', de: -0.6, a: 13.6, material: 'cobre', permiso: 'rw-p', en: 12.1 },
  { id: 'fijada', pieza: 'proceso/cpu', de: 14.6, a: 20.4, material: 'cobre', permiso: 'rw-s', en: 16.3 },
  { id: 'gpu', pieza: 'proceso/gpu', de: 24, a: 30.6, material: 'silicio', permiso: '---p', en: 29.9 },
] as const;

/** Las dos partes de la regla, con sus rayas y los números de las largas. */
function regla(estado: Estado): readonly Solido[] {
  const { partida = false } = estado;
  const parte = (id: string, de: number, a: number, largas: readonly number[]): readonly Solido[] => {
    const x = (de + a) / 2;
    const [primera = 0] = largas;
    return [
      caja(`regla/${id}`, 'proceso', [x, 0, Z.regla], [a - de, ALTO, 4.65], 'aluminio', {
        impresos: largas.map((en) =>
          letra(seLee(en, estado), 1.35, [enLaRegla(en, estado) - x, Z.numeros - Z.regla]),
        ),
      }),
      {
        ...caja(`rayas/${id}`, 'proceso', [Math.ceil(de), ALTO, 1.05], [0.07, 0.03, 0.5], 'plastico'),
        copias: { cuantas: [Math.floor(a) - Math.ceil(de) + 1, 1, 1], paso: [1, 1, 1] },
      },
      {
        ...caja(
          `rayas-largas/${id}`,
          'proceso',
          [enLaRegla(primera, estado), ALTO, 0.9],
          [0.13, 0.035, 0.85],
          'plastico',
        ),
        copias: { cuantas: [largas.length, 1, 1], paso: [5, 1, 1] },
      },
    ];
  };
  const corre = partida ? SEPARADA : 0;
  return [
    ...parte('ram', -16.3, BORDE, [0, 5, 10, 15, 20]),
    ...parte('tarjeta', BORDE + corre, 16.3 + corre, partida ? [24, 29] : [25, 30]),
  ];
}

/** Los tramos, con la cinta que lleva a su memoria y lo que Linux deja hacer en ellos. */
function tramos(estado: Estado): readonly Solido[] {
  const { usa = [], partida = false } = estado;
  const usados = usa.map((uno) => NUMERO[uno]);
  return TRAMOS.flatMap(({ id, pieza, de, a, material, permiso, en }): readonly Solido[] => {
    const [x0, x1] = [enLaRegla(de, estado), enLaRegla(a, estado)];
    const x = (x0 + x1) / 2;
    const luz = usados.some((uno) => uno >= de && uno <= a) ? 0.6 : 0;
    const prohibido = id === 'gpu' && estado.prohibido === true;
    // Se levanta para que lo que dice no quede detrás del número.
    const renglones = prohibido ? ['prohibido', permiso] : [permiso];
    return [
      caja(`tramo/${id}`, pieza, [x, ALTO, Z.tramo], [x1 - x0, 0.16, 1.3], material, { luz }),
      caja(`cinta/${id}`, pieza, [x, 0.04, -2.6], [x1 - x0 - 1.2, 0.14, 2.6], 'papel', {
        luz,
        tono: pieza === 'proceso/gpu' ? -0.35 : 0,
      }),
      // Cuando cada memoria lleva su cuenta, en la lista de Linux no hay nada de la tarjeta.
      ...(partida && id === 'gpu'
        ? []
        : [
            dePie(
              `permiso/${id}`,
              'proceso/permisos',
              [enLaRegla(en, estado), ALTO, Z.permiso],
              [medidaDe({ renglones, cuerpo: 1.15 })[0], prohibido ? 3.4 : 1.7, 0.16],
              'papel',
              {
                renglones,
                cuerpo: 1.15,
                echada: ECHADA,
                luz: prohibido ? 0.8 : 0,
                aparte: [0, 1.4, 0],
                turno: 0.4,
              },
            ),
          ]),
    ];
  });
}

/** Dónde se deja el 5 en cada memoria: detrás de su dirección. */
const enSuMemoria = (cual: Puntero, estado: Estado): V3 => [enLaRegla(NUMERO[cual], estado), 0.8, Z.memoria];
const CINCO = 1.75;

/** Las dos memorias, detrás, y los cincos. El que todavía no ha salido espera dentro del último que ha llegado. */
function memorias(estado: Estado): readonly Solido[] {
  const { cincos = ['malloc'] } = estado;
  const chips = (id: string, pieza: string, x: number, cuantos: number, paso: number): Solido => ({
    ...caja(
      id,
      pieza,
      [x - ((cuantos - 1) * paso) / 2, 0.35, Z.memoria],
      [paso - 0.45, 0.45, 2.6],
      'plastico',
    ),
    copias: { cuantas: [cuantos, 1, 1], paso: [paso, 1, 1] },
  });
  const corre = estado.partida === true ? SEPARADA : 0;
  return [
    caja('placa-ram', 'proceso/cpu', [-5, 0, Z.memoria], [22.6, 0.35, 3.6], 'laca', { tono: 0.15 }),
    chips('chips-ram', 'proceso/cpu', -5, 8, 2.7),
    caja('placa-gpu', 'proceso/gpu', [12.4 + corre, 0, Z.memoria], [7.8, 0.35, 3.6], 'laca', { tono: -0.4 }),
    chips('chips-gpu', 'proceso/gpu', 12.4 + corre, 3, 2.5),
    ...[0, 1, 2].map((i): Solido => {
      const cual = cincos[i] ?? cincos.at(-1) ?? 'malloc';
      const lado = i < cincos.length ? CINCO : CINCO - 0.1;
      return caja(
        `cinco/${String(i)}`,
        cual === 'cudamalloc' ? 'proceso/gpu' : 'proceso/cpu',
        enSuMemoria(cual, estado),
        [lado, lado / 2.5, lado],
        'papel',
        {
          luz: 1,
          aparte: [0, 1, 0],
          turno: 0.3,
          impresos: i < cincos.length ? [letra('5', 1.4)] : [],
        },
      );
    }),
  ];
}

/** El cuerpo de los carteles, y el hueco entre uno y el siguiente. */
const CUERPO = 0.86;
const HUECO = 0.5;
/** Miden desde el principio lo que van a necesitar cuando se escriba la respuesta. */
const anchoDe = (cual: Puntero): number =>
  medidaDe({
    renglones: [NOMBRE[cual], ...(cual === 'cudamalloc' ? [DE_LA_GPU] : [AJENA])],
    cuerpo: CUERPO,
  })[0];
const LARGO = PUNTEROS.reduce((suma, uno) => suma + anchoDe(uno) + HUECO, -HUECO);
/** El centro de cada uno. */
const cartelEn = (cual: Puntero): number =>
  PUNTEROS.slice(0, PUNTEROS.indexOf(cual)).reduce((suma, uno) => suma + anchoDe(uno) + HUECO, -LARGO / 2) +
  anchoDe(cual) / 2;

/** Una chincheta con su número en alto y, encima, el kernel que lo esté usando. */
function chincheta(
  id: string,
  pieza: string,
  {
    numero,
    dorada = false,
    luz,
    enUnKernel = false,
  }: { numero: number; dorada?: boolean; luz: number; enUnKernel?: boolean },
  estado: Estado,
): readonly Solido[] {
  const x = enLaRegla(numero, estado);
  // Van en el mismo plano, echado hacia atrás, una encima de otra.
  const placa = (que: string, de: string, dice: string, sube: number, cuerpo: number): Solido =>
    dePie(
      `${que}/${id}`,
      de,
      [
        x,
        ALTO + 1.15 + sube * Math.cos((ECHADA * Math.PI) / 180),
        Z.chincheta - sube * Math.sin((ECHADA * Math.PI) / 180),
      ],
      [medidaDe({ renglones: [dice], cuerpo })[0], cuerpo * 1.4, 0.18],
      'papel',
      { renglones: [dice], cuerpo, echada: ECHADA, luz },
    );
  return [
    {
      id: `chincheta/${id}`,
      pieza,
      forma: 'cilindro',
      en: [x, ALTO, Z.chincheta],
      mide: [0.5, 1.15, 0.5],
      material: dorada ? 'oro' : 'estaño',
    },
    placa('numero', pieza, seLee(numero, estado), 0, 1.15),
    ...(enUnKernel ? [placa('usa', 'kernel', 'kernel', 1.7, 0.95)] : []),
  ];
}

/** El cartel de un puntero y su aguja, que sale del borde de arriba y va a la chincheta. */
function puntero(cual: Puntero, estado: Estado): readonly Solido[] {
  const { dicho = {}, pregunta, usa = [], kernel, sinPedir = false, registrada = true } = estado;
  const pieza = PIEZA[cual];
  const numero = NUMERO[cual];
  const x = cartelEn(cual);
  const clavada = enLaRegla(numero, estado);
  const usado = usa.includes(cual);
  // Al preguntar por la dirección de al lado se sigue hablando de él.
  const ahora = usado || (pregunta !== undefined && Math.abs(pregunta - numero) <= 1);
  const luz = ahora ? 0.85 : 0;
  const dorada = cual === 'fijado' || (cual === 'registrado' && registrada);
  const falta = cual === 'cudamalloc' && sinPedir;
  const nombre = cual === 'registrado' && !registrada ? NOMBRE.malloc : NOMBRE[cual];
  // La aguja llega un poco de lado, por donde no hay ningún número de la regla: el 10 y el 20 están a la derecha de
  // sus chinchetas, y el 25, a la izquierda.
  const lado = anchoDe(cual) / 2 - 0.5;
  const sale = Math.min(Math.max(clavada + (cual === 'cudamalloc' ? 1 : -1), x - lado), x + lado);
  return [
    ...cartela(
      `cartel/${cual}`,
      pieza,
      [x, 0, Z.cartel],
      { renglones: [nombre, dicho[cual] ?? ''], cuerpo: CUERPO, ancho: anchoDe(cual) },
      { luz, aparte: [0, 0, 1.2], turno: 0.6 },
    ),
    ...(falta
      ? []
      : chincheta(cual, pieza, { numero, dorada, luz, enUnKernel: usado && kernel !== undefined }, estado)),
    ...flecha(
      `aguja/${cual}`,
      pieza,
      [sale, 1.15, Z.cartel - 0.85],
      [clavada, ALTO + 0.95, Z.chincheta + 0.2],
      { arco: 0.35, radio: 0.1, tendida: !falta, material: dorada ? 'oro' : 'estaño' },
      { luz: ahora ? 1 : 0 },
    ),
  ];
}

/** El cursor, como el de una regla de cálculo: un marco sin cristal, que rodea la dirección por la que se pregunta. */
function cursor(estado: Estado): readonly Solido[] {
  const { pregunta } = estado;
  const x = enLaRegla(pregunta ?? 14, estado);
  const lado = (id: string, en: V3, mide: V3): Solido =>
    caja(`cursor/${id}`, 'proceso/pregunta', en, mide, 'oxido', {
      luz: pregunta === undefined ? 0 : 0.7,
      aparte: [0, 1.2, 0],
      turno: 0.5,
    });
  return [
    lado('izquierda', [x - 0.5, 0, -0.2], [0.2, ALTO + 0.4, 3.4]),
    lado('derecha', [x + 0.5, 0, -0.2], [0.2, ALTO + 0.4, 3.4]),
    lado('detras', [x, 0, -1.8], [0.8, ALTO + 0.4, 0.2]),
    lado('delante', [x, 0, 1.4], [0.8, ALTO + 0.4, 0.2]),
  ];
}

/** Los tres que usan los punteros. */
function delante(estado: Estado): readonly Solido[] {
  const {
    copia = [SUBE, ''],
    cpu = ['lee la 2', ''],
    kernel = [`lee la ${seLee(NUMERO.cudamalloc, estado)}`, ''],
  } = estado;
  const enUso = (que: Estado['cpu']): number => (que === undefined || que[0] === '' ? 0 : 0.85);
  const chip = (
    id: string,
    x: number,
    nombre: string,
    [lee, ocurre]: readonly [string, string],
    luz: number,
  ): readonly Solido[] => [
    caja(`${id}/base`, id, [x, 0, Z.delante], [7, 0.35, 4.2], 'resina', { aparte: [0, 0, 1.6], turno: 0.8 }),
    caja(`${id}/tapa`, id, [x, 0.35, Z.delante], [6.3, 0.5, 3.6], 'silicio', {
      luz,
      aparte: [0, 0.8, 1.6],
      turno: 0.8,
      impresos: [
        letra(nombre, 1.2, [0, -1]),
        ...(lee === '' ? [] : [letra(lee, 0.9, [0, 0.25])]),
        ...(ocurre === '' ? [] : [letra(ocurre, 0.9, [0, 1.25])]),
      ],
    }),
  ];
  return [
    ...chip('cpu', -13.1, 'CPU', cpu, enUso(estado.cpu)),
    tarjeta(
      'copia',
      'copia',
      [0, 0, Z.delante],
      { renglones: copia, cuerpo: 1.1, ancho: 16.4, fondo: 3.8, grosor: 0.5, material: 'carton' },
      {
        luz: estado.copia === undefined || estado.copia[0] === '' ? 0 : 0.6,
        aparte: [0, 0, 1.6],
        turno: 0.8,
      },
    ),
    ...chip('kernel', 13.1, 'kernel', kernel, enUso(estado.kernel)),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...regla(estado),
      ...tramos(estado),
      ...memorias(estado),
      ...PUNTEROS.flatMap((cual) => puntero(cual, estado)),
      ...(estado.otroMalloc === true
        ? chincheta('otro', PIEZA.malloc, { numero: 6, luz: 0.85 }, estado)
        : []),
      ...cursor(estado),
      ...delante(estado),
    ],
    { grados: -10, altura: 44 },
  );
