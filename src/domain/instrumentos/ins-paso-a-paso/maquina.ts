import { registro64 } from '../ins-decodificador/x86-nombres.ts';
import { leerX86 } from '../ins-decodificador/x86-leer.ts';
import type {
  Ancho,
  EnMemoria,
  EnRegistro,
  InstruccionX86,
  Operacion,
  Operando,
} from '../ins-decodificador/x86-tipos.ts';
import {
  desplazar,
  girar,
  dividir,
  logica,
  multiplicar,
  restar,
  seCumple,
  SIN_BANDERAS,
  sumar,
} from './cuentas.ts';
import type { Banderas, Cuenta } from './cuentas.ts';
import { aHex, comoDireccion, deHex } from './numeros.ts';

/**
 * Un procesador de x86-64 que ejecuta de una en una las instrucciones que sabe leer el decodificador.
 *
 * El programa está en la memoria, en bytes, como en uno de verdad: si algo escribe encima de una
 * dirección de vuelta, `ret` va a donde diga lo que haya quedado.
 */

/** Un trozo seguido de memoria con sus permisos. Fuera de las zonas no hay nada. */
export interface Zona {
  readonly id: string;
  readonly nombre: string;
  readonly base: number;
  readonly bytes: readonly number[];
  readonly escribir: boolean;
  readonly ejecutar: boolean;
}

export type Senal = 'SIGSEGV' | 'SIGBUS' | 'SIGILL' | 'SIGFPE' | 'SIGTRAP';
export type Final =
  | { readonly tipo: 'termina'; readonly codigo: number }
  | { readonly tipo: 'muere'; readonly senal: Senal; readonly motivo: string }
  /** El modelo no llega: no es culpa del programa. */
  | { readonly tipo: 'no-sabe'; readonly motivo: string };

export interface Maquina {
  /** Los dieciséis registros, en el orden de la codificación, con 16 cifras hexadecimales cada uno. */
  readonly registros: readonly string[];
  readonly banderas: Banderas;
  readonly pc: string;
  readonly zonas: readonly Zona[];
  /** Lo que el programa puede leer con `read`, y por dónde va. */
  readonly entrada: readonly number[];
  readonly leidos: number;
  /** Lo que ha escrito con `write`. */
  readonly salida: readonly number[];
  readonly final: Final | null;
}

export type Cambio =
  | { readonly tipo: 'registro'; readonly numero: number; readonly antes: string; readonly ahora: string }
  | {
      readonly tipo: 'memoria';
      readonly direccion: string;
      readonly antes: readonly number[];
      readonly ahora: readonly number[];
    }
  | { readonly tipo: 'banderas'; readonly antes: Banderas; readonly ahora: Banderas }
  | { readonly tipo: 'salto'; readonly clase: 'salta' | 'sigue' | 'llama' | 'vuelve'; readonly a: string }
  | { readonly tipo: 'entrada' | 'salida'; readonly cuantos: number }
  | { readonly tipo: 'final'; readonly final: Final };

export interface Paso {
  readonly maquina: Maquina;
  /** La instrucción que se ha intentado ejecutar, si había alguna. */
  readonly instruccion: InstruccionX86 | null;
  readonly cambios: readonly Cambio[];
}

const RAX = 0;
const RCX = 1;
const RDX = 2;
const RSP = 4;
const RBP = 5;
const RSI = 6;
const RDI = 7;
const R11 = 11;
/** Lo que responde Linux a una petición que no conoce y a una dirección que no es del programa. */
const ENOSYS = -38n;
const EFAULT = -14n;
const EBADF = -9n;

/** Algo que detiene la instrucción a medias. Lo que llevara hecho no cuenta. */
class Fallo extends Error {
  readonly final: Final;
  constructor(final: Final) {
    super(final.tipo);
    this.final = final;
  }
}
const muere = (senal: Senal, motivo: string): Fallo => new Fallo({ tipo: 'muere', senal, motivo });

const zonaDe = (zonas: readonly Zona[], direccion: bigint): Zona | null =>
  zonas.find(({ base, bytes }) => direccion >= BigInt(base) && direccion < BigInt(base + bytes.length)) ??
  null;

/** Solo se usan 48 bits: los de arriba tienen que ser copias del último. */
const esPosible = (direccion: bigint): boolean =>
  BigInt.asUintN(64, BigInt.asIntN(48, direccion)) === direccion;
