/** El programa que escribe quien lee, de C a instrucciones. Entiende lo mismo que sabe ejecutar la mesa. */
import {
  apuntar,
  copiar,
  imprimir,
  liberar,
  pedir,
  porQueNoVale,
} from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import type { Instruccion, Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';

/** Más no caben en la hoja: cada línea es una casilla de la regla, y cada ocho bytes, un trozo del montón. */
export const LINEAS_COMO_MUCHO = 12;
export const BYTES_COMO_MUCHO = 1024;
export const LETRAS_COMO_MUCHO = 120;

interface Error {
  readonly error: string;
}

const NOMBRE = String.raw`([A-Za-z_]\w*)`;
const DECLARA = String.raw`(char\s*\*\s*)?`;

const PEDIR = new RegExp(String.raw`^${DECLARA}${NOMBRE}\s*=\s*malloc\s*\(\s*(\d+)\s*\)$`, 'u');
const APUNTAR = new RegExp(String.raw`^${DECLARA}${NOMBRE}\s*=\s*${NOMBRE}$`, 'u');
const LIBERAR = new RegExp(String.raw`^free\s*\(\s*${NOMBRE}\s*\)$`, 'u');
const IMPRIMIR = new RegExp(String.raw`^puts\s*\(\s*${NOMBRE}\s*\)$`, 'u');
const COPIAR = new RegExp(String.raw`^strcpy\s*\(\s*${NOMBRE}\s*,\s*"((?:[^"\\]|\\["\\])*)"\s*\)$`, 'u');

interface Leida {
  readonly instruccion: Instruccion;
  /** La variable a la que da un valor, y si la declara ahí mismo. */
  readonly da: { readonly nombre: string; readonly declara: boolean } | null;
}

function leerLinea(texto: string): Leida | null {
  const [, declaraPedido, pide, bytes] = PEDIR.exec(texto) ?? [];
  if (pide !== undefined && bytes !== undefined)
    return {
      instruccion: pedir(pide, Number(bytes)),
      da: { nombre: pide, declara: declaraPedido !== undefined },
    };
  const [, declaraCopia, recibe, da] = APUNTAR.exec(texto) ?? [];
  if (recibe !== undefined && da !== undefined)
    return {
      instruccion: apuntar(recibe, da),
      da: { nombre: recibe, declara: declaraCopia !== undefined },
    };
  const [, suelta] = LIBERAR.exec(texto) ?? [];
  if (suelta !== undefined) return { instruccion: liberar(suelta), da: null };
  const [, imprime] = IMPRIMIR.exec(texto) ?? [];
  if (imprime !== undefined) return { instruccion: imprimir(imprime), da: null };
  const [, destino, letras] = COPIAR.exec(texto) ?? [];
  if (destino !== undefined && letras !== undefined)
    return { instruccion: copiar(destino, letras.replaceAll(/\\(["\\])/gu, '$1')), da: null };
  return null;
}

/** Lo que no cabe en el dibujo, o `null`. */
function loQueNoCabe(programa: Programa): string | null {
  if (programa.length > LINEAS_COMO_MUCHO)
    return `En la hoja caben ${String(LINEAS_COMO_MUCHO)} líneas, y este programa tiene ${String(programa.length)}.`;
  const bytes = programa.reduce((suma, una) => suma + (una.clase === 'pedir' ? una.bytes : 0), 0);
  if (bytes > BYTES_COMO_MUCHO)
    return `Entre todos los \`malloc\` se pueden pedir ${String(BYTES_COMO_MUCHO)} bytes, y aquí se piden ${String(bytes)}.`;
  const larga = programa.findIndex((una) => una.clase === 'copiar' && una.texto.length > LETRAS_COMO_MUCHO);
  return larga === -1
    ? null
    : `El texto de la línea ${String(larga + 1)} pasa de ${String(LETRAS_COMO_MUCHO)} letras.`;
}

/** El aviso sale tal cual, así que el código va entre comillas y no entre acentos graves. */
const entreComillas = (texto: string): string => texto.replaceAll(/`([^`]*)`/gu, '«$1»');

export function leerPrograma(texto: string): Programa | Error {
  const leido = leerRenglones(texto);
  return 'error' in leido ? { error: entreComillas(leido.error) } : leido;
}

function leerRenglones(texto: string): Programa | Error {
  const renglones = texto
    .split('\n')
    .map((renglon) => renglon.trim())
    .filter((renglon) => renglon !== '');
  const declaradas = new Set<string>();
  const programa: Instruccion[] = [];
  for (const [i, renglon] of renglones.entries()) {
    const cual = `La línea ${String(i + 1)}`;
    if (!renglon.endsWith(';')) return { error: `${cual} no acaba en punto y coma.` };
    const leida = leerLinea(renglon.slice(0, -1).trimEnd());
    if (leida === null)
      return {
        error: `${cual} no se entiende. Aquí valen \`malloc\`, \`free\`, \`strcpy\`, \`puts\` y dar a un puntero el valor de otro.`,
      };
    if (leida.da !== null) {
      const { nombre, declara } = leida.da;
      if (declara && declaradas.has(nombre))
        return { error: `${cual} declara \`${nombre}\` otra vez. Sobra el \`char *\`.` };
      if (!declara && !declaradas.has(nombre))
        return { error: `${cual} usa \`${nombre}\` sin declararlo. Le falta un \`char *\` delante.` };
      declaradas.add(nombre);
    }
    programa.push(leida.instruccion);
  }
  const error = porQueNoVale(programa) ?? loQueNoCabe(programa);
  return error === null ? programa : { error };
}
