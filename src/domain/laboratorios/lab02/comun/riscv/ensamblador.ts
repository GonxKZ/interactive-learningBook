/**
 * El ensamblador del laboratorio: convierte el texto que escribe el lector en instrucciones con su
 * dirección, su palabra de 32 bits y la línea de la que salen.
 *
 * Lee la sintaxis de LLVM, con etiquetas, comentarios con `#` y las pseudoinstrucciones de la tabla del
 * manual de ensamblador (riscv-2025-asm-manual, capítulo 29, págs. 42-45). Cada pseudoinstrucción se
 * expande en las mismas instrucciones que elige LLVM, salvo `li` con un número que acaba en ceros: aquí
 * siempre es `lui` y `addi`, la forma de la tabla, y LLVM a veces prefiere `addi` y `slli`.
 */
import {
  MODOS_DE_REDONDEO,
  bancosDe,
  codificar,
  esOperacion,
  redondeoDe,
  sintaxisDe,
  textoDe,
} from './instrucciones.ts';
import type { Instruccion, Operacion } from './instrucciones.ts';
import { registroDe } from './registros.ts';
import type { Banco } from './registros.ts';
import { literal } from '../../../../texto/marcado.ts';

/** Donde empieza la memoria de instrucciones. */
export const DIRECCION_DEL_CODIGO = 0x1000;

/** Lo que cabe en la memoria de instrucciones: 4 KiB, hasta donde empiezan los datos. */
export const MAXIMO_DE_INSTRUCCIONES = 1024;

export interface InstruccionEnsamblada {
  readonly direccion: number;
  readonly instruccion: Instruccion;
  readonly palabra: number;
  /** La línea del texto de la que sale, contando desde 1. */
  readonly linea: number;
  /** La instrucción real en ensamblador; una pseudoinstrucción da una o dos. */
  readonly texto: string;
  /** Lo que escribió el lector, con los espacios en su sitio. Si su línea da dos instrucciones, `texto`. */
  readonly escrito: string;
}

export interface Etiqueta {
  readonly nombre: string;
  readonly direccion: number;
  readonly linea: number;
}

export interface Programa {
  readonly instrucciones: readonly InstruccionEnsamblada[];
  readonly etiquetas: readonly Etiqueta[];
}

export interface ErrorDeEnsamblado {
  readonly linea: number;
  /** Con las marcas del libro. Lo que cita va protegido, para que se lea tal como se escribió. */
  readonly mensaje: string;
}

export type Ensamblado =
  | { readonly correcto: true; readonly programa: Programa }
  | { readonly correcto: false; readonly errores: readonly ErrorDeEnsamblado[] };

/** Un error en una línea: se lanza al leer un operando y se recoge al terminar la línea. */
class Fallo extends Error {}

interface Sentencia {
  readonly linea: number;
  readonly mnemonico: string;
  readonly operandos: readonly string[];
  readonly direccion: number;
}

type Campos = Omit<Instruccion, 'operacion'>;

const vacia: Campos = { rd: 0, rs1: 0, rs2: 0, inmediato: 0, redondeo: 0 };
const crear = (operacion: Operacion, campos: Partial<Campos>): Instruccion => ({
  operacion,
  ...vacia,
  ...campos,
});

const ETIQUETA = /^\s*([A-Za-z_][\w.]*)\s*:/u;

function leerNumero(texto: string): number {
  const sinSigno = texto.replace(/^[+-]/u, '');
  const signo = texto.startsWith('-') ? -1 : 1;
  if (/^0x[0-9a-f]+$/iu.test(sinSigno)) return signo * Number.parseInt(sinSigno.slice(2), 16);
  if (/^0b[01]+$/iu.test(sinSigno)) return signo * Number.parseInt(sinSigno.slice(2), 2);
  if (/^[0-9]+$/u.test(sinSigno)) return signo * Number.parseInt(sinSigno, 10);
  throw new Fallo(`«${literal(texto)}» no es un número.`);
}

function leerRegistro(banco: Banco, texto: string): number {
  const numero = registroDe(banco, texto);
  if (numero === null) {
    throw new Fallo(
      `«${literal(texto)}» no es un registro ${banco === 'x' ? 'entero' : 'de coma flotante'}.`,
    );
  }
  return numero;
}

function enAlcance(valor: number, minimo: number, maximo: number, mnemonico: string): number {
  if (valor < minimo || valor > maximo) {
    throw new Fallo(
      `${String(valor)} no cabe en «${literal(mnemonico)}», que admite de ${String(minimo)} a ${String(maximo)}.`,
    );
  }
  return valor;
}

