/**
 * Una escritura que se queda a medias y todo lo que se mueve para que la segunda salga bien.
 *
 * Delante, el programa. Sube al procesador, de ahí al núcleo del sistema operativo con sus notas, y de vuelta por la
 * tabla. Detrás está la RAM. Lo que es información va en papel; el procesador, la RAM y el disco, en su material. El
 * marco que se entrega empieza en la reserva de libres y viaja a su sitio en el paso en que se da, y su número no
 * aparece en la entrada hasta que el núcleo lo escribe.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export type Recorrido = 'primera-escritura' | 'despues-de-fork' | 'desde-el-disco' | 'nadie-responde';

export interface Estado {
  readonly recorrido: Recorrido;
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

/** Cómo está en el papel, antes de tocarla. */
export const REPOSO: Estado = { recorrido: 'primera-escritura', paso: null };

const impreso = (
  texto: string,
  cuerpo: number,
  en: readonly [number, number] = [0, 0],
): readonly Impreso[] => [{ texto, en, cuerpo, letra: 'codigo' }];

const PROGRAMA: readonly Solido[] = [
  {
    id: 'hoja-del-programa',
    pieza: 'programa',
    forma: 'caja',
    en: [-18, 0, 13],
    mide: [16, 0.15, 8],
    material: 'papel',
    turno: 0,
    impresos: [...impreso('leaq 4096(%rax), %rdi', 0.8, [0, -2.6]), ...impreso('ret', 0.8, [0, 2.6])],
  },
];

const SUELO = 0.6;
const PROCESADOR: readonly Solido[] = [
  {
    id: 'dado',
    pieza: 'procesador',
    forma: 'caja',
    en: [3, 0, 12],
    mide: [22, SUELO, 11],
    material: 'silicio',
    tono: -0.3,
    turno: 0.1,
  },
  {
    id: 'mmu',
    pieza: 'procesador/mmu',
    forma: 'caja',
    en: [-3, SUELO, 10],
    mide: [7, 1.1, 5],
    material: 'silicio',
    tono: 0.4,
    aparte: [0, 2.4, 0],
    turno: 0.15,
    impresos: [{ texto: 'MMU', en: [0, 0], cuerpo: 1.4 }],
  },
  {
    id: 'cr2',
    pieza: 'procesador/cr2',
    forma: 'caja',
    en: [7.4, SUELO, 8.6],
    mide: [10, 0.5, 1.8],
    material: 'silicio',
    tono: 0.7,
    aparte: [0, 1.8, 0],
    turno: 0.2,
    impresos: impreso('CR2', 1.05, [-3.4, 0]),
  },
  {
    id: 'codigo-de-error',
    pieza: 'procesador/codigo',
    forma: 'caja',
    en: [7.4, SUELO, 11.8],
    mide: [10, 0.5, 1.8],
    material: 'silicio',
    tono: 0.55,
    aparte: [0, 1.8, 0],
    turno: 0.24,
    impresos: impreso('código', 1.05, [-2.7, 0]),
  },
  {
    id: 'direccion-de-vuelta',
    pieza: 'procesador/vuelta',
    forma: 'caja',
    en: [7.4, SUELO, 15],
    mide: [10, 0.5, 1.8],
    material: 'silicio',
    tono: 0.4,
    aparte: [0, 1.8, 0],
    turno: 0.28,
    impresos: impreso('volver a', 0.95, [-2.5, 0]),
  },
];

const X_DEL_NUCLEO = 21;
const REGIONES = [
  { id: 'codigo', pieza: 'nucleo/regiones/de-archivo', texto: 'r-x  programa' },
  { id: 'datos', pieza: 'nucleo/regiones', texto: 'rw-  datos' },
  { id: 'pedida', pieza: 'nucleo/regiones/pedida', texto: 'rw-  (sin archivo)' },
  { id: 'pila', pieza: 'nucleo/regiones', texto: 'rw-  pila' },
] as const;

