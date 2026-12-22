/**
 * Qué hay que mirar para saber si una comprobación daría hoy lo mismo que la última vez. Cada función
 * devuelve la clave de una comprobación: si la clave no ha cambiado, el resultado tampoco.
 *
 * Todas incluyen el entorno, así que cambiar una versión, una opción o estas mismas herramientas obliga a
 * comprobarlo todo otra vez.
 */
import { readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { huellaDe, huellaDeGrupo, resumir } from './arbol.ts';
import type { Arbol } from './arbol.ts';
import { cierre, crearGrafo, leerAlias } from './grafo.ts';
import type { Grafo } from './grafo.ts';
import { INTERFAZ, NOMBRES } from './lecturas.ts';

const CODIGO = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs|astro)$/u;
const TYPESCRIPT = /\.(?:ts|tsx|mts|cts)$/u;
const PRUEBA = /\.(?:prueba|propiedades)\.tsx?$/u;
const PRUEBA_DE_NAVEGADOR = /^pruebas\/navegador\/.*\.navegador\.ts$/u;
const DE_CONSTRUCCION = 'pruebas/construccion/';
const CAPITULO = /^contenido\/.*\.mdx$/u;
/** Lo que decide cómo se da formato a un archivo, esté donde esté. */
const DEL_FORMATO =
  /(?:^|\/)(?:\.prettierrc[^/]*|prettier\.config\.[^/]+|\.prettierignore|\.gitignore|\.editorconfig)$/u;
