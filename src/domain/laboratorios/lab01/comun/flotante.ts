/**
 * Aritmética IEEE 754 exacta con `BigInt`, sin apoyarse nunca en el tipo `number` de JavaScript.
 *
 * Cubre cinco formatos binarios (8 bits 1+4+3, binary16, bfloat16, binary32 y binary64), los cuatro
 * modos de redondeo de IEEE 754-2019, conversión exacta desde y hacia decimal con todas sus cifras,
 * subnormales (y modo opcional sin subnormales para contrastar el desbordamiento gradual) y una traza
 * paso a paso de suma, resta, multiplicación y división.
 */
import { bitDe, patronDe } from './bits.ts';

export type IdFormatoFlotante = 'ocho-bits' | 'binary16' | 'bfloat16' | 'binary32' | 'binary64';

export type ModoDeRedondeo = 'mas-cercano-par' | 'hacia-cero' | 'hacia-mas-infinito' | 'hacia-menos-infinito';

export const MODOS_DE_REDONDEO: readonly ModoDeRedondeo[] = [
  'mas-cercano-par',
  'hacia-cero',
  'hacia-mas-infinito',
  'hacia-menos-infinito',
];

export type ClaseFlotante = 'cero' | 'subnormal' | 'normal' | 'infinito' | 'nan';

export type OperacionFlotante = 'sumar' | 'restar' | 'multiplicar' | 'dividir';

export interface FormatoFlotante {
  readonly id: IdFormatoFlotante;
  readonly nombre: string;
  readonly anchura: number;
  readonly bitsExponente: number;
  readonly bitsFraccion: number;
  readonly sesgo: number;
  readonly expMax: number;
  readonly eMin: number;
  readonly eMax: number;
  readonly precision: number;
  readonly mascaraFrac: bigint;
  readonly mascaraExp: bigint;
  readonly bitOculto: bigint;
  readonly bitSigno: bigint;
  readonly bitSilencioso: bigint;
  readonly infinitoPositivo: bigint;
  readonly maxFinitoPositivo: bigint;
  readonly nanCanonico: bigint;
}

function definirFormato(
  id: IdFormatoFlotante,
  nombre: string,
  bitsExponente: number,
  bitsFraccion: number,
): FormatoFlotante {
  const anchura = 1 + bitsExponente + bitsFraccion;
  const expMax = (1 << bitsExponente) - 1;
  const sesgo = (1 << (bitsExponente - 1)) - 1;
  const mascaraFrac = (1n << BigInt(bitsFraccion)) - 1n;
  const mascaraExp = BigInt(expMax);
  const bitOculto = 1n << BigInt(bitsFraccion);
  const bitSigno = 1n << BigInt(anchura - 1);
  const bitSilencioso = 1n << BigInt(bitsFraccion - 1);
  const infinitoPositivo = BigInt(expMax) << BigInt(bitsFraccion);
  const maxFinitoPositivo = (BigInt(expMax - 1) << BigInt(bitsFraccion)) | mascaraFrac;
  const nanCanonico = infinitoPositivo | bitSilencioso;
  return {
    id,
    nombre,
    anchura,
    bitsExponente,
    bitsFraccion,
    sesgo,
    expMax,
    eMin: 1 - sesgo,
    eMax: expMax - 1 - sesgo,
    precision: bitsFraccion + 1,
    mascaraFrac,
    mascaraExp,
    bitOculto,
    bitSigno,
    bitSilencioso,
    infinitoPositivo,
    maxFinitoPositivo,
    nanCanonico,
  };
}

export const FORMATOS_FLOTANTE: Readonly<Record<IdFormatoFlotante, FormatoFlotante>> = {
  'ocho-bits': definirFormato('ocho-bits', 'Flotante de 8 bits (1+4+3)', 4, 3),
  binary16: definirFormato('binary16', 'binary16 (IEEE 754)', 5, 10),
  bfloat16: definirFormato('bfloat16', 'bfloat16', 8, 7),
  binary32: definirFormato('binary32', 'binary32 (float)', 8, 23),
  binary64: definirFormato('binary64', 'binary64 (double)', 11, 52),
};

export const IDS_FORMATOS_FLOTANTE: readonly IdFormatoFlotante[] = [
  'ocho-bits',
  'binary16',
  'bfloat16',
  'binary32',
  'binary64',
];

