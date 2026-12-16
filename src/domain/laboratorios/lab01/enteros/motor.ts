/**
 * Motor de la mesa `enteros` del laboratorio 1.
 *
 * Muestra los mismos bits leídos a la vez sin signo, en complemento a dos, como registro x86-64 con
 * sus cuatro banderas (CF, OF, SF, ZF) y como expresión de C23 con sus promociones y conversiones.
 * Sumar, restar, comparar y negar avanzan bit a bit llevando el acarreo; desplazar y rotar avanzan
 * posición a posición. Cualquier operación se puede completar además de un golpe.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  binarioAgrupado,
  bitDe,
  decimal,
  hexadecimal,
  leer,
  leerConSigno,
  leerLiteral,
  mascara,
  maximo,
  minimo,
  patronDe,
  type Signo,
} from '../comun/bits.ts';
import {
  convertir,
  evaluarBinaria,
  evaluarUnaria,
  promover,
  tipoC,
  type AnchuraC,
  type Evaluacion,
  type NombreDeTipo,
  type Regla,
  type Veredicto,
} from './lenguaje.ts';
import {
  INSTRUCCIONES,
  cuentaEfectiva,
  ejecutar,
  menorConSigno,
  menorSinSigno,
  type Bandera,
  type Banderas,
  type Instruccion,
} from './maquina.ts';

export type OperacionDeEnteros = Instruccion | 'truncar';

export const OPERACIONES_DE_ENTEROS: readonly OperacionDeEnteros[] = [...INSTRUCCIONES, 'truncar'];

export type FaseDeEnteros = 'preparado' | 'sumando-bits' | 'desplazando' | 'terminado';

export interface ConfiguracionDeEnteros {
  readonly anchura: AnchuraC;
  readonly hasta?: AnchuraC;
  readonly operacion: OperacionDeEnteros;
  readonly a: bigint;
  readonly b: bigint;
  readonly signoA: Signo;
  readonly signoB: Signo;
}

export interface VeredictoC {
  readonly expresion: string;
  readonly tipoResultado: NombreDeTipo | 'sin operador en C';
  readonly valor: bigint | null;
  readonly veredicto: Veredicto | 'sin-operador';
  readonly regla: Regla | 'rotacion-en-c';
  readonly promovido: boolean;
  readonly explicacion: string;
}

export interface EstadoDeEnteros {
  readonly anchura: AnchuraC;
  readonly anchuraResultado: AnchuraC;
  readonly operacion: OperacionDeEnteros;
  readonly a: bigint;
  readonly b: bigint;
  readonly signoA: Signo;
  readonly signoB: Signo;
  readonly fase: FaseDeEnteros;
  /** En suma/resta bit a bit, siguiente bit por sumar (0..anchura). En desplazamientos, pasos hechos. */
  readonly bitActual: number;
  readonly acarreoActual: 0 | 1;
  readonly acarreoPenultimo: 0 | 1;
  readonly sumaParcial: bigint;
  /** Patrón intermedio mientras un desplazamiento o rotación avanza paso a paso. */
  readonly desplazamientoParcial: bigint;
  readonly ultimoBitSalido: 0 | 1;
  readonly resultado: bigint | null;
  readonly alto: bigint | null;
  readonly banderasAntes: Banderas;
  readonly banderas: Banderas;
  readonly excepcion: boolean;
  readonly veredictoC: VeredictoC;
}

export type AccionDeEnteros =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'completar' }
  | { readonly tipo: 'reiniciar' }
  | { readonly tipo: 'alternar-bit'; readonly operando: 'a' | 'b'; readonly posicion: number }
  | { readonly tipo: 'escribir'; readonly operando: 'a' | 'b'; readonly texto: string }
  | {
      readonly tipo: 'cambiar-operacion';
      readonly operacion: OperacionDeEnteros;
      readonly hasta?: AnchuraC;
    }
  | { readonly tipo: 'cambiar-signo'; readonly operando: 'a' | 'b'; readonly signo: Signo };

export type SucesoDeEnteros =
  | {
      readonly tipo: 'invertir-complemento';
      readonly operando: 'a' | 'b';
      readonly original: bigint;
      readonly invertido: bigint;
      readonly anchura: AnchuraC;
    }
  | {
      readonly tipo: 'sumar-bit';
      readonly posicion: number;
      readonly bitX: 0 | 1;
      readonly bitY: 0 | 1;
      readonly acarreoEntra: 0 | 1;
      readonly bitResultado: 0 | 1;
      readonly acarreoSale: 0 | 1;
      readonly finalizado: boolean;
    }
  | {
      readonly tipo: 'desplazar-paso';
      readonly operacion: 'shl' | 'shr' | 'sar' | 'rol' | 'ror';
      readonly paso: number;
      readonly total: number;
      readonly bitSalido: 0 | 1;
      readonly valor: bigint;
      readonly anchura: AnchuraC;
    }
  | {
      readonly tipo: 'operacion-terminada';
      readonly operacion: OperacionDeEnteros;
      readonly anchura: AnchuraC;
      readonly anchuraResultado: AnchuraC;
      readonly resultado: bigint | null;
      readonly alto: bigint | null;
      readonly excepcion: boolean;
      readonly banderas: Banderas;
    }
  | {
      readonly tipo: 'bit-alternado';
      readonly operando: 'a' | 'b';
      readonly posicion: number;
      readonly nuevoBit: 0 | 1;
      readonly patron: bigint;
      readonly anchura: AnchuraC;
    }
  | {
      readonly tipo: 'operando-escrito';
      readonly operando: 'a' | 'b';
      readonly patron: bigint;
      readonly anchura: AnchuraC;
    }
  | {
      readonly tipo: 'operacion-cambiada';
      readonly operacion: OperacionDeEnteros;
      readonly anchura: AnchuraC;
      readonly anchuraResultado: AnchuraC;
    }
  | {
      readonly tipo: 'signo-cambiado';
      readonly operando: 'a' | 'b';
      readonly tipoNuevo: NombreDeTipo;
    }
  | { readonly tipo: 'reiniciado'; readonly operacion: OperacionDeEnteros }
  | { readonly tipo: 'accion-no-procede'; readonly motivo: string };

const BANDERAS_INICIALES: Banderas = { cf: 0, of: 0, sf: 0, zf: 0 };