/** Documentos y flujos que no llegan a ninguna página. La guía de componentes sí: sus ejemplos se construyen. */
const FUERA_DEL_SITIO = /^(?:docs\/(?!guias\/componentes\/)|\.github\/|\.githooks\/|[^/]+\.md$)/u;
/** Declara tipos para todos los archivos, también para los que no lo importan. */
const PARA_TODOS = /\.d\.(?:[^/]+\.)?[cm]?ts$/u;
const AMPLIA_LO_GLOBAL = /^[ \t]*(?:export[ \t]+)?declare[ \t]+(?:global|module)\b/mu;
/** Con esto, lo que carga un módulo depende de qué archivos haya, y no solo de lo que diga. */
const BUSCA_ARCHIVOS = /\bimport\.meta\.glob\s*[(<]/u;

/** Estas las leen las herramientas y el propio Node, aunque el proyecto no las nombre. */
const VARIABLES_DE_TODOS = ['CI', 'LANG', 'LC_ALL', 'TZ'];
/** Las demás variables que cambian lo que hace una prueba. Las de cada sesión no cuentan. */
const VARIABLE = /\bprocess\.env(?:\.|\[\s*['"])([A-Z][A-Z0-9_]*)/gu;
const DE_LA_SESION =
  /^(?:PATH|HOME|TMPDIR|NODE_OPTIONS|GITHUB_.*|ESTRATOS_(?:TESTIGO\w*|DIARIOS|COBERTURA|INFORME))$/u;

export interface Proyecto {
  readonly arbol: Arbol;
  readonly grafo: Grafo;
  readonly textos: ReadonlyMap<string, string>;
  readonly entorno: string;
  /** Las rutas que se dibujan, con todo lo que importan y todo lo que no es código. */
  readonly interfaz: ReadonlySet<string>;
  /** Los archivos cuyos tipos ven todos los demás, los importen o no, y la configuración del compilador. */
  readonly globales: ReadonlySet<string>;
  /** Huellas ya calculadas: cientos de pruebas leen los mismos archivos. */
  readonly medidas: Map<string, string>;
}

function variablesDe(textos: Iterable<string>): readonly string[] {
  const nombres = new Set(VARIABLES_DE_TODOS);
  for (const texto of textos) for (const [, nombre = ''] of texto.matchAll(VARIABLE)) nombres.add(nombre);
  return [...nombres].filter((nombre) => !DE_LA_SESION.test(nombre)).sort();
}

const PATRON_DE_CARPETA = /(['"`])([./][^'"`\n]*\*[^'"`\n]*)\1/gu;

/** Lo que puede encontrar un módulo con `import.meta.glob`: lo que cumple cualquier texto suyo con un asterisco. */
function encontradosPor(ruta: string, texto: string, rutas: readonly string[]): readonly string[] {
  if (!BUSCA_ARCHIVOS.test(texto)) return [];
  const patrones = [...texto.matchAll(PATRON_DE_CARPETA)].map(([, , patron = '']) =>
    patron.startsWith('/') ? patron.slice(1) : posix.join(posix.dirname(ruta), patron),
  );
  return rutas.filter((otra) => patrones.some((patron) => posix.matchesGlob(otra, patron)));
}

/** Como `cierre`, con lo que encuentra cada `import.meta.glob`: los laboratorios se cargan por su carpeta. */
function cierreConBusquedas(
  grafo: Grafo,
  textos: ReadonlyMap<string, string>,
  desde: readonly string[],
): ReadonlySet<string> {
  const rutas = [...textos.keys()];
  const mirados = new Set<string>();
  let vistos = cierre(grafo, desde);
  for (
    let nuevos = [...vistos];
    nuevos.length > 0;
    nuevos = [...vistos].filter((ruta) => !mirados.has(ruta))
  ) {
    for (const ruta of nuevos) mirados.add(ruta);
    const encontrados = nuevos.flatMap((ruta) => encontradosPor(ruta, textos.get(ruta) ?? '', rutas));
    vistos = cierre(grafo, [...vistos, ...encontrados]);
  }
  return vistos;
}

export function leerProyecto(arbol: Arbol, imports: Readonly<Record<string, string>>): Proyecto {
  const rutas = [...arbol.huellas.keys()];
  const deCodigo = rutas.filter((ruta) => CODIGO.test(ruta));
  const textos = new Map(deCodigo.map((ruta) => [ruta, readFileSync(join(arbol.raiz, ruta), 'utf8')]));
  const grafo = crearGrafo(textos, leerAlias(imports), rutas);
  const entorno = resumir([
    process.version,
    process.platform,
    huellaDeGrupo(arbol, [
      'package.json',
      'pnpm-lock.yaml',
      // Lo instalado de verdad, por si nadie ha pasado `pnpm install` después de cambiar de versión.
      'node_modules/.pnpm/lock.yaml',
      ...cierre(grafo, ['herramientas/calidad/rapido.ts']),
      ...rutas.filter((ruta) => ruta.startsWith('herramientas/calidad/rapido/') && !PRUEBA.test(ruta)),
    ]),
    ...variablesDe(textos.values()).map((nombre) => `${nombre}=${process.env[nombre] ?? ''}`),
  ]);
  const seDibuja = (ruta: string): boolean =>
    /^(?:src\/(?:pages|ui)|integraciones|contenido)\//u.test(ruta) && !PRUEBA.test(ruta);
  const interfaz = new Set([
    ...cierreConBusquedas(grafo, textos, [
      'astro.config.ts',
      'src/content.config.ts',
      ...deCodigo.filter(seDibuja),
    ]),
    ...rutas.filter((ruta) => !CODIGO.test(ruta) && !CAPITULO.test(ruta) && !FUERA_DEL_SITIO.test(ruta)),
    ...['ejemplos/', 'rayosx/', 'datos/', 'public/'].flatMap((carpeta) =>
      rutas.filter((ruta) => ruta.startsWith(carpeta)),
    ),
  ]);
  const declaran = [...textos].filter(
    ([ruta, texto]) => PARA_TODOS.test(ruta) || (TYPESCRIPT.test(ruta) && AMPLIA_LO_GLOBAL.test(texto)),
  );
  const globales = new Set([
    ...cierre(
      grafo,
      declaran.map(([ruta]) => ruta),
    ),
    ...rutas.filter((ruta) => /^tsconfig[^/]*\.json$/u.test(ruta)),
    '.astro/types.d.ts',
    '.astro/content.d.ts',
  ]);
  return { arbol, grafo, textos, entorno, interfaz, globales, medidas: new Map() };
}

const rutasDe = ({ arbol }: Proyecto): readonly string[] => [...arbol.huellas.keys()];

const con = (proyecto: Proyecto, nombre: string, rutas: Iterable<string>): string =>
  resumir([nombre, proyecto.entorno, huellaDeGrupo(proyecto.arbol, rutas)]);

export function clavesDeFormato(proyecto: Proyecto): ReadonlyMap<string, string> {
  const rutas = rutasDe(proyecto);
  const opciones = con(
    proyecto,
    'formato',
    rutas.filter((ruta) => DEL_FORMATO.test(ruta)),
  );
  return new Map(rutas.map((ruta) => [ruta, resumir([opciones, ruta, huellaDe(proyecto.arbol, ruta)])]));
}

export function claveDeTipos(proyecto: Proyecto, dondeEmpieza: (ruta: string) => boolean): string {
  const suyos = [...proyecto.textos.keys()].filter((ruta) => TYPESCRIPT.test(ruta) && dondeEmpieza(ruta));
  return con(proyecto, 'tipos', [...cierre(proyecto.grafo, suyos), ...proyecto.globales]);
}

/**
 * `astro check` mira también los `.ts`, pero en ellos solo ve algo que `tsc` no ve si llegan hasta un
 * `.astro`: `tsc` da por bueno cualquier uso de un componente.
 */
export function claveDeAstro(proyecto: Proyecto): string {
  const esAstro = (ruta: string): boolean => ruta.endsWith('.astro');
  const suyos = [...proyecto.textos.keys()].filter((ruta) =>
    [...cierre(proyecto.grafo, [ruta])].some(esAstro),
  );
  return con(proyecto, 'astro', [...cierre(proyecto.grafo, suyos), ...proyecto.globales]);
}

/** Lo que `astro check` lee y ya está mirado: los `.ts` los comprueba `tsc`, y los demás están en su clave. */
export const yaMiradoEnAstro = ({ arbol }: Proyecto, ruta: string): boolean =>
  TYPESCRIPT.test(ruta) || arbol.carpetas.has(ruta === '' ? '.' : ruta);

/**
 * Las reglas con tipos dependen de lo que declaran los archivos importados. Por eso la caché de ESLint,
 * que solo mira el propio archivo, da por buenos errores nuevos.
 */
export function clavesDeEstilo(proyecto: Proyecto): ReadonlyMap<string, string> {
  const comunes = huellaDeGrupo(proyecto.arbol, [
    ...proyecto.globales,
    ...cierre(proyecto.grafo, ['eslint.config.js']),
  ]);
  return new Map(
    [...proyecto.textos.keys()].map((ruta) => [
      ruta,
      resumir([comunes, con(proyecto, `estilo ${ruta}`, cierre(proyecto.grafo, [ruta]))]),
    ]),
  );
}

export const pruebasDeVitest = (proyecto: Proyecto): readonly string[] =>
  rutasDe(proyecto).filter(
    (ruta) =>
      PRUEBA.test(ruta) &&
      !ruta.startsWith(DE_CONSTRUCCION) &&
      /^(?:src|herramientas|integraciones|servidor|pruebas)\//u.test(ruta),
  );

export const configuracionDeVitest = (proyecto: Proyecto): string =>
  con(proyecto, 'vitest', [
    ...cierre(proyecto.grafo, ['vitest.config.ts']),
    ...rutasDe(proyecto).filter((ruta) => ruta.startsWith('pruebas/configuracion/')),
    'tsconfig.json',
  ]);

/** Los archivos de los que se mide la cobertura. La lista es más ancha que la de Vitest: sobrar no importa. */
export const conCobertura = (ruta: string): boolean =>
  /^src\/(?:domain|application|infrastructure)\/.*\.ts$/u.test(ruta);

export const claveDeCobertura = (proyecto: Proyecto, trazas: Iterable<string>): string =>
  resumir([
    con(proyecto, 'cobertura', [
      ...cierre(proyecto.grafo, ['vitest.config.ts']),
      ...rutasDe(proyecto).filter(conCobertura),
    ]),
    ...[...trazas].sort(),
  ]);

export const pruebasDeNavegador = (proyecto: Proyecto): readonly string[] =>
  rutasDe(proyecto).filter((ruta) => PRUEBA_DE_NAVEGADOR.test(ruta));

/** Chrome se actualiza solo. Pesa demasiado para leerlo entero en cada ejecución. */
function versionDeChrome(): string {
  const chrome = statSync('/opt/google/chrome/chrome', { throwIfNoEntry: false });
  return chrome === undefined ? 'en otro sitio' : `${chrome.size} ${chrome.mtimeMs}`;
}

export const configuracionDeNavegador = (proyecto: Proyecto): string =>
  resumir([versionDeChrome(), con(proyecto, 'navegador', cierre(proyecto.grafo, ['playwright.config.ts']))]);

export const claveDeConstruccion = (proyecto: Proyecto): string =>
  con(proyecto, 'construccion', [
    ...proyecto.interfaz,
    ...cierre(
      proyecto.grafo,
      [...proyecto.textos.keys(), 'vitest.construccion.config.ts'].filter(
        (ruta) => ruta.startsWith(DE_CONSTRUCCION) || ruta === 'vitest.construccion.config.ts',
      ),
    ),
  ]);

/** El libro entero, con todos sus capítulos: uno puede enlazar a otro o repetir su nombre. */
export const claveDelSitio = (proyecto: Proyecto): string =>
  con(proyecto, 'sitio', [
    ...proyecto.interfaz,
    ...rutasDe(proyecto).filter((ruta) => CAPITULO.test(ruta)),
    ...cierre(proyecto.grafo, ['herramientas/busqueda/indexar.ts']),
  ]);

/** Los hilos sueltos: lo que se enlaza puede ser cualquier cosa del libro, y lo busca en varios hilos a la vez. */
export const claveDelContenido = (proyecto: Proyecto): string =>
  con(proyecto, 'contenido', [
    ...proyecto.interfaz,
    ...rutasDe(proyecto).filter((ruta) => CAPITULO.test(ruta)),
    ...cierre(
      proyecto.grafo,
      rutasDe(proyecto).filter((ruta) => ruta.startsWith('herramientas/contenido/')),
    ),
  ]);

/** Los tipos que genera Astro salen de aquí. */
export const claveDeSincronia = (proyecto: Proyecto): string =>
  con(proyecto, 'sincronia', cierre(proyecto.grafo, ['src/content.config.ts', 'astro.config.ts']));

/** La huella de una entrada de una traza, también de las que valen por muchas. */
export function huellaDeEntrada(proyecto: Proyecto, ruta: string): string {
  const { arbol, interfaz, medidas } = proyecto;
  const yaMedida = medidas.get(ruta);
  if (yaMedida !== undefined) return yaMedida;
  const huella =
    ruta === INTERFAZ
      ? huellaDeGrupo(arbol, interfaz)
      : ruta === NOMBRES
        ? resumir(arbol.huellas.keys())
        : huellaDe(arbol, ruta);
  medidas.set(ruta, huella);
  return huella;
}

export const buscaArchivos = (proyecto: Proyecto, rutas: Iterable<string>): boolean =>
  [...rutas].some((ruta) => BUSCA_ARCHIVOS.test(proyecto.textos.get(ruta) ?? ''));