const NUCLEO: readonly Solido[] = [
  {
    id: 'carpeta',
    pieza: 'nucleo',
    forma: 'caja',
    en: [X_DEL_NUCLEO + 1, 0, 5],
    mide: [15, 0.3, 25],
    material: 'carton',
    turno: 0.32,
  },
  {
    id: 'ficha-del-manejador',
    pieza: 'nucleo/manejador',
    forma: 'caja',
    en: [X_DEL_NUCLEO + 1, 0.3, 14],
    mide: [13, 0.2, 4],
    material: 'papel',
    tono: 0.2,
    aparte: [0, 2, 0],
    turno: 0.36,
    impresos: impreso('¿de quién es?', 1.1),
  },
  {
    id: 'lista-de-regiones',
    pieza: 'nucleo/regiones',
    forma: 'caja',
    en: [X_DEL_NUCLEO + 1, 0.3, 3.6],
    mide: [13, 0.15, 13],
    material: 'papel',
    aparte: [0, 1.4, 0],
    turno: 0.4,
  },
  ...REGIONES.map(({ id, pieza, texto }, lugar): Solido => ({
    id: `region-${id}`,
    pieza,
    forma: 'caja',
    en: [X_DEL_NUCLEO + 1, 0.45, 8.4 - lugar * 3.2],
    mide: [12, 0.2, 2.4],
    material: 'papel',
    tono: lugar % 2 === 0 ? 0.3 : -0.2,
    aparte: [0, 2.4 + lugar * 0.6, 0],
    turno: 0.42 + 0.02 * lugar,
    impresos: impreso(texto, 1.02),
  })),
  {
    id: 'aviso',
    pieza: 'nucleo/senal',
    forma: 'caja',
    en: [X_DEL_NUCLEO + 1, 0.3, -5.6],
    mide: [10, 0.2, 2.6],
    material: 'papel',
    tono: -0.5,
    aparte: [0, 4.6, -1],
    turno: 0.5,
    impresos: impreso('SIGSEGV', 1.1),
  },
];

/** La tabla, en una hoja de 512 entradas, y encima la que importa, ampliada. */
const X_DE_LA_TABLA = -15;
const Z_DE_LA_TABLA = -1;
const TABLA: readonly Solido[] = [
  {
    id: 'hoja-de-la-tabla',
    pieza: 'tabla',
    forma: 'caja',
    en: [X_DE_LA_TABLA, 0, Z_DE_LA_TABLA],
    mide: [14, 0.15, 9],
    material: 'papel',
    tono: -0.1,
    turno: 0.55,
  },
  {
    id: 'entradas',
    pieza: 'tabla',
    forma: 'caja',
    en: [X_DE_LA_TABLA - (15 * 0.82) / 2, 0.15, Z_DE_LA_TABLA - (31 * 0.26) / 2],
    mide: [0.66, 0.08, 0.16],
    material: 'carton',
    tono: -0.2,
    copias: { cuantas: [16, 1, 32], paso: [0.82, 0, 0.26] },
    turno: 0.55,
  },
];

const FONDO = -15;
/** La franja de delante de la RAM, donde van los letreros. */
const LETREROS = FONDO + 4.7;
const MARCO: V3 = [2.9, 0.8, 2.9];
const LIBRES = { columnas: 6, filas: 2, paso: 3.4 } as const;
const PRIMER_LIBRE: V3 = [2.8, 0.5, FONDO + 1.7];
/** El que falta en la reserva es el que se entrega. */
const EL_QUE_FALTA = [0, 0, 1] as const;
const EN_LA_RESERVA: V3 = [
  PRIMER_LIBRE[0] + EL_QUE_FALTA[0] * LIBRES.paso,
  PRIMER_LIBRE[1],
  PRIMER_LIBRE[2] - LIBRES.paso + EL_QUE_FALTA[2] * LIBRES.paso,
];
const EN_SU_SITIO: V3 = [-3, 0.5, FONDO];
const COMPARTIDO: V3 = [-8.6, 0.5, FONDO];
/** El número del marco que comparten el padre y el hijo. */
const EL_COMPARTIDO = '5';

