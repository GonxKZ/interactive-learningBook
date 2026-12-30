import { nombreDeRegistro } from '../ins-decodificador/x86-nombres.ts';
import type { EnRegistro } from '../ins-decodificador/x86-tipos.ts';
import { darForma } from './ensamblar-instrucciones.ts';
import type { Forma, Salto } from './ensamblar-instrucciones.ts';
import { ETIQUETA, leerOperando, numeroDe, partirPorComas } from './ensamblar-operandos.ts';
import type { MemoriaEscrita, OperandoEscrito } from './ensamblar-operandos.ts';
import { enUtf8 } from './numeros.ts';
import { literal } from '#dominio/texto/marcado.ts';

/** Un ensamblador pequeño: de un texto con la sintaxis de AT&T a los mismos bytes que da el de GNU. */

export interface LineaEnsamblada {
  /** Qué línea del texto es, contando desde 1. */
  readonly numero: number;
  /** Sin la etiqueta ni el comentario. */
  readonly texto: string;
  readonly direccion: number;
  readonly bytes: readonly number[];
  /** `false` si son datos, que ha puesto una directiva. */
  readonly esInstruccion: boolean;
}
export interface Etiqueta {
  readonly nombre: string;
  readonly direccion: number;
}
export interface ErrorDeLinea {
  readonly numero: number;
  readonly motivo: string;
}
export type Ensamblado =
  | {
      readonly tipo: 'listo';
      readonly lineas: readonly LineaEnsamblada[];
      readonly etiquetas: readonly Etiqueta[];
    }
  | { readonly tipo: 'con-errores'; readonly errores: readonly ErrorDeLinea[] };

type Contenido =
  | { readonly tipo: 'forma'; readonly forma: Forma }
  | { readonly tipo: 'salto'; readonly salto: Salto }
  | { readonly tipo: 'datos'; readonly bytes: readonly number[] }
  /** Lo que escribe `.quad`: números de 8 bytes o las direcciones de unas etiquetas. */
  | { readonly tipo: 'tabla'; readonly entradas: readonly (bigint | string)[] };
interface Pieza {
  readonly numero: number;
  readonly texto: string;
  readonly contenido: Contenido;
}
/** Una etiqueta y cuántas piezas hay delante de ella. */
interface Marca {
  readonly nombre: string;
  readonly lugar: number;
}

/** Un número en bytes, con el de menos peso delante. */
export const enBytes = (valor: bigint, cuantos: number): readonly number[] =>
  Array.from({ length: cuantos }, (_, lugar) => Number((valor >> BigInt(8 * lugar)) & 0xffn));

/** spl, bpl, sil y dil solo se pueden nombrar con el prefijo REX delante. */
const necesitaRex = ({ ancho, numero, segundoByte }: EnRegistro): boolean =>
  ancho === 1 && !segundoByte && numero >= 4 && numero < 8;
const bitsDe = (registro: EnRegistro | number): number =>
  typeof registro === 'number' ? registro : registro.numero;

/** Los bytes de ModR/M, el SIB y el desplazamiento. `distancia` ya cuenta desde la instrucción siguiente. */
function bytesDeModrm(
  reg: number,
  rm: EnRegistro | MemoriaEscrita,
  desplazamiento: number,
): readonly number[] {
  const conModo = (modo: number, ultimo: number): number => (modo << 6) | ((reg & 7) << 3) | ultimo;
  if (rm.tipo === 'registro') return [conModo(3, rm.numero & 7)];
  const enCuatro = enBytes(BigInt(desplazamiento), 4);
  if (rm.desdeElPc) return [conModo(0, 5), ...enCuatro];
  const { base, indice, escala } = rm;
  const deEscala = { 1: 0, 2: 1, 4: 2, 8: 3 }[escala];
  const sib = (deEscala << 6) | (((indice ?? 4) & 7) << 3) | ((base ?? 5) & 7);
  // Sin base hace falta el SIB, y el desplazamiento ocupa siempre cuatro bytes.
  if (base === null) return [conModo(0, 4), sib, ...enCuatro];
  // rbp y r13 no se pueden escribir sin desplazamiento: esa combinación quiere decir otra cosa.
  const modo =
    desplazamiento === 0 && (base & 7) !== 5 && rm.etiqueta === null
      ? 0
      : desplazamiento >= -128 && desplazamiento < 128 && rm.etiqueta === null
        ? 1
        : 2;
  const suyos = modo === 0 ? [] : modo === 1 ? enBytes(BigInt(desplazamiento), 1) : enCuatro;
  return indice === null && (base & 7) !== 4
    ? [conModo(modo, base & 7), ...suyos]
    : [conModo(modo, 4), sib, ...suyos];
}