/** Las direcciones que parten de rsp o de rbp pertenecen al segmento de la pila. */
const vaPorLaPila = ({ base, segmento }: EnMemoria): boolean =>
  segmento === null && (base === RSP || base === RBP);

/** El registro de banderas tal como lo ve `pushfq`, con las que este modelo no lleva en su valor de siempre. */
export const enRflags = ({ cf, pf, zf, sf, of }: Banderas): bigint =>
  0x202n | (cf ? 1n : 0n) | (pf ? 4n : 0n) | (zf ? 0x40n : 0n) | (sf ? 0x80n : 0n) | (of ? 0x800n : 0n);

/** Lo que va cambiando mientras se ejecuta una instrucción. */
class Ejecucion {
  readonly #maquina: Maquina;
  readonly #registros: bigint[];
  readonly siguiente: bigint;
  zonas: readonly Zona[];
  banderas: Banderas;
  pc: bigint;
  leidos: number;
  salida: readonly number[];
  final: Final | null = null;
  readonly cambios: Cambio[] = [];

  constructor(maquina: Maquina, siguiente: bigint) {
    this.#maquina = maquina;
    this.#registros = maquina.registros.map(deHex);
    this.siguiente = siguiente;
    this.zonas = maquina.zonas;
    this.banderas = maquina.banderas;
    this.pc = siguiente;
    this.leidos = maquina.leidos;
    this.salida = maquina.salida;
  }

