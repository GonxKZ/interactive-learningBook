/**
 * Colorea el código al construir la página. El navegador recibe el HTML ya coloreado y ningún analizador.
 *
 * Shiki reconoce cada trozo con las gramáticas de VS Code y, con el tema `css-variables`, dice qué es cada
 * uno (palabra clave, cadena, comentario…) sin decidir su color. Aquí esa clase se traduce a un nombre
 * nuestro, y la hoja de estilos le da el color de los tokens del libro: el mismo HTML sirve para el tema
 * claro y el oscuro, y para la tinta de cada volumen.
 */
import { createShikiHighlighter } from '@astrojs/markdown-remark/shiki';
import type { ShikiHighlighter } from '@astrojs/markdown-remark/shiki';
import { GRAMATICAS_PROPIAS } from './gramaticas.ts';

export type ClaseDeTrozo =
  | 'clave'
  | 'funcion'
  | 'cadena'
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

const LENGUAJES = [
  'c',
  'cpp',
  'cuda',
  'rust',
  'java',
  'python',
  'typescript',
  'javascript',
  'asm',
  'riscv',
  'llvm',
  'shellscript',
  'json',
  'make',
  'texto',
] as const;
export type Lenguaje = (typeof LENGUAJES)[number];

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
  // El tema separa las cadenas de los lenguajes de marcas de las cadenas entre comillas del código.
  // Aquí las dos son cadenas.
  string: 'cadena',
  'string-expression': 'cadena',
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

/**
 * El tema junta en una clase cosas que a dos tintas conviene separar. Los operadores escritos con
 * signos (`=`, `==`, `*`, `&`) van con las palabras clave, y los objetos delante de `->` o de `.`, con
 * las constantes: aquí los dos vuelven a la tinta. Las palabras reservadas que hacen de operador
 * (`sizeof`, `new`, `in`) siguen siendo palabras clave.
 */
function corregir(
  clase: ClaseDeTrozo | null,
  ambitos: readonly string[],
  texto: string,
): ClaseDeTrozo | null {
  const interior = ambitos.at(-1) ?? '';
  if (clase === 'clave' && interior.startsWith('keyword.operator.') && !/\p{L}/u.test(texto)) return null;
  if (clase === 'constante' && /^(?:variable\.other\.|meta\.property-)/u.test(interior)) return null;
  return clase;
}

function trozosDe(fichas: Fichas): readonly LineaColoreada[] {
  return fichas.map((linea) =>
    juntar(
      linea.flatMap((ficha) => {
        const clase = claseDelTema(ficha.color);
        const partes = ficha.explanation ?? [{ content: ficha.content, scopes: [] }];
        return partes.map((parte) => ({
          texto: parte.content,
          clase: corregir(
            clase,
            parte.scopes.map(({ scopeName }) => scopeName),
            parte.content,
          ),
        }));
      }),
    ),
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
  let fichas: Fichas | null = null;
  await (
    await preparar()
  ).codeToHast(fuente.replaceAll('\r\n', '\n'), lenguaje, {
    transformers: [
      {
        // Astro no deja pedir los ámbitos de cada trozo; se piden aquí, antes de partir el código.
        preprocess(_codigo, opciones) {
          opciones.includeExplanation = 'scopeName';
          opciones.mergeWhitespaces = false;
        },
        tokens(recibidas) {
          fichas = recibidas;
        },
      },
    ],
  });
  if (fichas === null) throw new Error(`Shiki no ha devuelto código para el lenguaje ${lenguaje}`);
  const lineas = [...trozosDe(fichas)];
  // Shiki quita el último salto de línea; el número de líneas tiene que coincidir con el del archivo.
  const esperadas = lineasDe(fuente).length;
  while (lineas.length < esperadas) lineas.push([]);
  return lineas;
}
