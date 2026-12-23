/**
 * Las cuentas de la mesa `enteros`, movimiento a movimiento: sumar columna a columna con su acarreo,
 * restar sumando el complemento, multiplicar sumando copias desplazadas, dividir bajando bits y
 * desplazar de una en una.
 *
 * El procesador hace casi todo esto a la vez, en uno o en pocos ciclos. Aquí va en fila para que se vea
 * de dónde sale cada bit. `maquina.ts` da el resultado de cada instrucción sin pasos y está contrastado
 * con la CPU; las pruebas exigen que los pasos acaben siempre en el mismo sitio.
 */
import { bitDe, cabe, leerConSigno, mascara, patronDe } from '../comun/bits.ts';
import type { AnchuraC } from './lenguaje.ts';
import { INSTRUCCIONES, cuentaEfectiva, desplazarUna, type Instruccion } from './maquina.ts';

export type OperacionDeEnteros = Instruccion | 'truncar';
export const OPERACIONES_DE_ENTEROS: readonly OperacionDeEnteros[] = [...INSTRUCCIONES, 'truncar'];

/** Las que deciden cada bit del resultado sin mirar los de al lado. */
export type OperacionDirecta = 'not' | 'and' | 'or' | 'xor' | 'movsx' | 'movzx' | 'truncar';

export type Giro = 'shl' | 'shr' | 'sar' | 'rol' | 'ror';

/** Dónde va la cuenta. `columna` es cuántas columnas (o bits, al dividir) están ya hechas. */
export type Cuenta =
  | {
      readonly clase: 'sumar';
      readonly resta: boolean;
      /** Falso solo al empezar una resta, antes de invertir el sustraendo. */
      readonly invertido: boolean;
      readonly guarda: boolean;
      readonly x: bigint;
      readonly y: bigint;
      readonly columna: number;
      /** El acarreo que entra en la columna siguiente. */
      readonly acarreo: 0 | 1;
      readonly suma: bigint;
    }
  | {
      readonly clase: 'multiplicar';
      readonly conSigno: boolean;
      readonly a: bigint;
      readonly b: bigint;
      readonly columna: number;
      /** El doble de bits que los factores. */
      readonly producto: bigint;
    }
  | {
      readonly clase: 'dividir';
      readonly dividendo: bigint;
      readonly divisor: bigint;
      /** Falso si IDIV tiene todavía que quedarse con los valores absolutos. */
      readonly sinSignos: boolean;
      readonly cocienteNegativo: boolean;
      readonly restoNegativo: boolean;
      readonly columna: number;
      readonly resto: bigint;
      readonly cociente: bigint;
    }
  | {
      readonly clase: 'desplazar';
      readonly como: Giro;
      /** Lo que hay en B, sin recortar. */
      readonly pedidas: bigint;
      /** Las que se mueven de verdad: el procesador solo mira los bits de abajo de B. */
      readonly total: number;
      readonly hechas: number;
      readonly patron: bigint;
      /** El último bit que ha salido por el extremo. */
      readonly salido: 0 | 1 | null;
    }
  | {
      readonly clase: 'directa';
      readonly operacion: OperacionDirecta;
      readonly hasta: AnchuraC;
      readonly resultado: bigint;
    };

/** Lo que ha hecho un paso, con los números que hacen falta para contarlo. */
export type Movimiento =
  | { readonly tipo: 'invertir'; readonly antes: bigint; readonly despues: bigint }
  | {
      readonly tipo: 'columna';
      readonly columna: number;
      readonly x: 0 | 1;
      readonly y: 0 | 1;
      readonly entra: 0 | 1;
      readonly escribe: 0 | 1;
      readonly sale: 0 | 1;
    }
  | {
      readonly tipo: 'copia';
      readonly columna: number;
      readonly bit: 0 | 1;
      /** A desplazada a su columna, con el doble de bits. */
      readonly copia: bigint;
      readonly seResta: boolean;
      readonly producto: bigint;
    }
  | { readonly tipo: 'quitar-signos'; readonly dividendo: bigint; readonly divisor: bigint }
  | {
      readonly tipo: 'bajar-bit';
      /** De qué bit del dividendo se trata, contando desde el 0. */
      readonly posicion: number;
      readonly bit: 0 | 1;
      readonly tanteo: bigint;
      readonly divisor: bigint;
      readonly cabe: boolean;
      readonly resto: bigint;
    }
  | { readonly tipo: 'poner-signos'; readonly cociente: bigint; readonly resto: bigint }
  | { readonly tipo: 'entre-cero' }
  | { readonly tipo: 'cociente-no-cabe'; readonly cociente: bigint }
  | {
      readonly tipo: 'desplazar';
      readonly como: Giro;
      readonly pedidas: bigint;
      readonly hechas: number;
      readonly total: number;
      readonly sale: 0 | 1;
      readonly patron: bigint;
    }
  | { readonly tipo: 'no-mover'; readonly como: Giro; readonly pedidas: bigint }
  | { readonly tipo: 'directa'; readonly operacion: OperacionDirecta };

