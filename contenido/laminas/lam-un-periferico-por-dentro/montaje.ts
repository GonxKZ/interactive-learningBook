/**
 * El camino de una escritura, de la instrucción a la luz, en sólidos.
 *
 * Lo que se puede tocar en una placa (la resina, las patas, el silicio, la pista, la luz) va en su material. Los
 * bloques y los registros son un esquema y no un plano, así que son de papel y están apoyados en el silicio. Dentro
 * del puerto C hay siete tiras con una casilla por cada bit que se usa. El encapsulado tiene las medidas de la hoja
 * de características del STM32F100xB, y la PC8 está en su sitio, la pata 39. Las medidas de la placa y el sitio de
 * cada bloque en el silicio son ilustración.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface EstadoDelPuerto {
  /** Un bit por periférico. El 4 es el del puerto C. */
  readonly apb2enr: number;
  readonly crl: number;
  readonly crh: number;
  readonly odr: number;
  /** Lo último que se ha escrito en BSRR y en BRR. Solo existe mientras dura la escritura. */
  readonly bsrr: number;
  readonly brr: number;
  /** El acceso que va por el bus ahora mismo. */
  readonly acceso: { readonly direccion: number; readonly dato: number; readonly escribe: boolean } | null;
  /** Hasta dónde ha llegado el último cambio del bit 8. En el chip es un momento y aquí se cuenta en cuatro. */
  readonly llega?: Tramo;
  /** La tapa del chip en alto. Casi todo lo que se cuenta pasa debajo de ella. */
  readonly destapado?: boolean;
}

/** Por dónde pasa el cambio de un bit de ODR hasta que se ve. */
const TRAMOS = ['registro', 'transistor', 'pata', 'luz'] as const;
type Tramo = (typeof TRAMOS)[number];

/** Lo que vale todo al arrancar: patas de entrada, sin reloj y sin nada en el bus. */
export const REPOSO: EstadoDelPuerto = {
  apb2enr: 0,
  crl: 0x4444_4444,
  crh: 0x4444_4444,
  odr: 0,
  bsrr: 0,
  brr: 0,
  acceso: null,
};

export const RCC_APB2ENR = 0x4002_1018;
/** Los quince bits de APB2ENR que son de algún periférico. Los demás están reservados. */
const CON_DUENO = 0x0007_5bfd;
export const GPIOC = 0x4001_1000;
const PATA = 8;

const conBit = (palabra: number, bit: number): boolean => ((palabra >>> bit) & 1) === 1;

const conReloj = ({ apb2enr }: EstadoDelPuerto): boolean => conBit(apb2enr, 4);

/** Qué transistor de la pata conduce: el de arriba la une a 3,3 V y el de abajo, a masa. */
export type Etapa = 'arriba' | 'abajo' | 'ninguno';

/**
 * Los cuatro bits de la pata en CRL o CRH deciden. Los dos de abajo, si no son 0, la hacen salida. De los otros dos,
 * el alto se la da a otro periférico y el bajo quita el transistor de arriba.
 */
export function etapa({ crl, crh, odr }: EstadoDelPuerto, pata: number): Etapa {
  const cuatro = (pata < 8 ? crl : crh) >>> ((pata % 8) * 4);
  const esSalida = (cuatro & 0b0011) !== 0;
  const esDeOtro = conBit(cuatro, 3);
  const drenadorAbierto = conBit(cuatro, 2);
  if (!esSalida || esDeOtro) return 'ninguno';
  if (!conBit(odr, pata)) return 'abajo';
  return drenadorAbierto ? 'ninguno' : 'arriba';
}

/** Si por una pata sale corriente hacia su luz: por la 8, a la azul, y por la 9, a la verde. */
export const luce = (estado: EstadoDelPuerto, pata = PATA): boolean => etapa(estado, pata) === 'arriba';

/** El puerto como se ve desde ahí. Donde el cambio del bit 8 no ha llegado, el bit vale todavía lo de antes. */
function vistoDesde(estado: EstadoDelPuerto, donde: Tramo): EstadoDelPuerto {
  const { llega = 'luz', odr } = estado;
  return TRAMOS.indexOf(llega) >= TRAMOS.indexOf(donde) ? estado : { ...estado, odr: odr ^ (1 << PATA) };
}

