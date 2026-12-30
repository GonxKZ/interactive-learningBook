import { CONDICIONES, nombreDeRegistro } from '../ins-decodificador/x86-nombres.ts';
import type { Ancho, EnRegistro } from '../ins-decodificador/x86-tipos.ts';
import type { Leido, MemoriaEscrita, OperandoEscrito } from './ensamblar-operandos.ts';
import { literal } from '#dominio/texto/marcado.ts';

/** De una instrucción escrita a la forma que tendrán sus bytes. */

/** Los trozos de una instrucción, antes de saber en qué dirección caerá. */
export interface Forma {
  /** Operandos de 16 bits. */
  readonly corta: boolean;
  /** Operandos de 64 bits. */
  readonly grande: boolean;
  readonly codigo: readonly number[];
  /** Un registro cuyo número va en los tres últimos bits del código. */
  readonly enElCodigo: EnRegistro | null;
  readonly modrm: {
    readonly reg: EnRegistro | number;
    readonly rm: EnRegistro | MemoriaEscrita;
  } | null;
  readonly inmediato: { readonly valor: bigint; readonly bytes: 0 | 1 | 2 | 4 | 8 };
}
/** Un salto a una etiqueta, que tiene una forma corta y otra larga. */
export interface Salto {
  readonly corto: readonly number[] | null;
  readonly largo: readonly number[];
  readonly etiqueta: string;
}

const VACIA: Forma = {
  corta: false,
  grande: false,
  codigo: [],
  enElCodigo: null,
  modrm: null,
  inmediato: { valor: 0n, bytes: 0 },
};

const LETRAS: ReadonlyMap<string, Ancho> = new Map([
  ['b', 1],
  ['w', 2],
  ['l', 4],
  ['q', 8],
]);
const ARITMETICAS = ['add', 'or', 'adc', 'sbb', 'and', 'sub', 'xor', 'cmp'];
const DESPLAZAMIENTOS: ReadonlyMap<string, number> = new Map([
  ['rol', 0],
  ['ror', 1],
  ['shl', 4],
  ['sal', 4],
  ['shr', 5],
  ['sar', 7],
]);
const DE_UN_OPERANDO: ReadonlyMap<string, readonly [number, number]> = new Map([
  ['inc', [0xfe, 0]],
  ['dec', [0xfe, 1]],
  ['not', [0xf6, 2]],
  ['neg', [0xf6, 3]],
  ['mul', [0xf6, 4]],
  ['imul', [0xf6, 5]],
  ['div', [0xf6, 6]],
  ['idiv', [0xf6, 7]],
]);
const SOLAS: ReadonlyMap<string, Partial<Forma>> = new Map([
  ['ret', { codigo: [0xc3] }],
  ['retq', { codigo: [0xc3] }],
  ['leave', { codigo: [0xc9] }],
  ['leaveq', { codigo: [0xc9] }],
  ['nop', { codigo: [0x90] }],
  ['syscall', { codigo: [0x0f, 0x05] }],
  ['endbr64', { codigo: [0xf3, 0x0f, 0x1e, 0xfa] }],
  ['ud2', { codigo: [0x0f, 0x0b] }],
  ['hlt', { codigo: [0xf4] }],
  ['cltq', { codigo: [0x98], grande: true }],
  ['cwtl', { codigo: [0x98] }],
  ['cltd', { codigo: [0x99] }],
  ['cqto', { codigo: [0x99], grande: true }],
]);
/** Los otros nombres de las mismas condiciones. */
const SINONIMOS: ReadonlyMap<string, string> = new Map([
  ['z', 'e'],
  ['nz', 'ne'],
  ['c', 'b'],
  ['nc', 'ae'],
  ['nae', 'b'],
  ['nb', 'ae'],
  ['na', 'be'],
  ['nbe', 'a'],
  ['nge', 'l'],
  ['nl', 'ge'],
  ['ng', 'le'],
  ['nle', 'g'],
]);