  acabar(): Maquina {
    const { entrada, registros, banderas } = this.#maquina;
    this.#registros.forEach((valor, numero) => {
      const antes = registros[numero] ?? aHex(0n);
      const ahora = aHex(valor);
      if (antes !== ahora) this.cambios.push({ tipo: 'registro', numero, antes, ahora });
    });
    if (JSON.stringify(banderas) !== JSON.stringify(this.banderas)) {
      this.cambios.push({ tipo: 'banderas', antes: banderas, ahora: this.banderas });
    }
    if (this.final !== null) this.cambios.push({ tipo: 'final', final: this.final });
    return {
      registros: this.#registros.map(aHex),
      banderas: this.banderas,
      pc: aHex(this.pc),
      zonas: this.zonas,
      entrada,
      leidos: this.leidos,
      salida: this.salida,
      final: this.final,
    };
  }

  registro(numero: number): bigint {
    return this.#registros[numero] ?? 0n;
  }
  ponerRegistro(numero: number, valor: bigint): void {
    this.#registros[numero] = BigInt.asUintN(64, valor);
  }

  leerRegistro({ numero, ancho, segundoByte }: EnRegistro): bigint {
    return segundoByte
      ? (this.registro(numero - 4) >> 8n) & 0xffn
      : BigInt.asUintN(8 * ancho, this.registro(numero));
  }

  escribirRegistro({ numero, ancho, segundoByte }: EnRegistro, valor: bigint): void {
    if (segundoByte) {
      this.ponerRegistro(numero - 4, (this.registro(numero - 4) & ~0xff00n) | ((valor & 0xffn) << 8n));
      return;
    }
    // Una escritura de 32 bits borra la mitad de arriba. Las de 8 y 16 la dejan como estaba.
    const mascara = (1n << BigInt(8 * ancho)) - 1n;
    const resto = ancho === 4 ? 0n : this.registro(numero) & ~mascara;
    this.ponerRegistro(numero, resto | (valor & mascara));
  }

  /** La zona en la que caben todos esos bytes. */
  #zonaPara(direccion: bigint, cuantos: number, verbo: 'leer' | 'escribir', porLaPila: boolean): Zona {
    const zona = zonaDe(this.zonas, direccion);
    const ultimo = BigInt.asUintN(64, direccion + BigInt(cuantos - 1));
    if (zona !== null && zonaDe(this.zonas, ultimo) === zona) return zona;
    // Si se llega con rsp o con rbp, el procesador avisa de otra manera, y Linux lo cuenta con otra señal.
    if (porLaPila && !(esPosible(direccion) && esPosible(ultimo))) {
      throw muere(
        'SIGBUS',
        `Ha intentado ${verbo} en ${comoDireccion(direccion)}, una dirección que no puede existir`,
      );
    }
    throw muere(
      'SIGSEGV',
      `Ha intentado ${verbo} en ${comoDireccion(zona === null ? direccion : ultimo)}, donde no hay nada`,
    );
  }

  leerBytes(direccion: bigint, cuantos: number, porLaPila = false): readonly number[] {
    const zona = this.#zonaPara(direccion, cuantos, 'leer', porLaPila);
    const lugar = Number(direccion) - zona.base;
    return zona.bytes.slice(lugar, lugar + cuantos);
  }

  escribirBytes(direccion: bigint, bytes: readonly number[], porLaPila = false): void {
    const zona = this.#zonaPara(direccion, bytes.length, 'escribir', porLaPila);
    if (!zona.escribir) {
      throw muere(
        'SIGSEGV',
        `Ha intentado escribir en ${comoDireccion(direccion)}, y ahí solo se puede leer`,
      );
    }
    const lugar = Number(direccion) - zona.base;
    const antes = zona.bytes.slice(lugar, lugar + bytes.length);
    const suyos = zona.bytes.toSpliced(lugar, bytes.length, ...bytes);
    this.zonas = this.zonas.map((otra) => (otra === zona ? { ...zona, bytes: suyos } : otra));
    this.cambios.push({ tipo: 'memoria', direccion: aHex(direccion), antes, ahora: [...bytes] });
  }

  leerMemoria(direccion: bigint, ancho: Ancho, porLaPila: boolean): bigint {
    return this.leerBytes(direccion, ancho, porLaPila).reduce(
      (suma, byte, lugar) => suma + (BigInt(byte) << BigInt(8 * lugar)),
      0n,
    );
  }
  escribirMemoria(direccion: bigint, ancho: Ancho, valor: bigint, porLaPila: boolean): void {
    this.escribirBytes(
      direccion,
      Array.from({ length: ancho }, (_, lugar) => Number((valor >> BigInt(8 * lugar)) & 0xffn)),
      porLaPila,
    );
  }

  direccionDe({ base, indice, escala, desplazamiento, desdeElPc, segmento }: EnMemoria): bigint {
    const suBase = desdeElPc ? this.siguiente : base === null ? 0n : this.registro(base);
    const suIndice = indice === null ? 0n : this.registro(indice) * BigInt(escala);
    // Los datos propios de cada hilo están en una zona aparte, y fs dice dónde empieza.
    const deHilo = segmento === 'fs' ? BigInt(this.zonas.find(({ id }) => id === 'hilo')?.base ?? 0) : 0n;
    return BigInt.asUintN(64, suBase + suIndice + BigInt(desplazamiento) + deHilo);
  }

  leer(operando: Operando): bigint {
    switch (operando.tipo) {
      case 'registro':
        return this.leerRegistro(operando);
      case 'memoria':
        return this.leerMemoria(this.direccionDe(operando), operando.ancho, vaPorLaPila(operando));
      case 'inmediato':
        return operando.valor;
      case 'destino':
        return operando.direccion;
    }
  }
  escribir(operando: Operando, valor: bigint): void {
    if (operando.tipo === 'registro') this.escribirRegistro(operando, valor);
    if (operando.tipo === 'memoria') {
      this.escribirMemoria(this.direccionDe(operando), operando.ancho, valor, vaPorLaPila(operando));
    }
  }

  apilar(valor: bigint): void {
    const cima = BigInt.asUintN(64, this.registro(RSP) - 8n);
    this.escribirMemoria(cima, 8, valor, true);
    this.ponerRegistro(RSP, cima);
  }
  recoger(): bigint {
    const cima = this.registro(RSP);
    const valor = this.leerMemoria(cima, 8, true);
    this.ponerRegistro(RSP, cima + 8n);
    return valor;
  }

  irA(clase: 'salta' | 'sigue' | 'llama' | 'vuelve', a: bigint): void {
    if (!esPosible(a)) {
      throw muere('SIGSEGV', `Ha intentado saltar a ${comoDireccion(a)}, una dirección que no puede existir`);
    }
    this.pc = a;
    this.cambios.push({ tipo: 'salto', clase, a: aHex(a) });
  }

  acabarCon(final: Final): void {
    this.final = final;
    this.pc = deHex(this.#maquina.pc);
  }

  /** La respuesta del sistema operativo a `syscall`. Solo atiende a leer, escribir y terminar. */
  pedir(): void {
    const [numero, archivo, donde, cuantos] = [RAX, RDI, RSI, RDX].map((cual) => this.registro(cual));
    // Al volver, estos dos registros traen otra cosa: ahí es donde el procesador guarda por dónde iba.
    this.ponerRegistro(RCX, this.siguiente);
    this.ponerRegistro(R11, enRflags(this.banderas));
    if (numero === 60n) {
      this.acabarCon({ tipo: 'termina', codigo: Number((archivo ?? 0n) & 0xffn) });
      return;
    }
    this.ponerRegistro(RAX, this.#respuesta(numero ?? 0n, archivo ?? 0n, donde ?? 0n, cuantos ?? 0n));
  }

  #respuesta(numero: bigint, archivo: bigint, donde: bigint, cuantos: bigint): bigint {
    if (numero !== 0n && numero !== 1n) return ENOSYS;
    if (numero === 0n ? archivo !== 0n : archivo !== 1n && archivo !== 2n) return EBADF;
    const zona = zonaDe(this.zonas, donde);
    const hasta = zona === null ? 0n : BigInt(zona.base + zona.bytes.length) - donde;
    const caben = Number(cuantos < hasta ? cuantos : hasta);
    if (cuantos === 0n) return 0n;
    if (caben === 0 || (numero === 0n && zona?.escribir !== true)) return EFAULT;
    if (numero === 1n) {
      this.salida = [...this.salida, ...this.leerBytes(donde, caben)];
      this.cambios.push({ tipo: 'salida', cuantos: caben });
      return BigInt(caben);
    }
    const llegan = this.#maquina.entrada.slice(this.leidos, this.leidos + caben);
    if (llegan.length > 0) this.escribirBytes(donde, llegan);
    this.leidos += llegan.length;
    this.cambios.push({ tipo: 'entrada', cuantos: llegan.length });
    return BigInt(llegan.length);
  }
}