export interface FlotanteDecodificado {
  readonly patron: bigint;
  readonly signo: 0 | 1;
  readonly exponenteBruto: number;
  readonly fraccion: bigint;
  readonly clase: ClaseFlotante;
  readonly bitOculto: 0 | 1;
  /** Entero m tal que el valor finito es (−1)^signo × m × 2^(exponenteDeBit). */
  readonly significando: bigint;
  /** Exponente real de la ventana (eMin para subnormales); null para cero, infinito y NaN. */
  readonly exponenteReal: number | null;
  /** Peso binario del bit menos significativo del significando. */
  readonly exponenteDeBit: number | null;
  readonly nanSenalizador: boolean;
  readonly cargaNan: bigint;
}

export function decodificarFlotante(formato: FormatoFlotante, patronBruto: bigint): FlotanteDecodificado {
  const patron = patronDe(patronBruto, formato.anchura);
  const signo = bitDe(patron, formato.anchura - 1);
  const exponenteBruto = Number((patron >> BigInt(formato.bitsFraccion)) & formato.mascaraExp);
  const fraccion = patron & formato.mascaraFrac;

  if (exponenteBruto === 0) {
    if (fraccion === 0n) {
      return {
        patron,
        signo,
        exponenteBruto,
        fraccion,
        clase: 'cero',
        bitOculto: 0,
        significando: 0n,
        exponenteReal: null,
        exponenteDeBit: null,
        nanSenalizador: false,
        cargaNan: 0n,
      };
    }
    return {
      patron,
      signo,
      exponenteBruto,
      fraccion,
      clase: 'subnormal',
      bitOculto: 0,
      significando: fraccion,
      exponenteReal: formato.eMin,
      exponenteDeBit: formato.eMin - formato.bitsFraccion,
      nanSenalizador: false,
      cargaNan: 0n,
    };
  }

  if (exponenteBruto === formato.expMax) {
    if (fraccion === 0n) {
      return {
        patron,
        signo,
        exponenteBruto,
        fraccion,
        clase: 'infinito',
        bitOculto: 0,
        significando: 0n,
        exponenteReal: null,
        exponenteDeBit: null,
        nanSenalizador: false,
        cargaNan: 0n,
      };
    }
    const silencioso = (fraccion & formato.bitSilencioso) !== 0n;
    return {
      patron,
      signo,
      exponenteBruto,
      fraccion,
      clase: 'nan',
      bitOculto: 0,
      significando: 0n,
      exponenteReal: null,
      exponenteDeBit: null,
      nanSenalizador: !silencioso,
      cargaNan: fraccion & (formato.bitSilencioso - 1n),
    };
  }

  const exponenteReal = exponenteBruto - formato.sesgo;
  return {
    patron,
    signo,
    exponenteBruto,
    fraccion,
    clase: 'normal',
    bitOculto: 1,
    significando: formato.bitOculto | fraccion,
    exponenteReal,
    exponenteDeBit: exponenteReal - formato.bitsFraccion,
    nanSenalizador: false,
    cargaNan: 0n,
  };
}

function longitudEnBits(valor: bigint): number {
  let x = valor;
  let bits = 0;
  while (x > 0xffff_ffffn) {
    x >>= 32n;
    bits += 32;
  }
  return bits + (32 - Math.clz32(Number(x)));
}

function empaquetar(formato: FormatoFlotante, signo: 0 | 1, expBruto: number, fraccion: bigint): bigint {
  return (
    (signo === 1 ? formato.bitSigno : 0n) |
    (BigInt(expBruto) << BigInt(formato.bitsFraccion)) |
    (fraccion & formato.mascaraFrac)
  );
}

function ceroConSigno(formato: FormatoFlotante, signo: 0 | 1): bigint {
  return signo === 1 ? formato.bitSigno : 0n;
}

function infinitoConSigno(formato: FormatoFlotante, signo: 0 | 1): bigint {
  return (signo === 1 ? formato.bitSigno : 0n) | formato.infinitoPositivo;
}

function desbordeConSigno(formato: FormatoFlotante, signo: 0 | 1, modo: ModoDeRedondeo): bigint {
  const signoBit = signo === 1 ? formato.bitSigno : 0n;
  switch (modo) {
    case 'mas-cercano-par':
      return signoBit | formato.infinitoPositivo;
    case 'hacia-cero':
      return signoBit | formato.maxFinitoPositivo;
    case 'hacia-mas-infinito':
      return signo === 0 ? formato.infinitoPositivo : signoBit | formato.maxFinitoPositivo;
    case 'hacia-menos-infinito':
      return signo === 1 ? signoBit | formato.infinitoPositivo : formato.maxFinitoPositivo;
  }
}

export interface ResultadoRedondeo {
  readonly patron: bigint;
  readonly guarda: 0 | 1;
  readonly pegajoso: 0 | 1;
  readonly subio: boolean;
  readonly inexacto: boolean;
  readonly desborde: boolean;
  readonly subnormal: boolean;
}