function leerAcceso(texto: string, mnemonico: string): { readonly inmediato: number; readonly rs1: number } {
  const partes = /^(.*)\(\s*([^()\s]+)\s*\)$/u.exec(texto);
  if (partes === null)
    throw new Fallo(`«${literal(texto)}» no es un acceso a memoria: se escribe como «8(sp)».`);
  const [, desplazamiento = '', base = ''] = partes;
  const inmediato = desplazamiento.trim() === '' ? 0 : leerNumero(desplazamiento.trim());
  return { inmediato: enAlcance(inmediato, -2048, 2047, mnemonico), rs1: leerRegistro('x', base) };
}

/** La distancia en bytes hasta el destino de un salto, que es una etiqueta o un número. */
function leerDestino(
  texto: string,
  sentencia: Sentencia,
  etiquetas: ReadonlyMap<string, Etiqueta>,
  bitsDeAlcance: number,
): number {
  const etiqueta = etiquetas.get(texto);
  const esNombre = /^[A-Za-z_]/u.test(texto);
  if (etiqueta === undefined && esNombre)
    throw new Fallo(`La etiqueta «${literal(texto)}» no está definida.`);
  const distancia = etiqueta === undefined ? leerNumero(texto) : etiqueta.direccion - sentencia.direccion;
  if (distancia % 2 !== 0)
    throw new Fallo(`La distancia de un salto tiene que ser par, y ${String(distancia)} no lo es.`);
  const maximo = 2 ** bitsDeAlcance;
  if (distancia < -maximo || distancia > maximo - 2) {
    throw new Fallo(
      `El destino queda a ${String(distancia)} bytes, fuera del alcance de «${literal(sentencia.mnemonico)}», de ${String(-maximo)} a ${String(maximo - 2)}.`,
    );
  }
  return distancia;
}

function leerModo(operacion: Operacion, texto: string | undefined): number {
  if (texto === undefined) return 7;
  const modo = MODOS_DE_REDONDEO[texto];
  if (modo === undefined) throw new Fallo(`«${literal(texto)}» no es un modo de redondeo.`);
  if (redondeoDe(operacion) === 'al-par' && modo !== 0 && modo !== 7) {
    throw new Fallo(
      `«${operacion}» redondea aquí siempre al par más cercano: el modo «${literal(texto)}» solo vale en fcvt.w.s y fcvt.wu.s.`,
    );
  }
  return modo;
}

function exigirOperandos(sentencia: Sentencia, ...admitidos: number[]): void {
  const hay = sentencia.operandos.length;
  if (admitidos.includes(hay)) return;
  const pide = admitidos[0] ?? 0;
  throw new Fallo(
    `«${literal(sentencia.mnemonico)}» lleva ${String(pide)} operando${pide === 1 ? '' : 's'} y aquí hay ${String(hay)}.`,
  );
}

/** Lo que carga `li`: una instrucción si basta con `addi` o con `lui`, y si no, las dos. */
function cargarInmediato(rd: number, valor: number): Instruccion[] {
  const conSigno = valor | 0;
  const bajo = (conSigno << 20) >> 20;
  const alto = ((conSigno - bajo) >>> 12) & 0xfffff;
  if (alto === 0) return [crear('addi', { rd, inmediato: bajo })];
  const lui = crear('lui', { rd, inmediato: alto });
  return bajo === 0 ? [lui] : [lui, crear('addi', { rd, rs1: rd, inmediato: bajo })];
}

const ALCANCE_DE_BIFURCACION = 12;
const ALCANCE_DE_JAL = 20;

type Lectura = (sentencia: Sentencia, etiquetas: ReadonlyMap<string, Etiqueta>) => Instruccion[];

const operando = (sentencia: Sentencia, indice: number): string => sentencia.operandos[indice] ?? '';

/** Las pseudoinstrucciones de una sola forma: cuántos operandos llevan y en qué se convierten. */
const registros = (sentencia: Sentencia, ...bancos: Banco[]): number[] => {
  exigirOperandos(sentencia, bancos.length);
  return bancos.map((banco, indice) => leerRegistro(banco, operando(sentencia, indice)));
};

const bifurcacionConCero =
  (operacion: Operacion, ceroPrimero: boolean): Lectura =>
  (sentencia, etiquetas) => {
    exigirOperandos(sentencia, 2);
    const rs = leerRegistro('x', operando(sentencia, 0));
    const inmediato = leerDestino(operando(sentencia, 1), sentencia, etiquetas, ALCANCE_DE_BIFURCACION);
    return [crear(operacion, ceroPrimero ? { rs1: 0, rs2: rs, inmediato } : { rs1: rs, rs2: 0, inmediato })];
  };