const NOMBRES_OPERACION: Readonly<Record<OperacionDeEnteros, string>> = {
  add: 'ADD (sumar)',
  sub: 'SUB (restar)',
  cmp: 'CMP (comparar)',
  neg: 'NEG (negar)',
  not: 'NOT (invertir bits)',
  and: 'AND (y bit a bit)',
  or: 'OR (o bit a bit)',
  xor: 'XOR (o exclusivo)',
  mul: 'MUL (multiplicar sin signo)',
  imul: 'IMUL (multiplicar con signo)',
  div: 'DIV (dividir sin signo)',
  idiv: 'IDIV (dividir con signo)',
  shl: 'SHL (desplazar a la izquierda)',
  shr: 'SHR (desplazar lógico a la derecha)',
  sar: 'SAR (desplazar aritmético a la derecha)',
  rol: 'ROL (rotar a la izquierda)',
  ror: 'ROR (rotar a la derecha)',
  movsx: 'MOVSX (extender con signo)',
  movzx: 'MOVZX (extender con ceros)',
  truncar: 'Truncar a menos bits',
};

function esSumaBitABit(operacion: OperacionDeEnteros): boolean {
  return operacion === 'add' || operacion === 'sub' || operacion === 'cmp' || operacion === 'neg';
}

function usaComplemento(operacion: OperacionDeEnteros): boolean {
  return operacion === 'sub' || operacion === 'cmp' || operacion === 'neg';
}

function esDesplazamientoORotacion(
  operacion: OperacionDeEnteros,
): operacion is 'shl' | 'shr' | 'sar' | 'rol' | 'ror' {
  return (
    operacion === 'shl' ||
    operacion === 'shr' ||
    operacion === 'sar' ||
    operacion === 'rol' ||
    operacion === 'ror'
  );
}

function esUnaria(operacion: OperacionDeEnteros): boolean {
  return (
    operacion === 'neg' ||
    operacion === 'not' ||
    operacion === 'movsx' ||
    operacion === 'movzx' ||
    operacion === 'truncar'
  );
}

function anchuraDestinoValida(
  operacion: OperacionDeEnteros,
  anchura: AnchuraC,
  hasta: AnchuraC | undefined,
): AnchuraC | null {
  if (operacion === 'movsx' || operacion === 'movzx') {
    const elegida = hasta ?? (anchura === 8 ? 32 : anchura === 16 ? 32 : anchura === 32 ? 64 : null);
    return elegida !== null && elegida > anchura ? elegida : null;
  }
  if (operacion === 'truncar') {
    const elegida = hasta ?? (anchura === 64 ? 32 : anchura === 32 ? 8 : anchura === 16 ? 8 : null);
    return elegida !== null && elegida < anchura ? elegida : null;
  }
  return anchura;
}

function textoBandera(valor: Bandera): string {
  return valor === 'indefinida' ? 'indefinida' : String(valor);
}

function explicarReglaC(evaluacion: Evaluacion, promovido: boolean, tipoA: NombreDeTipo): string {
  const { tipo, valor, regla } = evaluacion;
  const val = valor === null ? '' : decimal(valor);
  switch (regla) {
    case 'cabe':
      return promovido
        ? `C23 promueve ${tipoA} a ${tipo.nombre} antes de operar, así que el resultado ${val} cabe sin desbordar.`
        : `El resultado ${val} cabe en ${tipo.nombre} y está definido por la norma.`;
    case 'modular':
      return `En ${tipo.nombre} la aritmética es módulo 2^${tipo.anchura} (§6.2.5 ¶9): el resultado queda en ${val}.`;
    case 'desbordamiento':
      return `El resultado sale del rango de ${tipo.nombre}: en C23 es conducta indefinida (§6.5 ¶5).`;
    case 'division-entre-cero':
      return 'Dividir entre cero es conducta indefinida en C23 (§6.5.6 ¶5), con o sin signo.';
    case 'cociente-no-cabe':
      return `El cociente no cabe en ${tipo.nombre}: en C23 dividir el mínimo entre −1 es conducta indefinida (§6.5.6 ¶6).`;
    case 'division':
      return `La división entera trunca hacia cero y da ${val} en ${tipo.nombre}.`;
    case 'cuenta-fuera':
      return `La cuenta de desplazamiento es negativa o al menos ${tipo.anchura}: conducta indefinida en C23 (§6.5.8 ¶3).`;
    case 'izquierda-negativo':
      return 'Desplazar a la izquierda un entero negativo con signo es conducta indefinida en C23 (§6.5.8 ¶4).';
    case 'izquierda-no-cabe':
      return `El valor desplazado a la izquierda no cabe en ${tipo.nombre}: conducta indefinida en C23 (§6.5.8 ¶4).`;
    case 'derecha':
      return `El desplazamiento a la derecha de un valor no negativo está definido y da ${val} en ${tipo.nombre}.`;
    case 'derecha-negativo':
      return `Desplazar a la derecha un negativo con signo lo decide la implementación (§6.5.8 ¶5); GCC copia el bit de signo y da ${val}.`;
    case 'bit-a-bit':
      return `La operación bit a bit en ${tipo.nombre} está definida y produce ${val}.`;
    case 'comparacion':
      return `La comparación se evalúa en ${tipo.nombre} y devuelve ${val} (${valor === 1n ? 'verdadero' : 'falso'}).`;
    case 'conversion-cabe':
    case 'conversion-modular':
    case 'conversion-implementacion':
      return `La conversión da ${val} en ${tipo.nombre}.`;
  }
}