const condicionDe = (nombre: string): number => CONDICIONES.indexOf(SINONIMOS.get(nombre) ?? nombre);
const cabe = (valor: bigint, bits: number): boolean => BigInt.asIntN(bits, valor) === valor;
/** Un inmediato puede escribirse con signo o sin él, si sus bits caben. */
const cabenSusBits = (valor: bigint, bits: number): boolean =>
  cabe(valor, bits) || BigInt.asUintN(bits, valor) === valor;
const impar = (ancho: Ancho): 0 | 1 => (ancho === 1 ? 0 : 1);
const conAncho = (ancho: Ancho): Partial<Forma> => ({ corta: ancho === 2, grande: ancho === 8 });
const conInmediato = (valor: bigint, ancho: Ancho): Forma['inmediato'] => ({
  valor,
  bytes: ancho === 8 ? 4 : ancho,
});
const forma = (...partes: readonly Partial<Forma>[]): Leido<Forma> => ({
  valor: partes.reduce<Forma>((junta, parte) => ({ ...junta, ...parte }), VACIA),
});

type DeModrm = EnRegistro | MemoriaEscrita;
const esDeModrm = (operando: OperandoEscrito): operando is DeModrm =>
  operando.tipo === 'registro' || operando.tipo === 'memoria';

const enBytes = (ancho: Ancho): string => (ancho === 1 ? '1 byte' : `${ancho} bytes`);
const noMide = (registro: EnRegistro, ancho: Ancho): { readonly error: string } => ({
  error: `%${nombreDeRegistro(registro)} no tiene ${enBytes(ancho)}.`,
});

/** Una cuenta con destino y origen, ya con su tamaño. */
interface Pareja {
  readonly ancho: Ancho;
  readonly destino: OperandoEscrito;
  readonly origen: OperandoEscrito;
}

function conInmediatoDeCuenta(cual: number, ancho: Ancho, destino: DeModrm, valor: bigint): Leido<Forma> {
  const bits = ancho === 8 ? 32 : 8 * ancho;
  if (ancho === 8 ? !cabe(valor, 32) : !cabenSusBits(valor, bits)) {
    return { error: `${valor} no cabe: el número que va dentro de la instrucción es de ${bits} bits.` };
  }
  const acumulador = destino.tipo === 'registro' && destino.numero === 0;
  const conSigno = BigInt.asIntN(ancho === 8 ? 64 : bits, valor);
  if (ancho > 1 && cabe(conSigno, 8)) {
    return forma(conAncho(ancho), {
      codigo: [0x83],
      modrm: { reg: cual, rm: destino },
      inmediato: { valor, bytes: 1 },
    });
  }
  if (acumulador) {
    return forma(conAncho(ancho), {
      codigo: [8 * cual + 4 + impar(ancho)],
      inmediato: conInmediato(valor, ancho),
    });
  }
  return forma(conAncho(ancho), {
    codigo: [0x80 + impar(ancho)],
    modrm: { reg: cual, rm: destino },
    inmediato: conInmediato(valor, ancho),
  });
}

function entreRegistroYMemoria(
  ida: number,
  vuelta: number,
  { ancho, destino, origen }: Pareja,
): Leido<Forma> {
  if (origen.tipo === 'registro' && esDeModrm(destino)) {
    return forma(conAncho(ancho), { codigo: [ida + impar(ancho)], modrm: { reg: origen, rm: destino } });
  }
  if (destino.tipo === 'registro' && origen.tipo === 'memoria') {
    return forma(conAncho(ancho), { codigo: [vuelta + impar(ancho)], modrm: { reg: destino, rm: origen } });
  }
  return { error: 'Una instrucción no puede tener dos operandos en la memoria.' };
}

