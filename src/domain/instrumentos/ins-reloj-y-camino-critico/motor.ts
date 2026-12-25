/**
 * Un registro y un sumador hechos de NAND que suman una lista, con un reloj cuyo periodo se elige.
 *
 * Un paso es lo que tarda una NAND. Cada flanco guarda en el registro lo que en ese momento haya en la
 * salida del sumador, haya terminado o no, y pone el dato siguiente de la lista. Lo que sale mal cuando el
 * reloj corre demasiado no está escrito en ninguna parte: sale de simular las puertas.
 */
import {
  asentar,
  enBits,
  enNumero,
  estaQuieto,
  pasoDeNand,
  registro,
  sumador,
} from '#dominio/circuitos/con-memoria.ts';
import type { Bit, Bits, Nand } from '#dominio/circuitos/con-memoria.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';

export interface Configuracion {
  /** Cifras binarias del registro y del sumador. */
  readonly cifras: number;
  /** Pasos entre un flanco y el siguiente. */
  readonly periodo: number;
  readonly lista: readonly number[];
}

/** Cómo estaba todo en un paso que ya ha pasado. */
export interface Rastro {
  readonly reloj: Bit;
  /** A alguna puerta del sumador le quedaba por cambiar. */
  readonly sumando: boolean;
}

export interface Estado extends Configuracion {
  readonly paso: number;
  readonly bits: Bits;
  /** Lo que ha ido quedando en el registro después de cada flanco; `null` si no llegó a decidirse. */
  readonly guardados: readonly (number | null)[];
  /** El último paso en que cambió la salida del sumador. */
  readonly ultimoCambio: number;
  /** Un renglón por cada paso que ha pasado. */
  readonly historia: readonly Rastro[];
}

export type Accion = { readonly tipo: 'paso' } | { readonly tipo: 'hasta-el-flanco' };

export type Suceso =
  | {
      readonly tipo: 'avanza';
      readonly pasos: number;
      readonly suma: number;
      readonly flanco: boolean;
      readonly baja: boolean;
      /** Lo que quedó del flanco anterior, si en este paso se ha podido leer. */
      readonly guardado?: number | null;
      readonly correcto: number;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'lista-acabada' };

/**
 * Lo que tarda el registro en enseñar un dato que llevaba cuatro pasos quieto. Uno que llega más justo tarda
 * hasta seis, y aquí solo le pasa a la última cifra, que no le pasa el acarreo a nadie.
 */
export const PASOS_DEL_REGISTRO = 3;
/** Cuánto antes del flanco tiene que estar quieto el dato. */
export const PASOS_DE_ANTELACION = 2;
/** El peor caso del sumador en cascada cuando a la primera cifra no le entra ningún acarreo. */
export const pasosDelSumador = (cifras: number): number => 2 * cifras + 2;

export const periodoMinimo = (cifras: number): number =>
  PASOS_DEL_REGISTRO + pasosDelSumador(cifras) + PASOS_DE_ANTELACION;

const SALIDA = (cifra: number): string => `r${cifra}/segundo/q`;

const redes = new Map<number, readonly Nand[]>();

/** El registro lee `suma0`, `suma1`…, que son las salidas del sumador, y el sumador lee el registro. */
function redDe(cifras: number): readonly Nand[] {
  const hecha = redes.get(cifras);
  if (hecha !== undefined) return hecha;
  const salidas = new Map(Array.from({ length: cifras }, (_, i) => [`a${i}`, SALIDA(i)]));
  const conRegistro = (punto: string): string => salidas.get(punto) ?? punto;
  const red = [
    ...registro(cifras, 'suma', 'reloj'),
    ...sumador(cifras, 'a', 'b', 'entra').map(({ salida, entradas: [una, otra] }): Nand => ({
      salida,
      entradas: [conRegistro(una), conRegistro(otra)],
    })),
  ];
  redes.set(cifras, red);
  return red;
}

const PASOS_PARA_EMPEZAR = 100;

const guardadoEn = ({ cifras, bits }: Pick<Estado, 'cifras' | 'bits'>): number =>
  Array.from({ length: cifras }, (_, i) => (bits[SALIDA(i)] ?? 0) * 2 ** i).reduce(
    (suma, peso) => suma + peso,
    0,
  );

const SEGUNDO = '/segundo/';

/** El registro enseña un número cuando sus segundos latches han dejado de moverse. */
function leerRegistro(cifras: number, bits: Bits): number | null {
  const segundos = redDe(cifras).filter(({ salida }) => salida.includes(SEGUNDO));
  return estaQuieto(segundos, bits) ? guardadoEn({ cifras, bits }) : null;
}