/**
 * Redondea el valor exacto (−1)^signo × (sig × 2^exp2 + cola) al formato dado, donde `cola` es
 * estrictamente positiva y menor que 2^exp2 cuando `inexactoExtra` es verdadero.
 */
function redondearExacto(
  formato: FormatoFlotante,
  signo: 0 | 1,
  sig: bigint,
  exp2: number,
  inexactoExtra: boolean,
  modo: ModoDeRedondeo,
  subnormales = true,
): ResultadoRedondeo {
  const bits = longitudEnBits(sig);
  let e = exp2 + bits - 1;
  const esSubnormal = e < formato.eMin;

  if (esSubnormal && !subnormales) {
    return {
      patron: ceroConSigno(formato, signo),
      guarda: 0,
      pegajoso: 1,
      subio: false,
      inexacto: true,
      desborde: false,
      subnormal: true,
    };
  }

  const expObjetivo = esSubnormal ? formato.eMin : e;
  const desplazamiento = expObjetivo - formato.bitsFraccion - exp2;

  let q: bigint;
  let guarda: 0 | 1;
  let pegajoso: 0 | 1;

  if (desplazamiento <= 0) {
    q = sig << BigInt(-desplazamiento);
    guarda = 0;
    pegajoso = inexactoExtra ? 1 : 0;
  } else if (desplazamiento > bits + 1) {
    q = 0n;
    guarda = 0;
    pegajoso = 1;
  } else {
    const shiftBig = BigInt(desplazamiento);
    q = sig >> shiftBig;
    const mascaraResto = (1n << shiftBig) - 1n;
    const resto = sig & mascaraResto;
    const mitad = 1n << BigInt(desplazamiento - 1);
    guarda = resto >= mitad ? 1 : 0;
    pegajoso = inexactoExtra || (resto & (mitad - 1n)) !== 0n ? 1 : 0;
  }

  const inexacto = guarda === 1 || pegajoso === 1;
  let subio = false;
  switch (modo) {
    case 'mas-cercano-par':
      subio = guarda === 1 && (pegajoso === 1 || (q & 1n) === 1n);
      break;
    case 'hacia-cero':
      subio = false;
      break;
    case 'hacia-mas-infinito':
      subio = signo === 0 && inexacto;
      break;
    case 'hacia-menos-infinito':
      subio = signo === 1 && inexacto;
      break;
  }

  if (subio) q += 1n;

  if (esSubnormal) {
    if (q === 0n) {
      return {
        patron: ceroConSigno(formato, signo),
        guarda,
        pegajoso,
        subio,
        inexacto,
        desborde: false,
        subnormal: true,
      };
    }
    if (q === formato.bitOculto) {
      return {
        patron: empaquetar(formato, signo, 1, 0n),
        guarda,
        pegajoso,
        subio,
        inexacto,
        desborde: false,
        subnormal: false,
      };
    }
    return {
      patron: empaquetar(formato, signo, 0, q),
      guarda,
      pegajoso,
      subio,
      inexacto,
      desborde: false,
      subnormal: true,
    };
  }

  const limiteNormal = 1n << BigInt(formato.precision);
  if (q === limiteNormal) {
    q >>= 1n;
    e += 1;
  }

  if (e > formato.eMax) {
    return {
      patron: desbordeConSigno(formato, signo, modo),
      guarda,
      pegajoso,
      subio,
      inexacto: true,
      desborde: true,
      subnormal: false,
    };
  }

  return {
    patron: empaquetar(formato, signo, e + formato.sesgo, q & formato.mascaraFrac),
    guarda,
    pegajoso,
    subio,
    inexacto,
    desborde: false,
    subnormal: false,
  };
}

function propagarNan(
  formato: FormatoFlotante,
  decA: FlotanteDecodificado,
  decB: FlotanteDecodificado,
): bigint | null {
  if (decA.clase === 'nan') return decA.patron | formato.bitSilencioso;
  if (decB.clase === 'nan') return decB.patron | formato.bitSilencioso;
  return null;
}

function normalizarEntrada(
  formato: FormatoFlotante,
  patron: bigint,
  subnormales: boolean,
): FlotanteDecodificado {
  const dec = decodificarFlotante(formato, patron);
  if (!subnormales && dec.clase === 'subnormal') {
    return decodificarFlotante(formato, ceroConSigno(formato, dec.signo));
  }
  return dec;
}