const bifurcacionAlReves =
  (operacion: Operacion): Lectura =>
  (sentencia, etiquetas) => {
    exigirOperandos(sentencia, 3);
    const [rs, rt] = [leerRegistro('x', operando(sentencia, 0)), leerRegistro('x', operando(sentencia, 1))];
    const inmediato = leerDestino(operando(sentencia, 2), sentencia, etiquetas, ALCANCE_DE_BIFURCACION);
    return [crear(operacion, { rs1: rt, rs2: rs, inmediato })];
  };

const PSEUDO: Readonly<Record<string, Lectura>> = {
  nop: (sentencia) => {
    exigirOperandos(sentencia, 0);
    return [crear('addi', {})];
  },
  li: (sentencia) => {
    exigirOperandos(sentencia, 2);
    const rd = leerRegistro('x', operando(sentencia, 0));
    return cargarInmediato(rd, enAlcance(leerNumero(operando(sentencia, 1)), -(2 ** 31), 2 ** 32 - 1, 'li'));
  },
  mv: (sentencia) => {
    const [rd = 0, rs1 = 0] = registros(sentencia, 'x', 'x');
    return [crear('addi', { rd, rs1 })];
  },
  not: (sentencia) => {
    const [rd = 0, rs1 = 0] = registros(sentencia, 'x', 'x');
    return [crear('xori', { rd, rs1, inmediato: -1 })];
  },
  neg: (sentencia) => {
    const [rd = 0, rs2 = 0] = registros(sentencia, 'x', 'x');
    return [crear('sub', { rd, rs2 })];
  },
  seqz: (sentencia) => {
    const [rd = 0, rs1 = 0] = registros(sentencia, 'x', 'x');
    return [crear('sltiu', { rd, rs1, inmediato: 1 })];
  },
  snez: (sentencia) => {
    const [rd = 0, rs2 = 0] = registros(sentencia, 'x', 'x');
    return [crear('sltu', { rd, rs2 })];
  },
  sltz: (sentencia) => {
    const [rd = 0, rs1 = 0] = registros(sentencia, 'x', 'x');
    return [crear('slt', { rd, rs1 })];
  },
  sgtz: (sentencia) => {
    const [rd = 0, rs2 = 0] = registros(sentencia, 'x', 'x');
    return [crear('slt', { rd, rs2 })];
  },
  beqz: bifurcacionConCero('beq', false),
  bnez: bifurcacionConCero('bne', false),
  blez: bifurcacionConCero('bge', true),
  bgez: bifurcacionConCero('bge', false),
  bltz: bifurcacionConCero('blt', false),
  bgtz: bifurcacionConCero('blt', true),
  bgt: bifurcacionAlReves('blt'),
  ble: bifurcacionAlReves('bge'),
  bgtu: bifurcacionAlReves('bltu'),
  bleu: bifurcacionAlReves('bgeu'),
  j: (sentencia, etiquetas) => {
    exigirOperandos(sentencia, 1);
    return [
      crear('jal', { inmediato: leerDestino(operando(sentencia, 0), sentencia, etiquetas, ALCANCE_DE_JAL) }),
    ];
  },
  jr: (sentencia) => {
    const [rs1 = 0] = registros(sentencia, 'x');
    return [crear('jalr', { rs1 })];
  },
  ret: (sentencia) => {
    exigirOperandos(sentencia, 0);
    return [crear('jalr', { rs1: 1 })];
  },
  call: (sentencia, etiquetas) => {
    exigirOperandos(sentencia, 1);
    const distancia = leerDestino(operando(sentencia, 0), sentencia, etiquetas, ALCANCE_DE_JAL);
    const bajo = (distancia << 20) >> 20;
    return [
      crear('auipc', { rd: 1, inmediato: ((distancia - bajo) >>> 12) & 0xfffff }),
      crear('jalr', { rd: 1, rs1: 1, inmediato: bajo }),
    ];
  },
  'fmv.s': (sentencia) => {
    const [rd = 0, rs1 = 0] = registros(sentencia, 'f', 'f');
    return [crear('fsgnj.s', { rd, rs1, rs2: rs1 })];
  },
  'fabs.s': (sentencia) => {
    const [rd = 0, rs1 = 0] = registros(sentencia, 'f', 'f');
    return [crear('fsgnjx.s', { rd, rs1, rs2: rs1 })];
  },
  'fneg.s': (sentencia) => {
    const [rd = 0, rs1 = 0] = registros(sentencia, 'f', 'f');
    return [crear('fsgnjn.s', { rd, rs1, rs2: rs1 })];
  },
};

