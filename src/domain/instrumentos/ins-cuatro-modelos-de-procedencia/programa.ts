/** Un trozo de C con dos variables, cuatro punteros y cuatro enteros: lo justo para mover direcciones. */
import { literal } from '#dominio/texto/marcado.ts';

export const VARIABLES = ['x', 'y'] as const;
export const PUNTEROS = ['p', 'q', 'r', 's'] as const;
export const ENTEROS = ['a', 'b', 'c', 'd'] as const;
export const OPERADORES = ['+', '-', '^', '&', '|'] as const;

export type Variable = (typeof VARIABLES)[number];
export type Puntero = (typeof PUNTEROS)[number];
export type Entero = (typeof ENTEROS)[number];
export type Operador = (typeof OPERADORES)[number];

export type Instruccion =
  | { readonly clase: 'toma'; readonly en: Puntero; readonly de: Variable }
  | { readonly clase: 'avanza'; readonly en: Puntero; readonly de: Puntero; readonly pasos: number }
  | { readonly clase: 'a-entero'; readonly en: Entero; readonly de: Puntero }
  | { readonly clase: 'a-puntero'; readonly en: Puntero; readonly de: Entero }
  | { readonly clase: 'pone'; readonly en: Entero; readonly numero: number }
  | {
      readonly clase: 'calcula';
      readonly en: Entero;
      readonly izquierda: Entero;
      readonly operador: Operador;
      readonly derecha: Entero | number;
    }
  | { readonly clase: 'escribe'; readonly por: Puntero; readonly valor: number }
  | { readonly clase: 'lee'; readonly por: Puntero };

export type Programa = { readonly instrucciones: readonly Instruccion[] } | { readonly error: string };

export const MAXIMO_DE_LINEAS = 8;

const buscador =
  <T extends string>(nombres: readonly T[]) =>
  (texto: string | undefined): T | undefined =>
    nombres.find((nombre) => nombre === texto);
const variable = buscador(VARIABLES);
const puntero = buscador(PUNTEROS);
const entero = buscador(ENTEROS);
const operador = buscador(OPERADORES);

const MAYOR = 2 ** 31;

function numero(texto: string | undefined): number | undefined {
  if (texto === undefined || !/^-?(?:0x[\da-f]+|\d+)$/iu.test(texto)) return undefined;
  const valor = texto.startsWith('-') ? 0 - Number(texto.slice(1)) : Number(texto);
  return valor >= -MAYOR && valor < MAYOR ? valor : undefined;
}

function leerAcceso(linea: string): Instruccion | undefined {
  const lectura = /^lee \*(\w)$/u.exec(linea);
  if (lectura !== null) {
    const por = puntero(lectura[1]);
    return por && { clase: 'lee', por };
  }
  const escritura = /^\*(\w) ?= ?(\S+)$/u.exec(linea);
  const por = puntero(escritura?.[1]);
  const valor = numero(escritura?.[2]);
  return por === undefined || valor === undefined ? undefined : { clase: 'escribe', por, valor };
}

function leerPuntero(en: Puntero, resto: string): Instruccion | undefined {
  const de = variable(/^&(\w)$/u.exec(resto)?.[1]);
  if (de !== undefined) return { clase: 'toma', en, de };
  const suma = /^(\w) ?([+-]) ?(\d+)$/u.exec(resto);
  const origen = puntero(suma?.[1]);
  const pasos = numero(suma?.[3]);
  if (origen !== undefined && pasos !== undefined)
    return { clase: 'avanza', en, de: origen, pasos: suma?.[2] === '-' ? 0 - pasos : pasos };
  const direccion = entero(resto);
  return direccion && { clase: 'a-puntero', en, de: direccion };
}

function leerEntero(en: Entero, resto: string): Instruccion | undefined {
  const valor = numero(resto);
  if (valor !== undefined) return { clase: 'pone', en, numero: valor };
  const de = puntero(resto);
  if (de !== undefined) return { clase: 'a-entero', en, de };
  const cuenta = /^(\w) ?([-+^&|]) ?(\S+)$/u.exec(resto);
  const izquierda = entero(cuenta?.[1]);
  const signo = operador(cuenta?.[2]);
  const derecha = entero(cuenta?.[3]) ?? numero(cuenta?.[3]);
  return izquierda === undefined || signo === undefined || derecha === undefined
    ? undefined
    : { clase: 'calcula', en, izquierda, operador: signo, derecha };
}

function leerInstruccion(linea: string): Instruccion | undefined {
  const partes = /^(\w) ?= ?(.+)$/u.exec(linea);
  const resto = partes?.[2];
  if (resto === undefined) return leerAcceso(linea);
  const destino = puntero(partes?.[1]);
  if (destino !== undefined) return leerPuntero(destino, resto);
  const enEntero = entero(partes?.[1]);
  return enEntero && leerEntero(enEntero, resto);
}