type Hacer = (e: Ejecucion, instruccion: InstruccionX86, a: Operando, b: Operando) => void;

const extenderDe = (operando: Operando, valor: bigint): bigint =>
  'ancho' in operando ? BigInt.asIntN(8 * operando.ancho, valor) : valor;

/** Las que leen dos operandos, dejan el resultado en el primero y cambian las banderas. */
const conCuenta =
  (cuenta: (a: bigint, b: bigint, ancho: Ancho, antes: Banderas) => Cuenta, guarda = true): Hacer =>
  (e, { ancho }, a, b) => {
    const { resultado, banderas } = cuenta(
      e.leer(a),
      BigInt.asUintN(8 * ancho, e.leer(b)),
      ancho,
      e.banderas,
    );
    e.banderas = banderas;
    if (guarda) e.escribir(a, resultado);
  };

const conDesplazamiento =
  (como: 'shl' | 'shr' | 'sar' | 'rol' | 'ror'): Hacer =>
  (e, { ancho, operandos }, a) => {
    const [, cuantos] = operandos;
    const bits = cuantos === undefined ? 1n : e.leer(cuantos);
    const { resultado, banderas } =
      como === 'rol' || como === 'ror'
        ? girar(como, e.leer(a), bits, ancho, e.banderas)
        : desplazar(como, e.leer(a), bits, ancho, e.banderas);
    e.banderas = banderas;
    e.escribir(a, resultado);
  };

/** `inc` y `dec` dejan CF como estaba. */
const deUnoEnUno =
  (cuenta: typeof sumar): Hacer =>
  (e, { ancho }, a) => {
    const { cf } = e.banderas;
    const { resultado, banderas } = cuenta(e.leer(a), 1n, false, ancho);
    e.banderas = { ...banderas, cf };
    e.escribir(a, resultado);
  };

const acumulador = (numero: number, ancho: Ancho): EnRegistro => ({
  tipo: 'registro',
  numero,
  ancho,
  segundoByte: false,
});
/** La mitad de arriba de un producto: rdx, o ah si los operandos son de un byte. */
const deArriba = (ancho: Ancho): EnRegistro =>
  ancho === 1 ? { ...acumulador(4, 1), segundoByte: true } : acumulador(RDX, ancho);

const conProducto =
  (conSigno: boolean): Hacer =>
  (e, { ancho, operandos }, a, b) => {
    const [, , tercero] = operandos;
    const entero = operandos.length === 1;
    const uno = entero ? e.leerRegistro(acumulador(RAX, ancho)) : e.leer(tercero === undefined ? a : b);
    const otro = BigInt.asUintN(8 * ancho, e.leer(entero ? a : (tercero ?? b)));
    const { alto, bajo, seSale } = multiplicar(uno, otro, conSigno, ancho);
    // El manual deja sin definir ZF, SF y PF. Se quedan como estaban.
    e.banderas = { ...e.banderas, cf: seSale, of: seSale };
    if (!entero) {
      e.escribir(a, bajo);
      return;
    }
    e.escribirRegistro(acumulador(RAX, ancho), bajo);
    e.escribirRegistro(deArriba(ancho), alto);
  };

