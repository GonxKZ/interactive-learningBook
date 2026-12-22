import { de, direccionEn, hexadecimal } from './bits.ts';
import { conMatices, cuenta, enFrase, enMemoria, mas, saltaSi } from './frases.ts';
import type { Cuenta } from './frases.ts';
import { CARGAS, ESCRITURAS } from './riscv-leer.ts';
import type { Leido } from './riscv-leer.ts';

/** Escribir una instrucción de RISC-V, en ensamblador y con palabras. */

const REGISTROS =
  'zero ra sp gp tp t0 t1 t2 s0 s1 a0 a1 a2 a3 a4 a5 a6 a7 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 t3 t4 t5 t6'.split(
    ' ',
  );
export const registro = (numero: number): string => de(REGISTROS, numero);

const COMO_CUENTA: Readonly<Record<string, Cuenta>> = {
  add: 'suma',
  sub: 'resta',
  sll: 'izquierda',
  srl: 'derecha',
  sra: 'derecha-signo',
  xor: 'o-exclusiva',
  or: 'o',
  and: 'y',
  mul: 'producto',
  div: 'cociente',
  divu: 'cociente',
  rem: 'resto',
  remu: 'resto',
};
const BYTES: Readonly<Record<string, number>> = { b: 1, h: 2, w: 4, d: 8 };
const CONDICIONES: Readonly<Record<string, string>> = {
  beq: 'es igual que',
  bne: 'es distinto de',
  blt: 'es menor que',
  bge: 'es mayor o igual que',
  bltu: 'es menor que',
  bgeu: 'es mayor o igual que',
};
const SIGUIENTE = 'la dirección de la instrucción siguiente';

interface Escrita {
  readonly texto: string;
  readonly hace: string;
}

function escribirAtomica({ op, rd, rs1, rs2 }: Leido): Escrita {
  const [nombre = '', letra = ''] = op.split('.');
  const donde = enMemoria(letra === 'w' ? 4 : 8, registro(rs1));
  const d = registro(rd);
  const b = registro(rs2);
  if (nombre === 'lr') {
    return {
      texto: `${op} ${d}, (${registro(rs1)})`,
      hace: `Carga en ${d} ${donde} y se queda pendiente de si alguien los cambia`,
    };
  }
  const texto = `${op} ${d}, ${b}, (${registro(rs1)})`;
  if (nombre === 'sc')
    return {
      texto,
      hace: `Escribe ${b} en ${donde} si nadie los ha cambiado, y pone en ${d} un 0 si ha podido`,
    };
  const verbos: Readonly<Record<string, string>> = {
    amoadd: `les suma ${b}`,
    amoswap: `los cambia por ${b}`,
    amoxor: `les hace la O exclusiva con ${b}`,
    amoor: `les hace la O lógica con ${b}`,
    amoand: `les hace la Y lógica con ${b}`,
    amomin: `deja el menor entre ellos y ${b}`,
    amomax: `deja el mayor entre ellos y ${b}`,
    amominu: `deja el menor entre ellos y ${b}, sin signo`,
    amomaxu: `deja el mayor entre ellos y ${b}, sin signo`,
  };
  return { texto, hace: `De una sola vez, carga en ${d} ${donde} y ${verbos[nombre] ?? ''}` };
}

function escribirSalto({ op, rs1, rs2, inmediato }: Leido, direccion: bigint): Escrita {
  const destino = hexadecimal(direccionEn(direccion, inmediato));
  const a = registro(rs1);
  const b = registro(rs2);
  const signo = op.endsWith('u') ? ', sin signo' : '';
  const hace = saltaSi(destino, `${a} ${CONDICIONES[op] ?? ''} ${b === 'zero' ? '0' : b}${signo}`);
  if (rs1 === 0 && op === 'bge')
    return { texto: `blez ${b}, ${destino}`, hace: saltaSi(destino, `${b} es menor o igual que 0`) };
  if (rs2 === 0 && !op.endsWith('u')) return { texto: `${op}z ${a}, ${destino}`, hace };
  if (rs1 === 0 && op === 'blt')
    return { texto: `bgtz ${b}, ${destino}`, hace: saltaSi(destino, `${b} es mayor que 0`) };
  return { texto: `${op} ${a}, ${b}, ${destino}`, hace };
}