/**
 * De qué cifra es una puerta: `f3/5`, `suma3` y `acarreo3` son del sumador, y `r3/segundo/q`, del registro. Las demás del
 * registro se mueven en cada flanco aunque el bit que guardan sea el mismo, y no cuentan.
 */
function piezaDe(salida: string): IdPieza | null {
  const [, sumando] = /^(?:f|suma|acarreo)(\d+)/u.exec(salida) ?? [];
  if (sumando !== undefined) return `sumador/cifra-${sumando}`;
  const [, guardado] = /^r(\d+)\/segundo\/q(?:-barra)?$/u.exec(salida) ?? [];
  return guardado === undefined ? null : `registro/cifra-${guardado}`;
}

/** Se pregunta en cada paso por todas las puertas, y son siempre las mismas. */
const piezas = new Map<number, readonly (readonly [salida: string, pieza: IdPieza])[]>();

function conPieza(cifras: number): readonly (readonly [salida: string, pieza: IdPieza])[] {
  const hechas = piezas.get(cifras);
  if (hechas !== undefined) return hechas;
  const suyas = redDe(cifras).flatMap(({ salida }): readonly (readonly [string, IdPieza])[] => {
    const pieza = piezaDe(salida);
    return pieza === null ? [] : [[salida, pieza]];
  });
  piezas.set(cifras, suyas);
  return suyas;
}

/** Las cifras del sumador a las que les queda alguna puerta por cambiar, y las del registro que van a enseñar otra cosa. */
export function porCambiar({ cifras, bits }: Pick<Estado, 'cifras' | 'bits'>): ReadonlySet<IdPieza> {
  const siguientes = pasoDeNand(redDe(cifras), bits);
  return new Set(
    conPieza(cifras).flatMap(([salida, pieza]) => (siguientes[salida] === bits[salida] ? [] : [pieza])),
  );
}

/** Si a alguna cifra del sumador le queda por cambiar. Mientras tanto, lo que enseña puede no ser la suma. */
export const estaSumando = (estado: Pick<Estado, 'cifras' | 'bits'>): boolean =>
  [...porCambiar(estado)].some((id) => id.startsWith('sumador/'));

/** Todo quieto, el registro a 0 y el primer dato todavía sin poner. */
function bitsAlEmpezar(cifras: number): Bits {
  const red = redDe(cifras);
  const ceros: Bits = {
    ...Object.fromEntries(red.map(({ salida }) => [salida, salida.endsWith('/q') ? 0 : 1] as const)),
    ...enBits('b', cifras, 0),
    entra: 0,
    reloj: 0,
  };
  return asentar(red, ceros, PASOS_PARA_EMPEZAR) ?? ceros;
}

const sumaDe = ({ cifras, bits }: Pick<Estado, 'cifras' | 'bits'>): number => enNumero('suma', cifras, bits);

/** Lo que tendría que haber en el registro después de guardar `cuantos` números. */
export const correctoTras = ({ lista, cifras }: Configuracion, cuantos: number): number =>
  lista.slice(0, cuantos).reduce((suma, dato) => suma + dato, 0) % 2 ** cifras;

/** Después del último flanco, el registro todavía necesita que pase un periodo para enseñar lo que guardó. */
const haAcabado = ({ guardados, lista }: Estado): boolean => guardados.length >= lista.length;

function unPaso(estado: Estado): Estado {
  const { cifras, periodo, lista, paso } = estado;
  const red = redDe(cifras);
  const bits = pasoDeNand(red, estado.bits);
  const ahora = paso + 1;
  const fase = ahora % periodo;
  const flancos = Math.floor(ahora / periodo);
  const suma = enNumero('suma', cifras, bits);
  const ultimoCambio = suma === sumaDe(estado) ? estado.ultimoCambio : ahora;
  // El registro ha tenido casi todo el periodo para enseñar lo que copió en el flanco anterior.
  const guardados =
    fase === 0 && flancos > 1 ? [...estado.guardados, leerRegistro(cifras, bits)] : estado.guardados;
  const siguientes: Bits =
    fase === 0
      ? { ...bits, reloj: 1, ...enBits('b', cifras, lista[flancos] ?? 0) }
      : { ...bits, reloj: fase === Math.floor(periodo / 2) ? 0 : (bits['reloj'] ?? 0) };
  const rastro: Rastro = { reloj: estado.bits['reloj'] ?? 0, sumando: estaSumando(estado) };
  const historia = [...estado.historia, rastro];
  return { ...estado, paso: ahora, bits: siguientes, guardados, ultimoCambio, historia };
}