/**
 * Lo que contesta el chip a una lectura. BSRR y BRR solo se escriben, y sin reloj el puerto da 0. De IDR se sabe lo que
 * pone el propio puerto. Las demás patas dependen de lo que haya fuera.
 */
function loQueDa(estado: EstadoDelPuerto, direccion: number): number {
  if (direccion === RCC_APB2ENR) return estado.apb2enr;
  if (!conReloj(estado)) return 0;
  switch (direccion - GPIOC) {
    case 0x00:
      return estado.crl;
    case 0x04:
      return estado.crh;
    case 0x08:
      return enLasPatas(estado).vale;
    case 0x0c:
      return estado.odr;
    default:
      return 0;
  }
}

/** Una lectura de cualquiera de los registros. */
export const leer = (estado: EstadoDelPuerto, direccion: number): EstadoDelPuerto => ({
  ...estado,
  bsrr: 0,
  brr: 0,
  acceso: { direccion, dato: loQueDa(estado, direccion), escribe: false },
});

/** Lo que haría el puerto con una escritura. Sin reloj, nada. */
export function escribir(estado: EstadoDelPuerto, direccion: number, dato: number): EstadoDelPuerto {
  const despues = { ...estado, bsrr: 0, brr: 0, acceso: { direccion, dato, escribe: true } };
  if (direccion === RCC_APB2ENR) return { ...despues, apb2enr: dato & CON_DUENO };
  if (!conReloj(estado)) return despues;
  switch (direccion - GPIOC) {
    case 0x00:
      return { ...despues, crl: dato };
    case 0x04:
      return { ...despues, crh: dato };
    case 0x0c:
      return { ...despues, odr: dato & 0xffff };
    case 0x10:
      return { ...despues, bsrr: dato, odr: ((estado.odr & ~(dato >>> 16)) | dato) & 0xffff };
    case 0x14:
      return { ...despues, brr: dato, odr: estado.odr & ~dato & 0xffff };
    default:
      return despues;
  }
}

/** Los cuatro accesos de `led.c`, uno por paso, y la luz al final. El `|=` lee antes de escribir. */
export const ENCENDER: readonly EstadoDelPuerto[] = [
  (estado: EstadoDelPuerto) => leer(estado, RCC_APB2ENR),
  (estado: EstadoDelPuerto) => escribir(estado, RCC_APB2ENR, estado.apb2enr | (1 << 4)),
  (estado: EstadoDelPuerto) => escribir(estado, GPIOC + 0x04, 0x4444_4411),
  (estado: EstadoDelPuerto) => escribir(estado, GPIOC + 0x10, 1 << PATA),
].reduce<readonly EstadoDelPuerto[]>(
  (pasos, acceder) => [...pasos, acceder(pasos.at(-1) ?? REPOSO)],
  [REPOSO],
);

/** Con reloj y con las patas 8 y 9 de salida, antes de encender nada. */
const PREPARADO: EstadoDelPuerto = { ...(ENCENDER[3] ?? REPOSO), acceso: null };
const [IDR, ODR, BSRR] = [GPIOC + 0x08, GPIOC + 0x0c, GPIOC + 0x10];
/** Lo que va por el bus cuando todavía no ha llegado a ningún registro. */
const enElBus = (estado: EstadoDelPuerto, direccion: number, dato: number): EstadoDelPuerto => ({
  ...estado,
  bsrr: 0,
  brr: 0,
  acceso: { direccion, dato, escribe: true },
});

const LA_AZUL = enElBus(PREPARADO, BSRR, 1 << 8);
const EN_BSRR: EstadoDelPuerto = { ...LA_AZUL, bsrr: 1 << 8 };
const AZUL_ENCENDIDA = escribir(PREPARADO, BSRR, 1 << 8);
/** La luz encendida y el bus libre. La pata está alta, y en IDR se ve. */
const CON_LUZ: EstadoDelPuerto = { ...AZUL_ENCENDIDA, bsrr: 0, acceso: null };
/** Mientras el programa tiene su copia, otra parte enciende la verde, que es la pata 9. */
const VERDE_ENCENDIDA = escribir(PREPARADO, BSRR, 1 << 9);

