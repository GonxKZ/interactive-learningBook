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

/**
 * Sustituye comentarios `//…` y `/*…*\/` por espacios (mismo largo y mismos saltos de línea) sin tocar
 * las cadenas, para que un comentario con comillas o `;` dentro de un `import { … } from` no oculte la
 * importación y los índices sigan coincidiendo con el texto original.
 */
function sinComentarios(texto: string): string {
  const salida: string[] = [];
  let i = 0;
  while (i < texto.length) {
    const c = texto.charAt(i);
    const siguiente = texto.charAt(i + 1);
    if (c === "'" || c === '"' || c === '`') {
      const multilinea = c === '`';
      salida.push(c);
      i += 1;
      while (i < texto.length) {
        const d = texto.charAt(i);
        salida.push(d);
        i += 1;
        if (d === '\\' && i < texto.length) {
          salida.push(texto.charAt(i));
          i += 1;
        } else if (d === c || (!multilinea && d === '\n')) {
          break;
        }
      }
    } else if (c === '/' && siguiente === '/') {
      while (i < texto.length && texto.charAt(i) !== '\n') {
        salida.push(' ');
        i += 1;
      }
    } else if (c === '/' && siguiente === '*') {
      salida.push(' ', ' ');
      i += 2;
      while (i < texto.length) {
        const d = texto.charAt(i);
        if (d === '*' && texto.charAt(i + 1) === '/') {
          salida.push(' ', ' ');
          i += 2;
          break;
        }
        salida.push(d === '\n' ? '\n' : ' ');
        i += 1;
      }
    } else {
      salida.push(c);
      i += 1;
    }
  }
  return salida.join('');
}

/** Lo que importa un archivo de código, un `.astro` o un capítulo, en el orden en que aparece. */
export function especificadoresDe(texto: string): readonly string[] {
  const limpio = sinComentarios(texto);
  const encontrados = [
    ...[DESDE, SOLO_EFECTOS, DINAMICA].flatMap((patron) =>
      [...limpio.matchAll(patron)].map(({ index, 2: especificador = '' }) => ({ index, especificador })),
    ),
    ...[...texto.matchAll(REFERENCIA)].map(({ index, 2: especificador = '' }) => ({ index, especificador })),
  ];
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

function rutaSinResolver(especificador: string, desde: string, alias: Alias): string | null {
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
  /** Todos los archivos de código leídos para construir el grafo. */
  readonly archivos: ReadonlySet<string>;
  /** De cada archivo, los que lo importan. */
  readonly dependientes: ReadonlyMap<string, ReadonlySet<string>>;
}

/** `textos` son los archivos de código con su contenido; `otros`, los demás que existen (hojas, JSON…). */
export function crearGrafo(
  textos: ReadonlyMap<string, string>,
  alias: Alias,
  otros: Iterable<string> = [],
): Grafo {
  const archivos = new Set(textos.keys());
  const existentes = new Set([...archivos, ...otros]);
  const existe = (ruta: string): boolean => existentes.has(ruta);
  const dependientes = new Map<string, Set<string>>();
  for (const [ruta, texto] of textos) {
    for (const especificador of especificadoresDe(texto)) {
      const destino = resolver(especificador, ruta, existe, alias);
      if (destino === null || destino === ruta) continue;
      const quienes = dependientes.get(destino) ?? new Set<string>();
      quienes.add(ruta);
      dependientes.set(destino, quienes);
    }
  }
  return { archivos, dependientes };
}

/** Lo cambiado y todo lo que depende de ello, directa o indirectamente. */
export function afectados(grafo: Grafo, cambiados: Iterable<string>): ReadonlySet<string> {
  const vistos = new Set<string>();
  const pendientes = [...cambiados];
  for (let ruta = pendientes.pop(); ruta !== undefined; ruta = pendientes.pop()) {
    if (vistos.has(ruta)) continue;
    vistos.add(ruta);
    // Quien escribió la importación sin extensión o apuntando a la carpeta aparece con esa ruta.
    const sinExtension = ruta.replace(/(?:\.d)?\.[^./]+$/u, '');
    const carpeta = ruta.replace(/\/index\.[^./]+$/u, '');
    for (const clave of new Set([ruta, sinExtension, carpeta])) {
      for (const dependiente of grafo.dependientes.get(clave) ?? []) pendientes.push(dependiente);
    }
  }
  return vistos;
}
