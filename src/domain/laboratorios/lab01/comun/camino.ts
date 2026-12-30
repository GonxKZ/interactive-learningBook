/**
 * Una operación de coma flotante, etapa a etapa, como la hace un circuito: separar los campos, alinear,
 * operar con enteros, normalizar, redondear y juntar.
 *
 * Lleva lo mismo que llevaría un registro de verdad, tres bits de más al sumar y uno que recuerda si se ha
 * caído algún 1. Con eso basta para acertar siempre: el resultado se compara con `redondear`, que parte de
 * la fracción exacta, y con un procesador.
 */
import { mascara } from './bits.ts';
import {
  alDesbordar,
  conSigno,
  decodificar,
  hayQueSubir,
  longitud,
  type Clase,
  type FormatoFlotante,
  type Modo,
} from './flotante.ts';

export const OPERACIONES = ['sumar', 'restar', 'multiplicar', 'dividir'] as const;
export type Operacion = (typeof OPERACIONES)[number];

/** Los cinco avisos de IEEE 754 (§7). En x86-64 se quedan apuntados en MXCSR. */
export interface Avisos {
  readonly invalida: boolean;
  readonly entreCero: boolean;
  readonly desborda: boolean;
  readonly seQuedaCorto: boolean;
  readonly inexacta: boolean;
}

export const SIN_AVISOS: Avisos = {
  invalida: false,
  entreCero: false,
  desborda: false,
  seQuedaCorto: false,
  inexacta: false,
};

/** Bits que lleva de más el registro del resultado antes de redondear: guarda, redondeo y pegajoso. */
export const BITS_DE_MAS = 3;

/** Un operando con sus campos separados. */
export interface Separado {
  readonly signo: 0 | 1;
  readonly exponente: number;
  readonly significando: bigint;
  readonly clase: Clase;
  /** Era un subnormal y se ha tomado por cero, porque están desactivados. */
  readonly volcado: boolean;
}

/** Las reglas que contestan sin hacer la cuenta. */
export type Regla =
  | 'nan'
  | 'infinito-menos-infinito'
  | 'infinito-mas-algo'
  | 'cero-por-infinito'
  | 'infinito-por-algo'
  | 'cero-por-algo'
  | 'cero-entre-cero'
  | 'infinito-entre-infinito'
  | 'algo-entre-cero'
  | 'infinito-entre-algo'
  | 'algo-entre-infinito'
  | 'cero-entre-algo'
  | 'suma-de-ceros'
  | 'suma-con-un-cero';

/** Por qué el resultado que se guarda es el que es. */
export type Cierre =
  | 'normal'
  /** Iba a ser subnormal, y al redondear ha llegado al menor número normal. */
  | 'sube-a-normal'
  | 'subnormal'
  | 'a-cero'
  | 'volcado'
  | 'cancelado'
  | 'desbordado';

export type Etapa =
  | { readonly etapa: 'separar'; readonly a: Separado; readonly b: Separado }
  | {
      readonly etapa: 'regla';
      readonly regla: Regla;
      /** El operando que decide, si es uno. */
      readonly de: 'a' | 'b' | null;
      /** Los signos con los que se opera. Al restar, el del segundo ya va cambiado. */
      readonly signos: readonly [0 | 1, 0 | 1];
      readonly patron: bigint;
      readonly avisos: Avisos;
    }
  | {
      readonly etapa: 'alinear';
      /** El operando de mayor magnitud, que no se mueve. */
      readonly grande: 'a' | 'b';
      readonly distancia: number;
      /** Los dos significandos con sus tres bits de más. */
      readonly quieto: bigint;
      readonly movido: bigint;
      /** Si al correrse se ha perdido algún 1, del que solo queda el bit pegajoso. */
      readonly pierde: boolean;
      readonly exponente: number;
    }
  | {
      readonly etapa: 'operar';
      readonly como: Operacion;
      readonly signo: 0 | 1;
      readonly exponente: number;
      /** El entero que ha salido, con `bitsDeMas` por debajo de la precisión. */
      readonly registro: bigint;
      readonly bitsDeMas: number;
    }
  | {
      readonly etapa: 'normalizar';
      /** Posiciones que se ha movido: a la derecha si es positivo y a la izquierda si es negativo. */
      readonly movido: number;
      readonly signo: 0 | 1;
      readonly exponente: number;
      /** El significando con sus tres bits de más. */
      readonly registro: bigint;
      /** No ha podido subir hasta tener un 1 delante, porque el exponente ya es el menor. */
      readonly enElFondo: boolean;
    }
  | {
      readonly etapa: 'redondear';
      readonly signo: 0 | 1;
      readonly resto: 'nada' | 'poco' | 'mitad' | 'mucho';
      readonly sube: boolean;
      readonly exponente: number;
      readonly significando: bigint;
      /** Al subir se han llenado todos los bits, y el número ha pasado a la potencia de dos siguiente. */
      readonly seLlena: boolean;
    }
  | {
      readonly etapa: 'juntar';
      readonly cierre: Cierre;
      readonly patron: bigint;
      readonly avisos: Avisos;
    };