export function evaluarEnC(
  operacion: OperacionDeEnteros,
  anchura: AnchuraC,
  anchuraResultado: AnchuraC,
  a: bigint,
  b: bigint,
  signoA: Signo,
  signoB: Signo,
): VeredictoC {
  const tipoA = tipoC(anchura, signoA);
  const tipoB = tipoC(anchura, signoB);
  const valA = leer(a, anchura, signoA);
  const valB = leer(b, anchura, signoB);
  const opA = { tipo: tipoA, valor: valA };
  const opB = { tipo: tipoB, valor: valB };
  const promovido = promover(tipoA).nombre !== tipoA.nombre;

  if (operacion === 'rol' || operacion === 'ror') {
    const dir = operacion === 'rol' ? 'izquierda' : 'derecha';
    return {
      expresion: `rotar_${dir}((${tipoA.nombre})${decimal(valA)}, ${decimal(valB)})`,
      tipoResultado: 'sin operador en C',
      valor: null,
      veredicto: 'sin-operador',
      regla: 'rotacion-en-c',
      promovido: false,
      explicacion:
        'C23 no tiene operador de rotación: se escribe con dos desplazamientos sobre un tipo sin signo.',
    };
  }

  if (operacion === 'movsx' || operacion === 'movzx' || operacion === 'truncar') {
    const signoDestino: Signo =
      operacion === 'movsx' ? 'con-signo' : operacion === 'movzx' ? 'sin-signo' : signoA;
    const destino = tipoC(anchuraResultado, signoDestino);
    const origen =
      operacion === 'movsx'
        ? tipoC(anchura, 'con-signo')
        : operacion === 'movzx'
          ? tipoC(anchura, 'sin-signo')
          : tipoA;
    const valorOrigen = leer(a, anchura, origen.signo);
    const conv = convertir(valorOrigen, destino);
    const detalle =
      conv.regla === 'conversion-cabe'
        ? `${decimal(valorOrigen)} cabe en ${destino.nombre} y conserva su valor.`
        : conv.regla === 'conversion-modular'
          ? `Al convertir a ${destino.nombre}, C23 reduce módulo 2^${destino.anchura} y da ${decimal(conv.valor)}.`
          : `${decimal(valorOrigen)} no cabe en ${destino.nombre}: lo decide la implementación (§6.3.1.3 ¶3) y GCC devuelve ${decimal(conv.valor)}.`;
    return {
      expresion: `(${destino.nombre})(${origen.nombre})${decimal(valorOrigen)}`,
      tipoResultado: destino.nombre,
      valor: conv.valor,
      veredicto: conv.veredicto,
      regla: conv.regla,
      promovido: false,
      explicacion: detalle,
    };
  }

  let evaluacion: Evaluacion;
  let simbolo: string;
  switch (operacion) {
    case 'add':
      simbolo = '+';
      evaluacion = evaluarBinaria('+', opA, opB);
      break;
    case 'sub':
      simbolo = '-';
      evaluacion = evaluarBinaria('-', opA, opB);
      break;
    case 'cmp':
      simbolo = '<';
      evaluacion = evaluarBinaria('<', opA, opB);
      break;
    case 'mul':
    case 'imul':
      simbolo = '*';
      evaluacion = evaluarBinaria('*', opA, opB);
      break;
    case 'div':
    case 'idiv':
      simbolo = '/';
      evaluacion = evaluarBinaria('/', opA, opB);
      break;
    case 'shl':
      simbolo = '<<';
      evaluacion = evaluarBinaria('<<', opA, opB);
      break;
    case 'shr':
    case 'sar':
      simbolo = '>>';
      evaluacion = evaluarBinaria('>>', opA, opB);
      break;
    case 'and':
      simbolo = '&';
      evaluacion = evaluarBinaria('&', opA, opB);
      break;
    case 'or':
      simbolo = '|';
      evaluacion = evaluarBinaria('|', opA, opB);
      break;
    case 'xor':
      simbolo = '^';
      evaluacion = evaluarBinaria('^', opA, opB);
      break;
    case 'neg':
      simbolo = '-';
      evaluacion = evaluarUnaria('-', opA);
      break;
    case 'not':
      simbolo = '~';
      evaluacion = evaluarUnaria('~', opA);
      break;
  }

  const expresion = esUnaria(operacion)
    ? `${simbolo}((${tipoA.nombre})${decimal(valA)})`
    : `(${tipoA.nombre})${decimal(valA)} ${simbolo} (${tipoB.nombre})${decimal(valB)}`;

  const explicacion =
    operacion === 'cmp' && tipoA.signo !== tipoB.signo && anchura >= 32
      ? `Las conversiones habituales pasan ${decimal(valA)} (${tipoA.nombre}) y ${decimal(valB)} (${tipoB.nombre}) al tipo común unsigned, así que la comparación devuelve ${decimal(evaluacion.valor ?? 0n)}.`
      : explicarReglaC(evaluacion, promovido, tipoA.nombre);

  return {
    expresion,
    tipoResultado: evaluacion.tipo.nombre,
    valor: evaluacion.valor,
    veredicto: evaluacion.veredicto,
    regla: evaluacion.regla,
    promovido,
    explicacion,
  };
}

function crearEstadoInicial(
  anchura: AnchuraC,
  anchuraResultado: AnchuraC,
  operacion: OperacionDeEnteros,
  aBruto: bigint,
  bBruto: bigint,
  signoA: Signo,
  signoB: Signo,
): EstadoDeEnteros {
  const a = patronDe(aBruto, anchura);
  const b = patronDe(bBruto, anchura);
  const fase: FaseDeEnteros =
    operacion === 'add'
      ? 'sumando-bits'
      : esDesplazamientoORotacion(operacion) && cuentaEfectiva(anchura, b) > 0
        ? 'desplazando'
        : 'preparado';
  return {
    anchura,
    anchuraResultado,
    operacion,
    a,
    b,
    signoA,
    signoB,
    fase,
    bitActual: 0,
    acarreoActual: 0,
    acarreoPenultimo: 0,
    sumaParcial: 0n,
    desplazamientoParcial: a,
    ultimoBitSalido: 0,
    resultado: null,
    alto: null,
    banderasAntes: BANDERAS_INICIALES,
    banderas: BANDERAS_INICIALES,
    excepcion: false,
    veredictoC: evaluarEnC(operacion, anchura, anchuraResultado, a, b, signoA, signoB),
  };
}

function finalizarDeGolpe(estado: EstadoDeEnteros): {
  readonly estado: EstadoDeEnteros;
  readonly suceso: SucesoDeEnteros;
} {
  if (estado.operacion === 'truncar') {
    const resultado = patronDe(estado.a, estado.anchuraResultado);
    const siguiente: EstadoDeEnteros = {
      ...estado,
      fase: 'terminado',
      resultado,
      alto: null,
      banderas: estado.banderasAntes,
      excepcion: false,
    };
    return {
      estado: siguiente,
      suceso: {
        tipo: 'operacion-terminada',
        operacion: 'truncar',
        anchura: estado.anchura,
        anchuraResultado: estado.anchuraResultado,
        resultado,
        alto: null,
        excepcion: false,
        banderas: estado.banderasAntes,
      },
    };
  }
  const ej = ejecutar(
    estado.operacion,
    estado.anchura,
    estado.a,
    estado.b,
    estado.banderasAntes,
    estado.anchuraResultado,
  );
  const esBitABit = esSumaBitABit(estado.operacion);
  const esDesp = esDesplazamientoORotacion(estado.operacion);
  const totalDesp = esDesp ? cuentaEfectiva(estado.anchura, estado.b) : 0;
  const siguiente: EstadoDeEnteros = {
    ...estado,
    fase: 'terminado',
    bitActual: esBitABit ? estado.anchura : esDesp ? totalDesp : estado.bitActual,
    sumaParcial: esBitABit
      ? patronDe(ej.resultado ?? estado.a - estado.b, estado.anchura)
      : estado.sumaParcial,
    desplazamientoParcial: esDesp && ej.resultado !== null ? ej.resultado : estado.desplazamientoParcial,
    ultimoBitSalido: esDesp && ej.banderas.cf !== 'indefinida' ? ej.banderas.cf : estado.ultimoBitSalido,
    resultado: ej.resultado,
    alto: ej.alto,
    banderas: ej.banderas,
    excepcion: ej.excepcion,
  };
  return {
    estado: siguiente,
    suceso: {
      tipo: 'operacion-terminada',
      operacion: estado.operacion,
      anchura: estado.anchura,
      anchuraResultado: estado.anchuraResultado,
      resultado: ej.resultado,
      alto: ej.alto,
      excepcion: ej.excepcion,
      banderas: ej.banderas,
    },
  };
}