function sumarInterno(
  formato: FormatoFlotante,
  a: bigint,
  b: bigint,
  modo: ModoDeRedondeo,
  subnormales: boolean,
): bigint {
  const decA = normalizarEntrada(formato, a, subnormales);
  const decB = normalizarEntrada(formato, b, subnormales);

  const nan = propagarNan(formato, decA, decB);
  if (nan !== null) return nan;

  if (decA.clase === 'infinito' || decB.clase === 'infinito') {
    if (decA.clase === 'infinito' && decB.clase === 'infinito') {
      return decA.signo === decB.signo ? decA.patron : formato.nanCanonico;
    }
    return decA.clase === 'infinito' ? decA.patron : decB.patron;
  }

  if (decA.clase === 'cero' && decB.clase === 'cero') {
    if (decA.signo === decB.signo) return ceroConSigno(formato, decA.signo);
    return ceroConSigno(formato, modo === 'hacia-menos-infinito' ? 1 : 0);
  }
  if (decA.clase === 'cero') return decB.patron;
  if (decB.clase === 'cero') return decA.patron;

  const expA = decA.exponenteDeBit ?? 0;
  const expB = decB.exponenteDeBit ?? 0;
  const eA = expA + longitudEnBits(decA.significando) - 1;
  const eB = expB + longitudEnBits(decB.significando) - 1;

  // Ordenar para que `mayor` tenga exponente dominante >= `menor`.
  const [mayor, expMayor, eMayor, menor, expMenor, eMenor] =
    eA >= eB ? [decA, expA, eA, decB, expB, eB] : [decB, expB, eB, decA, expA, eA];

  const mismoSigno = mayor.signo === menor.signo;

  if (eMayor - eMenor > formato.precision + 2) {
    const sMayor = mayor.significando << 3n;
    const expBase = expMayor - 3;
    const sig = mismoSigno ? sMayor : sMayor - 1n;
    return redondearExacto(formato, mayor.signo, sig, expBase, true, modo, subnormales).patron;
  }

  const expBase = Math.min(expMayor, expMenor);
  const sMayor = mayor.significando << BigInt(expMayor - expBase);
  const sMenor = menor.significando << BigInt(expMenor - expBase);

  if (mismoSigno) {
    return redondearExacto(formato, mayor.signo, sMayor + sMenor, expBase, false, modo, subnormales).patron;
  }

  if (sMayor === sMenor) {
    return ceroConSigno(formato, modo === 'hacia-menos-infinito' ? 1 : 0);
  }

  const [signoRes, diff] = sMayor > sMenor ? [mayor.signo, sMayor - sMenor] : [menor.signo, sMenor - sMayor];
  return redondearExacto(formato, signoRes, diff, expBase, false, modo, subnormales).patron;
}

export function sumarFlotantes(
  formato: FormatoFlotante,
  a: bigint,
  b: bigint,
  modo: ModoDeRedondeo,
  subnormales = true,
): bigint {
  return sumarInterno(formato, a, b, modo, subnormales);
}

export function restarFlotantes(
  formato: FormatoFlotante,
  a: bigint,
  b: bigint,
  modo: ModoDeRedondeo,
  subnormales = true,
): bigint {
  const bNegado = patronDe(b, formato.anchura) ^ formato.bitSigno;
  const decA = decodificarFlotante(formato, a);
  const decB = decodificarFlotante(formato, b);
  const nan = propagarNan(formato, decA, decB);
  if (nan !== null) return nan;
  return sumarInterno(formato, a, bNegado, modo, subnormales);
}

export function multiplicarFlotantes(
  formato: FormatoFlotante,
  a: bigint,
  b: bigint,
  modo: ModoDeRedondeo,
  subnormales = true,
): bigint {
  const decA = normalizarEntrada(formato, a, subnormales);
  const decB = normalizarEntrada(formato, b, subnormales);

  const nan = propagarNan(formato, decA, decB);
  if (nan !== null) return nan;

  const signo: 0 | 1 = decA.signo !== decB.signo ? 1 : 0;

  if (decA.clase === 'infinito' || decB.clase === 'infinito') {
    if (decA.clase === 'cero' || decB.clase === 'cero') return formato.nanCanonico;
    return infinitoConSigno(formato, signo);
  }
  if (decA.clase === 'cero' || decB.clase === 'cero') return ceroConSigno(formato, signo);

  const sig = decA.significando * decB.significando;
  const exp2 = (decA.exponenteDeBit ?? 0) + (decB.exponenteDeBit ?? 0);
  return redondearExacto(formato, signo, sig, exp2, false, modo, subnormales).patron;
}