export interface Final {
  readonly resultado: bigint | null;
  /** La mitad alta del producto o el resto de la división; `null` en las demás. */
  readonly otraMitad: bigint | null;
  readonly excepcion: boolean;
}

export interface Paso {
  readonly cuenta: Cuenta;
  readonly movimiento: Movimiento;
  /** `null` mientras quedan pasos por dar. */
  readonly final: Final | null;
}

export interface Entrada {
  readonly operacion: OperacionDeEnteros;
  readonly anchura: AnchuraC;
  readonly a: bigint;
  readonly b: bigint;
  /** Anchura de destino al extender o truncar. */
  readonly hasta?: AnchuraC;
}

const absoluto = (valor: bigint): bigint => (valor < 0n ? -valor : valor);

const soloResultado = (resultado: bigint | null): Final => ({
  resultado,
  otraMitad: null,
  excepcion: false,
});

const EXCEPCION: Final = { resultado: null, otraMitad: null, excepcion: true };

function resultadoDirecto(
  operacion: OperacionDirecta,
  anchura: number,
  hasta: number,
  a: bigint,
  b: bigint,
): bigint {
  switch (operacion) {
    case 'not':
      return ~a & mascara(anchura);
    case 'and':
      return a & b;
    case 'or':
      return a | b;
    case 'xor':
      return a ^ b;
    case 'movsx':
      return patronDe(leerConSigno(a, anchura), hasta);
    case 'movzx':
    case 'truncar':
      return patronDe(a, hasta);
  }
}

export function empezar({ operacion, anchura, a, b, hasta = anchura }: Entrada): Cuenta {
  const suma = { clase: 'sumar', columna: 0, acarreo: 0, suma: 0n } as const;
  switch (operacion) {
    case 'add':
      return { ...suma, resta: false, invertido: false, guarda: true, x: a, y: b };
    case 'sub':
    case 'cmp':
      return { ...suma, resta: true, invertido: false, guarda: operacion === 'sub', x: a, y: b };
    case 'neg':
      return { ...suma, resta: true, invertido: false, guarda: true, x: 0n, y: a };
    case 'mul':
    case 'imul':
      return { clase: 'multiplicar', conSigno: operacion === 'imul', a, b, columna: 0, producto: 0n };
    case 'div':
    case 'idiv': {
      const conSigno = operacion === 'idiv';
      const dividendoNegativo = conSigno && leerConSigno(a, anchura) < 0n;
      const divisorNegativo = conSigno && leerConSigno(b, anchura) < 0n;
      return {
        clase: 'dividir',
        dividendo: a,
        divisor: b,
        sinSignos: !dividendoNegativo && !divisorNegativo,
        cocienteNegativo: dividendoNegativo !== divisorNegativo,
        restoNegativo: dividendoNegativo,
        columna: 0,
        resto: 0n,
        cociente: 0n,
      };
    }
    case 'shl':
    case 'shr':
    case 'sar':
    case 'rol':
    case 'ror':
      return {
        clase: 'desplazar',
        como: operacion,
        pedidas: b,
        total: cuentaEfectiva(anchura, b),
        hechas: 0,
        patron: a,
        salido: null,
      };
    case 'not':
    case 'and':
    case 'or':
    case 'xor':
    case 'movsx':
    case 'movzx':
    case 'truncar':
      return {
        clase: 'directa',
        operacion,
        hasta,
        resultado: resultadoDirecto(operacion, anchura, hasta, a, b),
      };
  }
}

/** A desplazada hasta su columna. Con signo se extiende antes, para que valga lo mismo con el doble de bits. */
export function copiaDesplazada(a: bigint, columna: number, conSigno: boolean, anchura: number): bigint {
  const valor = conSigno ? leerConSigno(a, anchura) : a;
  return patronDe(valor << BigInt(columna), 2 * anchura);
}