function avanzarPaso(estado: EstadoDeEnteros): Transicion<EstadoDeEnteros, SucesoDeEnteros> {
  if (estado.fase === 'terminado') {
    return {
      estado,
      sucesos: [
        {
          tipo: 'accion-no-procede',
          motivo: 'La operación ya ha terminado: cambia un bit, elige otra operación o reinicia.',
        },
      ],
    };
  }

  if (estado.fase === 'preparado' && usaComplemento(estado.operacion)) {
    const operando: 'a' | 'b' = estado.operacion === 'neg' ? 'a' : 'b';
    const original = operando === 'a' ? estado.a : estado.b;
    const invertido = ~original & mascara(estado.anchura);
    return {
      estado: {
        ...estado,
        fase: 'sumando-bits',
        bitActual: 0,
        acarreoActual: 1,
        acarreoPenultimo: 0,
        sumaParcial: 0n,
      },
      sucesos: [{ tipo: 'invertir-complemento', operando, original, invertido, anchura: estado.anchura }],
    };
  }

  if (estado.fase === 'sumando-bits') {
    const k = estado.bitActual;
    const x = estado.operacion === 'neg' ? 0n : estado.a;
    const yBase = estado.operacion === 'neg' ? estado.a : estado.b;
    const y = usaComplemento(estado.operacion) ? ~yBase & mascara(estado.anchura) : yBase;
    const bitX = bitDe(x, k);
    const bitY = bitDe(y, k);
    const suma = bitX + bitY + estado.acarreoActual;
    const bitResultado: 0 | 1 = (suma & 1) === 1 ? 1 : 0;
    const acarreoSale: 0 | 1 = suma >= 2 ? 1 : 0;
    const sumaParcial = estado.sumaParcial | (BigInt(bitResultado) << BigInt(k));
    const siguienteBit = k + 1;
    const finalizado = siguienteBit === estado.anchura;
    const acarreoPenultimo = k === estado.anchura - 2 ? acarreoSale : estado.acarreoPenultimo;

    if (!finalizado) {
      return {
        estado: {
          ...estado,
          bitActual: siguienteBit,
          acarreoActual: acarreoSale,
          acarreoPenultimo,
          sumaParcial,
        },
        sucesos: [
          {
            tipo: 'sumar-bit',
            posicion: k,
            bitX,
            bitY,
            acarreoEntra: estado.acarreoActual,
            bitResultado,
            acarreoSale,
            finalizado: false,
          },
        ],
      };
    }

    const cf: 0 | 1 = usaComplemento(estado.operacion) ? (acarreoSale === 1 ? 0 : 1) : acarreoSale;
    const of: 0 | 1 = acarreoPenultimo !== acarreoSale ? 1 : 0;
    const sf: 0 | 1 = bitDe(sumaParcial, estado.anchura - 1);
    const zf: 0 | 1 = sumaParcial === 0n ? 1 : 0;
    const banderas: Banderas = { cf, of, sf, zf };
    const resultado = estado.operacion === 'cmp' ? null : sumaParcial;
    const siguiente: EstadoDeEnteros = {
      ...estado,
      fase: 'terminado',
      bitActual: siguienteBit,
      acarreoActual: acarreoSale,
      acarreoPenultimo,
      sumaParcial,
      resultado,
      alto: null,
      banderas,
      excepcion: false,
    };
    return {
      estado: siguiente,
      sucesos: [
        {
          tipo: 'sumar-bit',
          posicion: k,
          bitX,
          bitY,
          acarreoEntra: estado.acarreoActual,
          bitResultado,
          acarreoSale,
          finalizado: true,
        },
        {
          tipo: 'operacion-terminada',
          operacion: estado.operacion,
          anchura: estado.anchura,
          anchuraResultado: estado.anchuraResultado,
          resultado,
          alto: null,
          excepcion: false,
          banderas,
        },
      ],
    };
  }

  if (estado.fase === 'desplazando' && esDesplazamientoORotacion(estado.operacion)) {
    const total = cuentaEfectiva(estado.anchura, estado.b);
    const paso = estado.bitActual + 1;
    const mask = mascara(estado.anchura);
    const actual = estado.desplazamientoParcial;
    let valor: bigint;
    let bitSalido: 0 | 1;
    switch (estado.operacion) {
      case 'shl':
        bitSalido = bitDe(actual, estado.anchura - 1);
        valor = (actual << 1n) & mask;
        break;
      case 'shr':
        bitSalido = bitDe(actual, 0);
        valor = actual >> 1n;
        break;
      case 'sar':
        bitSalido = bitDe(actual, 0);
        valor = (actual >> 1n) | (BigInt(bitDe(actual, estado.anchura - 1)) << BigInt(estado.anchura - 1));
        break;
      case 'rol':
        bitSalido = bitDe(actual, estado.anchura - 1);
        valor = ((actual << 1n) | BigInt(bitSalido)) & mask;
        break;
      case 'ror':
        bitSalido = bitDe(actual, 0);
        valor = (actual >> 1n) | (BigInt(bitSalido) << BigInt(estado.anchura - 1));
        break;
    }

    if (paso < total) {
      return {
        estado: {
          ...estado,
          bitActual: paso,
          desplazamientoParcial: valor,
          ultimoBitSalido: bitSalido,
        },
        sucesos: [
          {
            tipo: 'desplazar-paso',
            operacion: estado.operacion,
            paso,
            total,
            bitSalido,
            valor,
            anchura: estado.anchura,
          },
        ],
      };
    }

    const fin = finalizarDeGolpe(estado);
    return {
      estado: fin.estado,
      sucesos: [
        {
          tipo: 'desplazar-paso',
          operacion: estado.operacion,
          paso,
          total,
          bitSalido,
          valor,
          anchura: estado.anchura,
        },
        fin.suceso,
      ],
    };
  }

  const fin = finalizarDeGolpe(estado);
  return { estado: fin.estado, sucesos: [fin.suceso] };
}

