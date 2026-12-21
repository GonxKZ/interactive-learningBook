/**
 * Lo que dice C23 de la cuenta que hay en la mesa: la expresión de C que más se parece a la instrucción, su
 * tipo, su valor y si está definida, la decide la implementación o es comportamiento indefinido.
 *
 * El valor lo calcula `lenguaje.ts`, que está contrastado con GCC, Clang y UBSan. Aquí solo se elige la
 * expresión y se cuenta el resultado.
 */
import { decimal, leer, potenciaDeDos, type Signo } from '../comun/bits.ts';
import type { OperacionDeEnteros } from './cuenta.ts';
import {
  conversionHabitual,
  convertir,
  evaluarBinaria,
  evaluarUnaria,
  promover,
  tipoC,
  type AnchuraC,
  type Conversion,
  type Evaluacion,
  type NombreDeTipo,
  type Operando,
  type OperadorBinario,
  type Regla,
  type TipoC,
  type Veredicto,
} from './lenguaje.ts';

export interface VeredictoC {
  readonly expresion: string;
  /** `null` si C no tiene un operador que haga esto. */
  readonly tipo: NombreDeTipo | null;
  /** `null` si el comportamiento es indefinido o no hay operador. */
  readonly valor: bigint | null;
  readonly veredicto: Veredicto | 'sin-operador';
  readonly regla: Regla | 'sin-operador';
  readonly explicacion: string;
}

export interface CuentaEnC {
  readonly operacion: OperacionDeEnteros;
  readonly anchura: AnchuraC;
  readonly anchuraResultado: AnchuraC;
  readonly a: bigint;
  readonly b: bigint;
  readonly signoA: Signo;
  readonly signoB: Signo;
}

const OPERADORES: Partial<Record<OperacionDeEnteros, OperadorBinario>> = {
  add: '+',
  sub: '-',
  cmp: '<',
  mul: '*',
  imul: '*',
  div: '/',
  idiv: '/',
  shl: '<<',
  shr: '>>',
  sar: '>>',
  and: '&',
  or: '|',
  xor: '^',
};

/** El valor como se escribiría en C, con el guion de resta y no con el signo menos tipográfico. */
const enC = ({ tipo, valor }: Operando): string => `(${tipo.nombre})${valor.toString()}`;

/** Por qué da eso. `valor` ya viene escrito para leerlo. */
function porQue(regla: Regla, tipo: TipoC, valor: string): string {
  switch (regla) {
    case 'cabe':
      return `La cuenta da ${valor}, que cabe en \`${tipo.nombre}\`.`;
    case 'modular':
      return `La cuenta exacta no cabe en \`${tipo.nombre}\`. Como no tiene signo, C se queda con el resto de dividirla entre ${potenciaDeDos(tipo.anchura)}, que es ${valor} (§6.2.5 ¶11).`;
    case 'desbordamiento':
      return `La cuenta exacta no cabe en \`${tipo.nombre}\`, que tiene signo. Es comportamiento indefinido (§6.5.1 ¶5): el compilador puede suponer que no pasa nunca.`;
    case 'division-entre-cero':
      return 'Dividir entre cero es comportamiento indefinido, con signo o sin él (§6.5.6 ¶6).';
    case 'cociente-no-cabe':
      return `El cociente no cabe en \`${tipo.nombre}\`, así que la división es comportamiento indefinido (§6.5.6 ¶7).`;
    case 'division':
      return `La división entera de C tira la parte decimal, o sea, se acerca al cero: da ${valor} (§6.5.6 ¶7).`;
    case 'cuenta-fuera':
      return `Solo se puede desplazar entre 0 y ${tipo.anchura - 1} posiciones. Con otra cuenta es comportamiento indefinido (§6.5.8 ¶3).`;
    case 'izquierda-negativo':
      return 'Desplazar a la izquierda un número negativo es comportamiento indefinido (§6.5.8 ¶4).';
    case 'izquierda-no-cabe':
      return `El resultado no cabe en \`${tipo.nombre}\`, así que es comportamiento indefinido (§6.5.8 ¶4).`;
    case 'derecha':
      return `Desplazar a la derecha un número que no es negativo está definido y da ${valor}.`;
    case 'derecha-negativo':
      return `Qué bits entran al desplazar a la derecha un número negativo lo decide cada compilador (§6.5.8 ¶5). GCC copia el bit de signo y da ${valor}.`;
    case 'bit-a-bit':
      return `La operación se hace bit a bit sobre \`${tipo.nombre}\` y da ${valor}.`;
    case 'comparacion':
      return valor === '1' ? 'La comparación es cierta y vale 1.' : 'La comparación es falsa y vale 0.';
    case 'conversion-cabe':
      return `El valor cabe en \`${tipo.nombre}\` y no cambia (§6.3.1.3 ¶1).`;
    case 'conversion-modular':
      return `El valor no cabe en \`${tipo.nombre}\`. Como no tiene signo, C le suma o le resta ${potenciaDeDos(tipo.anchura)} las veces que haga falta, y queda ${valor} (§6.3.1.3 ¶2).`;
    case 'conversion-implementacion':
      return `El valor no cabe en \`${tipo.nombre}\`, que tiene signo, y lo que queda lo decide cada compilador (§6.3.1.3 ¶3). GCC se queda con los bits de abajo: ${valor}.`;
  }
}