const PASOS = {
  'encender-la-luz': [
    PREPARADO,
    LA_AZUL,
    LA_AZUL,
    EN_BSRR,
    EN_BSRR,
    ...TRAMOS.map((llega) => ({ ...AZUL_ENCENDIDA, llega })),
  ],
  'mirar-la-pata': [CON_LUZ, CON_LUZ, CON_LUZ, leer(CON_LUZ, IDR), leer(CON_LUZ, IDR)],
  'perder-un-cambio': [
    leer(PREPARADO, ODR),
    VERDE_ENCENDIDA,
    enElBus(VERDE_ENCENDIDA, ODR, 1 << 8),
    escribir(VERDE_ENCENDIDA, ODR, 1 << 8),
  ],
} as const satisfies Readonly<Record<string, readonly EstadoDelPuerto[]>>;

export const estadoDelPaso = ((recorrido, paso) => ({
  ...suPaso<EstadoDelPuerto>(PASOS[suRecorrido(PASOS, recorrido)], paso),
  destapado: true,
})) satisfies EstadoDelPaso<EstadoDelPuerto>;

/* ---- La placa. Una unidad, un milímetro ---- */

const CARA = 1.6;
const CHIP: V3 = [-8, CARA, 0];
const RESINA = { lado: 10, alto: 0.65 } as const;
const SILICIO_Y = CARA + 0.1 + RESINA.alto;
const TARJETAS_Y = SILICIO_Y + 0.3;
const LUZ_X = 11.5;
/** El lado derecho va de la pata 33, la más cercana a quien mira, a la 48. */
const zDeLaPata = (numero: number): number => 3.75 - (numero - 33) * 0.5;
const PATA_Z = zDeLaPata(39);
/** La luz verde está detrás de la azul. Su pata es la PC9, la 40, y la pista da un rodeo para llegar. */
const VERDE = { pata: 9, z: zDeLaPata(40), luzZ: -2.4, dobla: 2.6 } as const;

const TURNOS = { capsula: 0, etapas: 0.25, tarjetas: 0.5, silicio: 0.75, pata: 1 } as const;

/** Lo que sube la tapa mientras se cuenta algo: desde la cámara se ve todo lo que hay debajo. */
const SUBE_LA_TAPA = 8;

const capsula = ({ destapado = false }: EstadoDelPuerto): Solido => ({
  id: 'capsula',
  pieza: 'encapsulado',
  forma: 'caja',
  en: [CHIP[0], SILICIO_Y + (destapado ? SUBE_LA_TAPA : 0), 0],
  mide: [RESINA.lado, RESINA.alto, RESINA.lado],
  material: 'resina',
  tono: 0.15,
  aparte: [0, 14, 0],
  turno: TURNOS.capsula,
  impresos: [{ texto: 'STM32F100', en: [0, 0], cuerpo: 1.1, tinta: 'claro', letra: 'codigo' }],
});

const FIJOS: readonly Solido[] = [
  { id: 'placa', pieza: 'placa', forma: 'caja', en: [0, 0, 0], mide: [30, CARA, 14], material: 'laca' },
  {
    id: 'resina-de-abajo',
    pieza: 'encapsulado',
    forma: 'caja',
    en: [CHIP[0], CARA + 0.1, 0],
    mide: [RESINA.lado, RESINA.alto, RESINA.lado],
    material: 'resina',
  },
  {
    id: 'silicio',
    pieza: 'silicio',
    forma: 'caja',
    en: [CHIP[0], SILICIO_Y, 0],
    mide: [7, 0.3, 7],
    material: 'silicio',
    aparte: [0, 1.8, 0],
    turno: TURNOS.silicio,
  },
  // Las 64 patas, 16 por lado. La PC8 y la PC9 se dibujan aparte: a su lado quedan ocho detrás y seis delante.
  ...(
    [
      ['izquierda', -1, 48, 16],
      ['derecha-detras', 1, 48, 8],
      ['derecha-delante', 1, 38, 6],
    ] as const
  ).map(([donde, lado, primera, cuantas]): Solido => ({
    id: `patas-${donde}`,
    pieza: 'encapsulado',
    forma: 'caja',
    en: [CHIP[0] + lado * 5.6, CARA, zDeLaPata(primera)],
    mide: [1.2, 0.15, 0.22],
    material: 'estaño',
    copias: { cuantas: [1, 1, cuantas], paso: [1, 1, 0.5] },
  })),
  ...([-1, 1] as const).map((lado): Solido => ({
    id: `patas-z-${lado}`,
    pieza: 'encapsulado',
    forma: 'caja',
    en: [CHIP[0] - 3.75, CARA, lado * 5.6],
    mide: [0.22, 0.15, 1.2],
    material: 'estaño',
    copias: { cuantas: [16, 1, 1], paso: [0.5, 1, 1] },
  })),
  {
    id: 'resistencia',
    pieza: 'luz',
    forma: 'caja',
    en: [5.5, CARA, PATA_Z],
    mide: [2, 0.55, 1.25],
    material: 'ceramica',
  },
  {
    id: 'resistencia-verde',
    pieza: 'luz-verde',
    forma: 'caja',
    en: [5.5, CARA, VERDE.luzZ],
    mide: [2, 0.55, 1.25],
    material: 'ceramica',
  },
];