const MEMORIA: readonly Solido[] = [
  {
    id: 'placa',
    pieza: 'memoria',
    forma: 'caja',
    en: [0, 0, FONDO + 1],
    mide: [44, 0.5, 10.6],
    material: 'silicio',
    tono: -0.4,
    aparte: [0, -2, 0],
    turno: 0.7,
  },
  {
    id: 'nombre-de-la-ram',
    pieza: 'memoria',
    forma: 'caja',
    en: [1.4, 0.5, LETREROS],
    mide: [4.6, 0.15, 1.9],
    material: 'papel',
    aparte: [0, -2, 0],
    turno: 0.7,
    impresos: [{ texto: 'RAM', en: [0, 0], cuerpo: 1.3 }],
  },
  {
    id: 'reserva',
    pieza: 'memoria/libres',
    forma: 'caja',
    en: [PRIMER_LIBRE[0], PRIMER_LIBRE[1], PRIMER_LIBRE[2] - LIBRES.paso],
    mide: MARCO,
    material: 'silicio',
    tono: -0.1,
    copias: {
      cuantas: [LIBRES.columnas, 1, LIBRES.filas],
      paso: [LIBRES.paso, 0, LIBRES.paso],
      menos: EL_QUE_FALTA,
    },
    aparte: [0, 1.5, 0],
    turno: 0.75,
  },
  {
    id: 'con-dos-duenos',
    pieza: 'memoria/compartido',
    forma: 'caja',
    en: COMPARTIDO,
    mide: MARCO,
    material: 'silicio',
    tono: 0.3,
    aparte: [0, 2.4, 0],
    turno: 0.8,
    impresos: [{ texto: EL_COMPARTIDO, en: [0, 0], cuerpo: 1.3 }],
  },
  {
    id: 'trozos-de-archivos',
    pieza: 'memoria/cache-de-paginas',
    forma: 'caja',
    en: [-19.8, 0.5, FONDO - 1.7],
    mide: [2.6, 0.8, 2.6],
    material: 'silicio',
    tono: 0.5,
    copias: { cuantas: [3, 1, 2], paso: [3.1, 0, 3.4] },
    aparte: [0, 2, 0],
    turno: 0.85,
  },
];

const X_DEL_DISCO = -28;
const DISCO: readonly Solido[] = [
  {
    id: 'caja-del-disco',
    pieza: 'disco',
    forma: 'caja',
    en: [X_DEL_DISCO, 0, FONDO + 1],
    mide: [8.6, 1.8, 10.6],
    material: 'aluminio',
    turno: 0.95,
    aparte: [-3, 0, 0],
    impresos: [{ texto: 'disco', en: [0, 3.2], cuerpo: 1.7 }],
  },
];

/** Los hilos que no cambian de sitio. */
const HILOS: readonly Solido[] = [
  {
    id: 'hilo-de-la-instruccion',
    pieza: 'programa/instruccion',
    forma: 'hilo',
    en: [-11, 0.4, 13],
    hasta: [-6.5, SUELO + 0.6, 10],
    radio: 0.08,
    arco: 1.4,
    material: 'papel',
    aparte: [0, 1.9, 0],
    turno: 0.1,
  },
  {
    id: 'hilo-de-la-region-al-disco',
    pieza: 'nucleo/regiones/de-archivo',
    forma: 'hilo',
    en: [X_DEL_NUCLEO - 5, 0.65, 8.4],
    hasta: [X_DEL_DISCO, 1.8, FONDO - 2],
    radio: 0.06,
    arco: 13,
    material: 'papel',
    tono: -0.3,
    aparte: [-1.5, 1.2, 0],
    turno: 0.42,
  },
  {
    id: 'hilo-de-vuelta',
    pieza: 'procesador/vuelta',
    forma: 'hilo',
    en: [2.4, SUELO + 0.5, 15],
    hasta: [-12, 0.4, 13.8],
    radio: 0.08,
    arco: 2.4,
    material: 'papel',
    tono: 0.3,
    aparte: [0, 1.6, 0],
    turno: 0.28,
  },
];

