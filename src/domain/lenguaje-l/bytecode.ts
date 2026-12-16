/**
 * Juego de instrucciones de la máquina virtual de pila de L (sección 11) y desensamblador.
 *
 * Cada instrucción es un byte de código seguido de operandos de 8 o 16 bits (little-endian).
 * Las instrucciones aritméticas y de comparación llevan tipo porque el comprobador ya los fijó.
 */
import { NATIVA_POR_INDICE, formatearNum } from './valores.ts';

export const OP = {
  CONST: 0x01,
  CIERTO: 0x02,
  FALSO: 0x03,
  NADA: 0x04,

  LOCAL_CARGA: 0x10,
  LOCAL_GUARDA: 0x11,
  GLOBAL_CARGA: 0x12,
  CAPTURA_CARGA: 0x14,
  CAPTURA_GUARDA: 0x15,
  CIERRA_CAPTURA: 0x16,

  SUMA_E: 0x20,
  RESTA_E: 0x21,
  MUL_E: 0x22,
  DIV_E: 0x23,
  MOD_E: 0x24,
  NEG_E: 0x25,

  SUMA_N: 0x26,
  RESTA_N: 0x27,
  MUL_N: 0x28,
  DIV_N: 0x29,
  MOD_N: 0x2a,
  NEG_N: 0x2b,
  UNE: 0x2c,

  IGUAL_E: 0x30,
  MENOR_E: 0x31,
  MENOR_IG_E: 0x32,
  MAYOR_E: 0x33,
  MAYOR_IG_E: 0x34,

  IGUAL_N: 0x35,
  MENOR_N: 0x36,
  MENOR_IG_N: 0x37,
  MAYOR_N: 0x38,
  MAYOR_IG_N: 0x39,

  IGUAL_B: 0x3a,
  IGUAL_T: 0x3b,
  NO: 0x3c,

  SALTA: 0x40,
  SALTA_SI_FALSO: 0x41,
  SALTA_SI_FALSO_QUEDA: 0x42,
  SALTA_SI_CIERTO_QUEDA: 0x43,
  VUELTA: 0x44,
  GASTA: 0x45,

  NUEVO: 0x50,
  COPIA: 0x51,
  FIJA: 0x52,
  CAMPO: 0x53,

  CLAUSURA: 0x60,
  LLAMA: 0x61,
  NATIVA: 0x62,
  DEVUELVE: 0x63,
  SACA: 0x64,
} as const;

export type CodigoOp = (typeof OP)[keyof typeof OP];

export const NOMBRE_OP: ReadonlyMap<number, string> = new Map(
  Object.entries(OP).map(([nombre, codigo]) => [codigo, nombre]),
);

export interface PosicionInstruccion {
  readonly linea: number;
  readonly columna: number;
}

export type ConstanteBytecode =
  | { readonly clase: 'ent'; readonly valor: bigint }
  | { readonly clase: 'num'; readonly valor: number }
  | { readonly clase: 'texto'; readonly valor: string }
  | { readonly clase: 'funcion'; readonly funcion: FuncionCompilada };

export interface FuncionCompilada {
  readonly nombre: string;
  readonly aridad: number;
  readonly numCapturas: number;
  readonly codigo: readonly number[];
  readonly constantes: readonly ConstanteBytecode[];
  readonly posiciones: readonly PosicionInstruccion[];
}

export interface InfoEstructuraVm {
  readonly idEstructura: number;
  readonly nombre: string;
  readonly numCampos: number;
}

export type PasoInicioVm =
  | {
      readonly clase: 'funcion';
      readonly ranuraGlobal: number;
      readonly nombre: string;
      readonly esRegla: boolean;
      readonly esPrincipal: boolean;
      readonly funcion: FuncionCompilada;
      readonly linea: number;
      readonly columna: number;
    }
  | {
      readonly clase: 'ligadura';
      readonly ranuraGlobal: number;
      readonly funcion: FuncionCompilada;
    };

export interface ModuloBytecode {
  readonly totalGlobales: number;
  readonly estructuras: readonly InfoEstructuraVm[];
  readonly pasosInicio: readonly PasoInicioVm[];
}

export function byteEn(codigo: readonly number[], i: number): number {
  return codigo[i] ?? 0;
}

export function leerU16(codigo: readonly number[], ip: number): number {
  return byteEn(codigo, ip) | (byteEn(codigo, ip + 1) << 8);
}

