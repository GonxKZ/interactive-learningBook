/**
 * Segundo intérprete de RV32IMF escrito desde cero a partir de las palabras binarias de 32 bits y la
 * especificación oficial (riscv-2026-isa-spec), sin importar nada del intérprete del dominio.
 *
 * Sirve para contrastar tanto la codificación binaria como la semántica de `comun/riscv/` y de las
 * mesas `canal` y `fuera-de-orden`.
 */

export interface ParadaIndependiente {
  readonly causa:
    | 'fin'
    | 'salto-desalineado'
    | 'fuera-del-codigo'
    | 'carga-desalineada'
    | 'carga-fuera-de-memoria'
    | 'almacenamiento-desalineado'
    | 'almacenamiento-fuera-de-memoria'
    | 'instruccion-ilegal';
  readonly pc: number;
  readonly direccion: number;
}

export interface ResultadoIndependiente {
  readonly pc: number;
  readonly x: readonly number[];
  readonly f: readonly number[];
  readonly memoria: readonly number[];
  readonly retiradas: number;
  readonly parada: ParadaIndependiente | null;
}

const BASE_CODIGO = 0x1000;
const BASE_DATOS = 0x2000;
const NAN = 0x7fc00000;

const buf = new ArrayBuffer(4);
const vista = new DataView(buf);

function bitsAFloat(bits: number): number {
  vista.setInt32(0, bits, true);
  return vista.getFloat32(0, true);
}

function floatABits(valor: number): number {
  if (Number.isNaN(valor)) return NAN;
  vista.setFloat32(0, valor, true);
  return vista.getInt32(0, true);
}

function redondearModo(x: number, rm: number): number {
  const modo = rm === 7 ? 0 : rm;
  if (modo === 1) return Math.trunc(x);
  if (modo === 2) return Math.floor(x);
  if (modo === 3) return Math.ceil(x);
  if (modo === 4) return x >= 0 ? Math.floor(x + 0.5) : -Math.floor(-x + 0.5);
  const piso = Math.floor(x);
  const frac = x - piso;
  if (frac < 0.5) return piso;
  if (frac > 0.5) return piso + 1;
  return (piso & 1) === 0 ? piso : piso + 1;
}

function clasificarFlotante(bits: number): number {
  const signo = (bits >>> 31) & 1;
  const exp = (bits >>> 23) & 0xff;
  const mant = bits & 0x7fffff;
  if (exp === 0xff) {
    if (mant === 0) return signo === 1 ? 1 : 128;
    return (mant & 0x400000) === 0 ? 256 : 512;
  }
  if (exp === 0) {
    if (mant === 0) return signo === 1 ? 8 : 16;
    return signo === 1 ? 4 : 32;
  }
  return signo === 1 ? 2 : 64;
}