const DESPLAZAMIENTOS: readonly Operacion[] = ['slli', 'srli', 'srai'];

/** Una instrucción real, leída según su sintaxis. */
function leerReal(
  operacion: Operacion,
  sentencia: Sentencia,
  etiquetas: ReadonlyMap<string, Etiqueta>,
): Instruccion {
  const [bancoRd, banco1, banco2] = bancosDe(operacion);
  const rd = (): number => leerRegistro(bancoRd ?? 'x', operando(sentencia, 0));
  switch (sintaxisDe(operacion)) {
    case 'rd, rs1, rs2':
      exigirOperandos(sentencia, ...(redondeoDe(operacion) === 'no' ? [3] : [3, 4]));
      return crear(operacion, {
        rd: rd(),
        rs1: leerRegistro(banco1 ?? 'x', operando(sentencia, 1)),
        rs2: leerRegistro(banco2 ?? 'x', operando(sentencia, 2)),
        redondeo: redondeoDe(operacion) === 'no' ? 0 : leerModo(operacion, sentencia.operandos[3]),
      });
    case 'rd, rs1':
      exigirOperandos(sentencia, ...(redondeoDe(operacion) === 'no' ? [2] : [2, 3]));
      return crear(operacion, {
        rd: rd(),
        rs1: leerRegistro(banco1 ?? 'x', operando(sentencia, 1)),
        redondeo: redondeoDe(operacion) === 'no' ? 0 : leerModo(operacion, sentencia.operandos[2]),
      });
    case 'rd, rs1, inmediato': {
      exigirOperandos(sentencia, 3);
      const [minimo, maximo] = DESPLAZAMIENTOS.includes(operacion) ? [0, 31] : [-2048, 2047];
      return crear(operacion, {
        rd: rd(),
        rs1: leerRegistro('x', operando(sentencia, 1)),
        inmediato: enAlcance(leerNumero(operando(sentencia, 2)), minimo, maximo, operacion),
      });
    }
    case 'rd, inmediato(rs1)':
      if (operacion === 'jalr' && sentencia.operandos.length === 3) {
        return crear('jalr', {
          rd: rd(),
          rs1: leerRegistro('x', operando(sentencia, 1)),
          inmediato: enAlcance(leerNumero(operando(sentencia, 2)), -2048, 2047, operacion),
        });
      }
      if (operacion === 'jalr' && sentencia.operandos.length === 1) {
        return crear('jalr', { rd: 1, rs1: leerRegistro('x', operando(sentencia, 0)) });
      }
      exigirOperandos(sentencia, 2);
      return crear(operacion, { rd: rd(), ...leerAcceso(operando(sentencia, 1), operacion) });
    case 'rs2, inmediato(rs1)':
      exigirOperandos(sentencia, 2);
      return crear(operacion, {
        rs2: leerRegistro(banco2 ?? 'x', operando(sentencia, 0)),
        ...leerAcceso(operando(sentencia, 1), operacion),
      });
    case 'rs1, rs2, destino':
      exigirOperandos(sentencia, 3);
      return crear(operacion, {
        rs1: leerRegistro('x', operando(sentencia, 0)),
        rs2: leerRegistro('x', operando(sentencia, 1)),
        inmediato: leerDestino(operando(sentencia, 2), sentencia, etiquetas, ALCANCE_DE_BIFURCACION),
      });
    case 'rd, superior':
      exigirOperandos(sentencia, 2);
      return crear(operacion, {
        rd: rd(),
        inmediato: enAlcance(leerNumero(operando(sentencia, 1)), 0, 0xfffff, operacion),
      });
    case 'rd, destino':
      if (sentencia.operandos.length === 1) {
        return crear('jal', {
          rd: 1,
          inmediato: leerDestino(operando(sentencia, 0), sentencia, etiquetas, ALCANCE_DE_JAL),
        });
      }
      exigirOperandos(sentencia, 2);
      return crear('jal', {
        rd: rd(),
        inmediato: leerDestino(operando(sentencia, 1), sentencia, etiquetas, ALCANCE_DE_JAL),
      });
  }
}