export interface Entrada {
  readonly formato: FormatoFlotante;
  readonly operacion: Operacion;
  readonly a: bigint;
  readonly b: bigint;
  readonly modo: Modo;
  /** Con `false`, lo que hace x86-64 con FTZ y DAZ encendidos: los subnormales entran y salen como ceros. */
  readonly subnormales: boolean;
}

export type Resultado = Pick<Etapa & { etapa: 'juntar' }, 'patron' | 'avisos'>;

const contrario = (signo: 0 | 1): 0 | 1 => (signo === 1 ? 0 : 1);

/** Corre a la derecha y deja un 1 en el último bit si se ha caído alguno por el camino. */
function correr(valor: bigint, posiciones: number): bigint {
  if (posiciones <= 0) return valor << BigInt(-posiciones);
  const cuantas = BigInt(posiciones);
  const cola = valor & mascara(posiciones);
  return (valor >> cuantas) | (cola === 0n ? 0n : 1n);
}

function separar(f: FormatoFlotante, patron: bigint, subnormales: boolean): Separado {
  const { clase, signo, exponente, significando } = decodificar(f, patron);
  return clase === 'subnormal' && !subnormales
    ? { signo, exponente, significando: 0n, clase: 'cero', volcado: true }
    : { signo, exponente, significando, clase, volcado: false };
}

const RESTOS = ['nada', 'poco', 'poco', 'poco', 'mitad', 'mucho', 'mucho', 'mucho'] as const;

/** Lo que dicen los tres bits de más: nada, menos de la mitad, la mitad justa o más. */
const restoDe = (registro: bigint): 'nada' | 'poco' | 'mitad' | 'mucho' =>
  RESTOS[Number(registro & 7n)] ?? 'nada';

/** Redondea a la precisión del formato sin mirar todavía si el exponente cabe. */
function redondearRegistro(
  f: FormatoFlotante,
  { signo, exponente, registro }: { signo: 0 | 1; exponente: number; registro: bigint },
  modo: Modo,
): Etapa & { etapa: 'redondear' } {
  const entero = registro >> BigInt(BITS_DE_MAS);
  const resto = restoDe(registro);
  const sube = hayQueSubir(modo, signo, (entero & 1n) === 1n, resto);
  const subido = sube ? entero + 1n : entero;
  const seLlena = longitud(subido) > f.precision;
  return {
    etapa: 'redondear',
    signo,
    resto,
    sube,
    exponente: seLlena ? exponente + 1 : exponente,
    significando: seLlena ? subido >> 1n : subido,
    seLlena,
  };
}