/** Ejecuta un programa dado directamente como palabras de 32 bits RV32IMF. */
export function ejecutarBinario(
  palabras: readonly number[],
  datosIniciales: readonly number[],
  bytesDeDatos: number,
  limite: number,
  registrosIniciales: readonly {
    readonly banco: 'x' | 'f';
    readonly numero: number;
    readonly valor: number;
  }[] = [],
): ResultadoIndependiente {
  const totalPalabras = Math.ceil(bytesDeDatos / 4);
  const bytesMem = totalPalabras * 4;
  const memBytes = new Uint8Array(bytesMem);
  const memVista = new DataView(memBytes.buffer);
  for (let i = 0; i < totalPalabras; i += 1) {
    memVista.setInt32(i * 4, (datosIniciales[i] ?? 0) | 0, true);
  }

  const x = new Int32Array(32);
  const f = new Int32Array(32);
  x[2] = BASE_DATOS + bytesMem;
  for (const reg of registrosIniciales) {
    if (reg.banco === 'f') f[reg.numero] = reg.valor | 0;
    else if (reg.numero !== 0) x[reg.numero] = reg.valor | 0;
  }

  const finCodigo = BASE_CODIGO + palabras.length * 4;
  let pc = BASE_CODIGO;
  let retiradas = 0;
  let parada: ParadaIndependiente | null = pc === finCodigo ? { causa: 'fin', pc, direccion: pc } : null;

  const leerMem = (dir: number, ancho: 1 | 2 | 4, conSigno: boolean): number | ParadaIndependiente => {
    if (dir % ancho !== 0) return { causa: 'carga-desalineada', pc, direccion: dir };
    const desp = dir - BASE_DATOS;
    if (desp < 0 || desp + ancho > bytesMem) return { causa: 'carga-fuera-de-memoria', pc, direccion: dir };
    if (ancho === 1) return conSigno ? memVista.getInt8(desp) : memVista.getUint8(desp);
    if (ancho === 2) return conSigno ? memVista.getInt16(desp, true) : memVista.getUint16(desp, true);
    return memVista.getInt32(desp, true);
  };

  const escribirMem = (dir: number, ancho: 1 | 2 | 4, valor: number): ParadaIndependiente | null => {
    if (dir % ancho !== 0) return { causa: 'almacenamiento-desalineado', pc, direccion: dir };
    const desp = dir - BASE_DATOS;
    if (desp < 0 || desp + ancho > bytesMem) {
      return { causa: 'almacenamiento-fuera-de-memoria', pc, direccion: dir };
    }
    if (ancho === 1) memVista.setInt8(desp, valor);
    else if (ancho === 2) memVista.setInt16(desp, valor, true);
    else memVista.setInt32(desp, valor, true);
    return null;
  };

  const ponerX = (rd: number, val: number): void => {
    if (rd !== 0) x[rd] = val | 0;
  };

  for (let paso = 0; paso < limite && parada === null; paso += 1) {
    if (pc < BASE_CODIGO || pc >= finCodigo || (pc - BASE_CODIGO) % 4 !== 0) {
      parada = { causa: 'fuera-del-codigo', pc, direccion: pc };
      break;
    }
    const inst = (palabras[(pc - BASE_CODIGO) / 4] ?? 0) | 0;
    const opcode = inst & 0x7f;
    const rd = (inst >>> 7) & 0x1f;
    const f3 = (inst >>> 12) & 0x7;
    const rs1 = (inst >>> 15) & 0x1f;
    const rs2 = (inst >>> 20) & 0x1f;
    const f7 = (inst >>> 25) & 0x7f;

    const immI = inst >> 20;
    const immS = ((inst >> 25) << 5) | ((inst >>> 7) & 0x1f);
    const immB =
      ((inst >> 31) << 12) |
      (((inst >>> 7) & 1) << 11) |
      (((inst >>> 25) & 0x3f) << 5) |
      (((inst >>> 8) & 0xf) << 1);
    const immU = inst & 0xfffff000;
    const immJ =
      ((inst >> 31) << 20) | (inst & 0xff000) | (((inst >>> 20) & 1) << 11) | (((inst >>> 21) & 0x3ff) << 1);

    let nextPc = (pc + 4) >>> 0;
    const v1 = x[rs1] ?? 0;
    const v2 = x[rs2] ?? 0;

    switch (opcode) {
      case 0b0110111: // LUI
        ponerX(rd, immU);
        break;
      case 0b0010111: // AUIPC
        ponerX(rd, pc + immU);
        break;
      case 0b1101111: {
        // JAL
        const dest = (pc + immJ) >>> 0;
        if (dest % 4 !== 0) {
          parada = { causa: 'salto-desalineado', pc, direccion: dest };
          break;
        }
        ponerX(rd, pc + 4);
        nextPc = dest;
        break;
      }
      case 0b1100111: {
        // JALR
        const dest = ((v1 + immI) & ~1) >>> 0;
        if (dest % 4 !== 0) {
          parada = { causa: 'salto-desalineado', pc, direccion: dest };
          break;
        }
        ponerX(rd, pc + 4);
        nextPc = dest;
        break;
      }
      case 0b1100011: {
        // BRANCH
        let tomar: boolean;
        if (f3 === 0) tomar = v1 === v2;
        else if (f3 === 1) tomar = v1 !== v2;
        else if (f3 === 4) tomar = v1 < v2;
        else if (f3 === 5) tomar = v1 >= v2;
        else if (f3 === 6) tomar = v1 >>> 0 < v2 >>> 0;
        else if (f3 === 7) tomar = v1 >>> 0 >= v2 >>> 0;
        else {
          parada = { causa: 'instruccion-ilegal', pc, direccion: pc };
          break;
        }
        if (tomar) {
          const dest = (pc + immB) >>> 0;
          if (dest % 4 !== 0) {
            parada = { causa: 'salto-desalineado', pc, direccion: dest };
            break;
          }
          nextPc = dest;
        }
        break;
      }
      case 0b0000011: {
        // LOAD
        const dir = (v1 + immI) >>> 0;
        const ancho: 1 | 2 | 4 = f3 === 0 || f3 === 4 ? 1 : f3 === 1 || f3 === 5 ? 2 : 4;
        const conSigno = f3 < 4;
        const leido = leerMem(dir, ancho, conSigno);
        if (typeof leido !== 'number') {
          parada = leido;
          break;
        }
        ponerX(rd, leido);
        break;
      }
      case 0b0100011: {
        // STORE
        const dir = (v1 + immS) >>> 0;
        const ancho: 1 | 2 | 4 = f3 === 0 ? 1 : f3 === 1 ? 2 : 4;
        const err = escribirMem(dir, ancho, v2);
        if (err !== null) {
          parada = err;
          break;
        }
        break;
      }
      case 0b0010011: {
        // OP-IMM
        const shamt = rs2;
        if (f3 === 0) ponerX(rd, v1 + immI);
        else if (f3 === 2) ponerX(rd, v1 < immI ? 1 : 0);
        else if (f3 === 3) ponerX(rd, v1 >>> 0 < immI >>> 0 ? 1 : 0);
        else if (f3 === 4) ponerX(rd, v1 ^ immI);
        else if (f3 === 6) ponerX(rd, v1 | immI);
        else if (f3 === 7) ponerX(rd, v1 & immI);
        else if (f3 === 1) ponerX(rd, v1 << shamt);
        else if (f3 === 5) ponerX(rd, f7 === 0x20 ? v1 >> shamt : v1 >>> shamt);
        else parada = { causa: 'instruccion-ilegal', pc, direccion: pc };
        break;
      }
      case 0b0110011: {
        // OP + M
        if (f7 === 1) {
          if (f3 === 0) ponerX(rd, Math.imul(v1, v2));
          else if (f3 === 1) ponerX(rd, Number(BigInt.asIntN(32, (BigInt(v1) * BigInt(v2)) >> 32n)));
          else if (f3 === 2) {
            ponerX(rd, Number(BigInt.asIntN(32, (BigInt(v1) * BigInt(v2 >>> 0)) >> 32n)));
          } else if (f3 === 3) {
            ponerX(rd, Number(BigInt.asIntN(32, (BigInt(v1 >>> 0) * BigInt(v2 >>> 0)) >> 32n)));
          } else if (f3 === 4) {
            ponerX(rd, v2 === 0 ? -1 : v1 === -0x80000000 && v2 === -1 ? v1 : Math.trunc(v1 / v2));
          } else if (f3 === 5) {
            ponerX(rd, v2 === 0 ? -1 : Math.trunc((v1 >>> 0) / (v2 >>> 0)));
          } else if (f3 === 6) {
            ponerX(rd, v2 === 0 ? v1 : v1 === -0x80000000 && v2 === -1 ? 0 : v1 % v2);
          } else if (f3 === 7) {
            ponerX(rd, v2 === 0 ? v1 : (v1 >>> 0) % (v2 >>> 0));
          }
        } else if (f3 === 0) {
          ponerX(rd, f7 === 0x20 ? v1 - v2 : v1 + v2);
        } else if (f3 === 1) ponerX(rd, v1 << (v2 & 31));
        else if (f3 === 2) ponerX(rd, v1 < v2 ? 1 : 0);
        else if (f3 === 3) ponerX(rd, v1 >>> 0 < v2 >>> 0 ? 1 : 0);
        else if (f3 === 4) ponerX(rd, v1 ^ v2);
        else if (f3 === 5) ponerX(rd, f7 === 0x20 ? v1 >> (v2 & 31) : v1 >>> (v2 & 31));
        else if (f3 === 6) ponerX(rd, v1 | v2);
        else if (f3 === 7) ponerX(rd, v1 & v2);
        else parada = { causa: 'instruccion-ilegal', pc, direccion: pc };
        break;
      }
      case 0b0000111: {
        // FLW
        const dir = (v1 + immI) >>> 0;
        const leido = leerMem(dir, 4, true);
        if (typeof leido !== 'number') {
          parada = leido;
          break;
        }
        f[rd] = leido | 0;
        break;
      }
      case 0b0100111: {
        // FSW
        const dir = (v1 + immS) >>> 0;
        const err = escribirMem(dir, 4, f[rs2] ?? 0);
        if (err !== null) {
          parada = err;
          break;
        }
        break;
      }
      case 0b1010011: {
        // OP-FP
        const fb1 = f[rs1] ?? 0;
        const fb2 = f[rs2] ?? 0;
        const fa = bitsAFloat(fb1);
        const fb = bitsAFloat(fb2);
        if (f7 === 0x00) f[rd] = floatABits(fa + fb);
        else if (f7 === 0x04) f[rd] = floatABits(fa - fb);
        else if (f7 === 0x08) f[rd] = floatABits(fa * fb);
        else if (f7 === 0x0c) f[rd] = floatABits(fa / fb);
        else if (f7 === 0x2c) f[rd] = floatABits(Math.sqrt(fa));
        else if (f7 === 0x10) {
          if (f3 === 0) f[rd] = (fb1 & 0x7fffffff) | (fb2 & 0x80000000);
          else if (f3 === 1) f[rd] = (fb1 & 0x7fffffff) | (~fb2 & 0x80000000);
          else f[rd] = fb1 ^ (fb2 & 0x80000000);
        } else if (f7 === 0x14) {
          const esMin = f3 === 0;
          if (Number.isNaN(fa)) f[rd] = Number.isNaN(fb) ? NAN : fb2;
          else if (Number.isNaN(fb)) f[rd] = fb1;
          else if (fa === fb) f[rd] = esMin ? fb1 | fb2 : fb1 & fb2;
          else f[rd] = fa < fb === esMin ? fb1 : fb2;
        } else if (f7 === 0x60) {
          if (rs2 === 0) {
            if (Number.isNaN(fa)) ponerX(rd, 0x7fffffff);
            else {
              const r = redondearModo(fa, f3);
              ponerX(rd, r > 0x7fffffff ? 0x7fffffff : r < -0x80000000 ? -0x80000000 : r);
            }
          } else {
            if (Number.isNaN(fa)) ponerX(rd, -1);
            else {
              const r = redondearModo(fa, f3);
              ponerX(rd, r > 0xffffffff ? -1 : r < 0 ? 0 : r | 0);
            }
          }
        } else if (f7 === 0x68) {
          f[rd] = floatABits(rs2 === 0 ? v1 : v1 >>> 0);
        } else if (f7 === 0x70) {
          ponerX(rd, f3 === 0 ? fb1 : clasificarFlotante(fb1));
        } else if (f7 === 0x78) {
          f[rd] = v1;
        } else if (f7 === 0x50) {
          if (f3 === 2) ponerX(rd, fa === fb ? 1 : 0);
          else if (f3 === 1) ponerX(rd, fa < fb ? 1 : 0);
          else ponerX(rd, fa <= fb ? 1 : 0);
        } else {
          parada = { causa: 'instruccion-ilegal', pc, direccion: pc };
        }
        break;
      }
      default:
        parada = { causa: 'instruccion-ilegal', pc, direccion: pc };
    }

    if (parada !== null) break;
    retiradas += 1;
    pc = nextPc;
    if (pc === finCodigo) parada = { causa: 'fin', pc, direccion: pc };
    else if (pc < BASE_CODIGO || pc > finCodigo) parada = { causa: 'fuera-del-codigo', pc, direccion: pc };
  }

  const memoria: number[] = [];
  for (let i = 0; i < totalPalabras; i += 1) memoria.push(memVista.getInt32(i * 4, true));
  return {
    pc,
    x: [...x],
    f: [...f],
    memoria,
    retiradas,
    parada,
  };
}
