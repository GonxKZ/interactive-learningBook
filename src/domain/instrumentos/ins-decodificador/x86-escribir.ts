import { de, hexadecimal } from './bits.ts';
import { conMatices, cuenta, enMemoria, mas, saltaSi } from './frases.ts';
import type { Cuenta } from './frases.ts';
import {
  CONDICIONES,
  nombreDeRegistro,
  registro64,
  SE_CUMPLE,
  SUFIJOS,
  sumaDeDireccion,
} from './x86-nombres.ts';
import type { Ancho, EnMemoria, InstruccionX86, Operacion, Operando } from './x86-tipos.ts';

/** Escribir una instrucción de x86-64: con la sintaxis de AT&T y con palabras. */

function memoriaAtt({
  base,
  indice,
  escala,
  desplazamiento,
  desdeElPc,
  segmento,
  sibDeMas,
}: EnMemoria): string {
  const prefijo = segmento === null ? '' : `%${segmento}:`;
  if (desdeElPc) return `${prefijo}${desplazamiento === 0 ? '' : desplazamiento}(%rip)`;
  if (base === null && indice === null && !sibDeMas) return `${prefijo}${desplazamiento}`;
  // LLVM escribe el índice que no está, y lo llama riz, cuando el SIB sobra.
  const cual = indice === null ? 'riz' : registro64(indice);
  const cuanto = indice === null && !sibDeMas ? '' : `,%${cual}${escala === 1 ? '' : `,${escala}`}`;
  const dentro = `(${base === null ? '' : `%${registro64(base)}`}${cuanto})`;
  return `${prefijo}${desplazamiento === 0 ? '' : desplazamiento}${dentro}`;
}

function operandoAtt(operando: Operando): string {
  switch (operando.tipo) {
    case 'registro':
      return `%${nombreDeRegistro(operando)}`;
    case 'memoria':
      return memoriaAtt(operando);
    case 'inmediato':
      return `$${operando.valor}`;
    case 'destino':
      return hexadecimal(operando.direccion);
  }
}

const acumulador = (ancho: Ancho): string => nombreDeRegistro({ numero: 0, ancho, segundoByte: false });

const EXTENDER: Readonly<Record<Ancho, string>> = { 1: '', 2: 'cbtw', 4: 'cwtl', 8: 'cltq' };
const EXTENDER_EN_DOS: Readonly<Record<Ancho, string>> = { 1: '', 2: 'cwtd', 4: 'cltd', 8: 'cqto' };
const SIN_SUFIJO = new Set<Operacion>([
  'leave',
  'endbr64',
  'syscall',
  'ud2',
  'cpuid',
  'hlt',
  'int3',
  'pause',
  'cld',
  'rdtsc',
]);

/** Los nombres que no son el de la operación con la letra del tamaño detrás. */
const NOMBRES: Partial<Record<Operacion, (instruccion: InstruccionX86) => string>> = {
  extender: ({ ancho }) => EXTENDER[ancho],
  'extender-en-dos': ({ ancho }) => EXTENDER_EN_DOS[ancho],
  j: ({ condicion }) => `j${de(CONDICIONES, condicion)}`,
  set: ({ condicion }) => `set${de(CONDICIONES, condicion)}`,
  cmov: ({ condicion, ancho }) => `cmov${de(CONDICIONES, condicion)}${SUFIJOS[ancho]}`,
  movz: (instruccion) => `movz${letraDelOrigen(instruccion)}${SUFIJOS[instruccion.ancho]}`,
  movs: (instruccion) => `movs${letraDelOrigen(instruccion)}${SUFIJOS[instruccion.ancho]}`,
  nop: ({ operandos, ancho }) => (operandos.length === 0 ? 'nop' : `nop${SUFIJOS[ancho]}`),
  enter: () => 'enter',
  jmp: ({ operandos }) => (operandos[0]?.tipo === 'destino' ? 'jmp' : 'jmpq'),
  'copiar-bloque': ({ ancho }) => `movs${SUFIJOS[ancho]}`,
  'llenar-bloque': ({ ancho }) => `stos${SUFIJOS[ancho]}`,
};

function letraDelOrigen({ operandos }: InstruccionX86): string {
  const [, origen] = operandos;
  return origen !== undefined && 'ancho' in origen ? SUFIJOS[origen.ancho] : '';
}