const conDivision =
  (conSigno: boolean): Hacer =>
  (e, { ancho }, a) => {
    const divisor = e.leer(a);
    const hecha = dividir(
      e.leerRegistro(deArriba(ancho)),
      e.leerRegistro(acumulador(RAX, ancho)),
      divisor,
      conSigno,
      ancho,
    );
    if (hecha === null) {
      throw muere(
        'SIGFPE',
        divisor === 0n ? 'Ha intentado dividir entre cero' : 'El cociente no cabe en el registro',
      );
    }
    e.escribirRegistro(acumulador(RAX, ancho), hecha.cociente);
    e.escribirRegistro(deArriba(ancho), hecha.resto);
  };

const copiar: Hacer = (e, _instruccion, a, b) => {
  e.escribir(a, e.leer(b));
};
const saltarA =
  (clase: 'salta' | 'llama'): Hacer =>
  (e, _instruccion, a) => {
    const destino = e.leer(a);
    if (clase === 'llama') e.apilar(e.siguiente);
    e.irA(clase, destino);
  };

const HACER: Partial<Record<Operacion, Hacer>> = {
  mov: copiar,
  movabs: copiar,
  movz: copiar,
  movs: (e, _instruccion, a, b) => {
    e.escribir(a, extenderDe(b, e.leer(b)));
  },
  lea: (e, _instruccion, a, b) => {
    if (b.tipo === 'memoria') e.escribir(a, e.direccionDe(b));
  },
  xchg: (e, _instruccion, a, b) => {
    const [uno, otro] = [e.leer(a), e.leer(b)];
    e.escribir(a, otro);
    e.escribir(b, uno);
  },
  add: conCuenta((a, b, ancho) => sumar(a, b, false, ancho)),
  adc: conCuenta((a, b, ancho, { cf }) => sumar(a, b, cf, ancho)),
  sub: conCuenta((a, b, ancho) => restar(a, b, false, ancho)),
  sbb: conCuenta((a, b, ancho, { cf }) => restar(a, b, cf, ancho)),
  cmp: conCuenta((a, b, ancho) => restar(a, b, false, ancho), false),
  and: conCuenta((a, b, ancho) => logica(a & b, ancho)),
  or: conCuenta((a, b, ancho) => logica(a | b, ancho)),
  xor: conCuenta((a, b, ancho) => logica(a ^ b, ancho)),
  test: conCuenta((a, b, ancho) => logica(a & b, ancho), false),
  inc: deUnoEnUno(sumar),
  dec: deUnoEnUno(restar),
  neg: (e, { ancho }, a) => {
    const { resultado, banderas } = restar(0n, e.leer(a), false, ancho);
    e.banderas = banderas;
    e.escribir(a, resultado);
  },
  not: (e, { ancho }, a) => {
    e.escribir(a, BigInt.asUintN(8 * ancho, ~e.leer(a)));
  },
  shl: conDesplazamiento('shl'),
  shr: conDesplazamiento('shr'),
  sar: conDesplazamiento('sar'),
  rol: conDesplazamiento('rol'),
  ror: conDesplazamiento('ror'),
  mul: conProducto(false),
  imul: conProducto(true),
  div: conDivision(false),
  idiv: conDivision(true),
  extender: (e, { ancho }) => {
    const mitad = ancho === 8 ? 4 : ancho === 4 ? 2 : 1;
    e.escribirRegistro(
      acumulador(RAX, ancho),
      BigInt.asIntN(8 * mitad, e.leerRegistro(acumulador(RAX, mitad))),
    );
  },
  'extender-en-dos': (e, { ancho }) => {
    const negativo = BigInt.asIntN(8 * ancho, e.leerRegistro(acumulador(RAX, ancho))) < 0n;
    e.escribirRegistro(acumulador(RDX, ancho), negativo ? -1n : 0n);
  },
  push: (e, _instruccion, a) => {
    e.apilar(e.leer(a));
  },
  pop: (e, _instruccion, a) => {
    e.escribir(a, e.recoger());
  },
  leave: (e) => {
    e.ponerRegistro(RSP, e.registro(RBP));
    e.ponerRegistro(RBP, e.recoger());
  },
  call: saltarA('llama'),
  jmp: saltarA('salta'),
  ret: (e, { operandos }) => {
    const [quita] = operandos;
    const vuelta = e.recoger();
    if (quita !== undefined) e.ponerRegistro(RSP, e.registro(RSP) + e.leer(quita));
    e.irA('vuelve', vuelta);
  },
  j: (e, { condicion }, a) => {
    if (seCumple(condicion, e.banderas)) e.irA('salta', e.leer(a));
    else e.irA('sigue', e.siguiente);
  },
  set: (e, { condicion }, a) => {
    e.escribir(a, seCumple(condicion, e.banderas) ? 1n : 0n);
  },
  cmov: (e, { condicion }, a, b) => {
    // El origen se lee aunque la condición no se cumpla, y una copia de 32 bits que no se hace también
    // borra la mitad de arriba.
    const origen = e.leer(b);
    e.escribir(a, seCumple(condicion, e.banderas) ? origen : e.leer(a));
  },
  syscall: (e) => {
    e.pedir();
  },
  nop: () => undefined,
  endbr64: () => undefined,
  hlt: () => {
    throw muere('SIGSEGV', 'Solo el sistema operativo puede parar el procesador con hlt');
  },
  ud2: () => {
    throw muere('SIGILL', 'Ha llegado a ud2, que no es ninguna instrucción, a propósito');
  },
  int3: () => {
    throw muere('SIGTRAP', 'Ha llegado a int3, que avisa a un depurador, y no hay ninguno mirando');
  },
};