function reducir(
  estado: EstadoDeEnteros,
  accion: AccionDeEnteros,
): Transicion<EstadoDeEnteros, SucesoDeEnteros> {
  switch (accion.tipo) {
    case 'paso':
      return avanzarPaso(estado);
    case 'completar': {
      if (estado.fase === 'terminado') {
        return {
          estado,
          sucesos: [
            {
              tipo: 'accion-no-procede',
              motivo: 'La operación ya ha terminado: no quedan pasos por completar.',
            },
          ],
        };
      }
      if (esSumaBitABit(estado.operacion) || esDesplazamientoORotacion(estado.operacion)) {
        let actual = estado;
        while (actual.fase !== 'terminado') {
          actual = avanzarPaso(actual).estado;
        }
        return {
          estado: actual,
          sucesos: [
            {
              tipo: 'operacion-terminada',
              operacion: actual.operacion,
              anchura: actual.anchura,
              anchuraResultado: actual.anchuraResultado,
              resultado: actual.resultado,
              alto: actual.alto,
              excepcion: actual.excepcion,
              banderas: actual.banderas,
            },
          ],
        };
      }
      const fin = finalizarDeGolpe(estado);
      return { estado: fin.estado, sucesos: [fin.suceso] };
    }
    case 'reiniciar': {
      const reiniciado = crearEstadoInicial(
        estado.anchura,
        estado.anchuraResultado,
        estado.operacion,
        estado.a,
        estado.b,
        estado.signoA,
        estado.signoB,
      );
      return { estado: reiniciado, sucesos: [{ tipo: 'reiniciado', operacion: estado.operacion }] };
    }
    case 'alternar-bit': {
      const { operando, posicion } = accion;
      if (!Number.isInteger(posicion) || posicion < 0 || posicion >= estado.anchura) {
        return {
          estado,
          sucesos: [
            {
              tipo: 'accion-no-procede',
              motivo: `La posición ${posicion} queda fuera de los bits 0 a ${estado.anchura - 1}.`,
            },
          ],
        };
      }
      const actual = operando === 'a' ? estado.a : estado.b;
      const patron = actual ^ (1n << BigInt(posicion));
      const nuevoBit = bitDe(patron, posicion);
      const a = operando === 'a' ? patron : estado.a;
      const b = operando === 'b' ? patron : estado.b;
      const siguiente = crearEstadoInicial(
        estado.anchura,
        estado.anchuraResultado,
        estado.operacion,
        a,
        b,
        estado.signoA,
        estado.signoB,
      );
      return {
        estado: siguiente,
        sucesos: [{ tipo: 'bit-alternado', operando, posicion, nuevoBit, patron, anchura: estado.anchura }],
      };
    }
    case 'escribir': {
      const valor = leerLiteral(accion.texto);
      if (valor === null) {
        const limpio = accion.texto.trim().replaceAll('`', '');
        const motivo =
          limpio === ''
            ? 'El texto está vacío: escribe un entero en decimal, hexadecimal (0x) o binario (0b).'
            : `\`${limpio}\` no es un entero válido en decimal, hexadecimal (0x) ni binario (0b).`;
        return {
          estado,
          sucesos: [{ tipo: 'accion-no-procede', motivo }],
        };
      }
      const patron = patronDe(valor, estado.anchura);
      const a = accion.operando === 'a' ? patron : estado.a;
      const b = accion.operando === 'b' ? patron : estado.b;
      const siguiente = crearEstadoInicial(
        estado.anchura,
        estado.anchuraResultado,
        estado.operacion,
        a,
        b,
        estado.signoA,
        estado.signoB,
      );
      return {
        estado: siguiente,
        sucesos: [{ tipo: 'operando-escrito', operando: accion.operando, patron, anchura: estado.anchura }],
      };
    }
    case 'cambiar-operacion': {
      const destino = anchuraDestinoValida(accion.operacion, estado.anchura, accion.hasta);
      if (destino === null) {
        return {
          estado,
          sucesos: [
            {
              tipo: 'accion-no-procede',
              motivo: `La operación ${NOMBRES_OPERACION[accion.operacion]} no encaja con una anchura de ${estado.anchura} bits.`,
            },
          ],
        };
      }
      const siguiente = crearEstadoInicial(
        estado.anchura,
        destino,
        accion.operacion,
        estado.a,
        estado.b,
        estado.signoA,
        estado.signoB,
      );
      return {
        estado: siguiente,
        sucesos: [
          {
            tipo: 'operacion-cambiada',
            operacion: accion.operacion,
            anchura: estado.anchura,
            anchuraResultado: destino,
          },
        ],
      };
    }
    case 'cambiar-signo': {
      const signoA = accion.operando === 'a' ? accion.signo : estado.signoA;
      const signoB = accion.operando === 'b' ? accion.signo : estado.signoB;
      const veredictoC = evaluarEnC(
        estado.operacion,
        estado.anchura,
        estado.anchuraResultado,
        estado.a,
        estado.b,
        signoA,
        signoB,
      );
      const tipoNuevo = tipoC(estado.anchura, accion.signo).nombre;
      return {
        estado: { ...estado, signoA, signoB, veredictoC },
        sucesos: [{ tipo: 'signo-cambiado', operando: accion.operando, tipoNuevo }],
      };
    }
  }
}

function describir(accion: AccionDeEnteros, estado: EstadoDeEnteros): string {
  switch (accion.tipo) {
    case 'paso': {
      if (estado.fase === 'preparado' && usaComplemento(estado.operacion)) {
        const cual = estado.operacion === 'neg' ? 'A' : 'B';
        return `Invertir los bits de ${cual} y poner el acarreo inicial en 1`;
      }
      if (estado.fase === 'sumando-bits') {
        return `Sumar el bit ${estado.bitActual} con su acarreo`;
      }
      if (estado.fase === 'desplazando') {
        return `Dar el desplazamiento ${estado.bitActual + 1} de ${cuentaEfectiva(estado.anchura, estado.b)}`;
      }
      return `Ejecutar ${NOMBRES_OPERACION[estado.operacion]}`;
    }
    case 'completar':
      return `Completar ${NOMBRES_OPERACION[estado.operacion]} de un golpe`;
    case 'reiniciar':
      return `Reiniciar ${NOMBRES_OPERACION[estado.operacion]}`;
    case 'alternar-bit':
      return `Cambiar el bit ${accion.posicion} del operando ${accion.operando.toUpperCase()}`;
    case 'escribir': {
      const limpio = accion.texto.trim().replaceAll('`', '');
      return limpio === ''
        ? `Intentar escribir un texto vacío en el operando ${accion.operando.toUpperCase()}`
        : `Escribir \`${limpio}\` en el operando ${accion.operando.toUpperCase()}`;
    }
    case 'cambiar-operacion':
      return `Cambiar la operación a ${NOMBRES_OPERACION[accion.operacion]}`;
    case 'cambiar-signo':
      return `Leer el operando ${accion.operando.toUpperCase()} ${accion.signo === 'con-signo' ? 'con signo' : 'sin signo'}`;
  }
}