export function describirConstante(c: ConstanteBytecode | undefined): string {
  if (c === undefined) return '?';
  switch (c.clase) {
    case 'ent':
      return c.valor.toString();
    case 'num':
      return formatearNum(c.valor);
    case 'texto':
      return JSON.stringify(c.valor);
    case 'funcion':
      return `<fn ${c.funcion.nombre}>`;
  }
}

export function desensamblarInstruccion(
  fn: FuncionCompilada,
  ip: number,
): { readonly texto: string; readonly siguienteIp: number } {
  const op = byteEn(fn.codigo, ip);
  const nombre = NOMBRE_OP.get(op) ?? `OP_${op}`;
  const pos = fn.posiciones[ip];
  const prefijo = `${String(ip).padStart(4, '0')} [L${pos?.linea ?? 0}:${pos?.columna ?? 0}] ${nombre}`;

  if (
    op === OP.CONST ||
    op === OP.LOCAL_CARGA ||
    op === OP.LOCAL_GUARDA ||
    op === OP.GLOBAL_CARGA ||
    op === OP.CAPTURA_CARGA ||
    op === OP.CAPTURA_GUARDA ||
    op === OP.NUEVO ||
    op === OP.FIJA ||
    op === OP.CAMPO
  ) {
    const arg = leerU16(fn.codigo, ip + 1);
    const extra = op === OP.CONST ? ` (${describirConstante(fn.constantes[arg])})` : '';
    return { texto: `${prefijo} ${arg}${extra}`, siguienteIp: ip + 3 };
  }
  if (
    op === OP.SALTA ||
    op === OP.SALTA_SI_FALSO ||
    op === OP.SALTA_SI_FALSO_QUEDA ||
    op === OP.SALTA_SI_CIERTO_QUEDA
  ) {
    const d = leerU16(fn.codigo, ip + 1);
    return { texto: `${prefijo} +${d} -> ${ip + 3 + d}`, siguienteIp: ip + 3 };
  }
  if (op === OP.VUELTA) {
    const d = leerU16(fn.codigo, ip + 1);
    return { texto: `${prefijo} -${d} -> ${ip + 3 - d}`, siguienteIp: ip + 3 };
  }
  if (op === OP.LLAMA) {
    const n = byteEn(fn.codigo, ip + 1);
    return { texto: `${prefijo} ${n}`, siguienteIp: ip + 2 };
  }
  if (op === OP.NATIVA) {
    const k = byteEn(fn.codigo, ip + 1);
    const n = byteEn(fn.codigo, ip + 2);
    const nombreNat = NATIVA_POR_INDICE[k] ?? String(k);
    return { texto: `${prefijo} ${nombreNat} ${n}`, siguienteIp: ip + 3 };
  }
  if (op === OP.CLAUSURA) {
    const k = leerU16(fn.codigo, ip + 1);
    const c = fn.constantes[k];
    const numCap = c?.clase === 'funcion' ? c.funcion.numCapturas : 0;
    const detalles: string[] = [];
    let cursor = ip + 3;
    for (let i = 0; i < numCap; i += 1) {
      const esLocal = byteEn(fn.codigo, cursor) === 1;
      const idx = leerU16(fn.codigo, cursor + 1);
      detalles.push(`${esLocal ? 'local' : 'captura'}:${idx}`);
      cursor += 3;
    }
    const lista = detalles.length > 0 ? ` [${detalles.join(', ')}]` : '';
    return { texto: `${prefijo} ${k} (${describirConstante(c)})${lista}`, siguienteIp: cursor };
  }
  return { texto: prefijo, siguienteIp: ip + 1 };
}

export function desensamblarFuncion(fn: FuncionCompilada): string {
  const lineas: string[] = [`== ${fn.nombre} (aridad=${fn.aridad}, capturas=${fn.numCapturas}) ==`];
  let ip = 0;
  while (ip < fn.codigo.length) {
    const { texto, siguienteIp } = desensamblarInstruccion(fn, ip);
    lineas.push(texto);
    ip = siguienteIp;
  }
  for (const c of fn.constantes) {
    if (c.clase === 'funcion') {
      lineas.push('', desensamblarFuncion(c.funcion));
    }
  }
  return lineas.join('\n');
}

export function desensamblarModulo(modulo: ModuloBytecode): string {
  return modulo.pasosInicio.map((p) => desensamblarFuncion(p.funcion)).join('\n\n');
}