const NADA: Operando = { tipo: 'inmediato', valor: 0n };
const MAXIMO = 15;

/** Los bytes que hay a partir de `pc`, si se pueden ejecutar. */
function buscar({ zonas }: Maquina, pc: bigint): readonly number[] {
  const zona = zonaDe(zonas, pc);
  if (zona === null) {
    throw muere('SIGSEGV', `Ha ido a buscar una instrucción a ${comoDireccion(pc)}, donde no hay nada`);
  }
  if (!zona.ejecutar) {
    throw muere(
      'SIGSEGV',
      `Ha ido a buscar una instrucción a ${comoDireccion(pc)}, y esa zona de la memoria no se puede ejecutar`,
    );
  }
  const lugar = Number(pc) - zona.base;
  return zona.bytes.slice(lugar, lugar + MAXIMO);
}

function intentar(maquina: Maquina): Paso {
  const pc = deHex(maquina.pc);
  const bytes = buscar(maquina, pc);
  const { largo, instruccion } = leerX86(bytes, pc);
  if (instruccion === null || largo > bytes.length) {
    throw new Fallo({
      tipo: 'no-sabe',
      motivo: `Los bytes que hay en ${comoDireccion(pc)} no son ninguna instrucción de las que conoce esta máquina`,
    });
  }
  const hacer = HACER[instruccion.operacion];
  if (hacer === undefined) {
    throw new Fallo({ tipo: 'no-sabe', motivo: `Esta máquina no sabe ejecutar ${instruccion.operacion}` });
  }
  const ejecucion = new Ejecucion(maquina, BigInt.asUintN(64, pc + BigInt(largo)));
  const [a = NADA, b = NADA] = instruccion.operandos;
  hacer(ejecucion, instruccion, a, b);
  return { maquina: ejecucion.acabar(), instruccion, cambios: ejecucion.cambios };
}

/** Ejecuta la instrucción que señala el contador de programa. Una máquina parada se queda como está. */
export function ejecutar(maquina: Maquina): Paso {
  if (maquina.final !== null) return { maquina, instruccion: null, cambios: [] };
  try {
    return intentar(maquina);
  } catch (error) {
    if (!(error instanceof Fallo)) throw error;
    const { final } = error;
    return { maquina: { ...maquina, final }, instruccion: null, cambios: [{ tipo: 'final', final }] };
  }
}

export const valorDe = ({ registros }: Maquina, numero: number): bigint => deHex(registros[numero] ?? '0');

/** Una máquina recién encendida: los registros a cero, salvo los que se pidan. */
export function encender(
  zonas: readonly Zona[],
  pc: number,
  registros: ReadonlyMap<string, bigint> = new Map(),
  entrada: readonly number[] = [],
): Maquina {
  return {
    registros: Array.from({ length: 16 }, (_, numero) => aHex(registros.get(registro64(numero)) ?? 0n)),
    banderas: SIN_BANDERAS,
    pc: aHex(BigInt(pc)),
    zonas,
    entrada,
    leidos: 0,
    salida: [],
    final: null,
  };
}
