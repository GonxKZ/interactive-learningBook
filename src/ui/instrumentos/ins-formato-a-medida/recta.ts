/** Dónde va cada cosa en las dos reglas del dibujo: la entera, con sus ventanas, y el trozo que se ve con la lupa. */
import {
  escritoDe,
  haLlegadoA,
  nombrar,
  zonaDe,
} from '#dominio/instrumentos/ins-formato-a-medida/lectura.ts';
import type { Estado } from '#dominio/instrumentos/ins-formato-a-medida/lectura.ts';
import {
  exponenteMayor,
  exponenteMenor,
  ordenInfinito,
  sesgoDe,
  valorDeOrden,
} from '#dominio/numeros/formato.ts';
import type { Bits, Formato } from '#dominio/numeros/formato.ts';
import {
  absoluto,
  deClave,
  dividir,
  enSuperindice,
  escribir,
  multiplicar,
  parteEntera,
  potenciaDeDos,
  racional,
  restar,
  sumar,
} from '#dominio/numeros/racional.ts';
import type { Racional } from '#dominio/numeros/racional.ts';

const CIFRAS = 6;
const corto = (valor: Racional): string => escribir(valor, CIFRAS);

const DECIMAS = 100_000n;
/** Con cinco decimales sobra para colocar algo en un dibujo. */
const aNumero = (valor: Racional): number =>
  Number(parteEntera(multiplicar(valor, racional(DECIMAS)))) / Number(DECIMAS);

/** Con más letras, se lee mejor la potencia: «2⁻⁸» en vez de «0,00390625». */
const LARGO = 5;
function escribirPotencia(exponente: number): string {
  const cifras = corto(potenciaDeDos(exponente));
  return cifras.length <= LARGO ? cifras : `2${enSuperindice(exponente)}`;
}

const esNegativo = (estado: Estado): boolean =>
  estado.resultado?.negativo ?? (escritoDe(estado) ?? '').startsWith('−');

/** Lo que hace falta saber del número para elegir la escala. */
interface Encuadre {
  /** El exponente de la primera ventana del formato y el de la última. */
  readonly menor: number;
  readonly mayor: number;
  /** El de la ventana del número. Uno menos que `menor` si no llega a la primera. */
  readonly suya: number;
  /** El de la última ventana que se dibuja. */
  readonly ultima: number;
  /** Pasa del mayor número, o es un infinito o un `NaN`. */
  readonly seSale: boolean;
  /** En los negativos la regla va al revés, con el cero a la derecha. */
  readonly alReves: boolean;
}

function encuadrar(estado: Estado): Encuadre {
  const { formato, exacto, resultado } = estado;
  const [menor, mayor] = [exponenteMenor(formato), exponenteMayor(formato)];
  const alReves = esNegativo(estado);
  if (exacto === null) {
    // Sin número se enseñan las ventanas que rodean al 1. Un infinito o un `NaN` se han hecho tocando los bits.
    const seSale = resultado !== null;
    return { menor, mayor, suya: seSale ? mayor + 1 : 0, ultima: seSale ? mayor : 1, seSale, alReves };
  }
  const { clase, exponente } = zonaDe(formato, deClave(exacto));
  const seSale = clase === 'fuera';
  const suya = seSale ? mayor + 1 : clase === 'normal' ? exponente : menor - 1;
  return { menor, mayor, suya, ultima: Math.min(mayor, suya + 1), seSale, alReves };
}

export interface VentanaPuesta {
  readonly clave: string;
  /** Dónde empieza y dónde acaba en la regla, de 0 a 1. */
  readonly desde: number;
  readonly hasta: number;
  /** Los números que hay en ella, uno por raya, o si son tantos que las rayas se tocarían. */
  readonly rayas: readonly number[] | 'juntas';
  readonly aqui: boolean;
}