interface Tarjeta {
  readonly pieza: string;
  readonly rotulo: string;
  readonly en: readonly [x: number, z: number];
  readonly mide: readonly [ancho: number, fondo: number];
  /** Cuánto sube al despiezar. Las de atrás suben más, para que se vean todas. */
  readonly sube: number;
}

const TARJETAS: readonly Tarjeta[] = [
  { pieza: 'procesador', rotulo: 'Procesador', en: [-2.1, -2.1], mide: [2.4, 2.4], sube: 7.4 },
  { pieza: 'decodificador', rotulo: 'Decodificador', en: [0.7, -2.4], mide: [2.4, 1.4], sube: 7.4 },
  { pieza: 'rcc', rotulo: 'RCC', en: [-2.1, 2.1], mide: [2.4, 2.2], sube: 4.6 },
  { pieza: 'puerto-c', rotulo: 'Puerto C', en: [0.85, 1.3], mide: [3.1, 2.4], sube: 4.6 },
];

const tarjetas: readonly Solido[] = TARJETAS.map(
  ({ pieza, rotulo, en: [x, z], mide: [ancho, fondo], sube }) => ({
    id: `tarjeta-${pieza}`,
    pieza,
    forma: 'caja',
    en: [CHIP[0] + x, TARJETAS_Y + 0.06, z],
    mide: [ancho, 0.05, fondo],
    material: 'carton',
    aparte: [0, sube, 0],
    turno: TURNOS.tarjetas,
    impresos: [{ texto: rotulo, en: [0, -fondo / 2 + 0.3], cuerpo: 0.24 }],
  }),
);

/** Lo que se enseña en una tira. Los bits `inciertos` no están ni a 0 ni a 1: dependen de lo que haya fuera. */
interface Palabra {
  readonly vale: number;
  readonly inciertos?: number;
}

const A_MEDIA_LUZ = 128;

function luces({ vale, inciertos = 0 }: Palabra, cuantas: number): Uint8Array {
  return Uint8Array.from({ length: cuantas }, (_, i) => {
    const bit = cuantas - 1 - i;
    if (conBit(inciertos, bit)) return A_MEDIA_LUZ;
    return conBit(vale, bit) ? 255 : 0;
  });
}

/** Una tira de casillas, con el bit más alto a la izquierda. */
function casillas(
  id: string,
  pieza: string,
  palabra: Palabra,
  cuantas: number,
  { en: [x, y, z], paso, mide }: { readonly en: V3; readonly paso: number; readonly mide: V3 },
): Solido {
  return {
    id,
    pieza,
    forma: 'caja',
    en: [x - (paso * (cuantas - 1)) / 2, y, z],
    mide,
    material: 'papel',
    copias: {
      cuantas: [cuantas, 1, 1],
      paso: [paso, 1, 1],
      luces: luces(palabra, cuantas),
      // El motor vuelve a leer las luces cuando cambia la edición, y con otra palabra la edición es otra.
      edicion: palabra.vale + (palabra.inciertos ?? 0) * 2 ** 16,
    },
  };
}