function escribirInmediata({ op, rd, rs1, inmediato }: Leido): Escrita {
  const d = registro(rd);
  const a = registro(rs1);
  if (op === 'addi') {
    if (rd === 0 && rs1 === 0 && inmediato === 0) return { texto: 'nop', hace: 'No hace nada' };
    if (rs1 === 0) return { texto: `li ${d}, ${inmediato}`, hace: `Pone ${enFrase(inmediato)} en ${d}` };
    if (inmediato === 0) return { texto: `mv ${d}, ${a}`, hace: `Copia ${a} en ${d}` };
  }
  if (op === 'addiw' && inmediato === 0) {
    return {
      texto: `sext.w ${d}, ${a}`,
      hace: `Copia en ${d} los 32 bits bajos de ${a}, extendiendo el signo`,
    };
  }
  if (op === 'xori' && inmediato === -1)
    return { texto: `not ${d}, ${a}`, hace: `Pone en ${d} los bits de ${a} al revés` };
  if (op === 'sltiu' && inmediato === 1)
    return { texto: `seqz ${d}, ${a}`, hace: `Pone en ${d} un 1 si ${a} es 0, y un 0 si no` };
  if (op === 'andi' && inmediato === 255) {
    return { texto: `zext.b ${d}, ${a}`, hace: `Copia en ${d} el byte bajo de ${a} y rellena con ceros` };
  }
  const texto = `${op} ${d}, ${a}, ${inmediato}`;
  if (op.startsWith('slti')) {
    const signo = op.endsWith('u') ? ', sin signo' : '';
    return {
      texto,
      hace: `Pone en ${d} un 1 si ${a} es menor que ${enFrase(inmediato)}${signo}, y un 0 si no`,
    };
  }
  const base = op.replace(/iw?$/u, '');
  const que = base === 'add' && inmediato < 0 ? 'resta' : (COMO_CUENTA[base] ?? 'suma');
  const contada = cuenta(que, d, a, que === 'resta' ? String(-inmediato) : enFrase(inmediato));
  return { texto, hace: conMatices(op.endsWith('w') ? ['con 32 bits'] : [], contada) };
}

function escribirConRegistros({ op, rd, rs1, rs2 }: Leido): Escrita {
  const d = registro(rd);
  const a = registro(rs1);
  const b = registro(rs2);
  if ((op === 'sub' || op === 'subw') && rs1 === 0) {
    return {
      texto: `neg${op.slice(3)} ${d}, ${b}`,
      hace: `Pone en ${d} el valor de ${b} con el signo cambiado`,
    };
  }
  const texto = `${op} ${d}, ${a}, ${b}`;
  if (op === 'slt' || op === 'sltu') {
    if (op === 'sltu' && rs1 === 0)
      return { texto: `snez ${d}, ${b}`, hace: `Pone en ${d} un 1 si ${b} no es 0, y un 0 si lo es` };
    if (op === 'slt' && rs2 === 0)
      return { texto: `sltz ${d}, ${a}`, hace: `Pone en ${d} un 1 si ${a} es negativo, y un 0 si no` };
    if (op === 'slt' && rs1 === 0)
      return { texto: `sgtz ${d}, ${b}`, hace: `Pone en ${d} un 1 si ${b} es mayor que 0, y un 0 si no` };
    return {
      texto,
      hace: `Pone en ${d} un 1 si ${a} es menor que ${b}${op === 'sltu' ? ', sin signo' : ''}, y un 0 si no`,
    };
  }
  if (op.startsWith('mulh'))
    return { texto, hace: `Multiplica ${a} por ${b} y guarda en ${d} los 64 bits altos del producto` };
  const doble = op.endsWith('w');
  const base = doble ? op.slice(0, -1) : op;
  const matices = [...(doble ? ['con 32 bits'] : []), ...(base.endsWith('u') ? ['sin signo'] : [])];
  return { texto, hace: conMatices(matices, cuenta(COMO_CUENTA[base] ?? 'suma', d, a, b)) };
}