/** Los registros que hacen de operando. Los que van entre paréntesis no están. */
const operandosDe = ({ enElCodigo, modrm }: Forma): readonly EnRegistro[] =>
  [enElCodigo, modrm?.reg, modrm?.rm].filter(
    (uno): uno is EnRegistro => typeof uno === 'object' && uno?.tipo === 'registro',
  );

/** El prefijo REX, si hace falta: por el tamaño, por un registro de r8 en adelante o por spl, bpl, sil o dil. */
function rexDe(forma: Forma): readonly number[] {
  const { grande, enElCodigo, modrm } = forma;
  const rm = modrm?.rm ?? null;
  const reg = modrm === null ? 0 : bitsDe(modrm.reg);
  const base = enElCodigo?.numero ?? (rm?.tipo === 'registro' ? rm.numero : (rm?.base ?? 0));
  const indice = rm?.tipo === 'memoria' ? (rm.indice ?? 0) : 0;
  const bits = (grande ? 8 : 0) | (reg > 7 ? 4 : 0) | (indice > 7 ? 2 : 0) | (base > 7 ? 1 : 0);
  return bits !== 0 || operandosDe(forma).some(necesitaRex) ? [0x40 | bits] : [];
}

/** Con REX delante, los bits de ah, ch, dh y bh quieren decir spl, bpl, sil y dil. */
function queNoVaConRex(forma: Forma): EnRegistro | null {
  const viejo = operandosDe(forma).find(({ segundoByte }) => segundoByte);
  return viejo === undefined || rexDe(forma).length === 0 ? null : viejo;
}

type Buscar = (etiqueta: string) => number | null;

function bytesDeForma(forma: Forma, direccion: number, buscar: Buscar): readonly number[] {
  const { corta, codigo, enElCodigo, modrm, inmediato } = forma;
  const rm = modrm?.rm ?? null;
  const reg = modrm === null ? 0 : bitsDe(modrm.reg);
  const prefijos = [
    ...(rm?.tipo === 'memoria' && rm.segmento !== null ? [rm.segmento === 'fs' ? 0x64 : 0x65] : []),
    ...(corta ? [0x66] : []),
    ...rexDe(forma),
  ];
  const ultimo = codigo.at(-1) ?? 0;
  const conRegistro =
    enElCodigo === null ? codigo : [...codigo.slice(0, -1), ultimo + (enElCodigo.numero & 7)];
  const delFinal = enBytes(inmediato.valor, inmediato.bytes);
  if (rm === null) return [...prefijos, ...conRegistro, ...delFinal];
  const deEtiqueta = rm.tipo === 'memoria' && rm.etiqueta !== null ? (buscar(rm.etiqueta) ?? 0) : 0;
  const escrito = rm.tipo === 'memoria' ? rm.desplazamiento : 0;
  const siguiente = direccion + prefijos.length + conRegistro.length + 5 + delFinal.length;
  const desplazamiento =
    rm.tipo === 'memoria' && rm.desdeElPc && rm.etiqueta !== null
      ? deEtiqueta - siguiente
      : escrito + deEtiqueta;
  return [...prefijos, ...conRegistro, ...bytesDeModrm(reg, rm, desplazamiento), ...delFinal];
}

function bytesDeSalto(salto: Salto, direccion: number, buscar: Buscar, esLargo: boolean): readonly number[] {
  const destino = buscar(salto.etiqueta) ?? 0;
  const codigo = esLargo || salto.corto === null ? salto.largo : salto.corto;
  const cuantos = codigo === salto.largo ? 4 : 1;
  return [...codigo, ...enBytes(BigInt(destino - direccion - codigo.length - cuantos), cuantos)];
}

const seSaleDeUnByte = (salto: Salto, direccion: number, destino: number): boolean => {
  const distancia = destino - direccion - 2;
  return salto.corto !== null && (distancia < -128 || distancia > 127);
};