export function dividirFlotantes(
  formato: FormatoFlotante,
  a: bigint,
  b: bigint,
  modo: ModoDeRedondeo,
  subnormales = true,
): bigint {
  const decA = normalizarEntrada(formato, a, subnormales);
  const decB = normalizarEntrada(formato, b, subnormales);

  const nan = propagarNan(formato, decA, decB);
  if (nan !== null) return nan;

  const signo: 0 | 1 = decA.signo !== decB.signo ? 1 : 0;

  if (decA.clase === 'infinito' && decB.clase === 'infinito') return formato.nanCanonico;
  if (decA.clase === 'cero' && decB.clase === 'cero') return formato.nanCanonico;
  if (decA.clase === 'infinito' || decB.clase === 'cero') return infinitoConSigno(formato, signo);
  if (decA.clase === 'cero' || decB.clase === 'infinito') return ceroConSigno(formato, signo);

  const bitsA = longitudEnBits(decA.significando);
  const bitsB = longitudEnBits(decB.significando);
  const k = Math.max(0, formato.precision + 2 + bitsB - bitsA);
  const numerador = decA.significando << BigInt(k);
  const cociente = numerador / decB.significando;
  const resto = numerador % decB.significando;
  const exp2 = (decA.exponenteDeBit ?? 0) - (decB.exponenteDeBit ?? 0) - k;
  return redondearExacto(formato, signo, cociente, exp2, resto !== 0n, modo, subnormales).patron;
}

export type OrdenFlotante = 'menor' | 'igual' | 'mayor' | 'desordenado';

export function compararFlotantes(formato: FormatoFlotante, a: bigint, b: bigint): OrdenFlotante {
  const decA = decodificarFlotante(formato, a);
  const decB = decodificarFlotante(formato, b);
  if (decA.clase === 'nan' || decB.clase === 'nan') return 'desordenado';
  if (decA.clase === 'cero' && decB.clase === 'cero') return 'igual';
  if (decA.signo !== decB.signo) return decA.signo === 1 ? 'menor' : 'mayor';
  const magA = decA.patron & ~formato.bitSigno;
  const magB = decB.patron & ~formato.bitSigno;
  if (magA === magB) return 'igual';
  if (decA.signo === 0) return magA < magB ? 'menor' : 'mayor';
  return magA > magB ? 'menor' : 'mayor';
}

/** Siguiente (direccion = 1) o anterior (direccion = -1) flotante representable. */
export function siguienteRepresentable(
  formato: FormatoFlotante,
  patronBruto: bigint,
  direccion: 1 | -1,
): bigint {
  const dec = decodificarFlotante(formato, patronBruto);
  if (dec.clase === 'nan') return dec.patron;
  if (dec.clase === 'infinito') {
    if (dec.signo === 0 && direccion === 1) return dec.patron;
    if (dec.signo === 1 && direccion === -1) return dec.patron;
    return (dec.signo === 1 ? formato.bitSigno : 0n) | formato.maxFinitoPositivo;
  }
  if (dec.clase === 'cero') {
    return direccion === 1 ? 1n : formato.bitSigno | 1n;
  }
  const haciaFuera = (dec.signo === 0 && direccion === 1) || (dec.signo === 1 && direccion === -1);
  const mag = dec.patron & ~formato.bitSigno;
  if (haciaFuera) {
    return (dec.signo === 1 ? formato.bitSigno : 0n) | (mag + 1n);
  }
  if (mag === 1n) return ceroConSigno(formato, dec.signo);
  return (dec.signo === 1 ? formato.bitSigno : 0n) | (mag - 1n);
}

/** Convierte un racional decimal entero × 10^(-decimales) en cadena con coma española. */
function formatearRacionalDecimal(negativo: boolean, numeradorAbs: bigint, decimales: number): string {
  if (numeradorAbs === 0n) return negativo ? '−0' : '0';
  const prefijo = negativo ? '−' : '';
  const texto = numeradorAbs.toString();
  if (decimales <= 0) {
    return `${prefijo}${texto}${'0'.repeat(-decimales)}`;
  }
  if (texto.length <= decimales) {
    const fraccion = `${'0'.repeat(decimales - texto.length)}${texto}`.replace(/0+$/u, '');
    return fraccion === '' ? `${prefijo}0` : `${prefijo}0,${fraccion}`;
  }
  const corte = texto.length - decimales;
  const entera = texto.slice(0, corte);
  const fraccion = texto.slice(corte).replace(/0+$/u, '');
  return fraccion === '' ? `${prefijo}${entera}` : `${prefijo}${entera},${fraccion}`;
}

function potenciaDeDiezExacta(
  sig: bigint,
  exp2: number,
): { readonly num: bigint; readonly decimales: number } {
  let m = sig;
  let e = exp2;
  while (e < 0 && (m & 1n) === 0n) {
    m >>= 1n;
    e += 1;
  }
  if (e >= 0) return { num: m << BigInt(e), decimales: 0 };
  const k = -e;
  return { num: m * 5n ** BigInt(k), decimales: k };
}