/** La luz verde y todo lo que la une con su pata. Se enciende entera: lo que se cuenta tramo a tramo es la azul. */
function laVerde(estado: EstadoDelPuerto): readonly Solido[] {
  const luz = luce(estado, VERDE.pata) ? 1 : 0;
  const pata = CHIP[0] + 6.2;
  const pistas = [
    ['a', (pata + VERDE.dobla) / 2, VERDE.z, VERDE.dobla - pata, 0.3],
    ['b', VERDE.dobla, (VERDE.z + VERDE.luzZ) / 2, 0.3, VERDE.z - VERDE.luzZ + 0.3],
    ['c', (VERDE.dobla + 4.5) / 2, VERDE.luzZ, 4.5 - VERDE.dobla, 0.3],
    ['d', (6.5 + LUZ_X - 1) / 2, VERDE.luzZ, LUZ_X - 1 - 6.5, 0.4],
  ] as const;
  return [
    {
      id: 'pata-pc9',
      pieza: 'encapsulado',
      forma: 'caja',
      en: [CHIP[0] + 5.6, CARA, VERDE.z],
      mide: [1.2, 0.15, 0.22],
      material: 'estaño',
      luz,
    },
    ...pistas.map(([id, x, z, ancho, fondo]): Solido => ({
      id: `pista-verde-${id}`,
      pieza: 'luz-verde',
      forma: 'caja',
      en: [x, CARA, z],
      mide: [ancho, 0.04, fondo],
      material: 'cobre',
      luz,
    })),
    {
      id: 'luz-verde-base',
      pieza: 'luz-verde',
      forma: 'caja',
      en: [LUZ_X, CARA, VERDE.luzZ],
      mide: [2, 0.4, 1.25],
      material: 'ceramica',
    },
    {
      id: 'luz-verde',
      pieza: 'luz-verde',
      forma: 'caja',
      en: [LUZ_X, CARA + 0.4, VERDE.luzZ],
      mide: [1.5, 0.45, 1.1],
      material: 'vidrio',
      tono: 0.6,
      luz,
      aparte: [0, 2, 0],
      turno: TURNOS.pata,
    },
  ];
}