export interface Regla {
  /** De menor a mayor, sin contar el signo. */
  readonly ventanas: readonly VentanaPuesta[];
  readonly rotulos: readonly {
    readonly en: number;
    readonly texto: string;
    /** Con la letra al doble en un teléfono, no caben tres así. */
    readonly largo: boolean;
  }[];
  /** Dónde cae el número escrito. `null` si no está en ningún sitio de la regla. */
  readonly numero: number | null;
  readonly seSale: boolean;
  readonly alReves: boolean;
  /** Detrás de la última raya ya solo queda el infinito. */
  readonly conInfinito: boolean;
}

/** Rayas más juntas que esto, en partes de la regla, se tocarían en un teléfono. */
const SE_TOCAN = 1 / 90;
/** Ventanas que se dibujan. La primera de tantas ya mide menos que una raya. */
const CABEN = 7;

/**
 * La regla de los números del formato, a escala: empieza en el cero y llega hasta el final de la ventana siguiente a la
 * del número. Cada ventana es el doble de ancha que la anterior y tiene las mismas rayas.
 */
export function reglaDe(estado: Estado): Regla {
  const { formato, exacto } = estado;
  const { menor, mayor, suya, ultima, seSale, alReves } = encuadrar(estado);
  const puesto = (en: number): number => (alReves ? 1 - en : en);
  /** Dónde empieza la ventana de ese exponente. */
  const en = (exponente: number): number => 2 ** (exponente - ultima - 1);
  const buscada = haLlegadoA(estado, 'ventana') && exacto !== null;
  const cuantas = 2 ** formato.fraccion;

  const ventana = (
    clave: string,
    desde: number,
    hasta: number,
    aqui: boolean,
    vacia = false,
  ): VentanaPuesta => {
    const paso = (hasta - desde) / cuantas;
    const [principio, final] = [puesto(desde), puesto(hasta)];
    return {
      clave,
      desde: Math.min(principio, final),
      hasta: Math.max(principio, final),
      rayas: vacia
        ? []
        : paso < SE_TOCAN
          ? 'juntas'
          : Array.from({ length: cuantas }, (_, cual) => puesto(desde + cual * paso)),
      aqui: buscada && aqui,
    };
  };

  const primera = Math.max(menor, ultima + 1 - CABEN);
  const antes =
    primera === menor
      ? ventana('hasta-la-primera', 0, en(menor), suya < menor, !formato.subnormales)
      : ventana('las-de-antes', 0, en(primera), false);
  const signo = alReves ? '−' : '';
  return {
    ventanas: [
      antes,
      ...Array.from({ length: ultima - primera + 1 }, (_, lugar) => {
        const exponente = primera + lugar;
        return ventana(`ventana-${exponente}`, en(exponente), en(exponente + 1), exponente === suya);
      }),
    ],
    rotulos: [
      { en: puesto(0), texto: '0', largo: false },
      ...[ultima - 1, ultima, ultima + 1]
        .filter((exponente) => exponente >= menor)
        .map((exponente) => {
          const texto = `${signo}${escribirPotencia(exponente)}`;
          return { en: puesto(en(exponente)), texto, largo: texto.length >= LARGO };
        }),
    ],
    numero:
      exacto === null || seSale
        ? null
        : puesto(aNumero(dividir(absoluto(deClave(exacto)), potenciaDeDos(ultima + 1)))),
    seSale,
    alReves,
    conInfinito: ultima === mayor,
  };
}

export interface VecinoColocado {
  readonly id: 'vecino-de-abajo' | 'vecino-de-arriba';
  readonly en: number;
  /** Con las cifras justas para que los dos no se lean iguales. Las demás están en su nota. */
  readonly rotulo: string;
  readonly elegido: boolean;
  /** Dónde está el centro de su letrero, que no se mueve de un paso a otro. */
  readonly centro: number;
  /** Su hilo pasa por debajo del letrero del otro, y baja un poco antes de torcer. */
  readonly rodea: boolean;
}