/** El valor exacto que guarda un patrón IEEE 754, con todas sus cifras decimales. */
export function decimalExacto(formato: FormatoFlotante, patronBruto: bigint): string {
  const dec = decodificarFlotante(formato, patronBruto);
  switch (dec.clase) {
    case 'nan':
      return dec.nanSenalizador ? 'sNaN' : 'qNaN';
    case 'infinito':
      return dec.signo === 1 ? '−∞' : '+∞';
    case 'cero':
      return dec.signo === 1 ? '−0' : '0';
    case 'subnormal':
    case 'normal': {
      const { num, decimales } = potenciaDeDiezExacta(dec.significando, dec.exponenteDeBit ?? 0);
      return formatearRacionalDecimal(dec.signo === 1, num, decimales);
    }
  }
}

/** Valor exacto de 1 ULP en la ventana donde vive este número. */
export function ulpDe(formato: FormatoFlotante, patronBruto: bigint): string {
  const dec = decodificarFlotante(formato, patronBruto);
  if (dec.clase === 'nan' || dec.clase === 'infinito') return 'no aplica';
  const expBit = dec.clase === 'cero' ? formato.eMin - formato.bitsFraccion : (dec.exponenteDeBit ?? 0);
  const { num, decimales } = potenciaDeDiezExacta(1n, expBit);
  return formatearRacionalDecimal(false, num, decimales);
}

interface DecimalAnalizado {
  readonly signo: 0 | 1;
  readonly especial: 'inf' | 'nan' | null;
  readonly digitos: bigint;
  readonly exp10: number;
}

const PATRON_DECIMAL = /^([+\-−])?(?:(\d+)(?:[.,](\d*))?|[.,](\d+))(?:e([+\-−]?\d+))?$/iu;

function analizarDecimal(texto: string): DecimalAnalizado | null {
  const limpio = texto.trim().replaceAll('_', '').replaceAll(' ', '');
  if (limpio === '') return null;
  const minuscula = limpio.toLowerCase();
  if (minuscula === 'nan' || minuscula === '+nan' || minuscula === '-nan' || minuscula === '−nan') {
    return {
      signo: minuscula.startsWith('-') || minuscula.startsWith('−') ? 1 : 0,
      especial: 'nan',
      digitos: 0n,
      exp10: 0,
    };
  }
  if (
    minuscula === 'inf' ||
    minuscula === '+inf' ||
    minuscula === 'infinity' ||
    minuscula === '+infinity' ||
    minuscula === '∞' ||
    minuscula === '+∞'
  ) {
    return { signo: 0, especial: 'inf', digitos: 0n, exp10: 0 };
  }
  if (
    minuscula === '-inf' ||
    minuscula === '−inf' ||
    minuscula === '-infinity' ||
    minuscula === '−infinity' ||
    minuscula === '-∞' ||
    minuscula === '−∞'
  ) {
    return { signo: 1, especial: 'inf', digitos: 0n, exp10: 0 };
  }

  const m = PATRON_DECIMAL.exec(limpio);
  if (m === null) return null;
  const signo: 0 | 1 = m[1] === '-' || m[1] === '−' ? 1 : 0;
  const entera = m[2] ?? '';
  const frac = m[3] ?? m[4] ?? '';
  const expTexto = m[5];
  const expExplicito = expTexto === undefined ? 0 : Number(expTexto.replace('−', '-'));
  if (!Number.isSafeInteger(expExplicito)) return null;

  const crudo = `${entera}${frac}`.replace(/^0+/u, '');
  if (crudo === '') return { signo, especial: null, digitos: 0n, exp10: 0 };
  const sinCerosFinales = crudo.replace(/0+$/u, '');
  const cerosQuitados = crudo.length - sinCerosFinales.length;
  return {
    signo,
    especial: null,
    digitos: BigInt(sinCerosFinales),
    exp10: expExplicito - frac.length + cerosQuitados,
  };
}

