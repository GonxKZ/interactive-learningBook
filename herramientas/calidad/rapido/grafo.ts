/**
 * Quién importa a quién, leído del texto de los archivos. No compila nada: le basta con encontrar las
 * importaciones, y si alguna vez ve una que no existe (en un comentario, por ejemplo), solo hace que se
 * compruebe un archivo de más. La prueba de `grafo.prueba.ts` lo contrasta con lo que resuelve TypeScript.
 */
import { posix } from 'node:path';

/** `import … from '…'`, `export … from '…'`, también en varias líneas y con `type`. */
const DESDE = /\b(?:import|export)\s+[^'";]*?\bfrom\s*(['"])([^'"\n]+)\1/gu;
/** `import './hoja.css'`, que solo trae efectos. */
const SOLO_EFECTOS = /\bimport\s*(['"])([^'"\n]+)\1/gu;
/** `import('…')` dentro del código o en un tipo (`typeof import('…')`). */
const DINAMICA = /\bimport\s*\(\s*(['"`])([^'"`\n]+)\1\s*[,)]/gu;
/** `/// <reference path="…" />` */
const REFERENCIA = /\/\/\/\s*<reference\s+path\s*=\s*(['"])([^'"\n]+)\1/gu;

/** Una cadena entera, o un comentario. Las cadenas se buscan para no confundir con uno lo que haya dentro. */
const CADENA_O_COMENTARIO =
  /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\[\s\S]|[^`\\])*`|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/gu;

/**
 * Cambia los comentarios por espacios, para que uno con comillas o `;` dentro de un `import { … } from` no
 * oculte la importación. Conserva el largo, así que las posiciones siguen siendo las del original.
 */
const sinComentarios = (texto: string): string =>
  texto.replace(CADENA_O_COMENTARIO, (trozo) => (trozo.startsWith('/') ? ' '.repeat(trozo.length) : trozo));

/** Lo que importa un archivo de código, un `.astro` o un capítulo, en el orden en que aparece. */
export function especificadoresDe(texto: string): readonly string[] {
  // Con comentarios y sin ellos. Uno dentro de las llaves esconde la importación, y una expresión regular
  // puede parecer el principio de un comentario. Encontrar de más solo cuesta repetir una comprobación.
  const encontrados = [texto, sinComentarios(texto)].flatMap((version) =>
    [DESDE, SOLO_EFECTOS, DINAMICA, REFERENCIA].flatMap((patron) =>
      [...version.matchAll(patron)].map(({ index, 2: especificador = '' }) => ({ index, especificador })),
    ),
  );
  encontrados.sort((a, b) => a.index - b.index);
  return [...new Set(encontrados.map(({ especificador }) => especificador))];
}

export type Alias = readonly {
  readonly prefijo: string;
  readonly destino: string;
  readonly exacto: boolean;
}[];

/** Los `imports` de `package.json`: `#dominio/*` → `./src/domain/*`. */
export function leerAlias(imports: Readonly<Record<string, string>>): Alias {
  return Object.entries(imports).map(([clave, valor]) => {
    const exacto = !clave.endsWith('*');
    return {
      prefijo: exacto ? clave : clave.slice(0, -1),
      destino: posix.normalize(exacto ? valor : valor.slice(0, -1)),
      exacto,
    };
  });
}

const EXTENSIONES = ['.ts', '.tsx', '.d.ts', '.js', '.mjs', '.astro', '.json'];
const INDICES = ['/index.ts', '/index.tsx', '/index.js'];

/** Astro saca de aquí los tipos de los capítulos que devuelve `astro:content`. */
const CONTENIDO = 'src/content.config.ts';

function rutaSinResolver(especificador: string, desde: string, alias: Alias): string | null {
  if (especificador === 'astro:content') return CONTENIDO;
  if (especificador.startsWith('#')) {
    const usado = alias.find(({ prefijo, exacto }) =>
      exacto ? especificador === prefijo : especificador.startsWith(prefijo),
    );
    return usado === undefined
      ? null
      : posix.normalize(
          usado.exacto ? usado.destino : usado.destino + especificador.slice(usado.prefijo.length),
        );
  }
  if (especificador === '.' || especificador === '..' || /^\.{1,2}\//u.test(especificador)) {
    return posix.normalize(posix.join(posix.dirname(desde), especificador));
  }
  // Para Vite, una ruta que empieza por «/» parte de la raíz del proyecto.
  if (especificador.startsWith('/')) return posix.normalize(especificador.slice(1));
  return null;
}

/**
 * La ruta, desde la raíz del proyecto, del archivo al que apunta `especificador` escrito en `desde`.
 * `null` si es un paquete o un módulo de Node. Si el archivo no existe se devuelve la ruta tal cual: así
 * se sabe quién importaba un archivo borrado.
 */
export function resolver(
  especificador: string,
  desde: string,
  existe: (ruta: string) => boolean,
  alias: Alias,
): string | null {
  const [sinConsulta = ''] = especificador.split('?');
  const base = rutaSinResolver(sinConsulta, desde, alias);
  if (base === null) return null;
  const candidatas = [
    base,
    ...(/\.jsx?$/u.test(base) ? [base.replace(/\.js(x?)$/u, '.ts$1')] : []),
    ...EXTENSIONES.map((extension) => base + extension),
    ...INDICES.map((indice) => base + indice),
  ];
  return candidatas.find(existe) ?? base;
}

export interface Grafo {
  /** De cada archivo de código, los archivos del proyecto que importa, existan o no. */
  readonly importa: ReadonlyMap<string, ReadonlySet<string>>;
}

/** `textos` son los archivos de código con su contenido; `otros`, los demás que existen (hojas, JSON…). */
export function crearGrafo(
  textos: ReadonlyMap<string, string>,
  alias: Alias,
  otros: Iterable<string> = [],
): Grafo {
  const existentes = new Set([...textos.keys(), ...otros]);
  const existe = (ruta: string): boolean => existentes.has(ruta);
  const importa = new Map<string, ReadonlySet<string>>();
  for (const [ruta, texto] of textos) {
    const destinos = especificadoresDe(texto)
      .map((especificador) => resolver(especificador, ruta, existe, alias))
      .filter((destino) => destino !== null);
    importa.set(ruta, new Set(destinos));
  }
  return { importa };
}

/** Estos archivos y todo lo que importan, directa o indirectamente. */
export function cierre(grafo: Grafo, rutas: Iterable<string>): ReadonlySet<string> {
  const vistos = new Set<string>();
  const pendientes = [...rutas];
  for (let ruta = pendientes.pop(); ruta !== undefined; ruta = pendientes.pop()) {
    if (vistos.has(ruta)) continue;
    vistos.add(ruta);
    pendientes.push(...(grafo.importa.get(ruta) ?? []));
  }
  return vistos;
}