function narrar(suceso: SucesoDeEnteros): { readonly texto: string; readonly piezas?: readonly IdPieza[] } {
  switch (suceso.tipo) {
    case 'invertir-complemento': {
      const cual = suceso.operando === 'a' ? 'A' : 'B';
      return {
        texto: `Para restar sumando el complemento a dos, se invierten los bits de ${cual} (\`${hexadecimal(suceso.original, suceso.anchura)}\` pasa a \`${hexadecimal(suceso.invertido, suceso.anchura)}\`) y el acarreo inicial arranca en 1.`,
        piezas: [`operando-${suceso.operando}`, 'unidad-aritmetica', 'unidad-aritmetica/acarreo'],
      };
    }
    case 'sumar-bit': {
      const fin = suceso.finalizado ? ' Con este último bit queda cerrada la suma.' : '';
      return {
        texto: `En el bit ${suceso.posicion} se suma ${suceso.bitX} + ${suceso.bitY} + acarreo ${suceso.acarreoEntra}: sale el bit ${suceso.bitResultado} y sube un acarreo de ${suceso.acarreoSale}.${fin}`,
        piezas: ['unidad-aritmetica', 'unidad-aritmetica/acarreo', `resultado/bit-${suceso.posicion}`],
      };
    }
    case 'desplazar-paso':
      return {
        texto: `Paso ${suceso.paso} de ${suceso.total} de ${NOMBRES_OPERACION[suceso.operacion]}: sale el bit ${suceso.bitSalido} hacia CF y el patrón queda en \`${hexadecimal(suceso.valor, suceso.anchura)}\`.`,
        piezas: ['unidad-aritmetica', 'resultado', 'banderas/cf'],
      };
    case 'operacion-terminada': {
      const banderas = `CF=${textoBandera(suceso.banderas.cf)}, OF=${textoBandera(suceso.banderas.of)}, SF=${textoBandera(suceso.banderas.sf)}, ZF=${textoBandera(suceso.banderas.zf)}`;
      if (suceso.excepcion) {
        return {
          texto: `${NOMBRES_OPERACION[suceso.operacion]} dispara la excepción del procesador #DE (error de división) y deja registros y banderas sin tocar.`,
          piezas: ['unidad-aritmetica', 'resultado', 'banderas'],
        };
      }
      if (suceso.resultado === null) {
        return {
          texto: `${NOMBRES_OPERACION[suceso.operacion]} no guarda resultado y deja las banderas en ${banderas} (menor con signo: ${textoBandera(menorConSigno(suceso.banderas))}, menor sin signo: ${textoBandera(menorSinSigno(suceso.banderas))}).`,
          piezas: ['unidad-aritmetica', 'banderas', 'veredicto-c'],
        };
      }
      const parteAlta =
        suceso.alto !== null
          ? ` y la parte alta queda en \`${hexadecimal(suceso.alto, suceso.anchura)}\``
          : '';
      return {
        texto: `${NOMBRES_OPERACION[suceso.operacion]} termina en \`${hexadecimal(suceso.resultado, suceso.anchuraResultado)}\` (${decimal(suceso.resultado)} sin signo, ${decimal(leerConSigno(suceso.resultado, suceso.anchuraResultado))} con signo)${parteAlta}; banderas: ${banderas}.`,
        piezas: ['resultado', 'rueda', 'banderas', 'veredicto-c'],
      };
    }
    case 'bit-alternado':
      return {
        texto: `El bit ${suceso.posicion} del operando ${suceso.operando.toUpperCase()} cambia a ${suceso.nuevoBit}: el patrón pasa a \`${hexadecimal(suceso.patron, suceso.anchura)}\` (${decimal(suceso.patron)} sin signo, ${decimal(leerConSigno(suceso.patron, suceso.anchura))} con signo).`,
        piezas: [
          `operando-${suceso.operando}`,
          `operando-${suceso.operando}/bit-${suceso.posicion}`,
          'veredicto-c',
        ],
      };
    case 'operando-escrito':
      return {
        texto: `El operando ${suceso.operando.toUpperCase()} toma el patrón \`${hexadecimal(suceso.patron, suceso.anchura)}\` (${decimal(suceso.patron)} sin signo, ${decimal(leerConSigno(suceso.patron, suceso.anchura))} con signo).`,
        piezas: [`operando-${suceso.operando}`, 'veredicto-c'],
      };
    case 'operacion-cambiada':
      return {
        texto: `La mesa cambia a ${NOMBRES_OPERACION[suceso.operacion]} (${suceso.anchura} a ${suceso.anchuraResultado} bits) y prepara el primer paso.`,
        piezas: ['unidad-aritmetica', 'veredicto-c'],
      };
    case 'signo-cambiado':
      return {
        texto: `En C23 el operando ${suceso.operando.toUpperCase()} pasa a tener tipo ${suceso.tipoNuevo}, sin tocar ni un bit de la máquina.`,
        piezas: [`operando-${suceso.operando}`, 'veredicto-c'],
      };
    case 'reiniciado':
      return {
        texto: `Se reinicia ${NOMBRES_OPERACION[suceso.operacion]} con los operandos actuales.`,
        piezas: ['unidad-aritmetica', 'resultado', 'banderas'],
      };
    case 'accion-no-procede':
      return { texto: suceso.motivo };
  }
}

function idsDeBits(prefijo: string, anchura: number): readonly IdPieza[] {
  return Array.from({ length: anchura }, (_, posicion) => `${prefijo}/bit-${posicion}`);
}

function examinarBit(
  id: IdPieza,
  padre: IdPieza,
  etiqueta: string,
  patron: bigint,
  anchura: number,
  posicion: number,
  calculado: boolean,
): PiezaViva {
  const bit = bitDe(patron, posicion);
  const pesoSinSigno = 1n << BigInt(posicion);
  const esBitDeSigno = posicion === anchura - 1;
  const pesoTexto = esBitDeSigno
    ? `sin signo pesa ${decimal(pesoSinSigno)} y en complemento a dos pesa −${decimal(pesoSinSigno)}`
    : `pesa ${decimal(pesoSinSigno)} en las dos lecturas`;
  return {
    id,
    padre,
    nombre: `Bit ${posicion} de ${etiqueta}`,
    valor: calculado ? String(bit) : 'pendiente',
    explicacion: calculado
      ? `Vale ${bit}; en esta posición ${pesoTexto}.`
      : `Todavía no se ha calculado; en esta posición ${pesoTexto}.`,
    partes: [],
    relaciones: [],
  };
}

function patronMostradoEnResultado(estado: EstadoDeEnteros): bigint {
  if (estado.resultado !== null) return estado.resultado;
  if (estado.fase === 'sumando-bits') return estado.sumaParcial;
  if (estado.fase === 'desplazando') return estado.desplazamientoParcial;
  return estado.operacion === 'cmp' ? estado.sumaParcial : 0n;
}