function enLaPlaca(estado: EstadoDelPuerto): readonly Solido[] {
  const luzEn = (donde: Tramo): number => (luce(vistoDesde(estado, donde)) ? 1 : 0);
  const { direccion, dato, escribe } = estado.acceso ?? { direccion: 0, dato: 0, escribe: false };
  // Al leer IDR, las patas que no maneja el puerto van por el bus igual de inciertas que en el registro.
  const enElDato = direccion === IDR && !escribe ? enLasPatas(estado) : { vale: dato };
  const alto = TARJETAS_Y + 0.02;
  const delBus = { aparte: [0, 5.9, 0], turno: TURNOS.tarjetas } as const;
  return [
    ...FIJOS,
    capsula(estado),
    ...tarjetas,
    {
      id: 'bus',
      pieza: 'bus',
      forma: 'caja',
      en: [CHIP[0], alto, -0.75],
      mide: [6.9, 0.03, 0.9],
      material: 'papel',
      ...delBus,
    },
    {
      id: 'lee-o-escribe',
      pieza: 'bus',
      forma: 'caja',
      en: [CHIP[0] - 3.32, alto + 0.03, -0.75],
      mide: [0.12, 0.04, 0.7],
      material: 'papel',
      luz: escribe ? 1 : 0,
      ...delBus,
    },
    {
      ...casillas('direccion', 'linea-de-direccion', { vale: direccion }, 32, {
        en: [CHIP[0], alto + 0.03, -0.95],
        paso: 0.2,
        mide: [0.17, 0.04, 0.3],
      }),
      ...delBus,
    },
    {
      ...casillas('dato', 'linea-de-dato', enElDato, 32, {
        en: [CHIP[0], alto + 0.03, -0.55],
        paso: 0.2,
        mide: [0.17, 0.04, 0.3],
      }),
      ...delBus,
    },
    {
      ...casillas('apb2enr', 'apb2enr', { vale: estado.apb2enr }, 32, {
        en: [CHIP[0] - 2.1, TARJETAS_Y + 0.11, 2.1],
        paso: 0.07,
        mide: [0.058, 0.04, 0.34],
      }),
      aparte: [0, 4.6, 0],
      turno: TURNOS.tarjetas,
    },
    {
      id: 'reloj-del-puerto',
      pieza: 'reloj-del-puerto',
      forma: 'hilo',
      en: [CHIP[0] - 1, TARJETAS_Y + 0.13, 2.6],
      hasta: [CHIP[0] - 0.4, TARJETAS_Y + 0.13, 2.6],
      radio: 0.05,
      arco: 0.1,
      material: 'papel',
      luz: conReloj(estado) ? 1 : 0,
      aparte: [0, 4.6, 0],
      turno: TURNOS.tarjetas,
    },
    {
      id: 'salida-en-el-silicio',
      pieza: 'etapa-de-salida',
      forma: 'caja',
      en: [CHIP[0] + 2.95, TARJETAS_Y, PATA_Z - 0.3],
      mide: [0.5, 0.08, 0.5],
      material: 'electrodo',
      luz: luzEn('transistor'),
      aparte: [1.6, 3, 0],
      turno: TURNOS.etapas,
    },
    {
      id: 'entrada-en-el-silicio',
      pieza: 'etapa-de-entrada',
      forma: 'caja',
      en: [CHIP[0] + 2.95, TARJETAS_Y, PATA_Z + 0.35],
      mide: [0.5, 0.08, 0.35],
      material: 'electrodo',
      tono: -0.3,
      aparte: [1.6, 3, 1.2],
      turno: TURNOS.etapas,
    },
    {
      id: 'hilo-de-oro',
      pieza: 'pata',
      forma: 'hilo',
      en: [CHIP[0] + 3.3, TARJETAS_Y, PATA_Z],
      hasta: [CHIP[0] + 5, CARA + 0.45, PATA_Z],
      radio: 0.04,
      arco: 0.4,
      material: 'oro',
      luz: luzEn('pata'),
    },
    {
      id: 'pata-pc8',
      pieza: 'pata',
      forma: 'caja',
      en: [CHIP[0] + 5.6, CARA, PATA_Z],
      mide: [1.2, 0.15, 0.22],
      material: 'estaño',
      luz: luzEn('pata'),
      aparte: [1.4, 0, 0],
      turno: TURNOS.pata,
    },
    ...(
      [
        ['pista-a', (CHIP[0] + 6.2 + 4.5) / 2, 4.5 - (CHIP[0] + 6.2)],
        ['pista-b', (6.5 + LUZ_X - 1) / 2, LUZ_X - 1 - 6.5],
      ] as const
    ).map(([id, x, largo]): Solido => ({
      id,
      pieza: 'luz',
      forma: 'caja',
      en: [x, CARA, PATA_Z],
      mide: [largo, 0.04, 0.4],
      material: 'cobre',
      luz: luzEn('luz'),
    })),
    {
      id: 'luz-base',
      pieza: 'luz',
      forma: 'caja',
      en: [LUZ_X, CARA, PATA_Z],
      mide: [2, 0.4, 1.25],
      material: 'ceramica',
    },
    {
      id: 'luz',
      pieza: 'luz',
      forma: 'caja',
      en: [LUZ_X, CARA + 0.4, PATA_Z],
      mide: [1.5, 0.45, 1.1],
      material: 'vidrio',
      tono: 0.6,
      luz: luzEn('luz'),
      aparte: [0, 2, 0],
      turno: TURNOS.pata,
    },
    ...laVerde(estado),
  ];
}

/* ---- Dentro del puerto C. Papel: siete tiras de casillas, una casilla por bit ---- */

const CASILLA = 2.2;
const FILA = 11;

interface Tira {
  readonly pieza: string;
  readonly rotulo: string;
  readonly desplazamiento: number;
  /**
   * Los bits que se usan: 32 en los de configuración y en BSRR, 16 en los que tienen un bit por pata y 17 en el
   * cerrojo. Los demás, hasta 32, están reservados y no se dibujan.
   */
  readonly cuantas: number;
}