interface Fallo {
  /** Lo que ejecuta el programa. */
  readonly instruccion: string;
  /** Lo que apunta el procesador: la dirección y el código de error. */
  readonly direccion: string;
  readonly codigo: string;
  /** Paso en el que el procesador lo ha apuntado, paso en el que se entrega el marco y paso en que se escribe la entrada. */
  readonly falla: number;
  readonly entrega: number;
  readonly apunta: number;
  /** La entrada antes del fallo y después. Sin número de marco, la página no está. */
  readonly antes: Entrada;
  readonly despues: Entrada;
}
interface Entrada {
  readonly marco: string;
  readonly permiso: string;
}

const VACIA: Entrada = { marco: '', permiso: '--' };
const NUEVO = '9';
const ESCRIBIR = 'movb $1, (%rdi)';
const FALLOS: Readonly<Record<Recorrido, Fallo>> = {
  'primera-escritura': {
    instruccion: ESCRIBIR,
    direccion: '7f…3000',
    codigo: '6',
    falla: 3,
    entrega: 7,
    apunta: 8,
    antes: VACIA,
    despues: { marco: NUEVO, permiso: 'rw' },
  },
  'despues-de-fork': {
    instruccion: ESCRIBIR,
    direccion: '7f…3000',
    codigo: '7',
    falla: 2,
    entrega: 4,
    apunta: 5,
    antes: { marco: EL_COMPARTIDO, permiso: 'r-' },
    despues: { marco: NUEVO, permiso: 'rw' },
  },
  'desde-el-disco': {
    instruccion: 'movzbl (%rdi), %eax',
    direccion: '55…7000',
    codigo: '4',
    falla: 1,
    entrega: 4,
    apunta: 5,
    antes: VACIA,
    despues: { marco: NUEVO, permiso: 'r-' },
  },
  'nadie-responde': {
    instruccion: ESCRIBIR,
    direccion: '1234',
    codigo: '6',
    falla: 2,
    entrega: Infinity,
    apunta: Infinity,
    antes: VACIA,
    despues: VACIA,
  },
};

/** Cómo está en cada paso de los recorridos de la lámina, contados desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(FALLOS, recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

interface Situacion {
  readonly fallo: Fallo;
  readonly fallado: boolean;
  readonly entregado: boolean;
  readonly entrada: Entrada;
}

/** En reposo se ve el final: el marco en su sitio y la entrada escrita. */
function situacionDe({ recorrido, paso }: Estado): Situacion {
  const fallo = FALLOS[recorrido];
  const pasado = (cual: number): boolean => paso === null || paso >= cual;
  return {
    fallo,
    fallado: pasado(fallo.falla),
    entregado: pasado(fallo.entrega),
    entrada: pasado(fallo.apunta) ? fallo.despues : fallo.antes,
  };
}

const ALTURA_DE_LA_ENTRADA = 4;
/** Los tres campos que cuentan, a lo ancho de la entrada ampliada. No están a escala: el marco son 40 bits. */
const CAMPOS = [
  { nombre: 'marco', ancho: 6.6, texto: ({ marco }: Entrada) => marco },
  { nombre: 'permiso', ancho: 3, texto: ({ permiso }: Entrada) => permiso },
  { nombre: 'presente', ancho: 2.4, texto: ({ marco }: Entrada) => (marco === '' ? '0' : '1') },
] as const;
const ANCHO_DE_LA_ENTRADA = CAMPOS.reduce((suma, { ancho }) => suma + ancho, 0) + 0.4;