/** Quita lo que hay detrás de una almohadilla que no esté entre comillas. */
const sinComentario = (linea: string): string => /^(?:"(?:\\.|[^"\\])*"|'.'|[^#"])*/u.exec(linea)?.[0] ?? '';

const ESCAPES: ReadonlyMap<string, string> = new Map([
  ['n', '\n'],
  ['t', '\t'],
  ['0', '\0'],
]);
const ANCHOS_DE_DATO: ReadonlyMap<string, number> = new Map([
  ['.byte', 1],
  ['.short', 2],
  ['.long', 4],
]);
/** Directivas que aquí no cambian nada: todo va a una sola zona y no hay más archivos. */
const SIN_EFECTO = new Set(['.globl', '.global', '.text', '.type', '.size', '.section']);

function datosDe(directiva: string, resto: string): readonly number[] | string {
  if (directiva === '.string' || directiva === '.asciz' || directiva === '.ascii') {
    const texto = /^"((?:\\.|[^"\\])*)"$/u.exec(resto)?.[1];
    if (texto === undefined) return `${directiva} necesita un texto entre comillas.`;
    const limpio = texto.replaceAll(/\\(.)/gu, (_, letra: string) => ESCAPES.get(letra) ?? letra);
    return enUtf8(directiva === '.ascii' ? limpio : `${limpio}\0`);
  }
  if (directiva === '.zero' || directiva === '.skip') {
    const cuantos = numeroDe(resto);
    return cuantos === null || cuantos < 0n || cuantos > 4096n
      ? `${directiva} necesita un número entre 0 y 4096.`
      : Array.from({ length: Number(cuantos) }, () => 0);
  }
  const ancho = ANCHOS_DE_DATO.get(directiva);
  if (ancho === undefined) return `No conozco la directiva ${directiva}.`;
  const valores = partirPorComas(resto).map(numeroDe);
  return valores.every((valor) => valor !== null)
    ? valores.flatMap((valor) => enBytes(valor, ancho))
    : `${directiva} necesita números separados por comas.`;
}

function leerLinea(resto: string): Contenido | string | null {
  if (resto === '') return null;
  const [, nombre = '', escritos = ''] = /^(\S+)\s*(.*)$/su.exec(resto) ?? [];
  if (nombre.startsWith('.')) {
    if (SIN_EFECTO.has(nombre)) return null;
    if (nombre === '.quad') {
      const entradas = partirPorComas(escritos).map((uno) => numeroDe(uno) ?? uno);
      return entradas.every((una) => typeof una === 'bigint' || ETIQUETA.test(una))
        ? { tipo: 'tabla', entradas }
        : '.quad necesita números o etiquetas separados por comas.';
    }
    const bytes = datosDe(nombre, escritos.trim());
    return typeof bytes === 'string' ? bytes : { tipo: 'datos', bytes };
  }
  const operandos: OperandoEscrito[] = [];
  for (const escrito of escritos === '' ? [] : partirPorComas(escritos)) {
    const leido = leerOperando(escrito);
    if ('error' in leido) return leido.error;
    operandos.unshift(leido.valor);
  }
  const forma = darForma(nombre.toLowerCase(), operandos);
  if ('error' in forma) return forma.error;
  if ('etiqueta' in forma.valor) return { tipo: 'salto', salto: forma.valor };
  const viejo = queNoVaConRex(forma.valor);
  return viejo === null
    ? { tipo: 'forma', forma: forma.valor }
    : `%${nombreDeRegistro(viejo)} no se puede juntar con un registro de 64 bits, con %sil, %dil, %spl o %bpl, ni con los de %r8 en adelante.`;
}

/** Las etiquetas que nombra una pieza. */
const queNombra = ({ contenido }: Pieza): readonly string[] => {
  if (contenido.tipo === 'salto') return [contenido.salto.etiqueta];
  if (contenido.tipo === 'datos') return [];
  if (contenido.tipo === 'tabla') return contenido.entradas.filter((una) => typeof una === 'string');
  const rm = contenido.forma.modrm?.rm;
  return rm?.tipo === 'memoria' && rm.etiqueta !== null ? [rm.etiqueta] : [];
};

interface Leidas {
  readonly piezas: readonly Pieza[];
  readonly marcas: readonly Marca[];
  readonly errores: readonly ErrorDeLinea[];
}