function copiar(pareja: Pareja): Leido<Forma> {
  const { ancho, destino, origen } = pareja;
  if (origen.tipo !== 'inmediato') return entreRegistroYMemoria(0x88, 0x8a, pareja);
  if (!esDeModrm(destino)) return { error: 'El destino tiene que ser un registro o un sitio de la memoria.' };
  const { valor } = origen;
  if (ancho === 8 && destino.tipo === 'registro' && !cabe(valor, 32) && cabenSusBits(valor, 64)) {
    return forma({ grande: true, codigo: [0xb8], enElCodigo: destino, inmediato: { valor, bytes: 8 } });
  }
  if (ancho === 8 ? !cabe(valor, 32) : !cabenSusBits(valor, 8 * ancho)) {
    return { error: `${valor} no cabe en ${ancho === 8 ? 'los 32 bits que admite mov' : enBytes(ancho)}.` };
  }
  if (destino.tipo === 'registro' && ancho !== 8) {
    return forma(conAncho(ancho), {
      codigo: [ancho === 1 ? 0xb0 : 0xb8],
      enElCodigo: destino,
      inmediato: conInmediato(valor, ancho),
    });
  }
  return forma(conAncho(ancho), {
    codigo: [0xc6 + impar(ancho)],
    modrm: { reg: 0, rm: destino },
    inmediato: conInmediato(valor, ancho),
  });
}

function probar({ ancho, destino, origen }: Pareja): Leido<Forma> {
  // Los dos operandos valen lo mismo: el que está en la memoria va siempre en el mismo sitio.
  const [uno, otro] =
    destino.tipo === 'registro' && origen.tipo === 'memoria' ? [origen, destino] : [destino, origen];
  if (otro.tipo === 'registro' && esDeModrm(uno)) {
    return forma(conAncho(ancho), { codigo: [0x84 + impar(ancho)], modrm: { reg: otro, rm: uno } });
  }
  if (otro.tipo !== 'inmediato' || !esDeModrm(uno)) {
    return { error: 'Una instrucción no puede tener dos operandos en la memoria.' };
  }
  const inmediato = conInmediato(otro.valor, ancho);
  if (ancho === 8 ? !cabe(otro.valor, 32) : !cabenSusBits(otro.valor, 8 * ancho)) {
    return { error: `${otro.valor} no cabe dentro de la instrucción.` };
  }
  return uno.tipo === 'registro' && uno.numero === 0
    ? forma(conAncho(ancho), { codigo: [0xa8 + impar(ancho)], inmediato })
    : forma(conAncho(ancho), { codigo: [0xf6 + impar(ancho)], modrm: { reg: 0, rm: uno }, inmediato });
}

function desplazar(cual: number, ancho: Ancho, operandos: readonly OperandoEscrito[]): Leido<Forma> {
  const [destino, cuanto] = operandos;
  if (destino === undefined || !esDeModrm(destino)) return { error: 'Falta lo que hay que desplazar.' };
  const comun = { ...conAncho(ancho), modrm: { reg: cual, rm: destino } };
  if (cuanto === undefined || (cuanto.tipo === 'inmediato' && cuanto.valor === 1n)) {
    return forma(comun, { codigo: [0xd0 + impar(ancho)] });
  }
  if (cuanto.tipo === 'inmediato') {
    return cuanto.valor < 0n || cuanto.valor > 255n
      ? { error: `No se puede desplazar ${cuanto.valor} bits.` }
      : forma(comun, { codigo: [0xc0 + impar(ancho)], inmediato: { valor: cuanto.valor, bytes: 1 } });
  }
  return cuanto.tipo === 'registro' && cuanto.numero === 1 && cuanto.ancho === 1
    ? forma(comun, { codigo: [0xd2 + impar(ancho)] })
    : { error: 'Los bits que se desplazan los dice un número o %cl.' };
}