function entradaAmpliada({ entrada }: Situacion): readonly Solido[] {
  const izquierda = X_DE_LA_TABLA - ANCHO_DE_LA_ENTRADA / 2 + 0.2;
  let borde = izquierda;
  const campos = CAMPOS.map(({ nombre, ancho, texto }, lugar): Solido => {
    const centro = borde + ancho / 2;
    borde += ancho;
    const escrito = texto(entrada);
    return {
      id: `campo-${nombre}`,
      pieza: `tabla/entrada/${nombre}`,
      forma: 'caja',
      en: [centro, ALTURA_DE_LA_ENTRADA + 0.15, Z_DE_LA_TABLA],
      mide: [ancho - 0.15, 0.2, 2.4],
      material: 'papel',
      tono: lugar % 2 === 0 ? 0.25 : -0.25,
      aparte: [(lugar - 1) * 0.8, 1.4, 0],
      turno: 0.6 + 0.02 * lugar,
      ...(escrito === '' ? {} : { impresos: impreso(escrito, 1.2) }),
    };
  });
  return [
    {
      id: 'entrada',
      pieza: 'tabla/entrada',
      forma: 'caja',
      en: [X_DE_LA_TABLA, ALTURA_DE_LA_ENTRADA, Z_DE_LA_TABLA],
      mide: [ANCHO_DE_LA_ENTRADA, 0.15, 2.9],
      material: 'papel',
      aparte: [0, 0.8, 0],
      turno: 0.58,
    },
    ...campos,
  ];
}

/** Adónde lleva la entrada. Sin marco, el hilo se queda recogido junto a su campo. */
function hiloDelMarco({ entrada: { marco } }: Situacion): Solido {
  const desde: V3 = [X_DE_LA_TABLA - 2.7, ALTURA_DE_LA_ENTRADA + 0.35, Z_DE_LA_TABLA - 1.2];
  const [x, y, z] = marco === NUEVO ? EN_SU_SITIO : COMPARTIDO;
  const lleva = marco !== '';
  return {
    id: 'hilo-del-marco',
    pieza: 'tabla/entrada/marco',
    forma: 'hilo',
    en: desde,
    hasta: lleva ? [x, y + MARCO[1], z + 1] : [desde[0], desde[1], desde[2] - 0.6],
    radio: 0.1,
    arco: lleva ? 2 : 0.3,
    material: 'papel',
    aparte: [-0.4, 1.9, 0],
    turno: 0.6,
  };
}

/** Lo que va a ejecutar el programa: casi siempre una escritura, y una lectura cuando la página es de un archivo. */
const instruccion = ({ fallo }: Situacion): Solido => ({
  id: 'tira-de-la-instruccion',
  pieza: 'programa/instruccion',
  forma: 'caja',
  en: [-18, 0.15, 13],
  mide: [14, 0.25, 2.2],
  material: 'papel',
  tono: 0.4,
  aparte: [0, 1.4, 0],
  turno: 0.05,
  impresos: impreso(fallo.instruccion, 1.1),
});

function marcoQueSeEntrega({ entregado }: Situacion): Solido {
  return {
    id: 'el-que-se-entrega',
    pieza: 'memoria/marco',
    forma: 'caja',
    en: entregado ? EN_SU_SITIO : EN_LA_RESERVA,
    mide: MARCO,
    material: 'silicio',
    tono: entregado ? 0.6 : -0.1,
    aparte: [0, 2.4, 0],
    turno: 0.9,
    // En la reserva es oscuro, como los otros libres. En su sitio, claro.
    impresos: [{ texto: NUEVO, en: [0, 0], cuerpo: 1.3, tinta: entregado ? 'tinta' : 'claro' }],
  };
}