/** Qué hace C con los operandos antes de operar, si es que hace algo. */
function conversionesPrevias(a: Operando, b: Operando | null, desplaza: boolean): string {
  const tipos = b === null || desplaza ? [a] : [a, b];
  const estrechos = tipos.filter(({ tipo }) => promover(tipo).nombre !== tipo.nombre);
  if (b === null || desplaza) {
    return estrechos.length > 0 ? `Antes de operar, C convierte \`${a.tipo.nombre}\` en \`int\`. ` : '';
  }
  if (estrechos.length === tipos.length) return 'Antes de operar, C convierte los dos operandos en `int`. ';
  const comun = conversionHabitual(a.tipo, b.tipo);
  const cambia = tipos.find(({ tipo, valor }) => convertir(valor, comun).valor !== valor && tipo !== comun);
  if (cambia === undefined) return '';
  return `Al mezclar \`${a.tipo.nombre}\` y \`${b.tipo.nombre}\`, C convierte los dos en \`${comun.nombre}\`, y el ${decimal(cambia.valor)} pasa a ser ${decimal(convertir(cambia.valor, comun).valor)}. `;
}

function conversionDeTipo(cuenta: CuentaEnC): VeredictoC {
  const { operacion, anchura, anchuraResultado, a, signoA } = cuenta;
  const signo: Signo = operacion === 'movsx' ? 'con-signo' : operacion === 'movzx' ? 'sin-signo' : signoA;
  const origen: Operando = { tipo: tipoC(anchura, signo), valor: leer(a, anchura, signo) };
  const destino = tipoC(anchuraResultado, signo);
  const { valor, veredicto, regla }: Conversion = convertir(origen.valor, destino);
  return {
    expresion: `(${destino.nombre})${enC(origen)}`,
    tipo: destino.nombre,
    valor,
    veredicto,
    regla,
    explicacion: porQue(regla, destino, decimal(valor)),
  };
}

/** Con qué signo lee sus operandos cada instrucción, si es que le importa, y cuántos lee así. */
const LECTURA_DE_LA_INSTRUCCION: Partial<Record<OperacionDeEnteros, readonly [Signo, 1 | 2]>> = {
  mul: ['sin-signo', 2],
  div: ['sin-signo', 2],
  shr: ['sin-signo', 1],
  imul: ['con-signo', 2],
  idiv: ['con-signo', 2],
  sar: ['con-signo', 1],
};

/** Aviso cuando la instrucción elegida y los tipos de C leen números distintos en los mismos bits. */
function desacuerdo({ operacion, anchura, a, b }: CuentaEnC, opA: Operando, opB: Operando): string {
  const lectura = LECTURA_DE_LA_INSTRUCCION[operacion];
  if (lectura === undefined) return '';
  const [signo, cuantos] = lectura;
  const igual =
    leer(a, anchura, signo) === opA.valor && (cuantos === 1 || leer(b, anchura, signo) === opB.valor);
  if (igual) return '';
  return ` Ojo: ${operacion.toUpperCase()} lee estos bits ${signo === 'con-signo' ? 'con signo' : 'sin signo'} y los tipos de C, al revés. No están haciendo la misma cuenta.`;
}

/** Lo que dice C23 de la cuenta. No depende de por dónde vayan los pasos: el lenguaje no los conoce. */
export function veredictoEnC(cuenta: CuentaEnC): VeredictoC {
  const { operacion, anchura, a, b, signoA, signoB } = cuenta;
  if (operacion === 'rol' || operacion === 'ror') {
    return {
      expresion: operacion === 'rol' ? 'a << n | a >> (N - n)' : 'a >> n | a << (N - n)',
      tipo: null,
      valor: null,
      veredicto: 'sin-operador',
      regla: 'sin-operador',
      explicacion:
        'C no tiene un operador para rotar. Se escribe con dos desplazamientos de un tipo sin signo, y GCC y Clang lo convierten en una sola instrucción.',
    };
  }
  if (operacion === 'movsx' || operacion === 'movzx' || operacion === 'truncar') {
    return conversionDeTipo(cuenta);
  }
  const opA: Operando = { tipo: tipoC(anchura, signoA), valor: leer(a, anchura, signoA) };
  const opB: Operando = { tipo: tipoC(anchura, signoB), valor: leer(b, anchura, signoB) };
  const operador = OPERADORES[operacion];
  const simbolo = operador ?? (operacion === 'neg' ? '-' : '~');
  const evaluacion: Evaluacion =
    operador === undefined
      ? evaluarUnaria(operacion === 'neg' ? '-' : '~', opA)
      : evaluarBinaria(operador, opA, opB);
  const desplaza = simbolo === '<<' || simbolo === '>>';
  const { tipo, valor, veredicto, regla } = evaluacion;
  return {
    expresion: operador === undefined ? `${simbolo}${enC(opA)}` : `${enC(opA)} ${simbolo} ${enC(opB)}`,
    tipo: tipo.nombre,
    valor,
    veredicto,
    regla,
    explicacion:
      conversionesPrevias(opA, operador === undefined ? null : opB, desplaza) +
      porQue(regla, tipo, valor === null ? '' : decimal(valor)) +
      desacuerdo(cuenta, opA, opB),
  };
}