/** En el orden de sus direcciones. */
const TIRAS: readonly Tira[] = [
  { pieza: 'configuracion', rotulo: 'CRL', desplazamiento: 0x00, cuantas: 32 },
  { pieza: 'configuracion', rotulo: 'CRH', desplazamiento: 0x04, cuantas: 32 },
  { pieza: 'idr', rotulo: 'IDR', desplazamiento: 0x08, cuantas: 16 },
  { pieza: 'odr', rotulo: 'ODR', desplazamiento: 0x0c, cuantas: 16 },
  { pieza: 'bsrr', rotulo: 'BSRR', desplazamiento: 0x10, cuantas: 32 },
  { pieza: 'brr', rotulo: 'BRR', desplazamiento: 0x14, cuantas: 16 },
  { pieza: 'lckr', rotulo: 'LCKR', desplazamiento: 0x18, cuantas: 17 },
];

/** En qué orden se levantan: lo que se escribe primero, lo que guarda, lo que lo cambia y lo que mira. */
const ORDEN = ['CRL', 'CRH', 'ODR', 'BSRR', 'BRR', 'IDR', 'LCKR'] as const;

const xDelBit = (bit: number): number => (15.5 - bit) * CASILLA;
const zDeLaFila = (fila: number): number => (fila - 3) * FILA;
/**
 * Cuánto sube cada tira. ODR, BSRR y BRR acaban a la misma altura, porque sus hilos las unen: escribir en las dos
 * últimas es otra manera de cambiar la primera.
 */
const ALTURAS: Readonly<Record<string, number>> = {
  CRL: 30,
  CRH: 25,
  IDR: 19,
  ODR: 12,
  BSRR: 12,
  BRR: 12,
  LCKR: 4,
};
const JUNTO_A_ODR: V3 = [0, 12, 0];
const aparteDe = (rotulo: string) => ({
  aparte: [0, ALTURAS[rotulo] ?? 0, 0] as const,
  turno: ORDEN.findIndex((nombre) => nombre === rotulo) / (ORDEN.length + 1),
});

const enHexadecimal = (numero: number): string => `+0x${numero.toString(16).padStart(2, '0')}`;

/** El nivel de cada pata que maneja el puerto. Una pata que no maneja nadie de dentro no se sabe cómo está. */
function enLasPatas(estado: EstadoDelPuerto): Palabra {
  const patas = Array.from({ length: 16 }, (_, pata) => ({ bit: 1 << pata, conduce: etapa(estado, pata) }));
  const juntar = (cual: Etapa): number =>
    patas.reduce((palabra, { bit, conduce }) => (conduce === cual ? palabra | bit : palabra), 0);
  return { vale: juntar('arriba'), inciertos: juntar('ninguno') };
}

function loQueEnsena(estado: EstadoDelPuerto, rotulo: string): Palabra {
  switch (rotulo) {
    case 'CRL':
      return { vale: estado.crl };
    case 'CRH':
      return { vale: estado.crh };
    case 'IDR':
      return enLasPatas(vistoDesde(estado, 'pata'));
    case 'ODR':
      return { vale: estado.odr };
    case 'BSRR':
      return { vale: estado.bsrr };
    case 'BRR':
      return { vale: estado.brr };
    default:
      return { vale: 0 };
  }
}

const BASES: readonly Solido[] = TIRAS.map(({ pieza, rotulo, desplazamiento }, fila) => ({
  id: `tira-${rotulo}`,
  pieza,
  forma: 'caja',
  en: [-6, 1, zDeLaFila(fila)],
  mide: [86, 0.8, 8],
  material: 'carton',
  ...aparteDe(rotulo),
  impresos: [
    { texto: rotulo, en: [-37.5, -1.2], cuerpo: 3, letra: 'codigo' },
    { texto: enHexadecimal(desplazamiento), en: [-37.5, 2.2], cuerpo: 2, letra: 'codigo' },
  ],
}));

/** Un hilo del bit 8 de una tira al bit 8 de otra. */
function hiloEntre(id: string, pieza: string, deFila: number, aFila: number, luz: number): Solido {
  return {
    id,
    pieza,
    forma: 'hilo',
    en: [xDelBit(PATA), 2.6, zDeLaFila(deFila) - 3],
    hasta: [xDelBit(PATA), 2.6, zDeLaFila(aFila) + 3],
    radio: 0.25,
    arco: 3,
    material: 'papel',
    luz,
    aparte: JUNTO_A_ODR,
    turno: aparteDe(pieza.toUpperCase()).turno,
  };
}