/** Cuántas tablas llevan al marco compartido. En cuanto la del hijo se va a la copia, queda la del padre. */
function cuentaDeUsos({ fallo, entrada }: Situacion): Solido {
  const seHaIdo = fallo.antes.marco === EL_COMPARTIDO && entrada.marco !== EL_COMPARTIDO;
  return {
    id: 'cuenta-de-usos',
    pieza: 'memoria/compartido',
    forma: 'caja',
    en: [COMPARTIDO[0], 0.5, LETREROS],
    mide: [6.4, 0.15, 1.9],
    material: 'papel',
    tono: 0.3,
    aparte: [0, 1.6, 0.6],
    turno: 0.8,
    impresos: impreso(seHaIdo ? 'lo usa 1' : 'lo usan 2', 1),
  };
}

/** Lo que apunta el procesador al fallar. Hasta entonces, los tres papeles están en blanco. */
function apuntesDelProcesador({ fallo, fallado }: Situacion): readonly Solido[] {
  return [
    { id: 'apunte-cr2', pieza: 'procesador/cr2', texto: fallo.direccion, z: 8.6, turno: 0.21 },
    { id: 'apunte-codigo', pieza: 'procesador/codigo', texto: fallo.codigo, z: 11.8, turno: 0.25 },
    { id: 'apunte-vuelta', pieza: 'procesador/vuelta', texto: 'la misma', z: 15, turno: 0.29 },
  ].map(({ id, pieza, texto, z, turno }): Solido => ({
    id,
    pieza,
    forma: 'caja',
    en: [9.85, SUELO + 0.5, z],
    mide: [4.9, 0.15, 1.5],
    material: 'papel',
    aparte: [0, 2.6, 0],
    turno,
    ...(fallado ? { impresos: impreso(texto, 0.95) } : {}),
  }));
}

const QUIETOS: readonly Solido[] = [
  ...PROGRAMA,
  ...PROCESADOR,
  ...NUCLEO,
  ...TABLA,
  ...MEMORIA,
  ...DISCO,
  ...HILOS,
];

/** El dato lleva la luz: entera en la pieza de la que se habla y un rastro en las que ya ha pasado. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const recorridas = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.25]));
}

const POSE: Pose = { mira: [0.2, 0, 0.5], distancia: 102, grados: -10, altura: 46 };

export function montaje(estado: Estado): Montaje {
  const situacion = situacionDe(estado);
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  return {
    metros: 0.01,
    pose: POSE,
    solidos: [
      ...QUIETOS,
      instruccion(situacion),
      ...apuntesDelProcesador(situacion),
      ...entradaAmpliada(situacion),
      hiloDelMarco(situacion),
      marcoQueSeEntrega(situacion),
      cuentaDeUsos(situacion),
    ].map(conLuz),
  };
}

/**
 * En una página estrecha no cabe el viaje entero. Se mira la parte de la que habla el paso, y en reposo, de dónde sale
 * la escritura y con qué tropieza.
 */
const DE_CERCA: Readonly<Record<string, Pick<Pose, 'mira' | 'distancia'>>> = {
  programa: { mira: [-16, 0, 9], distancia: 48 },
  procesador: { mira: [3, 0, 10], distancia: 50 },
  nucleo: { mira: [22, 0, 4], distancia: 54 },
  tabla: { mira: [-14, 1, -6], distancia: 50 },
  memoria: { mira: [-8, 0, -11], distancia: 54 },
  disco: { mira: [-24, 0, -11], distancia: 50 },
};
export function poseEstrecha({ recorrido, paso }: Estado): Pose {
  const pieza =
    paso === null ? undefined : lamina.recorridos.find(({ id }) => id === recorrido)?.pasos[paso]?.pieza;
  const [zona = ''] = pieza?.split('/') ?? [];
  return { ...POSE, ...(DE_CERCA[zona] ?? { mira: [-9, 0, 2], distancia: 74 }) };
}