export interface Marca {
  readonly en: number;
  /** Su fracción, en bits. Si es larga, solo el último, que es el que decide los empates. */
  readonly bits: string | null;
}

export interface Trozo {
  /** Lo que hay escrito en los dos extremos, de izquierda a derecha. */
  readonly extremos: readonly [string, string];
  /** Qué parte de la regla entera se ve ampliada, de 0 a 1. */
  readonly tramo: readonly [number, number];
  /** Los números del formato que caen en el trozo, de 0 a 1. */
  readonly marcas: readonly Marca[];
  readonly numero: number | null;
  /** El de la izquierda y el de la derecha. Uno solo si el número existe. */
  readonly vecinos: readonly VecinoColocado[];
  /** Hay más números de la misma ventana que no se ven. */
  readonly ampliado: boolean;
}

const ENTERO_HASTA = 16;
const AMPLIADO = 8;
/** Bits que caben debajo de cada raya de la lupa. */
const SE_LEEN = 3;

const CIFRAS_DEL_LETRERO = 8;
const CIFRAS_DE_MAS = 12;
/** Los letreros de dos vecinos: se añaden cifras hasta que se distinguen. */
function letreros(
  formato: Formato,
  negativo: boolean,
  ordenes: readonly string[],
  cifras = CIFRAS_DEL_LETRERO,
): readonly string[] {
  const suyos = ordenes.map((orden) => {
    const valor = valorDeOrden(formato, BigInt(orden));
    return valor === null
      ? nombrar(formato, negativo, orden).replaceAll('`', '')
      : `${negativo ? '−' : ''}${escribir(valor, cifras)}`;
  });
  return new Set(suyos).size === suyos.length || cifras >= CIFRAS_DE_MAS
    ? suyos
    : letreros(formato, negativo, ordenes, cifras + 1);
}

/** El centro de cada letrero: uno en cada mitad, o uno solo en medio. */
const CENTROS: readonly number[] = [0.25, 0.75];

/** De izquierda a derecha. En los negativos, el que tiene más magnitud va a la izquierda. */
function vecinosPuestos(estado: Estado, colocar: (orden: string) => number): readonly VecinoColocado[] {
  const { formato, vecinos, resultado } = estado;
  if (vecinos === null) return [];
  const negativo = esNegativo(estado);
  const { abajo, arriba } = vecinos;
  const enOrden = abajo === arriba ? [abajo] : negativo ? [arriba, abajo] : [abajo, arriba];
  const rotulos = letreros(formato, negativo, enOrden);
  const sitios = enOrden.map(colocar);
  const [primero = 0, segundo = primero] = sitios;
  return enOrden.map((orden, lugar): VecinoColocado => ({
    id: lugar === 0 ? 'vecino-de-abajo' : 'vecino-de-arriba',
    en: sitios[lugar] ?? 0,
    rotulo: rotulos[lugar] ?? '',
    elegido: resultado?.orden === orden,
    centro: enOrden.length === 1 ? 0.5 : (CENTROS[lugar] ?? 0.5),
    // Si los dos están en un lado, el hilo del letrero más lejano cruza por debajo del otro.
    rodea: enOrden.length === 2 && (lugar === 0 ? segundo > 0.75 : primero < 0.25),
  }));
}