const CUANTOS = ['', 'un renglón', 'dos renglones', 'tres renglones', 'cuatro renglones'] as const;

/**
 * Los renglones que hacen lo mismo que una cuenta que mezcla punteros y enteros. Cada puntero pasa antes a un entero
 * libre, y así no se pisa ninguno de los que salen en ella. Si no hay manera de escribirla, ninguno.
 */
function porPartes(linea: string, programa: string): readonly string[] {
  const [, en, izquierda, signo, derecha] = /^(\w) ?= ?(\w)( ?[-+^&|] ?)(\w+)$/u.exec(linea) ?? [];
  if (en === undefined || izquierda === undefined || signo === undefined || derecha === undefined) return [];
  const conPuntero = puntero(en) !== undefined;
  // Sumar a un puntero cuenta en variables y no en bytes: con enteros saldría otra cosa.
  if (conPuntero && puntero(izquierda) !== undefined && /[-+]/u.test(signo)) return [];
  const libres = ENTEROS.filter((nombre) => ![en, izquierda, derecha].includes(nombre));
  const sinUsar = libres.filter((nombre) => !new RegExp(`\\b${nombre}\\b`, 'u').test(programa));
  const propio = conPuntero || en === izquierda || en === derecha ? [] : [en];
  const sitios = [...propio, ...sinUsar, ...libres.filter((nombre) => !sinUsar.includes(nombre))];
  const punteros = [...new Set([izquierda, derecha])].filter((nombre) => puntero(nombre) !== undefined);
  const enEntero = (nombre: string): string => sitios[punteros.indexOf(nombre)] ?? nombre;
  const resultado = conPuntero ? (sitios[0] ?? en) : en;
  const partes = [
    ...punteros.map((nombre) => `${enEntero(nombre)} = ${nombre}`),
    `${resultado} = ${enEntero(izquierda)}${signo}${enEntero(derecha)}`,
    ...(conPuntero ? [`${en} = ${resultado}`] : []),
  ];
  return partes.every((parte) => leerInstruccion(parte) !== undefined) ? partes : [];
}

/** Por qué no vale un renglón. Mezclar punteros y enteros es lo que más se intenta, y se dice cómo se escribe. */
function motivo(linea: string, programa: string): string {
  const partes = porPartes(linea, programa);
  const cuantos = CUANTOS[partes.length];
  if (partes.length < 2 || cuantos === undefined) return `«${literal(linea)}» no se entiende.`;
  const dichas = partes.map((parte) => `«${parte}»`);
  const error = /= ?[p-s]\b|[-+^&|] ?[p-s]\b/u.test(linea)
    ? 'hace una cuenta de enteros con un puntero'
    : 'mete en un puntero el resultado de una cuenta con enteros';
  return `«${literal(linea)}» ${error}. Va en ${cuantos}, ${dichas.slice(0, -1).join(', ')} y ${dichas.at(-1) ?? ''}.`;
}

export function leerPrograma(texto: string): Programa {
  const lineas = texto
    .split('\n')
    .map((linea) => linea.replace(/;\s*$/u, '').trim().replace(/\s+/gu, ' '))
    .filter((linea) => linea !== '');
  if (lineas.length === 0) return { error: 'Falta el programa.' };
  if (lineas.length > MAXIMO_DE_LINEAS) return { error: 'Caben ocho renglones como mucho.' };
  const instrucciones: Instruccion[] = [];
  for (const [indice, linea] of lineas.entries()) {
    const instruccion = leerInstruccion(linea);
    if (instruccion === undefined)
      return { error: `Renglón ${String(indice + 1)}: ${motivo(linea, lineas.join('\n'))}` };
    instrucciones.push(instruccion);
  }
  return { instrucciones };
}

/** Los números que pueden ser una dirección se escriben en hexadecimal, que es como se habla de ellas. */
const enTexto = (numero: number): string => (numero >= 0x1000 ? `0x${numero.toString(16)}` : String(numero));

export function escribirInstruccion(instruccion: Instruccion): string {
  switch (instruccion.clase) {
    case 'toma':
      return `${instruccion.en} = &${instruccion.de}`;
    case 'avanza':
      return `${instruccion.en} = ${instruccion.de} ${instruccion.pasos < 0 ? '-' : '+'} ${String(Math.abs(instruccion.pasos))}`;
    case 'a-entero':
    case 'a-puntero':
      return `${instruccion.en} = ${instruccion.de}`;
    case 'pone':
      return `${instruccion.en} = ${enTexto(instruccion.numero)}`;
    case 'calcula':
      return `${instruccion.en} = ${instruccion.izquierda} ${instruccion.operador} ${typeof instruccion.derecha === 'number' ? enTexto(instruccion.derecha) : instruccion.derecha}`;
    case 'escribe':
      return `*${instruccion.por} = ${String(instruccion.valor)}`;
    case 'lee':
      return `lee *${instruccion.por}`;
  }
}