function reglaQueDecide(entrada: Entrada, a: Separado, b: Separado): (Etapa & { etapa: 'regla' }) | null {
  const { formato: f, operacion, modo } = entrada;
  const signoB = operacion === 'restar' ? contrario(b.signo) : b.signo;
  const signos = [a.signo, signoB] as const;
  const con = (regla: Regla, de: 'a' | 'b' | null, patron: bigint, avisos: Partial<Avisos> = {}) =>
    ({ etapa: 'regla', regla, de, signos, patron, avisos: { ...SIN_AVISOS, ...avisos } }) as const;
  if (a.clase === 'nan' || b.clase === 'nan') {
    // x86-64 se queda con el primero que sea `NaN` y le enciende el bit que lo calla.
    const de = a.clase === 'nan' ? 'a' : 'b';
    const callado = (f.nan ^ f.infinito) | (de === 'a' ? entrada.a : entrada.b);
    const avisa = decodificar(f, entrada.a).avisa || decodificar(f, entrada.b).avisa;
    return con('nan', de, callado, { invalida: avisa });
  }
  const invalida = (regla: Regla) => con(regla, null, f.nan | f.bitSigno, { invalida: true });
  const infinito = (signo: 0 | 1): bigint => conSigno(f, signo, f.infinito);
  if (operacion === 'sumar' || operacion === 'restar') {
    if (a.clase === 'infinito' && b.clase === 'infinito' && a.signo !== signoB)
      return invalida('infinito-menos-infinito');
    if (a.clase === 'infinito') return con('infinito-mas-algo', 'a', infinito(a.signo));
    if (b.clase === 'infinito') return con('infinito-mas-algo', 'b', infinito(signoB));
    if (a.clase === 'cero' && b.clase === 'cero') {
      const signo = a.signo === signoB ? a.signo : modo === 'hacia-abajo' ? 1 : 0;
      return con('suma-de-ceros', null, conSigno(f, signo, 0n));
    }
    const magnitud = (patron: bigint): bigint => patron & ~f.bitSigno;
    if (a.clase === 'cero') return con('suma-con-un-cero', 'b', conSigno(f, signoB, magnitud(entrada.b)));
    if (b.clase === 'cero') return con('suma-con-un-cero', 'a', entrada.a);
    return null;
  }
  const signo = a.signo === b.signo ? 0 : 1;
  const cero = conSigno(f, signo, 0n);
  if (operacion === 'multiplicar') {
    const [hayCero, hayInfinito] = [
      a.clase === 'cero' || b.clase === 'cero',
      a.clase === 'infinito' || b.clase === 'infinito',
    ];
    if (hayCero && hayInfinito) return invalida('cero-por-infinito');
    if (hayInfinito) return con('infinito-por-algo', a.clase === 'infinito' ? 'a' : 'b', infinito(signo));
    return hayCero ? con('cero-por-algo', a.clase === 'cero' ? 'a' : 'b', cero) : null;
  }
  if (a.clase === 'infinito' && b.clase === 'infinito') return invalida('infinito-entre-infinito');
  if (a.clase === 'cero' && b.clase === 'cero') return invalida('cero-entre-cero');
  if (a.clase === 'infinito') return con('infinito-entre-algo', 'a', infinito(signo));
  if (b.clase === 'infinito') return con('algo-entre-infinito', 'b', cero);
  if (b.clase === 'cero') return con('algo-entre-cero', 'b', infinito(signo), { entreCero: true });
  return a.clase === 'cero' ? con('cero-entre-algo', 'a', cero) : null;
}

/** Los pasos de sumar o restar hasta tener el entero del resultado. */
function sumarEnteros(
  { operacion }: Entrada,
  a: Separado,
  b: Separado,
): [Etapa & { etapa: 'alinear' }, Etapa & { etapa: 'operar' }] {
  const signoB = operacion === 'restar' ? contrario(b.signo) : b.signo;
  const ganaA =
    a.exponente > b.exponente || (a.exponente === b.exponente && a.significando >= b.significando);
  const [mayor, menor] = ganaA ? [a, b] : [b, a];
  const lejos = mayor.exponente - menor.exponente;
  const quieto = mayor.significando << BigInt(BITS_DE_MAS);
  const sinMover = menor.significando << BigInt(BITS_DE_MAS);
  const movido = correr(sinMover, lejos);
  const seResta = a.signo !== signoB;
  const { exponente } = mayor;
  return [
    {
      etapa: 'alinear',
      grande: ganaA ? 'a' : 'b',
      distancia: lejos,
      quieto,
      movido,
      pierde: movido << BigInt(lejos) !== sinMover,
      exponente,
    },
    {
      etapa: 'operar',
      como: seResta ? 'restar' : 'sumar',
      signo: ganaA ? a.signo : signoB,
      exponente,
      registro: seResta ? quieto - movido : quieto + movido,
      bitsDeMas: BITS_DE_MAS,
    },
  ];
}

function multiplicarODividir(
  { formato: { precision: p }, operacion }: Entrada,
  a: Separado,
  b: Separado,
): Etapa & { etapa: 'operar' } {
  const signo = a.signo === b.signo ? 0 : 1;
  if (operacion === 'multiplicar') {
    return {
      etapa: 'operar',
      como: 'multiplicar',
      signo,
      exponente: a.exponente + b.exponente,
      registro: a.significando * b.significando,
      bitsDeMas: p - 1,
    };
  }
  // Los dos con su primer 1 delante, para que el cociente tenga siempre bits de sobra.
  const subir = ({ significando, exponente }: Separado): [bigint, number] => {
    const faltan = p - longitud(significando);
    return [significando << BigInt(faltan), exponente - faltan];
  };
  const [[x, ex], [y, ey]] = [subir(a), subir(b)];
  const dividendo = x << BigInt(p + 2);
  const sobra = dividendo % y === 0n ? 0n : 1n;
  return {
    etapa: 'operar',
    como: 'dividir',
    signo,
    exponente: ex - ey,
    registro: ((dividendo / y) << 1n) | sobra,
    bitsDeMas: 4,
  };
}