function examinarBandera(estado: EstadoDeEnteros, cual: keyof Banderas): PiezaViva {
  const valor = estado.banderas[cual];
  const nombres: Readonly<Record<keyof Banderas, string>> = {
    cf: 'Bandera de acarreo (CF)',
    of: 'Bandera de desbordamiento (OF)',
    sf: 'Bandera de signo (SF)',
    zf: 'Bandera de cero (ZF)',
  };
  const significados: Readonly<Record<keyof Banderas, string>> = {
    cf:
      valor === 'indefinida'
        ? 'Esta instrucción deja CF indefinida según la tabla A-2 de Intel.'
        : valor === 1
          ? 'Encendida: la cuenta cruzó la costura sin signo (acarreo o préstamo).'
          : 'Apagada: la cuenta cupo en la lectura sin signo.',
    of:
      valor === 'indefinida'
        ? 'Esta instrucción deja OF indefinida según la tabla A-2 de Intel.'
        : valor === 1
          ? 'Encendida: la cuenta cruzó la costura en complemento a dos (el resultado no cupo con signo).'
          : 'Apagada: la cuenta cupo en complemento a dos.',
    sf:
      valor === 'indefinida'
        ? 'Esta instrucción deja SF indefinida según la tabla A-2 de Intel.'
        : valor === 1
          ? 'Encendida: el bit más alto del resultado es 1 (negativo leído en complemento a dos).'
          : 'Apagada: el bit más alto del resultado es 0.',
    zf:
      valor === 'indefinida'
        ? 'Esta instrucción deja ZF indefinida según la tabla A-2 de Intel.'
        : valor === 1
          ? 'Encendida: todos los bits del resultado son cero.'
          : 'Apagada: al menos un bit del resultado vale 1.',
  };
  return {
    id: `banderas/${cual}`,
    padre: 'banderas',
    nombre: nombres[cual],
    valor: textoBandera(valor),
    explicacion: significados[cual],
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: EstadoDeEnteros, id: IdPieza): PiezaViva | null {
  if (id === 'operando-a' || id === 'operando-b') {
    const esA = id === 'operando-a';
    const patron = esA ? estado.a : estado.b;
    const signo = esA ? estado.signoA : estado.signoB;
    const tipo = tipoC(estado.anchura, signo).nombre;
    const notaUnaria =
      !esA && esUnaria(estado.operacion)
        ? ` ${NOMBRES_OPERACION[estado.operacion]} solo lee A, así que este registro no entra en la cuenta.`
        : '';
    return {
      id,
      padre: null,
      nombre: esA ? 'Operando A' : 'Operando B',
      valor: `${hexadecimal(patron, estado.anchura)} (${binarioAgrupado(patron, estado.anchura)})`,
      explicacion: `Patrón de ${estado.anchura} bits: vale ${decimal(patron)} sin signo y ${decimal(leerConSigno(patron, estado.anchura))} en complemento a dos; en C tiene tipo ${tipo}.${notaUnaria}`,
      partes: idsDeBits(id, estado.anchura),
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'unidad-aritmetica',
          explicacion: 'Entrega su patrón de bits a la unidad aritmética.',
        },
        {
          tipo: 'describe',
          hacia: 'veredicto-c',
          explicacion: 'El tipo de C elegido para este operando decide promociones y conversiones.',
        },
      ],
    };
  }

  const bitOperando = /^operando-(a|b)\/bit-(\d+)$/u.exec(id);
  if (bitOperando !== null) {
    const cual = bitOperando[1];
    const posicion = Number(bitOperando[2]);
    if (
      (cual !== 'a' && cual !== 'b') ||
      !Number.isInteger(posicion) ||
      posicion < 0 ||
      posicion >= estado.anchura
    ) {
      return null;
    }
    return examinarBit(
      id,
      `operando-${cual}`,
      cual.toUpperCase(),
      cual === 'a' ? estado.a : estado.b,
      estado.anchura,
      posicion,
      true,
    );
  }

  if (id === 'unidad-aritmetica') {
    const detalleFase =
      estado.fase === 'terminado'
        ? 'Operación completada.'
        : estado.fase === 'sumando-bits'
          ? `Sumando el bit ${estado.bitActual} de ${estado.anchura} con acarreo ${estado.acarreoActual}.`
          : estado.fase === 'desplazando'
            ? `Lleva ${estado.bitActual} de ${cuentaEfectiva(estado.anchura, estado.b)} desplazamientos.`
            : 'Lista para empezar el primer paso.';
    return {
      id,
      padre: null,
      nombre: 'Unidad aritmética',
      valor: NOMBRES_OPERACION[estado.operacion],
      explicacion: `Ejecuta la instrucción sobre patrones de ${estado.anchura} bits sin saber si los bits representan signo. ${detalleFase}`,
      partes: ['unidad-aritmetica/acarreo'],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'resultado',
          explicacion: 'Escribe el patrón de bits resultante.',
        },
        {
          tipo: 'alimenta',
          hacia: 'banderas',
          explicacion: 'Actualiza CF, OF, SF y ZF según las reglas de x86-64.',
        },
      ],
    };
  }

  if (id === 'unidad-aritmetica/acarreo') {
    return {
      id,
      padre: 'unidad-aritmetica',
      nombre: 'Acarreo en curso',
      valor: String(estado.acarreoActual),
      explicacion:
        'Bit que viaja de cada columna a la siguiente al sumar; al restar por complemento a dos empieza en 1.',
      partes: [],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'banderas/cf',
          explicacion: 'El acarreo que sale del último bit decide CF.',
        },
        {
          tipo: 'alimenta',
          hacia: 'banderas/of',
          explicacion: 'Comparar el acarreo que entra al bit de signo con el que sale decide OF.',
        },
      ],
    };
  }

  if (id === 'resultado') {
    const patron = patronMostradoEnResultado(estado);
    const valor = estado.excepcion
      ? 'Excepción #DE'
      : estado.fase === 'terminado' && estado.resultado === null
        ? 'Sin escritura (CMP)'
        : `${hexadecimal(patron, estado.anchuraResultado)} (${binarioAgrupado(patron, estado.anchuraResultado)})`;
    const textoAlto =
      estado.alto !== null
        ? ` La mitad alta guarda \`${hexadecimal(estado.alto, estado.anchura)}\` (${decimal(estado.alto)} sin signo, ${decimal(leerConSigno(estado.alto, estado.anchura))} con signo).`
        : '';
    const explicacion = estado.excepcion
      ? 'El procesador ha lanzado #DE (error de división) y no ha escrito ningún resultado.'
      : estado.fase === 'terminado' && estado.resultado === null
        ? 'CMP resta A − B para calcular las banderas y descarta la diferencia.'
        : `Patrón de ${estado.anchuraResultado} bits: ${decimal(patron)} sin signo y ${decimal(leerConSigno(patron, estado.anchuraResultado))} en complemento a dos.${textoAlto}`;
    return {
      id,
      padre: null,
      nombre: 'Resultado',
      valor,
      explicacion,
      partes: idsDeBits('resultado', estado.anchuraResultado),
      relaciones: [
        {
          tipo: 'equivale',
          hacia: 'rueda',
          explicacion: 'El mismo patrón es una posición fija en el círculo modular.',
        },
      ],
    };
  }

  const bitResultado = /^resultado\/bit-(\d+)$/u.exec(id);
  if (bitResultado !== null) {
    const posicion = Number(bitResultado[1]);
    if (!Number.isInteger(posicion) || posicion < 0 || posicion >= estado.anchuraResultado) return null;
    const calculado =
      estado.fase === 'terminado'
        ? !estado.excepcion
        : estado.fase === 'sumando-bits'
          ? posicion < estado.bitActual
          : estado.fase === 'desplazando';
    return examinarBit(
      id,
      'resultado',
      'resultado',
      patronMostradoEnResultado(estado),
      estado.anchuraResultado,
      posicion,
      calculado,
    );
  }

  if (id === 'rueda') {
    const w = estado.anchuraResultado;
    const patron = patronMostradoEnResultado(estado);
    const sinSigno = decimal(patron);
    const conSigno = decimal(leerConSigno(patron, w));
    const costuraSinSigno = `${decimal(maximo(w, 'sin-signo'))} a 0`;
    const costuraConSigno = `${decimal(maximo(w, 'con-signo'))} a ${decimal(minimo(w, 'con-signo'))}`;
    return {
      id,
      padre: null,
      nombre: 'Círculo modular',
      valor: `${sinSigno} / ${conSigno}`,
      explicacion: `Círculo de 2^${w} posiciones: la costura sin signo está entre ${costuraSinSigno} y la de complemento a dos entre ${costuraConSigno}.`,
      partes: [],
      relaciones: [
        {
          tipo: 'describe',
          hacia: 'banderas',
          explicacion: 'Cruzar la costura sin signo enciende CF; cruzar la de complemento a dos enciende OF.',
        },
      ],
    };
  }

  if (id === 'banderas') {
    const { cf, of, sf, zf } = estado.banderas;
    return {
      id,
      padre: null,
      nombre: 'Banderas de la CPU',
      valor: `CF=${textoBandera(cf)} OF=${textoBandera(of)} SF=${textoBandera(sf)} ZF=${textoBandera(zf)}`,
      explicacion:
        'Cuatro bits de RFLAGS en x86-64: CF y OF contestan si el resultado cupo sin signo o con signo.',
      partes: ['banderas/cf', 'banderas/of', 'banderas/sf', 'banderas/zf'],
      relaciones: [],
    };
  }

  if (id === 'banderas/cf') return examinarBandera(estado, 'cf');
  if (id === 'banderas/of') return examinarBandera(estado, 'of');
  if (id === 'banderas/sf') return examinarBandera(estado, 'sf');
  if (id === 'banderas/zf') return examinarBandera(estado, 'zf');

  if (id === 'veredicto-c') {
    const { expresion, tipoResultado, valor, veredicto, explicacion } = estado.veredictoC;
    const etiqueta =
      veredicto === 'definida'
        ? `Definida: ${decimal(valor ?? 0n)} (${tipoResultado})`
        : veredicto === 'implementacion'
          ? `Definida por la implementación: ${decimal(valor ?? 0n)} en GCC (${tipoResultado})`
          : veredicto === 'indefinida'
            ? `Conducta indefinida (${tipoResultado})`
            : 'Sin operador en C23';
    return {
      id,
      padre: null,
      nombre: 'Veredicto de C23',
      valor: etiqueta,
      explicacion: `Para \`${expresion}\`: ${explicacion}`,
      partes: [],
      relaciones: [
        {
          tipo: 'describe',
          hacia: 'resultado',
          explicacion: 'Contrasta lo que promete C23 con los bits que calcula el hardware.',
        },
      ],
    };
  }

  return null;
}