function avanzarSuma(cuenta: Cuenta & { readonly clase: 'sumar' }, anchura: AnchuraC): Paso {
  if (cuenta.resta && !cuenta.invertido) {
    const despues = ~cuenta.y & mascara(anchura);
    return {
      cuenta: { ...cuenta, y: despues, invertido: true, acarreo: 1 },
      movimiento: { tipo: 'invertir', antes: cuenta.y, despues },
      final: null,
    };
  }
  const { columna, acarreo: entra } = cuenta;
  const x = bitDe(cuenta.x, columna);
  const y = bitDe(cuenta.y, columna);
  const total = x + y + entra;
  const escribe = total % 2 === 1 ? 1 : 0;
  const sale = total >= 2 ? 1 : 0;
  const suma = cuenta.suma | (BigInt(escribe) << BigInt(columna));
  return {
    cuenta: { ...cuenta, columna: columna + 1, acarreo: sale, suma },
    movimiento: { tipo: 'columna', columna, x, y, entra, escribe, sale },
    final: columna + 1 === anchura ? soloResultado(cuenta.guarda ? suma : null) : null,
  };
}

function avanzarProducto(cuenta: Cuenta & { readonly clase: 'multiplicar' }, anchura: AnchuraC): Paso {
  const { a, b, columna, conSigno } = cuenta;
  const bit = bitDe(b, columna);
  const copia = copiaDesplazada(a, columna, conSigno, anchura);
  const seResta = conSigno && columna === anchura - 1;
  const producto =
    bit === 0
      ? cuenta.producto
      : patronDe(seResta ? cuenta.producto - copia : cuenta.producto + copia, 2 * anchura);
  return {
    cuenta: { ...cuenta, columna: columna + 1, producto },
    movimiento: { tipo: 'copia', columna, bit, copia, seResta, producto },
    final:
      columna + 1 === anchura
        ? {
            resultado: patronDe(producto, anchura),
            otraMitad: producto >> BigInt(anchura),
            excepcion: false,
          }
        : null,
  };
}

function ponerSignos(cuenta: Cuenta & { readonly clase: 'dividir' }, anchura: AnchuraC): Paso {
  const cociente = cuenta.cocienteNegativo ? -cuenta.cociente : cuenta.cociente;
  const resto = cuenta.restoNegativo ? -cuenta.resto : cuenta.resto;
  if (!cabe(cociente, anchura, 'con-signo')) {
    return { cuenta, movimiento: { tipo: 'cociente-no-cabe', cociente }, final: EXCEPCION };
  }
  return {
    cuenta,
    movimiento: { tipo: 'poner-signos', cociente, resto },
    final: {
      resultado: patronDe(cociente, anchura),
      otraMitad: patronDe(resto, anchura),
      excepcion: false,
    },
  };
}

function avanzarDivision(cuenta: Cuenta & { readonly clase: 'dividir' }, anchura: AnchuraC): Paso {
  if (cuenta.divisor === 0n) return { cuenta, movimiento: { tipo: 'entre-cero' }, final: EXCEPCION };
  if (!cuenta.sinSignos) {
    const dividendo = absoluto(leerConSigno(cuenta.dividendo, anchura));
    const divisor = absoluto(leerConSigno(cuenta.divisor, anchura));
    return {
      cuenta: { ...cuenta, dividendo, divisor, sinSignos: true },
      movimiento: { tipo: 'quitar-signos', dividendo, divisor },
      final: null,
    };
  }
  if (cuenta.columna === anchura) return ponerSignos(cuenta, anchura);
  const posicion = anchura - 1 - cuenta.columna;
  const bit = bitDe(cuenta.dividendo, posicion);
  const tanteo = (cuenta.resto << 1n) | BigInt(bit);
  const entra = tanteo >= cuenta.divisor;
  const resto = entra ? tanteo - cuenta.divisor : tanteo;
  const cociente = (cuenta.cociente << 1n) | (entra ? 1n : 0n);
  const faltanSignos = cuenta.cocienteNegativo || cuenta.restoNegativo;
  return {
    cuenta: { ...cuenta, columna: cuenta.columna + 1, resto, cociente },
    movimiento: { tipo: 'bajar-bit', posicion, bit, tanteo, divisor: cuenta.divisor, cabe: entra, resto },
    final:
      posicion === 0 && !faltanSignos ? { resultado: cociente, otraMitad: resto, excepcion: false } : null,
  };
}

function rotarUna(anchura: number, valor: bigint, como: 'rol' | 'ror'): { valor: bigint; sale: 0 | 1 } {
  const sale = bitDe(valor, como === 'rol' ? anchura - 1 : 0);
  return como === 'rol'
    ? { valor: ((valor << 1n) & mascara(anchura)) | BigInt(sale), sale }
    : { valor: (valor >> 1n) | (BigInt(sale) << BigInt(anchura - 1)), sale };
}