function multiplicar(ancho: Ancho, operandos: readonly OperandoEscrito[]): Leido<Forma> {
  const [destino, segundo, tercero] = operandos;
  if (destino?.tipo !== 'registro' || ancho === 1) {
    return { error: 'Con dos operandos, imul deja el resultado en un registro de 2, 4 u 8 bytes.' };
  }
  const numero = tercero ?? segundo;
  const origen = tercero === undefined && segundo?.tipo === 'inmediato' ? destino : segundo;
  if (origen === undefined || !esDeModrm(origen)) return { error: 'No entiendo qué hay que multiplicar.' };
  if (numero?.tipo !== 'inmediato') {
    return forma(conAncho(ancho), { codigo: [0x0f, 0xaf], modrm: { reg: destino, rm: origen } });
  }
  if (!cabe(numero.valor, ancho === 2 ? 16 : 32))
    return { error: `${numero.valor} no cabe dentro de la instrucción.` };
  const corto = cabe(numero.valor, 8);
  return forma(conAncho(ancho), {
    codigo: [corto ? 0x6b : 0x69],
    modrm: { reg: destino, rm: origen },
    inmediato: corto ? { valor: numero.valor, bytes: 1 } : conInmediato(numero.valor, ancho),
  });
}

function apilar(mete: boolean, operandos: readonly OperandoEscrito[]): Leido<Forma> {
  const [uno] = operandos;
  if (uno?.tipo === 'registro') {
    return uno.ancho === 8
      ? forma({ codigo: [mete ? 0x50 : 0x58], enElCodigo: uno })
      : { error: 'En la pila se guardan registros de 64 bits.' };
  }
  if (uno === undefined || !mete) return { error: 'pop deja lo que recoge en un registro de 64 bits.' };
  if (uno.tipo === 'memoria') return forma({ codigo: [0xff], modrm: { reg: 6, rm: uno } });
  if (uno.tipo !== 'inmediato' || !cabe(uno.valor, 32)) {
    return { error: 'push guarda un registro, un sitio de la memoria o un número de 32 bits.' };
  }
  const corto = cabe(uno.valor, 8);
  return forma({ codigo: [corto ? 0x6a : 0x68], inmediato: { valor: uno.valor, bytes: corto ? 1 : 4 } });
}

const EXTENSIONES = /^mov([sz])([bwl])([wlq])$/u;

/** Copiar algo pequeño en un registro mayor. */
function extender(
  signo: boolean,
  origen: Ancho,
  destino: Ancho,
  operandos: readonly OperandoEscrito[],
): Leido<Forma> {
  const [a, desde] = operandos;
  if (a?.tipo !== 'registro' || desde === undefined || !esDeModrm(desde)) {
    return {
      error: 'El destino tiene que ser un registro, y el origen un registro o un sitio de la memoria.',
    };
  }
  if (origen === 4 && !(signo && destino === 8)) {
    return { error: 'Para copiar 32 bits rellenando con ceros basta movl: ya borra la mitad de arriba.' };
  }
  if (origen >= destino) return { error: 'El destino tiene que ser mayor que el origen.' };
  if (desde.tipo === 'registro' && desde.ancho !== origen) return noMide(desde, origen);
  if (a.ancho !== destino) return noMide(a, destino);
  const modrm = { reg: a, rm: desde };
  if (origen === 4) return forma({ grande: true, codigo: [0x63], modrm });
  return forma(conAncho(destino), {
    codigo: [0x0f, (signo ? 0xbe : 0xb6) + (origen === 2 ? 1 : 0)],
    modrm,
  });
}

/** El tamaño que dicen los registros de la instrucción, o la letra del final. */
function tamanoDe(letra: Ancho | null, operandos: readonly OperandoEscrito[], nombre: string): Leido<Ancho> {
  const registros = operandos.filter((uno): uno is EnRegistro => uno.tipo === 'registro');
  const [primero] = registros;
  const ancho = letra ?? primero?.ancho;
  if (ancho === undefined) {
    return {
      error: `No se sabe cuántos bytes hay que tocar. Escribe ${nombre}b, ${nombre}w, ${nombre}l o ${nombre}q.`,
    };
  }
  const distinto = registros.find((uno) => uno.ancho !== ancho);
  return distinto === undefined ? { valor: ancho } : noMide(distinto, ancho);
}

const CON_TAMANO = new Set([
  ...ARITMETICAS,
  ...DESPLAZAMIENTOS.keys(),
  ...DE_UN_OPERANDO.keys(),
  'mov',
  'test',
  'lea',
]);

