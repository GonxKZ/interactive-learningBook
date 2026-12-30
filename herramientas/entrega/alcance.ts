/**
 * A quién llega un cambio. De cada archivo se apunta qué importa y qué carpetas recorre con `import.meta.glob`. De los de
 * las pruebas, también las rutas que llevan escritas, que son las que leen del disco. Con eso se anda hacia atrás: quién lo
 * usa, quién usa a ese, y así hasta las pruebas.
 */
import { globSync, readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { importados } from '../calidad/mesas-afectadas.ts';

/**
 * De qué manera usa un archivo a otro. Quien `nombra` una carpeta entera de la raíz, como `src`, no suele saber nada de lo
 * que hay dentro: mira cómo se llaman las cosas, o que nada se salga de su sitio.
 */
const USOS = ['importa', 'recorre', 'lee', 'nombra'] as const;
export type Uso = (typeof USOS)[number];

export interface Archivo extends Readonly<Record<Uso, readonly string[]>> {
  readonly ruta: string;
}

/** Lo que cambia y todos los que lo usan, empezando por los más cercanos. Se le puede decir qué usos no cuentan. */
export type Alcance = (
  cambian: readonly string[],
  cuenta?: (usado: string, uso: Uso) => boolean,
) => Iterable<string>;

const COMODIN = /[*{[]/u;
/** Si una ruta está en lo que se recorre o se lee: ella misma, algo de su carpeta o lo que diga un comodín. */
const encaja = (ruta: string, patron: string): boolean =>
  COMODIN.test(patron)
    ? posix.matchesGlob(ruta, patron) || posix.matchesGlob(ruta, `${patron}/**`)
    : ruta === patron || ruta.startsWith(`${patron}/`);

export function alcanceDe(archivos: readonly Archivo[]): Alcance {
  const importan = Map.groupBy(
    archivos.flatMap(({ ruta, importa }) => importa.map((usado) => ({ usado, ruta }))),
    ({ usado }) => usado,
  );
  const conPatrones = {
    recorre: archivos.filter(({ recorre }) => recorre.length > 0),
    lee: archivos.filter(({ lee }) => lee.length > 0),
    nombra: archivos.filter(({ nombra }) => nombra.length > 0),
  };
  const buscar = (usado: string, uso: Uso): readonly string[] =>
    uso === 'importa'
      ? (importan.get(usado) ?? []).map(({ ruta }) => ruta)
      : conPatrones[uso].flatMap((uno) => (uno[uso].some((patron) => encaja(usado, patron)) ? uno.ruta : []));
  /** Comparar una ruta con todos los comodines cuesta: se hace una vez. */
  const buscados = new Map<string, readonly string[]>();
  const quienes = (usado: string, uso: Uso): readonly string[] => {
    const clave = `${uso} ${usado}`;
    const suyos = buscados.get(clave) ?? buscar(usado, uso);
    buscados.set(clave, suyos);
    return suyos;
  };
  return function* (cambian, cuenta = () => true) {
    const [suyos, vistos] = [new Set(cambian), new Set(cambian)];
    for (const uno of vistos) {
      yield uno;
      // Quien nombra una carpeta nota que cambie un archivo de ella, pero no que cambie lo que ese archivo usa.
      const usos = suyos.has(uno) ? USOS : USOS.filter((uso) => uso !== 'nombra');
      for (const uso of usos) if (cuenta(uno, uso)) for (const quien of quienes(uno, uso)) vistos.add(quien);
    }
  };
}

/** Una ruta escrita en un archivo, vista desde la raíz del repositorio. */
const desdeLaRaiz = (ruta: string, escrita: string): string =>
  posix
    .normalize(
      /^\.{1,2}\//u.test(escrita) ? posix.join(posix.dirname(ruta), escrita) : escrita.replace(/^\//u, ''),
    )
    .replace(/\/$/u, '');

const RECORRE = /import\.meta\.glob(?:<(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>)?\(\s*(\[[^\]]*\]|'[^']*')/gu;

/** Los patrones que abre un archivo con `import.meta.glob`. Los que quitan algo no cuentan. */
export const recorridos = (ruta: string, texto: string): readonly string[] =>
  [...texto.matchAll(RECORRE)].flatMap(([, dentro = '']) =>
    [...dentro.matchAll(/'([^'!][^']*)'/gu)].map(([, patron = '']) => desdeLaRaiz(ruta, patron)),
  );

/** `src`, `src/**` o `src/**` con algo detrás. Un archivo de la raíz lleva su extensión, y ese sí se lee. */
const TODA_LA_CARPETA = /^\.?[^./]+(?:\/\*\*(?:\/.*)?)?$/u;

/** En un comentario se nombran archivos que no se abren. Solo los que ocupan sus renglones: detrás de unas comillas, `/*` es un comodín. */
const COMENTARIO = /^[ \t]*(?:\/\*[\s\S]*?\*\/|\/\/.*$)/gmu;

/** `join(process.cwd(), 'pruebas', 'visores')` es `pruebas/visores`. */
const POR_TROZOS = /\b(?:join|resolve)\((?:[^()]|\([^()]*\))*\)/gu;
const unir = (llamada: string): string => llamada.replace(/['"`]\s*,\s*['"`]/gu, '/');

/** Lo que está al lado de quien lo abre: `'medidas.json'`, `'relatos/*.txt'` o `new URL('muestras', import.meta.url)`. */
const CON_SU_NOMBRE = /(?<=['"`])[\w*-][^\s'"`:]*\.[a-z]\w*(?=['"`])/gu;
const CON_SU_URL = /(?<=['"`])[\w*-][^\s'"`:]*(?=['"`]\s*,\s*import\.meta\.url)/gu;

/**
 * Las rutas que lleva escritas un archivo: las que empiezan por algo de la raíz y las que salen desde donde está él, que
 * pueden ser el nombre de un archivo sin nada delante. Lo que se rellena en una plantilla vale por cualquier cosa.
 */
export function escritas(
  ruta: string,
  texto: string,
  raices: readonly string[],
): Pick<Archivo, 'lee' | 'nombra'> {
  const suelto = texto
    .replace(COMENTARIO, '')
    .replace(RECORRE, '')
    .replace(/\$\{[^{}]*\}/gu, '*')
    .replace(POR_TROZOS, unir);
  const raiz = `(?:${raices.map((una) => una.replaceAll('.', String.raw`\.`)).join('|')})`;
  const halladas = (patron: RegExp): readonly string[] => Array.from(suelto.matchAll(patron), ([una]) => una);
  const deLaRaiz = new RegExp(`^${raiz}(?:/|$)`, 'u');
  const alLado = [
    ...halladas(CON_SU_NOMBRE).filter((una) => !deLaRaiz.test(una)),
    ...halladas(CON_SU_URL),
  ].map((una) => `./${una}`);
  const todas = new Set(
    [
      ...halladas(new RegExp(`(?<![\\w@#-]|\\w/)${raiz}/[^\\s'"\`),;<>]+`, 'gu')),
      ...halladas(new RegExp(`(?<=['"\`])${raiz}(?=/?['"\`])`, 'gu')),
      ...halladas(/(?<=['"`])\.{1,2}\/[^\s'"`]+/gu),
      ...alLado,
    ].map((una) => desdeLaRaiz(ruta, una)),
  );
  return {
    lee: [...todas].filter((una) => !TODA_LA_CARPETA.test(una)),
    nombra: [...todas].filter((una) => TODA_LA_CARPETA.test(una)),
  };
}

/** Lo que solo se trae por sus tipos: si están mal lo dice el compilador, y a una prueba le da igual. */
const DE_TIPOS = /^[ \t]*(?:import|export) type\s[^;'"]*from\s*['"][^'"]+['"]/gmu;

const CODIGO = '{src,herramientas,integraciones,servidor,pruebas,contenido}/**/*.{ts,tsx,astro,css,mjs}';
const PROGRAMAS = 'ejemplos/**/ejecucion.json';
const ES_DE_LAS_PRUEBAS = /^pruebas\/|\/_pruebas\/|\.(?:prueba|propiedades)\.tsx?$/u;
const NO_ES_DEL_LIBRO = new Set(['.git', '.worktrees', 'node_modules', 'dist']);

/** Los archivos del repositorio, con lo que usa cada uno. */
export function leerArchivos(): readonly Archivo[] {
  const raices = readdirSync('.').filter((una) => !NO_ES_DEL_LIBRO.has(una));
  return globSync([CODIGO, PROGRAMAS]).map((encontrado) => {
    const ruta = encontrado.replaceAll('\\', '/');
    if (ruta.endsWith('.json')) return { ruta, importa: [], recorre: [], lee: [], nombra: [] };
    const texto = readFileSync(ruta, 'utf8');
    return {
      ruta,
      importa: importados(ruta, texto.replace(DE_TIPOS, '')),
      recorre: recorridos(ruta, texto),
      ...(ES_DE_LAS_PRUEBAS.test(ruta) ? escritas(ruta, texto, raices) : { lee: [], nombra: [] }),
    };
  });
}