function nombreAtt(instruccion: InstruccionX86): string {
  const { operacion, ancho } = instruccion;
  const especial = NOMBRES[operacion];
  if (especial !== undefined) return especial(instruccion);
  return SIN_SUFIJO.has(operacion) ? operacion : `${operacion}${SUFIJOS[ancho]}`;
}

export function escribirAtt(instruccion: InstruccionX86): string {
  const { operacion, operandos, repite, ancho } = instruccion;
  const nombre = `${repite ? 'rep ' : ''}${nombreAtt(instruccion)}`;
  if (operacion === 'copiar-bloque') return `${nombre} (%rsi), %es:(%rdi)`;
  if (operacion === 'llenar-bloque') {
    return `${nombre} %${acumulador(ancho)}, %es:(%rdi)`;
  }
  if (operandos.length === 0) return nombre;
  const [bytes] = operandos;
  // Estas dos llevan un número de 16 bits, que LLVM escribe con signo. Y `enter` no da la vuelta al orden.
  if ((operacion === 'ret' || operacion === 'enter') && bytes?.tipo === 'inmediato') {
    const cuantos: Operando = { tipo: 'inmediato', valor: BigInt.asIntN(16, bytes.valor) };
    return `${nombre} ${[cuantos, ...operandos.slice(1)].map(operandoAtt).join(', ')}`;
  }
  const indirecta =
    (operacion === 'call' || operacion === 'jmp') && operandos[0]?.tipo !== 'destino' ? '*' : '';
  return `${nombre} ${indirecta}${operandos.toReversed().map(operandoAtt).join(', ')}`;
}

/** Al es el único registro que también es una palabra: «Suma `al` al byte…». */
const enPalabras = (registro: string): string => (registro === 'al' ? '`al`' : registro);

/** Dónde está un operando, con palabras. */
function operandoEnFrase(operando: Operando, siguiente: bigint): string {
  switch (operando.tipo) {
    case 'registro':
      return enPalabras(nombreDeRegistro(operando));
    case 'inmediato':
      return String(operando.valor).replace('-', '−');
    case 'destino':
      return hexadecimal(operando.direccion);
    case 'memoria':
      return enMemoria(operando.ancho, direccionEnFrase(operando, siguiente));
  }
}

function direccionEnFrase(operando: EnMemoria, siguiente: bigint): string {
  const { segmento, desdeElPc, desplazamiento, base, indice } = operando;
  // Lo que se cuenta desde un segmento es una distancia, y puede ser negativa.
  if (segmento !== null && !desdeElPc && base === null && indice === null)
    return mas(segmento, desplazamiento);
  const suma = desdeElPc
    ? hexadecimal(BigInt.asUintN(64, siguiente + BigInt(desplazamiento)))
    : sumaDeDireccion(operando);
  return segmento === null ? suma : `${segmento} + ${suma}`;
}

const CUENTAS: Partial<Record<Operacion, Cuenta>> = {
  add: 'suma',
  sub: 'resta',
  and: 'y',
  or: 'o',
  xor: 'o-exclusiva',
  shl: 'izquierda',
  shr: 'derecha',
  sar: 'derecha-signo',
  ror: 'giro',
};

const DE_DESPLAZAR = new Set<Operacion>(['rol', 'ror', 'rcl', 'rcr', 'shl', 'shr', 'sar']);

const SOLAS: Partial<Record<Operacion, string>> = {
  endbr64: 'Marca un sitio al que se puede llegar con un salto indirecto. No hace nada más',
  syscall: 'Pide un servicio al sistema operativo',
  ud2: 'No es ninguna instrucción, a propósito: detiene el programa si se llega aquí',
  cpuid: 'Pregunta al procesador qué tiene, según el número que haya en eax',
  hlt: 'Para el procesador hasta la próxima interrupción. Solo puede usarla el sistema operativo',
  int3: 'Se detiene y avisa al depurador',
  iret: 'Vuelve de una interrupción',
  pause: 'Avisa de que está esperando en un bucle',
  cld: 'Hace que las copias de bloques avancen hacia direcciones mayores',
  rdtsc: 'Deja en edx y eax cuántos pasos lleva dados el contador de tiempo del procesador',
  leave: 'Copia rbp en rsp y saca rbp de la pila',
  ret: 'Vuelve: saca una dirección de la pila y salta a ella',
};