/** Convierte un texto decimal exacto al patrón IEEE 754 redondeado según `modo`. */
export function codificarDecimal(
  formato: FormatoFlotante,
  texto: string,
  modo: ModoDeRedondeo,
  subnormales = true,
): bigint | null {
  const analizado = analizarDecimal(texto);
  if (analizado === null) return null;
  if (analizado.especial === 'nan') {
    return (analizado.signo === 1 ? formato.bitSigno : 0n) | formato.nanCanonico;
  }
  if (analizado.especial === 'inf') {
    return infinitoConSigno(formato, analizado.signo);
  }
  if (analizado.digitos === 0n) {
    return ceroConSigno(formato, analizado.signo);
  }

  const cifras = analizado.digitos.toString().length;
  const ordenDecimal = cifras - 1 + analizado.exp10;
  // Cotas seguras para evitar potencias gigantes de 5 en exponentes extremos.
  if (ordenDecimal > 400) {
    return desbordeConSigno(formato, analizado.signo, modo);
  }
  if (ordenDecimal < -400) {
    return redondearExacto(formato, analizado.signo, 1n, -2000, true, modo, subnormales).patron;
  }

  let numerador: bigint;
  let denominador: bigint;
  if (analizado.exp10 >= 0) {
    numerador = analizado.digitos * 5n ** BigInt(analizado.exp10);
    denominador = 1n;
  } else {
    numerador = analizado.digitos;
    denominador = 5n ** BigInt(-analizado.exp10);
  }

  const bitsNum = longitudEnBits(numerador);
  const bitsDen = longitudEnBits(denominador);
  const k = Math.max(0, formato.precision + 3 + bitsDen - bitsNum);
  const numDesplazado = numerador << BigInt(k);
  const cociente = numDesplazado / denominador;
  const resto = numDesplazado % denominador;
  const exp2 = analizado.exp10 - k;
  return redondearExacto(formato, analizado.signo, cociente, exp2, resto !== 0n, modo, subnormales).patron;
}

/** Diferencia exacta (valor guardado − decimal escrito) formateada con signo. */
export function errorDecimal(
  formato: FormatoFlotante,
  textoOriginal: string,
  patronBruto: bigint,
): string | null {
  const analizado = analizarDecimal(textoOriginal);
  const dec = decodificarFlotante(formato, patronBruto);
  if (analizado?.especial !== null) return null;
  if (dec.clase === 'nan' || dec.clase === 'infinito') return null;

  const cifras = analizado.digitos === 0n ? 1 : analizado.digitos.toString().length;
  if (Math.abs(cifras - 1 + analizado.exp10) > 400) return null;

  const guardado =
    dec.clase === 'cero'
      ? { num: 0n, decimales: 0 }
      : potenciaDeDiezExacta(dec.significando, dec.exponenteDeBit ?? 0);
  const decOrig = Math.max(0, -analizado.exp10);
  const numOrig =
    analizado.exp10 > 0 ? analizado.digitos * 10n ** BigInt(analizado.exp10) : analizado.digitos;

  const comun = Math.max(guardado.decimales, decOrig);
  const gEscalado = guardado.num * 10n ** BigInt(comun - guardado.decimales);
  const oEscalado = numOrig * 10n ** BigInt(comun - decOrig);
  const valorGuardado = dec.signo === 1 ? -gEscalado : gEscalado;
  const valorOrig = analizado.signo === 1 ? -oEscalado : oEscalado;
  const diff = valorGuardado - valorOrig;
  if (diff === 0n) return '0';
  const cuerpo = formatearRacionalDecimal(false, diff < 0n ? -diff : diff, comun);
  return diff > 0n ? `+${cuerpo}` : `−${cuerpo}`;
}

export interface PasoDeOperacionFlotante {
  readonly etapa: 'desempaquetar' | 'alinear' | 'operar' | 'normalizar' | 'redondear' | 'empaquetar';
  readonly titulo: string;
  readonly detalle: string;
}

export interface TrazaFlotante {
  readonly resultado: bigint;
  readonly pasos: readonly PasoDeOperacionFlotante[];
}