const ETAPA_X = 58;

function dentroDelPuerto(estado: EstadoDelPuerto): Montaje {
  const conduce = etapa(vistoDesde(estado, 'transistor'), PATA);
  const ultimo = { turno: ORDEN.length / (ORDEN.length + 1) } as const;
  /** Los dos transistores: arriba, el que une la pata a 3,3 V; abajo, el que la une a masa. */
  const transistor = (id: string, z: number, conduce: boolean): readonly Solido[] => [
    {
      id: `${id}-canal`,
      pieza: 'etapa-de-salida',
      forma: 'caja',
      en: [ETAPA_X, 1, z],
      mide: [6, 1.2, 8],
      material: 'silicio',
      luz: conduce ? 1 : 0,
      aparte: [0, 7, 0],
      ...ultimo,
    },
    {
      id: `${id}-puerta`,
      pieza: 'etapa-de-salida',
      forma: 'caja',
      en: [ETAPA_X, 2.4, z],
      mide: [7, 0.9, 2.4],
      material: 'electrodo',
      aparte: JUNTO_A_ODR,
      ...ultimo,
    },
  ];
  return {
    metros: 2e-5,
    pose: { mira: [6, 0, 0], distancia: 190, grados: -20, altura: 52 },
    solidos: [
      {
        id: 'cuaderno',
        pieza: 'puerto-c',
        forma: 'caja',
        en: [0, 0, 0],
        mide: [104, 1, 84],
        material: 'papel',
      },
      ...BASES,
      ...TIRAS.map(({ pieza, rotulo, cuantas }, fila) => ({
        ...casillas(`bits-${rotulo}`, pieza, loQueEnsena(estado, rotulo), cuantas, {
          en: [(xDelBit(0) + xDelBit(cuantas - 1)) / 2, 1.8, zDeLaFila(fila)],
          paso: CASILLA,
          mide: [CASILLA * 0.84, 0.7, 5.2],
        }),
        ...aparteDe(rotulo),
      })),
      hiloEntre('hilo-de-bsrr', 'bsrr', 4, 3, conBit(estado.bsrr, PATA) ? 1 : 0),
      hiloEntre('hilo-de-brr', 'brr', 5, 3, conBit(estado.brr, PATA) ? 1 : 0),
      ...transistor('arriba', -16, conduce === 'arriba'),
      ...transistor('abajo', 16, conduce === 'abajo'),
      {
        id: 'linea-de-la-pata',
        pieza: 'etapa-de-salida',
        forma: 'caja',
        en: [ETAPA_X + 8, 1, 0],
        mide: [1.2, 0.8, 40],
        material: 'cobre',
        luz: luce(vistoDesde(estado, 'pata')) ? 1 : 0,
        aparte: [0, 7, 0],
        ...ultimo,
      },
      {
        id: 'comparador',
        pieza: 'etapa-de-entrada',
        forma: 'caja',
        en: [ETAPA_X, 1, zDeLaFila(2) + FILA],
        mide: [5, 1.4, 5],
        material: 'silicio',
        tono: 0.2,
        aparte: [0, 7, 0],
        ...ultimo,
      },
      {
        id: 'hilo-a-la-salida',
        pieza: 'odr',
        forma: 'hilo',
        en: [xDelBit(PATA), 2.6, zDeLaFila(3)],
        hasta: [ETAPA_X - 3.5, 2.8, -16],
        radio: 0.25,
        arco: 6,
        material: 'papel',
        luz: conBit(estado.odr, PATA) ? 1 : 0,
        aparte: JUNTO_A_ODR,
        turno: aparteDe('ODR').turno,
      },
    ],
  };
}

export const montaje = (estado: EstadoDelPuerto): Montaje => ({
  metros: 1e-3,
  pose: { mira: [0, 5, 0], distancia: 54, grados: -24, altura: 36 },
  solidos: enLaPlaca(estado),
  dentro: {
    pieza: 'puerto-c',
    en: [CHIP[0] + 0.7, TARJETAS_Y + 0.11, 1.45],
    montaje: dentroDelPuerto(estado),
  },
});