const DE_UNO: Partial<Record<Operacion, (a: string) => string>> = {
  inc: (a) => `Suma 1 a ${a}`,
  dec: (a) => `Resta 1 a ${a}`,
  neg: (a) => `Cambia el signo de ${a}`,
  not: (a) => `Da la vuelta a los bits de ${a}`,
  bswap: (a) => `Pone los bytes de ${a} en orden contrario`,
  push: (a) => `Resta 8 a rsp y escribe ${a} en la pila`,
  pop: (a) => `Saca 8 bytes de la pila, los deja en ${a} y suma 8 a rsp`,
};

/** Un salto con asterisco no va a su operando. Va a la dirección que está escrita en él. */
const aDonde = (a: string, operando: Operando | undefined): string =>
  operando?.tipo === 'memoria' ? `donde dicen ${a}` : `la dirección que hay en ${a}`;

/** La frase sigue al dato: de dónde sale y a dónde va. */
function copiar(a: string, b: string): string {
  if (/^(?:los|el) /u.test(b)) return `Copia en ${a} ${b}`;
  return /^\p{L}/u.test(b) ? `Copia ${b} en ${a}` : `Pone ${b} en ${a}`;
}

const DE_DOS: Partial<Record<Operacion, (a: string, b: string) => string>> = {
  cmp: (a, b) => `Compara ${a} con ${b}: los resta, tira el resultado y anota en las banderas cómo ha salido`,
  test: (a, b) =>
    a === b
      ? `Mira si ${a} es cero, negativo o positivo, y lo anota en las banderas`
      : `Hace la Y lógica de ${a} y ${b}, y solo anota en las banderas cómo ha salido`,
  adc: (a, b) => `Suma ${b} a ${a}, y uno más si había acarreo (CF = 1)`,
  sbb: (a, b) => `Resta ${b} a ${a}, y uno más si quedaba algo por restar (CF = 1)`,
  mov: copiar,
  movabs: copiar,
  xchg: (a, b) => `Cambia ${a} por ${b}`,
  movz: (a, b) => `Copia en ${a} ${b} y rellena con ceros`,
  movs: (a, b) => `Copia en ${a} ${b} y extiende el signo`,
  bt: (a, b) => `Copia en CF el bit ${b} de ${a}`,
  bts: (a, b) => `Copia en CF el bit ${b} de ${a} y lo pone a 1`,
  btr: (a, b) => `Copia en CF el bit ${b} de ${a} y lo pone a 0`,
  btc: (a, b) => `Copia en CF el bit ${b} de ${a} y le da la vuelta`,
  bsf: (a, b) => `Pone en ${a} el lugar del primer 1 de ${b}, empezando por abajo`,
  bsr: (a, b) => `Pone en ${a} el lugar del primer 1 de ${b}, empezando por arriba`,
  tzcnt: (a, b) => `Pone en ${a} cuántos ceros seguidos hay al final de ${b}`,
  lzcnt: (a, b) => `Pone en ${a} cuántos ceros seguidos hay al principio de ${b}`,
  popcnt: (a, b) => `Pone en ${a} cuántos unos hay en ${b}`,
  rol: (a, b) => `Gira ${a} hacia la izquierda ${bitsQue(b)}`,
  rcl: (a, b) => `Gira ${a} hacia la izquierda ${bitsQue(b)}, pasando por CF`,
  rcr: (a, b) => `Gira ${a} hacia la derecha ${bitsQue(b)}, pasando por CF`,
};
const bitsQue = (b: string): string =>
  b === 'cl' ? 'los bits que diga cl' : b === '1' ? '1 bit' : `${b} bits`;

const doble = (ancho: Ancho): readonly [string, string] => {
  const alto = ancho === 1 ? 'ah' : nombreDeRegistro({ numero: 2, ancho, segundoByte: false });
  return [alto, enPalabras(acumulador(ancho))];
};

function multiplicarODividir({ operacion, ancho }: InstruccionX86, a: string): string | null {
  const [alto, bajo] = doble(ancho);
  const sinSigno = operacion === 'mul' || operacion === 'div' ? ['sin signo'] : [];
  if (operacion === 'mul' || operacion === 'imul') {
    return conMatices(
      sinSigno,
      `Multiplica ${bajo} por ${a} y reparte el resultado entre ${alto} (la mitad de arriba) y ${bajo}`,
    );
  }
  if (operacion !== 'div' && operacion !== 'idiv') return null;
  return conMatices(
    sinSigno,
    `Divide el número que forman ${alto} y ${bajo} entre ${a}. Deja el cociente en ${bajo} y el resto en ${alto}`,
  );
}

