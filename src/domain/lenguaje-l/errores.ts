/**
 * Los errores que da L antes de ejecutar nada. Cada uno dice qué ha pasado, dónde, por qué y qué se puede
 * escribir en su lugar. Cuando el cambio es claro, trae además el arreglo hecho.
 */
import { decirPosicion, type Tramo } from './posicion.ts';

/** Las cuatro etapas del frente común, en el orden en que se recorren. */
export const ETAPAS = ['lexico', 'sintaxis', 'nombres', 'tipos'] as const;
export type Etapa = (typeof ETAPAS)[number];

/** Sustituir un trozo del programa por otro texto. Con el tramo vacío, insertar. */
export interface Cambio {
  readonly tramo: Tramo;
  readonly nuevo: string;
}

export interface Arreglo {
  /** Lo que se lee en el botón: «Escribir `==`». */
  readonly rotulo: string;
  /** En el orden del texto y sin pisarse. */
  readonly cambios: readonly Cambio[];
}

/** Otro lugar del programa que ayuda a entender el error: dónde se abrió la llave que falta cerrar. */
export interface LugarRelacionado {
  readonly tramo: Tramo;
  readonly texto: string;
}

export interface ErrorDeL {
  readonly etapa: Etapa;
  /** Nombre estable del error. No cambia aunque cambie el mensaje. */
  readonly codigo: string;
  /** Qué ha pasado. */
  readonly mensaje: string;
  /** Por qué es un error. */
  readonly motivo: string;
  /** Qué se puede escribir en su lugar. */
  readonly sugerencia: string;
  readonly tramo: Tramo;
  readonly relacionado: LugarRelacionado | null;
  readonly arreglo: Arreglo | null;
}

/** Lo que cada etapa sabe de un error. Lo demás tiene un valor por omisión. */
export type DatosDeError = Omit<ErrorDeL, 'etapa' | 'relacionado' | 'arreglo'> &
  Partial<Pick<ErrorDeL, 'relacionado' | 'arreglo'>>;

export const errorEn =
  (etapa: Etapa) =>
  (datos: DatosDeError): ErrorDeL => ({ relacionado: null, arreglo: null, ...datos, etapa });

/** El programa con el arreglo puesto. */
export function aplicarArreglo(texto: string, { cambios }: Arreglo): string {
  let salida = '';
  let hasta = 0;
  for (const { tramo, nuevo } of cambios) {
    salida += texto.slice(hasta, tramo.inicio.indice) + nuevo;
    hasta = tramo.fin.indice;
  }
  return salida + texto.slice(hasta);
}

const NOMBRE_DE_ETAPA: Readonly<Record<Etapa, string>> = {
  lexico: 'Error de léxico',
  sintaxis: 'Error de sintaxis',
  nombres: 'Error de nombres',
  tipos: 'Error de tipos',
};

/** El renglón del programa en el que empieza un tramo, con el tramo señalado debajo. */
function senalar(texto: string, tramo: Tramo): string {
  const { inicio, fin } = tramo;
  const renglon = texto.split(/\r\n|\r|\n/u)[inicio.linea - 1] ?? '';
  const margen = `${inicio.linea} | `;
  const ancho = fin.linea === inicio.linea ? fin.columna - inicio.columna : 1;
  // Un tabulador ocupa lo que quiera quien lo dibuja: se repite debajo y así el señalado no se mueve.
  const delante = Array.from(renglon)
    .slice(0, inicio.columna - 1)
    .map((letra) => (letra === '\t' ? '\t' : ' '))
    .join('');
  return `${margen}${renglon}\n${' '.repeat(margen.length)}${delante}${'^'.repeat(Math.max(1, ancho))}`;
}

/** El error entero como lo escribiría un compilador en la consola. */
export function escribirError(texto: string, error: ErrorDeL): string {
  const { etapa, mensaje, motivo, sugerencia, tramo, relacionado } = error;
  const partes = [
    `${NOMBRE_DE_ETAPA[etapa]} en la ${decirPosicion(tramo.inicio)}. ${mensaje}`,
    senalar(texto, tramo),
    motivo,
    sugerencia,
  ];
  if (relacionado !== null) partes.push(`${relacionado.texto}\n${senalar(texto, relacionado.tramo)}`);
  return partes.join('\n');
}

/** Cambiar un trozo por otro. */
export const cambiar = (tramo: Tramo, nuevo: string, rotulo = `Escribir \`${nuevo}\``): Arreglo => ({
  rotulo,
  cambios: [{ tramo, nuevo }],
});

/** Poner algo delante y algo detrás de un trozo, sin tocarlo. */
export function rodear({ inicio, fin }: Tramo, delante: string, detras: string, rotulo: string): Arreglo {
  return {
    rotulo,
    cambios: [
      { tramo: { inicio, fin: inicio }, nuevo: delante },
      { tramo: { inicio: fin, fin }, nuevo: detras },
    ],
  };
}

export const insertarDetras = ({ fin }: Tramo, nuevo: string, rotulo: string): Arreglo => ({
  rotulo,
  cambios: [{ tramo: { inicio: fin, fin }, nuevo }],
});

/** Lo que suena como una i al principio: también una y sola, que se lee «i griega», y no «hielo». */
const EMPIEZA_POR_I = /^`?(?:h?[ií](?!e)|y(?![\p{L}\p{N}_]))/iu;
const EMPIEZA_POR_O = /^`?h?[oó]/iu;

/** Une nombres como se leen en una frase: «x, y o z». */
export function enumerar(partes: readonly string[], union: 'y' | 'o' = 'y'): string {
  const ultima = partes.at(-1);
  if (ultima === undefined) return '';
  const resto = partes.slice(0, -1);
  if (resto.length === 0) return ultima;
  // «i» y «o» chocan con la palabra que las une: se dice «x e y» y «siete u ocho».
  const choca = (union === 'y' ? EMPIEZA_POR_I : EMPIEZA_POR_O).test(ultima);
  return `${resto.join(', ')} ${choca ? { y: 'e', o: 'u' }[union] : union} ${ultima}`;
}

/** Un trozo de programa dentro de un mensaje. Un código no puede llevar un acento grave: entonces, comillas. */
export const codigo = (trozo: string): string =>
  trozo === '' || trozo.includes('`') ? `«${trozo.replace(/[\\`*[\]]/gu, '\\$&')}»` : `\`${trozo}\``;