/** Separa las etiquetas del principio de una línea y lo que queda detrás, sin el comentario. */
function partirLinea(texto: string): { readonly etiquetas: readonly string[]; readonly resto: string } {
  let resto = texto.replace(/#.*$/u, '');
  const etiquetas: string[] = [];
  for (let etiqueta = ETIQUETA.exec(resto); etiqueta !== null; etiqueta = ETIQUETA.exec(resto)) {
    etiquetas.push(etiqueta[1] ?? '');
    resto = resto.slice(etiqueta[0].length);
  }
  return { etiquetas, resto: resto.trim() };
}

function leerSentencia(resto: string, linea: number, direccion: number): Sentencia {
  const espacio = resto.search(/\s/u);
  const mnemonico = (espacio === -1 ? resto : resto.slice(0, espacio)).toLowerCase();
  const tras = espacio === -1 ? '' : resto.slice(espacio).trim();
  const operandos = tras === '' ? [] : tras.split(',').map((parte) => parte.trim());
  return { linea, mnemonico, operandos, direccion };
}

function expandir(sentencia: Sentencia, etiquetas: ReadonlyMap<string, Etiqueta>): Instruccion[] {
  const { mnemonico, operandos } = sentencia;
  if (mnemonico.startsWith('.')) {
    throw new Fallo(`Las directivas como «${literal(mnemonico)}» no forman parte de este laboratorio.`);
  }
  if (operandos.includes('')) throw new Fallo('Sobra una coma o falta un operando.');
  const pseudo = PSEUDO[mnemonico];
  if (pseudo !== undefined) return pseudo(sentencia, etiquetas);
  if (esOperacion(mnemonico)) return [leerReal(mnemonico, sentencia, etiquetas)];
  throw new Fallo(
    `«${literal(mnemonico)}» no es una instrucción del subconjunto de RISC-V de este laboratorio.`,
  );
}

/** Cuántas instrucciones ocupa una sentencia, para saber dónde caen las etiquetas antes de leerlas. */
function tamanoDe({ mnemonico, operandos }: Sentencia): number {
  if (mnemonico === 'call') return 2;
  if (mnemonico !== 'li' || operandos.length !== 2) return 1;
  try {
    return cargarInmediato(0, leerNumero(operando({ linea: 0, mnemonico, operandos, direccion: 0 }, 1)))
      .length;
  } catch {
    return 1;
  }
}

/** Ensambla un programa entero. Si alguna línea tiene un error, devuelve los errores, uno por línea. */
export function ensamblar(fuente: string): Ensamblado {
  const etiquetas = new Map<string, Etiqueta>();
  const sentencias: Sentencia[] = [];
  const errores: ErrorDeEnsamblado[] = [];
  let direccion = DIRECCION_DEL_CODIGO;
  fuente.split('\n').forEach((texto, indice) => {
    const linea = indice + 1;
    const partida = partirLinea(texto);
    for (const nombre of partida.etiquetas) {
      const anterior = etiquetas.get(nombre);
      if (anterior === undefined) etiquetas.set(nombre, { nombre, direccion, linea });
      else
        errores.push({
          linea,
          mensaje: `La etiqueta «${literal(nombre)}» ya está definida en la línea ${String(anterior.linea)}.`,
        });
    }
    if (partida.resto === '') return;
    const sentencia = leerSentencia(partida.resto, linea, direccion);
    sentencias.push(sentencia);
    direccion += 4 * tamanoDe(sentencia);
  });
  const instrucciones: InstruccionEnsamblada[] = [];
  for (const sentencia of sentencias) {
    try {
      const { mnemonico, operandos } = sentencia;
      const escrito = `${mnemonico} ${operandos.join(', ')}`.trim();
      const expandidas = expandir(sentencia, etiquetas);
      expandidas.forEach((instruccion, orden) => {
        instrucciones.push({
          direccion: sentencia.direccion + 4 * orden,
          instruccion,
          palabra: codificar(instruccion),
          linea: sentencia.linea,
          texto: textoDe(instruccion),
          escrito: expandidas.length === 1 ? escrito : textoDe(instruccion),
        });
      });
    } catch (fallo) {
      if (!(fallo instanceof Fallo)) throw fallo;
      errores.push({ linea: sentencia.linea, mensaje: fallo.message });
    }
  }
  const sobrante = sentencias.find(
    ({ direccion: inicio }) => inicio >= DIRECCION_DEL_CODIGO + 4 * MAXIMO_DE_INSTRUCCIONES,
  );
  if (sobrante !== undefined) {
    errores.push({
      linea: sobrante.linea,
      mensaje: `El programa no cabe: el código admite ${String(MAXIMO_DE_INSTRUCCIONES)} instrucciones como mucho.`,
    });
  }
  if (errores.length > 0) return { correcto: false, errores: errores.toSorted((a, b) => a.linea - b.linea) };
  return { correcto: true, programa: { instrucciones, etiquetas: [...etiquetas.values()] } };
}