function deBloque({ operacion, ancho, repite }: InstruccionX86): string {
  const bytes = ancho === 1 ? '1 byte' : `${ancho} bytes`;
  const veces = repite ? ' Lo repite rcx veces' : '';
  const que =
    operacion === 'copiar-bloque'
      ? `Copia ${bytes} de la dirección rsi a la dirección rdi y avanza las dos`
      : `Escribe ${enPalabras(acumulador(ancho))} en la dirección rdi y la avanza ${bytes}`;
  return veces === '' ? que : `${que}.${veces}`;
}

const MITAD = { 1: 1, 2: 1, 4: 2, 8: 4 } as const;

/** Las que necesitan algo más que los nombres de sus operandos. */
const CON_DETALLE: Partial<
  Record<Operacion, (instruccion: InstruccionX86, siguiente: bigint, a: string, b: string) => string>
> = {
  nop: () => 'No hace nada',
  call: ({ operandos: [uno] }, _siguiente, a) =>
    `Guarda en la pila la dirección de la instrucción siguiente y salta a ${uno?.tipo === 'destino' ? a : aDonde(a, uno)}`,
  jmp: ({ operandos: [uno] }, _siguiente, a) =>
    `Salta a ${uno?.tipo === 'destino' ? `la dirección ${a}` : aDonde(a, uno)}`,
  j: ({ condicion }, _siguiente, a) => saltaSi(a, de(SE_CUMPLE, condicion)),
  set: ({ condicion }, _siguiente, a) => `Pone un 1 en ${a} si ${de(SE_CUMPLE, condicion)}, y un 0 si no`,
  cmov: ({ condicion }, _siguiente, a, b) => `${copiar(a, b)} si ${de(SE_CUMPLE, condicion)}`,
  lea: ({ operandos: [, segundo] }, siguiente, a) =>
    segundo?.tipo === 'memoria'
      ? `Calcula ${direccionEnFrase(segundo, siguiente)} y lo guarda en ${a}, sin tocar la memoria`
      : '',
  enter: (_instruccion, _siguiente, a) => `Guarda rbp en la pila, copia rsp en rbp y resta ${a} a rsp`,
  extender: ({ ancho }) =>
    `Extiende el signo de ${enPalabras(acumulador(MITAD[ancho]))} hasta llenar ${acumulador(ancho)}`,
  'extender-en-dos': ({ ancho }) => {
    const [alto, bajo] = doble(ancho);
    return `Llena ${alto} con el bit de signo de ${bajo}, para preparar una división`;
  },
  'copiar-bloque': deBloque,
  'llenar-bloque': deBloque,
};

function contarCuenta(operacion: Operacion, a: string, b: string): string {
  const que = CUENTAS[operacion];
  if (operacion === 'xor' && a === b) return `Pone ${a} a cero`;
  if (que === undefined) return DE_DOS[operacion]?.(a, b) ?? '';
  // Sumar un número negativo se entiende mejor como una resta.
  if (que === 'suma' && b.startsWith('−')) return cuenta('resta', a, a, b.slice(1));
  if (que === 'resta' && b.startsWith('−')) return cuenta('suma', a, a, b.slice(1));
  return cuenta(que, a, a, b);
}

/** Qué hace, con palabras. `siguiente` es la dirección de la instrucción que viene detrás. */
export function contarX86(instruccion: InstruccionX86, siguiente: bigint): string {
  const { operacion, operandos } = instruccion;
  const [a = '', b, c] = operandos.map((uno) => operandoEnFrase(uno, siguiente));
  const sola = SOLAS[operacion];
  if (sola !== undefined) {
    return operandos[0]?.tipo === 'inmediato' ? `${sola}. Después quita ${a} bytes de la pila` : sola;
  }
  const detalle = CON_DETALLE[operacion];
  if (detalle !== undefined) return detalle(instruccion, siguiente, a, b ?? '');
  // Los desplazamientos con un solo operando son de un bit.
  if (DE_DESPLAZAR.has(operacion)) return contarCuenta(operacion, a, b ?? '1');
  if (b === undefined) return multiplicarODividir(instruccion, a) ?? DE_UNO[operacion]?.(a) ?? '';
  if (operacion !== 'imul') return contarCuenta(operacion, a, b);
  return c === undefined ? cuenta('producto', a, a, b) : cuenta('producto', a, b, c);
}