function avanzar(estado: Estado, pasos: number): Transicion<Estado, Suceso> {
  if (haAcabado(estado)) return { estado, sucesos: [{ tipo: 'lista-acabada' }] };
  let siguiente = estado;
  for (let i = 0; i < pasos; i += 1) siguiente = unPaso(siguiente);
  const { paso, periodo, guardados } = siguiente;
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'avanza',
        pasos,
        suma: sumaDe(siguiente),
        flanco: paso % periodo === 0,
        baja: estado.bits['reloj'] === 1 && siguiente.bits['reloj'] === 0,
        ...(guardados.length > estado.guardados.length ? { guardado: guardados.at(-1) ?? null } : {}),
        correcto: correctoTras(siguiente, guardados.length),
        piezas: piezasDe(siguiente).filter((id) => haCambiado(examinar(estado, id), examinar(siguiente, id))),
      },
    ],
  };
}

const PIEZAS = ['reloj', 'dato', 'sumador', 'registro'] as const;

const cifrasDe = (caja: string, cifras: number): readonly IdPieza[] =>
  Array.from({ length: cifras }, (_, i) => `${caja}/cifra-${i}`);

function piezasDe({ cifras }: Estado): readonly IdPieza[] {
  return [...PIEZAS, ...cifrasDe('sumador', cifras), ...cifrasDe('registro', cifras)];
}

const datoPuesto = ({ cifras, bits }: Estado): number => enNumero('b', cifras, bits);

function examinarCifra(estado: Estado, caja: 'sumador' | 'registro', id: string): PiezaViva | null {
  const cifra = Number(id.slice(id.lastIndexOf('-') + 1));
  if (!cifrasDe(caja, estado.cifras).includes(id)) return null;
  const { bits } = estado;
  if (caja === 'registro') {
    return {
      id,
      padre: caja,
      nombre: `Biestable de la cifra ${cifra}`,
      valor: String(bits[SALIDA(cifra)] ?? 0),
      explicacion: `Guarda la cifra que vale ${2 ** cifra}. Dentro hay dos latches de cuatro NAND.`,
      termino: 'biestable',
      partes: [],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: `sumador/cifra-${cifra}`,
          explicacion: 'Su salida es uno de los sumandos de esa cifra.',
        },
      ],
    };
  }
  const siguiente = `sumador/cifra-${cifra + 1}`;
  return {
    id,
    padre: caja,
    nombre: `Sumador de la cifra ${cifra}`,
    valor: `${bits[`suma${cifra}`] ?? 0}, y se lleva ${bits[`acarreo${cifra}`] ?? 0}`,
    explicacion: `Son nueve NAND. ${cifra === 0 ? 'A esta cifra no le entra ningún acarreo.' : 'No puede terminar hasta que la cifra anterior decide si se lleva una.'}`,
    partes: [],
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: `registro/cifra-${cifra}`,
        explicacion: 'El registro copia esta cifra en el flanco.',
      },
      ...(cifra + 1 < estado.cifras
        ? [{ tipo: 'alimenta' as const, hacia: siguiente, explicacion: 'Le pasa su acarreo.' }]
        : []),
    ],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { cifras, periodo, paso, bits, lista, guardados, ultimoCambio } = estado;
  switch (id) {
    case 'reloj':
      return {
        id,
        padre: null,
        nombre: 'Reloj',
        valor: bits['reloj'] === 1 ? 'arriba' : 'abajo',
        explicacion: `Sube cada ${periodo} pasos. Al subir, el registro copia lo que haya en la salida del sumador.`,
        termino: 'reloj',
        cifras: [{ nombre: 'periodo', valor: `${periodo} pasos`, categoria: 'ilustracion' }],
        partes: [],
        relaciones: [
          { tipo: 'controla', hacia: 'registro', explicacion: 'Su subida es el momento de copiar.' },
        ],
      };
    case 'dato':
      return {
        id,
        padre: null,
        nombre: 'Dato de la lista',
        valor: String(datoPuesto(estado)),
        explicacion: `La lista es ${lista.join(', ')}. En cada flanco se pone el siguiente.`,
        partes: [],
        relaciones: [{ tipo: 'alimenta', hacia: 'sumador', explicacion: 'Es el otro sumando.' }],
      };
    case 'sumador':
      return {
        id,
        padre: null,
        nombre: 'Sumador',
        valor: String(sumaDe(estado)),
        explicacion: `Suma lo que hay en el registro y el dato. En el peor caso tarda ${pasosDelSumador(cifras)} pasos en asentarse, y mientras tanto enseña resultados a medias.`,
        cifras: [
          { nombre: 'pasos sin cambiar', valor: String(paso - ultimoCambio), categoria: 'ilustracion' },
        ],
        partes: cifrasDe(id, cifras),
        relaciones: [
          { tipo: 'alimenta', hacia: 'registro', explicacion: 'Su salida es lo que el registro copia.' },
        ],
      };
    case 'registro':
      return {
        id,
        padre: null,
        nombre: 'Registro',
        valor: String(guardadoEn(estado)),
        explicacion:
          guardados.length === 0
            ? 'Todavía no ha terminado de guardar ninguna suma.'
            : `Ha guardado ${guardados.map((dato) => dato ?? 'algo sin decidir').join(', ')}. Con tiempo de sobra tendría que haber acabado en ${correctoTras(estado, guardados.length)}.`,
        termino: 'registro',
        partes: cifrasDe(id, cifras),
        relaciones: [
          { tipo: 'alimenta', hacia: 'sumador', explicacion: 'Lo guardado vuelve a la entrada del sumador.' },
        ],
      };
    default:
      return examinarCifra(estado, id.startsWith('registro/') ? 'registro' : 'sumador', id);
  }
}

