/** Una instrucción de x86-64 ya leída. La usa el decodificador para escribirla y las máquinas para ejecutarla. */

/** Cuántos bytes mueve o calcula. */
export type Ancho = 1 | 2 | 4 | 8;

export interface EnRegistro {
  readonly tipo: 'registro';
  /** Del 0 (rax) al 15 (r15), en el orden de la codificación. */
  readonly numero: number;
  readonly ancho: Ancho;
  /** Los cuatro nombres antiguos del segundo byte: ah, ch, dh y bh. */
  readonly segundoByte: boolean;
}

export interface EnMemoria {
  readonly tipo: 'memoria';
  readonly ancho: Ancho;
  readonly base: number | null;
  readonly indice: number | null;
  readonly escala: 1 | 2 | 4 | 8;
  readonly desplazamiento: number;
  /** Cuenta desde la instrucción siguiente. */
  readonly desdeElPc: boolean;
  readonly segmento: 'cs' | 'fs' | 'gs' | null;
  /** Lleva un byte SIB que no hacía falta. */
  readonly sibDeMas: boolean;
}

export interface Inmediato {
  readonly tipo: 'inmediato';
  /** Como lo escribe LLVM: con signo si se ha extendido, y sin él si llena el operando. */
  readonly valor: bigint;
}

/** Un salto a una dirección escrita en la propia instrucción. */
export interface Destino {
  readonly tipo: 'destino';
  readonly direccion: bigint;
}

export type Operando = EnRegistro | EnMemoria | Inmediato | Destino;

export type Aritmetica = 'add' | 'or' | 'adc' | 'sbb' | 'and' | 'sub' | 'xor' | 'cmp';
export type Desplaza = 'rol' | 'ror' | 'rcl' | 'rcr' | 'shl' | 'shr' | 'sar';
export type Operacion =
  | Aritmetica
  | Desplaza
  | 'test'
  | 'mov'
  /** El mov que lleva dentro un número de 64 bits. */
  | 'movabs'
  | 'lea'
  | 'xchg'
  | 'push'
  | 'pop'
  | 'call'
  | 'ret'
  | 'jmp'
  | 'leave'
  | 'enter'
  | 'inc'
  | 'dec'
  | 'neg'
  | 'not'
  | 'mul'
  | 'imul'
  | 'div'
  | 'idiv'
  | 'movz'
  | 'movs'
  /** Los tres nombres que dependen de una condición. */
  | 'j'
  | 'set'
  | 'cmov'
  /** Extender el acumulador: cltq y sus hermanas, y cqto y las suyas. */
  | 'extender'
  | 'extender-en-dos'
  | 'bt'
  | 'bts'
  | 'btr'
  | 'btc'
  | 'bsf'
  | 'bsr'
  | 'tzcnt'
  | 'lzcnt'
  | 'popcnt'
  | 'bswap'
  | 'copiar-bloque'
  | 'llenar-bloque'
  | 'nop'
  | SinOperandos;
export type SinOperandos =
  'endbr64' | 'syscall' | 'ud2' | 'cpuid' | 'hlt' | 'int3' | 'iret' | 'pause' | 'cld' | 'rdtsc';

export interface InstruccionX86 {
  readonly operacion: Operacion;
  readonly ancho: Ancho;
  /** De 0 a 15, solo en `j`, `set` y `cmov`. */
  readonly condicion: number;
  readonly repite: boolean;
  /** Primero el destino. Los desplazamientos con uno solo son de un bit. AT&T los escribe al revés. */
  readonly operandos: readonly Operando[];
}