/** Separa `addq` en `add` y sus 8 bytes. `movabsq` se deja entera. */
function separar(nombre: string): readonly [string, Ancho | null] | null {
  if (CON_TAMANO.has(nombre)) return [nombre, null];
  const ancho = LETRAS.get(nombre.slice(-1));
  return ancho !== undefined && CON_TAMANO.has(nombre.slice(0, -1)) ? [nombre.slice(0, -1), ancho] : null;
}

function conTamano(raiz: string, letra: Ancho | null, operandos: readonly OperandoEscrito[]): Leido<Forma> {
  const desplaza = DESPLAZAMIENTOS.get(raiz);
  // El registro que dice cuántos bits es siempre cl, y no tiene por qué medir lo mismo que el otro.
  const suyos = desplaza === undefined ? operandos : operandos.slice(0, 1);
  const tamano = tamanoDe(letra, suyos, raiz);
  if ('error' in tamano) return tamano;
  const { valor: ancho } = tamano;
  if (desplaza !== undefined) return desplazar(desplaza, ancho, operandos);
  const [destino, origen] = operandos;
  if (destino === undefined) return { error: 'Falta el operando.' };
  const solo = DE_UN_OPERANDO.get(raiz);
  if (origen === undefined) {
    if (solo === undefined) return { error: `${raiz} necesita dos operandos.` };
    if (!esDeModrm(destino))
      return { error: `${raiz} trabaja con un registro o con un sitio de la memoria.` };
    const [codigo, reg] = solo;
    return forma(conAncho(ancho), { codigo: [codigo + impar(ancho)], modrm: { reg, rm: destino } });
  }
  if (raiz === 'imul') return multiplicar(ancho, operandos);
  if (solo !== undefined || operandos.length > 2) return { error: `A ${raiz} le sobran operandos.` };
  if (raiz === 'mov') return copiar({ ancho, destino, origen });
  if (raiz === 'test') return probar({ ancho, destino, origen });
  if (raiz === 'lea') {
    return destino.tipo === 'registro' && origen.tipo === 'memoria' && ancho !== 1
      ? forma(conAncho(ancho), { codigo: [0x8d], modrm: { reg: destino, rm: origen } })
      : { error: 'lea calcula una dirección escrita entre paréntesis y la deja en un registro.' };
  }
  const cual = ARITMETICAS.indexOf(raiz);
  if (origen.tipo === 'inmediato' && esDeModrm(destino))
    return conInmediatoDeCuenta(cual, ancho, destino, origen.valor);
  return entreRegistroYMemoria(8 * cual, 8 * cual + 2, { ancho, destino, origen });
}

function saltar(nombre: string, operandos: readonly OperandoEscrito[]): Leido<Forma | Salto> | null {
  const llama = nombre === 'call' || nombre === 'callq';
  const condicion = nombre.startsWith('j') ? condicionDe(nombre.slice(1)) : -1;
  if (!llama && nombre !== 'jmp' && nombre !== 'jmpq' && condicion < 0) return null;
  const [a] = operandos;
  if (operandos.length !== 1 || a === undefined) return { error: `${nombre} necesita saber a dónde va.` };
  if (a.tipo === 'etiqueta') {
    const { nombre: etiqueta } = a;
    if (llama) return { valor: { corto: null, largo: [0xe8], etiqueta } };
    if (nombre === 'jmpq') {
      return {
        error:
          'jmpq va a la dirección que haya en un sitio, con un asterisco. A una etiqueta se salta con jmp.',
      };
    }
    return condicion < 0
      ? { valor: { corto: [0xeb], largo: [0xe9], etiqueta } }
      : { valor: { corto: [0x70 + condicion], largo: [0x0f, 0x80 + condicion], etiqueta } };
  }
  if (condicion >= 0 || a.tipo !== 'indirecto') {
    return {
      error: `${nombre} va a una etiqueta${condicion < 0 ? ', o a la dirección que haya en un sitio si se escribe con un asterisco' : ''}.`,
    };
  }
  return a.de.tipo === 'registro' && a.de.ancho !== 8
    ? { error: 'Una dirección ocupa 64 bits.' }
    : forma({ codigo: [0xff], modrm: { reg: llama ? 2 : 4, rm: a.de } });
}