function leerTexto(texto: string): Leidas {
  const piezas: Pieza[] = [];
  const marcas: Marca[] = [];
  const errores: ErrorDeLinea[] = [];
  texto.split('\n').forEach((linea, lugar) => {
    const numero = lugar + 1;
    let resto = sinComentario(linea).trim();
    for (let marca = /^([^\s:"]+):\s*/u.exec(resto); marca !== null; marca = /^([^\s:"]+):\s*/u.exec(resto)) {
      const [entera, nombre = ''] = marca;
      if (!ETIQUETA.test(nombre))
        errores.push({ numero, motivo: `«${literal(nombre)}» no sirve como etiqueta.` });
      else if (marcas.some((otra) => otra.nombre === nombre)) {
        errores.push({ numero, motivo: `La etiqueta «${literal(nombre)}» ya está puesta en otra línea.` });
      }
      marcas.push({ nombre, lugar: piezas.length });
      resto = resto.slice(entera.length);
    }
    const contenido = leerLinea(resto);
    if (typeof contenido === 'string') errores.push({ numero, motivo: contenido });
    else if (contenido !== null) piezas.push({ numero, texto: resto.replaceAll(/\s+/gu, ' '), contenido });
  });
  const conocidas = new Set(marcas.map(({ nombre }) => nombre));
  const perdidas = piezas.flatMap((pieza) =>
    queNombra(pieza)
      .filter((nombre) => !conocidas.has(nombre))
      .map((nombre) => ({ numero: pieza.numero, motivo: `No hay ninguna etiqueta «${literal(nombre)}».` })),
  );
  return { piezas, marcas, errores: [...errores, ...perdidas].toSorted((a, b) => a.numero - b.numero) };
}

export function ensamblar(texto: string, base: number): Ensamblado {
  const { piezas, marcas, errores } = leerTexto(texto);
  if (errores.length > 0) return { tipo: 'con-errores', errores };

  /** Los saltos que no llegan con un byte. Alargar uno puede dejar corto a otro, así que se repite. */
  const largos = new Set<number>();
  let direcciones: readonly number[] = [];
  const buscar: Buscar = (nombre) => {
    const marca = marcas.find((una) => una.nombre === nombre);
    return marca === undefined ? null : (direcciones[marca.lugar] ?? base);
  };
  const bytesDe = ({ contenido }: Pieza, lugar: number, direccion: number): readonly number[] => {
    switch (contenido.tipo) {
      case 'datos':
        return contenido.bytes;
      case 'tabla':
        return contenido.entradas.flatMap((una) =>
          enBytes(typeof una === 'bigint' ? una : BigInt(buscar(una) ?? 0), 8),
        );
      case 'salto':
        return bytesDeSalto(contenido.salto, direccion, buscar, largos.has(lugar));
      case 'forma':
        return bytesDeForma(contenido.forma, direccion, buscar);
    }
  };
  const colocar = (): void => {
    const nuevas = [base];
    piezas.forEach((pieza, lugar) => {
      const aqui = nuevas[lugar] ?? base;
      nuevas.push(aqui + bytesDe(pieza, lugar, aqui).length);
    });
    direcciones = nuevas;
  };
  /** Pasa a la forma larga los saltos que no llegan con un byte, y dice si ha habido alguno. */
  const alargar = (): boolean => {
    const antes = largos.size;
    piezas.forEach(({ contenido }, lugar) => {
      if (contenido.tipo !== 'salto' || largos.has(lugar)) return;
      const { salto } = contenido;
      if (seSaleDeUnByte(salto, direcciones[lugar] ?? base, buscar(salto.etiqueta) ?? base)) {
        largos.add(lugar);
      }
    });
    return largos.size > antes;
  };
  // Alargar uno aleja a los demás, así que se repite hasta que todos llegan.
  colocar();
  while (alargar()) colocar();
  return {
    tipo: 'listo',
    lineas: piezas.map((pieza, lugar) => {
      const direccion = direcciones[lugar] ?? base;
      return {
        numero: pieza.numero,
        texto: pieza.texto,
        direccion,
        bytes: bytesDe(pieza, lugar, direccion),
        esInstruccion: pieza.contenido.tipo === 'salto' || pieza.contenido.tipo === 'forma',
      };
    }),
    etiquetas: marcas.map(({ nombre, lugar }) => ({ nombre, direccion: direcciones[lugar] ?? base })),
  };
}