const quedanHastaElFlanco = ({ paso, periodo }: Estado): number => periodo - (paso % periodo);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-reloj-y-camino-critico',
  iniciar: (configuracion) => {
    const { cifras, lista } = configuracion;
    const bits = { ...bitsAlEmpezar(cifras), ...enBits('b', cifras, lista[0] ?? 0) };
    return { ...configuracion, paso: 0, bits, guardados: [], ultimoCambio: 0, historia: [] };
  },
  reducir: (estado, { tipo }) => avanzar(estado, tipo === 'paso' ? 1 : quedanHastaElFlanco(estado)),
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'paso' }),
  describir: ({ tipo }, estado) => {
    if (tipo === 'paso') return 'Pasa el tiempo de una puerta';
    const quedan = quedanHastaElFlanco(estado);
    return quedan === 1 ? 'Pasa 1 paso, hasta el flanco' : `Pasan ${quedan} pasos, hasta el flanco`;
  },
  reloj: { momento: ({ paso }) => paso, describir: (momento) => `paso ${momento}` },
  narrar: (suceso) => {
    if (suceso.tipo === 'lista-acabada')
      return { texto: 'La lista se ha acabado, y lo que queda en el registro es el resultado.' };
    const { suma, flanco, baja, guardado, correcto, piezas } = suceso;
    const frases = [`La salida del sumador vale ${suma}.`];
    if (guardado === null)
      frases.push('El registro no ha llegado a decidirse: alguna de sus cifras todavía está cambiando.');
    else if (guardado !== undefined)
      frases.push(
        guardado === correcto
          ? `En el registro había quedado ${guardado}, la suma correcta.`
          : `En el registro había quedado ${guardado}, y tendría que ser ${correcto}.`,
      );
    if (flanco) frases.push('Sube el reloj, y el registro copia lo que hay en la salida del sumador.');
    else if (baja) frases.push('Baja el reloj, y el registro no cambia.');
    return { texto: frases.join(' '), piezas };
  },
  piezas: () => PIEZAS,
  examinar,
  invariantes: [
    {
      nombre: 'el registro guarda la suma correcta',
      seCumple: (estado) => estado.guardados.every((dato, i) => dato === correctoTras(estado, i + 1)),
      exigible: ({ periodo, cifras }) => periodo >= periodoMinimo(cifras),
    },
    {
      nombre: 'mientras el reloj está abajo y todo está quieto, el registro no cambia',
      seCumple: (estado) =>
        estado.bits['reloj'] === 1 ||
        !estaQuieto(redDe(estado.cifras), estado.bits) ||
        guardadoEn({ cifras: estado.cifras, bits: pasoDeNand(redDe(estado.cifras), estado.bits) }) ===
          guardadoEn(estado),
    },
    {
      nombre: 'la historia tiene un renglón por cada paso que ha pasado',
      seCumple: ({ historia, paso }) => historia.length === paso,
    },
  ],
};