/** El trozo de regla en el que está el número. `null` mientras no se sabe la ventana. */
export function trozoDe(estado: Estado): Trozo | null {
  const { formato, exacto, vecinos } = estado;
  if (exacto === null ? vecinos === null : !haLlegadoA(estado, 'ventana')) return null;
  const { mayor, ultima, seSale, alReves } = encuadrar(estado);
  const magnitud = exacto === null ? null : absoluto(deClave(exacto));
  const zona = magnitud === null || seSale ? null : zonaDe(formato, magnitud);
  const desde = zona?.desde ?? potenciaDeDos(mayor);
  const hasta = zona?.hasta ?? potenciaDeDos(mayor + 1);
  const enElHueco = zona?.desde.n === 0n && !formato.subnormales;
  const total = enElHueco ? 1 : 2 ** formato.fraccion;
  const paso = dividir(restar(hasta, desde), racional(BigInt(total)));
  const cuantos = total <= ENTERO_HASTA ? total : AMPLIADO;
  const enPasos = zona === null ? total : Number(parteEntera(zona.pasos));
  const primero = Math.min(Math.max(0, enPasos - Math.floor(cuantos / 2) + 1), total - cuantos);
  const inicio = sumar(desde, multiplicar(paso, racional(BigInt(primero))));
  const largo = multiplicar(paso, racional(BigInt(cuantos)));
  const final = sumar(inicio, largo);
  const puesto = (parte: number): number => (alReves ? 1 - parte : parte);
  const colocar = (valor: Racional): number =>
    puesto(Math.min(1, Math.max(0, aNumero(dividir(restar(valor, inicio), largo)))));
  const deOrden = (orden: string): number =>
    BigInt(orden) >= ordenInfinito(formato)
      ? puesto(1)
      : colocar(valorDeOrden(formato, BigInt(orden)) ?? desde);
  const escritos = [inicio, final].map((valor) =>
    valor.n === 0n ? '0' : `${alReves ? '−' : ''}${corto(valor)}`,
  );
  const enLaRegla = [inicio, final].map((valor) =>
    puesto(aNumero(dividir(valor, potenciaDeDos(ultima + 1)))),
  );
  const bitsDelPaso = (cual: number): string | null => {
    if (enElHueco || (zona === null && cual === total)) return null;
    // La raya del final ya es el primer número de la ventana siguiente.
    const bits = (cual % total).toString(2).padStart(formato.fraccion, '0');
    return formato.fraccion <= SE_LEEN ? bits : bits.slice(-1);
  };
  const [izquierda = '', derecha = ''] = alReves ? escritos.toReversed() : escritos;
  return {
    extremos: [izquierda, derecha],
    tramo: [Math.min(...enLaRegla), Math.max(...enLaRegla)],
    marcas: Array.from({ length: cuantos + 1 }, (_, cual) => ({
      en: puesto(cual / cuantos),
      bits: bitsDelPaso(primero + cual),
    })),
    numero: magnitud === null || seSale || !haLlegadoA(estado, 'punto') ? null : colocar(magnitud),
    vecinos: vecinosPuestos(estado, deOrden),
    ampliado: cuantos < total,
  };
}

/** Lo más largo que puede decir un campo: se le guarda el sitio para que nada se mueva cuando lo diga. */
export function loMasLargo(formato: Formato, campo: keyof Bits): string {
  if (campo === 'signo') return '−';
  if (campo === 'fraccion')
    return loQueDicenJuntos(
      formato,
      { signo: '0', exponente: '0', fraccion: '1'.repeat(formato.fraccion) },
      campo,
    );
  const sesgo = sesgoDe(formato);
  const [cuenta, palabras] = [`${2 * sesgo} − ${sesgo} = −${sesgo}`, 'todo ceros'];
  return cuenta.length > palabras.length ? cuenta : palabras;
}

/** El número escrito, o por qué no hay ninguno. */
export const loEscrito = (estado: Estado): string => escritoDe(estado) ?? 'no es un número';

const conSigno = (entero: number): string => String(entero).replace('-', '−');

/** Lo que dicen los bits de un campo, leídos juntos. */
export function loQueDicenJuntos(formato: Formato, bits: Bits, campo: keyof Bits): string {
  if (campo === 'signo') return bits.signo === '1' ? '−' : '+';
  const vale = parseInt(bits[campo], 2);
  if (campo === 'fraccion') return `raya ${vale} de ${2 ** formato.fraccion}`;
  if (vale === 0) return 'todo ceros';
  const sesgo = sesgoDe(formato);
  return vale > 2 * sesgo ? 'todo unos' : `${vale} − ${sesgo} = ${conSigno(vale - sesgo)}`;
}