function avanzarGiro(cuenta: Cuenta & { readonly clase: 'desplazar' }, anchura: AnchuraC): Paso {
  const { como, pedidas, total, patron } = cuenta;
  if (total === 0)
    return { cuenta, movimiento: { tipo: 'no-mover', como, pedidas }, final: soloResultado(patron) };
  const { valor, sale } =
    como === 'rol' || como === 'ror' ? rotarUna(anchura, patron, como) : desplazarUna(anchura, patron, como);
  const hechas = cuenta.hechas + 1;
  return {
    cuenta: { ...cuenta, hechas, patron: valor, salido: sale },
    movimiento: { tipo: 'desplazar', como, pedidas, hechas, total, sale, patron: valor },
    final: hechas === total ? soloResultado(valor) : null,
  };
}

/** Un paso más de una cuenta que no ha terminado. */
export function avanzar(cuenta: Cuenta, anchura: AnchuraC): Paso {
  switch (cuenta.clase) {
    case 'sumar':
      return avanzarSuma(cuenta, anchura);
    case 'multiplicar':
      return avanzarProducto(cuenta, anchura);
    case 'dividir':
      return avanzarDivision(cuenta, anchura);
    case 'desplazar':
      return avanzarGiro(cuenta, anchura);
    case 'directa':
      return {
        cuenta,
        movimiento: { tipo: 'directa', operacion: cuenta.operacion },
        final: soloResultado(cuenta.resultado),
      };
  }
}

/** Hasta dónde ha girado la aguja, contado sin pararse en la costura: por eso puede pasar del máximo. */
export interface GiroDeLaAguja {
  readonly sinSigno: bigint;
  readonly conSigno: bigint;
}

/**
 * Sumar es girar. La aguja sale de A y cada bit encendido del otro sumando la mueve 2ᵏ marcas. Con signo
 * el bit más alto la mueve hacia atrás, y acaba en la misma marca: son dos caminos al mismo sitio.
 */
export function giroDe(cuenta: Cuenta, anchura: number): GiroDeLaAguja | null {
  if (cuenta.clase !== 'sumar') return null;
  const inicial = cuenta.resta && cuenta.invertido ? 1n : 0n;
  const avance = patronDe(cuenta.y, cuenta.columna) + inicial;
  return {
    sinSigno: cuenta.x + avance,
    conSigno:
      leerConSigno(cuenta.x, anchura) +
      (cuenta.columna === anchura ? leerConSigno(cuenta.y, anchura) + inicial : avance),
  };
}

/** Las mismas posiciones, pero todas a la vez. */
function moverDeGolpe(como: Giro, posiciones: number, anchura: number, a: bigint): bigint {
  const cuantas = BigInt(posiciones);
  const vuelta = BigInt(posiciones % anchura);
  const falta = BigInt(anchura) - vuelta;
  switch (como) {
    case 'shl':
      return patronDe(a << cuantas, anchura);
    case 'shr':
      return a >> cuantas;
    case 'sar':
      return patronDe(leerConSigno(a, anchura) >> cuantas, anchura);
    case 'rol':
      return patronDe((a << vuelta) | (a >> falta), anchura);
    case 'ror':
      return patronDe((a >> vuelta) | (a << falta), anchura);
  }
}

/** Lo que tiene que ser cierto en mitad de cada cuenta, vaya por donde vaya. */
export function invarianteDeLaCuenta(cuenta: Cuenta, anchura: number, a: bigint, b: bigint): boolean {
  switch (cuenta.clase) {
    case 'sumar': {
      const { x, y, columna, acarreo, suma, resta, invertido } = cuenta;
      const inicial = resta && invertido ? 1n : 0n;
      return (
        patronDe(x, columna) + patronDe(y, columna) + inicial === suma + (BigInt(acarreo) << BigInt(columna))
      );
    }
    case 'multiplicar': {
      const { conSigno, columna, producto } = cuenta;
      const visto = conSigno && columna === anchura ? leerConSigno(b, anchura) : patronDe(b, columna);
      const factor = conSigno ? leerConSigno(a, anchura) : a;
      return producto === patronDe(factor * visto, 2 * anchura);
    }
    case 'dividir': {
      const { dividendo, divisor, columna, cociente, resto } = cuenta;
      if (divisor === 0n || columna === 0) return cociente === 0n && resto === 0n;
      return dividendo >> BigInt(anchura - columna) === divisor * cociente + resto && resto < divisor;
    }
    case 'desplazar':
      return cuenta.patron === moverDeGolpe(cuenta.como, cuenta.hechas, anchura, a);
    case 'directa':
      return cuenta.resultado === resultadoDirecto(cuenta.operacion, anchura, cuenta.hasta, a, b);
  }
}