function conCondicion(nombre: string, operandos: readonly OperandoEscrito[]): Leido<Forma> | null {
  const [destino, origen] = operandos;
  if (nombre.startsWith('set')) {
    const condicion = condicionDe(nombre.slice(3));
    if (condicion < 0) return null;
    return destino !== undefined &&
      esDeModrm(destino) &&
      !(destino.tipo === 'registro' && destino.ancho !== 1)
      ? forma({ codigo: [0x0f, 0x90 + condicion], modrm: { reg: 0, rm: destino } })
      : { error: 'set guarda un 0 o un 1 en un byte.' };
  }
  if (!nombre.startsWith('cmov')) return null;
  const resto = nombre.slice(4);
  const entera = condicionDe(resto);
  const letra = entera < 0 ? (LETRAS.get(resto.slice(-1)) ?? null) : null;
  const condicion = entera < 0 && letra !== null ? condicionDe(resto.slice(0, -1)) : entera;
  if (condicion < 0) return null;
  const tamano = tamanoDe(letra, operandos, nombre);
  if ('error' in tamano) return tamano;
  return destino?.tipo === 'registro' && origen !== undefined && esDeModrm(origen) && tamano.valor !== 1
    ? forma(conAncho(tamano.valor), { codigo: [0x0f, 0x40 + condicion], modrm: { reg: destino, rm: origen } })
    : { error: 'cmov copia en un registro de 2, 4 u 8 bytes lo que hay en otro o en la memoria.' };
}

/** Fuera de un salto, una etiqueta sola es el sitio de la memoria que lleva ese nombre. */
const enLaMemoria = (operando: OperandoEscrito): OperandoEscrito =>
  operando.tipo === 'etiqueta'
    ? {
        tipo: 'memoria',
        segmento: null,
        base: null,
        indice: null,
        escala: 1,
        desplazamiento: 0,
        etiqueta: operando.nombre,
        desdeElPc: false,
      }
    : operando;

function sinSalto(nombre: string, operandos: readonly OperandoEscrito[]): Leido<Forma> {
  const sola = SOLAS.get(nombre);
  if (sola !== undefined) {
    return operandos.length === 0 ? forma(sola) : { error: `${nombre} se escribe sin operandos.` };
  }
  if (nombre === 'push' || nombre === 'pushq') return apilar(true, operandos);
  if (nombre === 'pop' || nombre === 'popq') return apilar(false, operandos);
  const extension = EXTENSIONES.exec(nombre);
  if (extension !== null) {
    const [, tipo, de = '', a = ''] = extension;
    return extender(tipo === 's', LETRAS.get(de) ?? 1, LETRAS.get(a) ?? 8, operandos);
  }
  if (nombre === 'movabsq') {
    const [destino, origen] = operandos;
    return destino?.tipo === 'registro' &&
      destino.ancho === 8 &&
      origen?.tipo === 'inmediato' &&
      cabenSusBits(origen.valor, 64)
      ? forma({
          grande: true,
          codigo: [0xb8],
          enElCodigo: destino,
          inmediato: { valor: origen.valor, bytes: 8 },
        })
      : { error: 'movabsq pone un número de 64 bits en un registro de 64 bits.' };
  }
  const partes = separar(nombre);
  if (partes !== null) return conTamano(...partes, operandos);
  return (
    conCondicion(nombre, operandos) ?? {
      error: `No conozco ninguna instrucción que se llame «${literal(nombre)}».`,
    }
  );
}

/** `operandos`, con el destino primero. */
export const darForma = (nombre: string, operandos: readonly OperandoEscrito[]): Leido<Forma | Salto> =>
  saltar(nombre, operandos) ?? sinSalto(nombre, operandos.map(enLaMemoria));