/** Produce la traza paso a paso de una operación IEEE 754 (siempre coincidiendo con el cálculo exacto). */
export function operarConPasos(
  formato: FormatoFlotante,
  operacion: OperacionFlotante,
  a: bigint,
  b: bigint,
  modo: ModoDeRedondeo,
  subnormales = true,
): TrazaFlotante {
  const resultado =
    operacion === 'sumar'
      ? sumarFlotantes(formato, a, b, modo, subnormales)
      : operacion === 'restar'
        ? restarFlotantes(formato, a, b, modo, subnormales)
        : operacion === 'multiplicar'
          ? multiplicarFlotantes(formato, a, b, modo, subnormales)
          : dividirFlotantes(formato, a, b, modo, subnormales);

  const decA = normalizarEntrada(formato, a, subnormales);
  const decB = normalizarEntrada(formato, b, subnormales);
  const decRes = decodificarFlotante(formato, resultado);

  const pasoDesempaquetar: PasoDeOperacionFlotante = {
    etapa: 'desempaquetar',
    titulo: 'Desempaquetar signo, exponente y significando',
    detalle: `A es ${decA.clase} (signo ${decA.signo}, exponente ${decA.exponenteReal ?? 'especial'}, bit oculto ${decA.bitOculto}); B es ${decB.clase} (signo ${decB.signo}, exponente ${decB.exponenteReal ?? 'especial'}, bit oculto ${decB.bitOculto}).`,
  };

  if (
    decA.clase === 'nan' ||
    decB.clase === 'nan' ||
    decA.clase === 'infinito' ||
    decB.clase === 'infinito' ||
    decA.clase === 'cero' ||
    decB.clase === 'cero'
  ) {
    return {
      resultado,
      pasos: [
        pasoDesempaquetar,
        {
          etapa: 'operar',
          titulo: 'Aplicar la regla de casos especiales de IEEE 754',
          detalle: `Uno de los operandos es cero, infinito o \`NaN\`, así que IEEE 754 fija directamente el resultado como \`${decimalExacto(formato, resultado)}\`.`,
        },
        {
          etapa: 'empaquetar',
          titulo: 'Empaquetar los campos finales',
          detalle: `Queda signo ${decRes.signo}, exponente bruto ${decRes.exponenteBruto} y fracción \`0x${decRes.fraccion.toString(16).toUpperCase()}\`.`,
        },
      ],
    };
  }

  const eA = decA.exponenteReal ?? 0;
  const eB = decB.exponenteReal ?? 0;
  const pasos: PasoDeOperacionFlotante[] = [pasoDesempaquetar];

  if (operacion === 'sumar' || operacion === 'restar') {
    const diferencia = Math.abs(eA - eB);
    pasos.push({
      etapa: 'alinear',
      titulo: 'Alinear exponentes y calcular bits de guarda y pegajoso',
      detalle:
        diferencia === 0
          ? `Los dos operandos comparten ventana (exponente ${eA}), así que no hay que desplazar ningún significando.`
          : `El exponente mayor es ${Math.max(eA, eB)} y el menor es ${Math.min(eA, eB)}: el significando pequeño se desplaza ${diferencia} ${diferencia === 1 ? 'posición' : 'posiciones'} a la derecha guardando lo que cae en los bits de guarda y pegajoso.`,
    });
    pasos.push({
      etapa: 'operar',
      titulo: operacion === 'sumar' ? 'Sumar significandos alineados' : 'Restar significandos alineados',
      detalle: `Se combinan los significandos de ${formato.precision} bits exactos con sus signos efectivos.`,
    });
  } else if (operacion === 'multiplicar') {
    pasos.push({
      etapa: 'operar',
      titulo: 'Multiplicar significandos y sumar exponentes',
      detalle: `El signo sale de ${decA.signo} XOR ${decB.signo} = ${decA.signo !== decB.signo ? 1 : 0}; el exponente tentativo es ${eA} + ${eB} = ${eA + eB}, y el producto exacto tiene hasta ${2 * formato.precision} bits.`,
    });
  } else {
    pasos.push({
      etapa: 'operar',
      titulo: 'Dividir significandos y restar exponentes',
      detalle: `El signo sale de ${decA.signo} XOR ${decB.signo} = ${decA.signo !== decB.signo ? 1 : 0}; el exponente tentativo es ${eA} − ${eB} = ${eA - eB}, y el resto exacto marca el bit pegajoso.`,
    });
  }

  pasos.push({
    etapa: 'normalizar',
    titulo: 'Normalizar el significando y ajustar el exponente',
    detalle:
      decRes.clase === 'subnormal'
        ? `El exponente baja por debajo de ${formato.eMin}, así que el resultado entra en la zona subnormal sin bit oculto.`
        : decRes.clase === 'infinito'
          ? `El exponente supera el máximo ${formato.eMax} del formato.`
          : decRes.clase === 'cero'
            ? 'Los dos significandos se cancelan exactamente y queda cero.'
            : `El bit más alto se coloca en la posición ${formato.bitsFraccion} con exponente ${decRes.exponenteReal ?? 0}.`,
  });

  pasos.push({
    etapa: 'redondear',
    titulo: `Redondear en modo ${modo}`,
    detalle: `Con el modo ${modo}, los bits de guarda y pegajoso deciden si la fracción se queda o sube 1 ULP.`,
  });

  pasos.push({
    etapa: 'empaquetar',
    titulo: 'Empaquetar los tres campos del resultado',
    detalle: `El patrón final vale \`${decimalExacto(formato, resultado)}\` (signo ${decRes.signo}, exponente bruto ${decRes.exponenteBruto}, fracción \`0x${decRes.fraccion.toString(16).toUpperCase()}\`).`,
  });

  return { resultado, pasos };
}