function escribirEnlace({ op, rd, rs1, inmediato }: Leido, direccion: bigint): Escrita {
  const d = registro(rd);
  if (op === 'jal') {
    const destino = hexadecimal(direccionEn(direccion, inmediato));
    if (rd === 0) return { texto: `j ${destino}`, hace: `Salta a la dirección ${destino}` };
    return {
      texto: rd === 1 ? `jal ${destino}` : `jal ${d}, ${destino}`,
      hace: `Guarda en ${d} ${SIGUIENTE} y salta a ${destino}`,
    };
  }
  const a = registro(rs1);
  const donde = mas(a, inmediato);
  if (rd === 0 && rs1 === 1 && inmediato === 0)
    return { texto: 'ret', hace: 'Vuelve: salta a la dirección guardada en ra' };
  const salta = rd === 0 ? `Salta a la dirección ${donde}` : `Guarda en ${d} ${SIGUIENTE} y salta a ${donde}`;
  const destino = inmediato === 0 ? a : `${inmediato}(${a})`;
  if (rd === 0) return { texto: `jr ${destino}`, hace: salta };
  return { texto: rd === 1 ? `jalr ${destino}` : `jalr ${d}, ${destino}`, hace: salta };
}

const SUELTAS: Readonly<Record<string, string>> = {
  ecall: 'Pide un servicio al sistema operativo',
  ebreak: 'Se detiene y avisa al depurador',
  fence: 'Ordena los accesos a memoria y a dispositivos de antes y de después',
  'fence rw, rw': 'Los accesos a memoria de antes se ven antes que los de después',
  'fence.i': 'Hace visibles las instrucciones que se acaban de escribir en memoria',
};

export function escribir(leido: Leido, direccion: bigint): Escrita {
  const { op, rd, rs1, rs2, inmediato } = leido;
  const suelta = SUELTAS[op];
  if (suelta !== undefined) return { texto: op, hace: suelta };
  if (op.startsWith('amo') || op.startsWith('lr.') || op.startsWith('sc.')) return escribirAtomica(leido);
  if (op in CONDICIONES) return escribirSalto(leido, direccion);
  if (op === 'jal' || op === 'jalr') return escribirEnlace(leido, direccion);
  if (op === 'lui') {
    return {
      texto: `lui ${registro(rd)}, ${inmediato}`,
      hace: `Pone ${inmediato} en los bits 12 a 31 de ${registro(rd)} y ceros en los 12 de abajo`,
    };
  }
  if (op === 'auipc') {
    return {
      texto: `auipc ${registro(rd)}, ${inmediato}`,
      hace: `Suma ${inmediato} · 4096 a la dirección de esta instrucción y guarda el resultado en ${registro(rd)}`,
    };
  }
  const memoria = enMemoria(BYTES[op.slice(1, 2)] ?? 8, mas(registro(rs1), inmediato));
  if (CARGAS.includes(op)) {
    const relleno = op.endsWith('u') ? ' y rellena con ceros' : op === 'ld' ? '' : ' y extiende el signo';
    return {
      texto: `${op} ${registro(rd)}, ${inmediato}(${registro(rs1)})`,
      hace: `Carga en ${registro(rd)} ${memoria}${relleno}`,
    };
  }
  if (ESCRITURAS.includes(op)) {
    const parte = op === 'sd' ? registro(rs2) : `la parte baja de ${registro(rs2)}`;
    return {
      texto: `${op} ${registro(rs2)}, ${inmediato}(${registro(rs1)})`,
      hace: `Escribe ${parte} en ${memoria}`,
    };
  }
  if (/iw?$/u.test(op) || op === 'sltiu') return escribirInmediata(leido);
  return escribirConRegistros(leido);
}