export const motorDeEnteros: Motor<
  ConfiguracionDeEnteros,
  EstadoDeEnteros,
  AccionDeEnteros,
  SucesoDeEnteros
> = {
  id: 'lab01/enteros',
  iniciar: ({ anchura, hasta, operacion, a, b, signoA, signoB }) => {
    const destino = anchuraDestinoValida(operacion, anchura, hasta) ?? anchura;
    return crearEstadoInicial(anchura, destino, operacion, a, b, signoA, signoB);
  },
  reducir,
  siguiente: (estado) => (estado.fase === 'terminado' ? null : { tipo: 'paso' }),
  describir,
  narrar,
  piezas: () => [
    'operando-a',
    'operando-b',
    'unidad-aritmetica',
    'resultado',
    'rueda',
    'banderas',
    'veredicto-c',
  ],
  examinar,
  invariantes: [
    {
      nombre: 'los patrones caben siempre en su anchura de bits',
      seCumple: (estado) => {
        const m = mascara(estado.anchura);
        const mRes = mascara(estado.anchuraResultado);
        return (
          estado.a >= 0n &&
          estado.a <= m &&
          estado.b >= 0n &&
          estado.b <= m &&
          estado.sumaParcial >= 0n &&
          estado.sumaParcial <= m &&
          (estado.resultado === null || (estado.resultado >= 0n && estado.resultado <= mRes)) &&
          (estado.alto === null || (estado.alto >= 0n && estado.alto <= m))
        );
      },
    },
    {
      nombre: 'la suma bit a bit conserva la suma exacta con el acarreo en curso',
      seCumple: (estado) => {
        if (estado.fase !== 'sumando-bits') return true;
        const k = estado.bitActual;
        const x = estado.operacion === 'neg' ? 0n : estado.a;
        const yBase = estado.operacion === 'neg' ? estado.a : estado.b;
        const y = usaComplemento(estado.operacion) ? ~yBase & mascara(estado.anchura) : yBase;
        const c0 = usaComplemento(estado.operacion) ? 1n : 0n;
        const mK = mascara(k);
        const esperado = (x & mK) + (y & mK) + c0;
        const acumulado = estado.sumaParcial + (BigInt(estado.acarreoActual) << BigInt(k));
        return esperado === acumulado;
      },
    },
    {
      nombre: 'al terminar, resultado y banderas coinciden con la CPU x86-64',
      seCumple: (estado) => {
        if (estado.fase !== 'terminado' || estado.operacion === 'truncar') return true;
        const ref = ejecutar(
          estado.operacion,
          estado.anchura,
          estado.a,
          estado.b,
          estado.banderasAntes,
          estado.anchuraResultado,
        );
        return (
          estado.resultado === ref.resultado &&
          estado.alto === ref.alto &&
          estado.excepcion === ref.excepcion &&
          estado.banderas.cf === ref.banderas.cf &&
          estado.banderas.of === ref.banderas.of &&
          estado.banderas.sf === ref.banderas.sf &&
          estado.banderas.zf === ref.banderas.zf
        );
      },
    },
  ],
};
