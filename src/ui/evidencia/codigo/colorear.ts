/**
 * Colorea el código al construir la página. El navegador recibe el HTML ya coloreado y ningún analizador.
 *
 * Shiki reconoce cada trozo con las gramáticas de VS Code y, con el tema `css-variables`, dice qué es cada
 * uno (palabra clave, cadena, comentario…) sin decidir su color. Aquí esa clase se traduce a un nombre
 * nuestro, uno por cada variable del tema, y la hoja de estilos le da el color de esa variable, el mismo
 * que tienen los bloques de código del texto: el mismo HTML sirve para el tema claro y el oscuro, y para
 * la tinta de cada volumen.
 */
import { createShikiHighlighter } from '@astrojs/markdown-remark/shiki';
import type { ShikiHighlighter } from '@astrojs/markdown-remark/shiki';
import { GRAMATICAS_PROPIAS } from './gramaticas.ts';

export type ClaseDeTrozo =
  | 'clave'
  | 'funcion'
  | 'cadena'
  | 'expresion'
  | 'comentario'
  | 'constante'
  | 'parametro'
  | 'puntuacion'
  | 'enlace'
  | 'insertado'
  | 'borrado'
  | 'cambiado';

export interface TrozoColoreado {
  readonly texto: string;
  /** `null` para el texto corriente. */
  readonly clase: ClaseDeTrozo | null;
}

export type LineaColoreada = readonly TrozoColoreado[];

export type Lenguaje =
  | 'c'
  | 'cpp'
  | 'cuda'
  | 'rust'
  | 'java'
  | 'python'
  | 'typescript'
  | 'javascript'
  | 'asm'
  | 'riscv'
  | 'llvm'
  | 'shellscript'
  | 'json'
  | 'make'
  | 'texto';

const POR_EXTENSION: Readonly<Record<string, Lenguaje>> = {
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  hpp: 'cpp',
  hh: 'cpp',
  hxx: 'cpp',
  cu: 'cuda',
  cuh: 'cuda',
  rs: 'rust',
  java: 'java',
  py: 'python',
  ts: 'typescript',
  mts: 'typescript',
  js: 'javascript',
  mjs: 'javascript',
  s: 'asm',
  asm: 'asm',
  ll: 'llvm',
  sh: 'shellscript',
  bash: 'shellscript',
  json: 'json',
};

/** El lenguaje en que se colorea un archivo, por su nombre. Lo que no se reconoce va como texto. */
export function lenguajeDe(archivo: string): Lenguaje {
  if (/^(?:GNU)?makefile$/iu.test(archivo)) return 'make';
  const punto = archivo.lastIndexOf('.');
  if (punto <= 0) return 'texto';
  return POR_EXTENSION[archivo.slice(punto + 1).toLowerCase()] ?? 'texto';
}

const CLASE_DE_TOKEN: Readonly<Record<string, ClaseDeTrozo>> = {
  keyword: 'clave',
  function: 'funcion',
  string: 'cadena',
  // Las cadenas entre comillas, las expresiones regulares y las etiquetas: el tema les da su variable.
  'string-expression': 'expresion',
  comment: 'comentario',
  constant: 'constante',
  parameter: 'parametro',
  punctuation: 'puntuacion',
  link: 'enlace',
  inserted: 'insertado',
  deleted: 'borrado',
  changed: 'cambiado',
};

type Opciones = NonNullable<Parameters<ShikiHighlighter['codeToHast']>[2]>;
type Transformador = NonNullable<Opciones['transformers']>[number];
type Fichas = Parameters<NonNullable<Transformador['tokens']>>[0];

function claseDelTema(color: string | undefined): ClaseDeTrozo | null {
  const token = color === undefined ? undefined : /--astro-code-token-([\w-]+)\)/u.exec(color)?.[1];
  return token === undefined ? null : (CLASE_DE_TOKEN[token] ?? null);
}

function trozosDe(fichas: Fichas): readonly LineaColoreada[] {
  return fichas.map((linea) =>
    juntar(linea.map((ficha) => ({ texto: ficha.content, clase: claseDelTema(ficha.color) }))),
  );
}

/** Junta los trozos seguidos de la misma clase: pesa menos y se lee igual. */
function juntar(trozos: readonly TrozoColoreado[]): LineaColoreada {
  const juntos: TrozoColoreado[] = [];
  for (const trozo of trozos) {
    if (trozo.texto === '') continue;
    const ultimo = juntos.at(-1);
    if (ultimo?.clase === trozo.clase)
      juntos[juntos.length - 1] = { clase: ultimo.clase, texto: ultimo.texto + trozo.texto };
    else juntos.push(trozo);
  }
  return juntos;
}

function sinColor(fuente: string): readonly LineaColoreada[] {
  return lineasDe(fuente).map((texto) => (texto === '' ? [] : [{ texto, clase: null }]));
}

function lineasDe(fuente: string): string[] {
  const lineas = fuente.split(/\r?\n/u);
  if (lineas.at(-1) === '') lineas.pop();
  return lineas;
}

let resaltador: Promise<ShikiHighlighter> | null = null;

/** Un solo resaltador por construcción, con nuestras gramáticas cargadas después de aquellas de las que dependen. */
function preparar(): Promise<ShikiHighlighter> {
  resaltador ??= (async () => {
    const base = await createShikiHighlighter({ theme: 'css-variables' });
    for (const lenguaje of new Set(
      GRAMATICAS_PROPIAS.flatMap((gramatica) => gramatica.embeddedLangs ?? []),
    )) {
      await base.codeToHast('', lenguaje);
    }
    return createShikiHighlighter({ theme: 'css-variables', langs: [...GRAMATICAS_PROPIAS] });
  })();
  return resaltador;
}

/** Devuelve el archivo línea a línea, cada línea partida en trozos con su clase. */
export async function colorear(fuente: string, lenguaje: Lenguaje): Promise<readonly LineaColoreada[]> {
  if (lenguaje === 'texto') return sinColor(fuente);
  const recogidas: Fichas[] = [];
  await (
    await preparar()
  ).codeToHast(fuente.replaceAll('\r\n', '\n'), lenguaje, {
    transformers: [
      {
        // Shiki deja una línea a medias si tarda más de medio segundo, y con la máquina cargada pasa.
        preprocess(codigo, opciones) {
          opciones.tokenizeTimeLimit = 0;
          return codigo;
        },
        tokens(recibidas) {
          recogidas.push(recibidas);
        },
      },
    ],
  });
  const [fichas] = recogidas;
  if (fichas === undefined) throw new Error(`Shiki no ha devuelto código para el lenguaje ${lenguaje}`);
  const lineas = [...trozosDe(fichas)];
  // Shiki quita el último salto de línea; el número de líneas tiene que coincidir con el del archivo.
  const esperadas = lineasDe(fuente).length;
  while (lineas.length < esperadas) lineas.push([]);
  return lineas;
}