/** Todas las etapas de una operación. La última lleva el patrón que se guarda. */
export function recorrer(entrada: Entrada): readonly [Etapa, ...Etapa[]] {
  const { formato: f, operacion, modo, subnormales } = entrada;
  const a = separar(f, entrada.a, subnormales);
  const b = separar(f, entrada.b, subnormales);
  const campos = { etapa: 'separar', a, b } as const;
  const regla = reglaQueDecide(entrada, a, b);
  if (regla !== null) return [campos, regla];
  const antes =
    operacion === 'sumar' || operacion === 'restar'
      ? sumarEnteros(entrada, a, b)
      : ([multiplicarODividir(entrada, a, b)] as const);
  const operado = antes.length === 2 ? antes[1] : antes[0];
  if (operado.registro === 0n) {
    const patron = conSigno(f, modo === 'hacia-abajo' ? 1 : 0, 0n);
    return [campos, ...antes, { etapa: 'juntar', cierre: 'cancelado', patron, avisos: SIN_AVISOS }];
  }

  const { signo, registro, bitsDeMas, exponente } = operado;
  const suyo = exponente + longitud(registro) - (f.precision + bitsDeMas);
  const llevar = (hasta: number): bigint => correr(registro, hasta - exponente + bitsDeMas - BITS_DE_MAS);
  const enElFondo = subnormales && suyo < f.eMin;
  const destino = enElFondo ? f.eMin : suyo;
  const normalizado = {
    etapa: 'normalizar',
    movido: destino - exponente,
    signo,
    exponente: destino,
    registro: llevar(destino),
    enElFondo,
  } as const;
  const redondeado = redondearRegistro(f, normalizado, modo);

  // x86-64 mira si el número es diminuto después de redondearlo como si el exponente no tuviera límite.
  const diminuto =
    redondearRegistro(f, { signo, exponente: suyo, registro: llevar(suyo) }, modo).exponente < f.eMin;
  return [campos, ...antes, normalizado, redondeado, juntar(entrada, redondeado, { diminuto, enElFondo })];
}

function juntar(
  { formato: f, modo, subnormales }: Entrada,
  { signo, exponente, significando, resto }: Etapa & { etapa: 'redondear' },
  { diminuto, enElFondo }: { diminuto: boolean; enElFondo: boolean },
): Etapa & { etapa: 'juntar' } {
  const inexacta = resto !== 'nada';
  const cerrar = (cierre: Cierre, magnitud: bigint, avisos: Partial<Avisos> = {}) =>
    ({
      etapa: 'juntar',
      cierre,
      patron: conSigno(f, signo, magnitud),
      avisos: { ...SIN_AVISOS, inexacta, ...avisos },
    }) as const;
  if (exponente > f.eMax) {
    const patron = alDesbordar(f, modo, signo);
    return { ...cerrar('desbordado', 0n, { desborda: true, inexacta: true }), patron };
  }
  if (diminuto && !subnormales) return cerrar('volcado', 0n, { seQuedaCorto: true, inexacta: true });
  const seQuedaCorto = diminuto && inexacta;
  if (significando === 0n) return cerrar('a-cero', 0n, { seQuedaCorto });
  const fraccion = BigInt(f.bitsFraccion);
  if (longitud(significando) < f.precision) return cerrar('subnormal', significando, { seQuedaCorto });
  const magnitud = (BigInt(exponente + f.sesgo - 1) << fraccion) + significando;
  return cerrar(enElFondo ? 'sube-a-normal' : 'normal', magnitud, { seQuedaCorto });
}

/** Solo el final: el patrón que se guarda y los avisos que deja. */
export function operar(entrada: Entrada): Resultado {
  const ultima = recorrer(entrada).at(-1);
  if (ultima?.etapa === 'juntar' || ultima?.etapa === 'regla')
    return { patron: ultima.patron, avisos: ultima.avisos };
  throw new Error('Una operación acaba siempre en «juntar» o en «regla»');
}
