/**
 * El listado de ensamblador de GCC y de Clang: qué líneas se enseñan y cómo se sabe a qué dirección va cada una.
 *
 * Un listado trae muchas directivas para el ensamblador y el depurador que no son código. Se quedan las
 * instrucciones, los datos y las etiquetas que alguien usa. Cada línea que se queda está tal como la escribió
 * el compilador, con sus tabuladores.
 */
import type { PuntoDeDepuracion } from '#dominio/evidencia/origenes.ts';

export interface LineaDeListado {
  readonly clase: 'instruccion' | 'etiqueta' | 'dato';
  /** Tal cual la escribe el compilador. */
  readonly texto: string;
  /** Posición en el listado completo, desde 0. */
  readonly indice: number;
  readonly seccion: string;
  /** El símbolo que se define en esta línea, si define alguno. */
  readonly simbolo: string | null;
  /** Lo que dice la última directiva «.loc»: línea y columna. `null` sin información de depuración. */
  readonly punto: PuntoDeDepuracion | null;
}

export interface Listado {
  readonly lineas: readonly LineaDeListado[];
  /** Las secciones con instrucciones, en el orden en que aparecen. */
  readonly conCodigo: readonly string[];
}

const COMENTARIO = /^\s*(?:#|\/\/|;)/u;
const ETIQUETA = /^\s*("(?:[^"\\]|\\.)+"|[\w.$@]+):/u;
const DIRECTIVA = /^\s*\.(\w+)(?:\s+(.*))?$/u;
const LOCAL = /\.L[\w.$]+/gu;
const DATOS: ReadonlySet<string> = new Set([
  ...['string', 'ascii', 'asciz', 'base64', 'byte', 'short', 'value', 'word', 'long', 'quad', 'octa', 'int'],
  ...['hword', 'xword', 'dword', 'half', '2byte', '4byte', '8byte', 'inst', 'insn'],
  ...['float', 'double', 'single', 'zero', 'space', 'skip', 'fill'],
]);
const AJENAS = /^\.(?:debug|note|comment|eh_frame|llvm|gcc_except_table|riscv\.attributes|ARM\.attributes)/u;

const sinComillas = (nombre: string): string => nombre.replaceAll('"', '');

/** Las etiquetas del compilador que aparecen en una línea: «.L3», «.LC0». */
const nombradas = (texto: string): readonly string[] => texto.match(LOCAL) ?? [];

export function leerListado(texto: string): Listado {
  const lineas: LineaDeListado[] = [];
  const conCodigo = new Set<string>();
  const pila: string[] = [];
  let seccion = '.text';
  let anterior = '.text';
  // Cada sección lleva su propia cuenta.
  const puntos = new Map<string, PuntoDeDepuracion>();
  const cambiar = (nueva: string): void => {
    anterior = seccion;
    seccion = nueva;
  };
  for (const [indice, linea] of texto.split('\n').entries()) {
    if (linea.trim() === '' || COMENTARIO.test(linea)) continue;
    const comun = { texto: linea.trimEnd(), indice };
    const etiqueta = ETIQUETA.exec(linea)?.[1];
    if (etiqueta !== undefined) {
      lineas.push({ ...comun, clase: 'etiqueta', seccion, simbolo: sinComillas(etiqueta), punto: null });
      continue;
    }
    const directiva = DIRECTIVA.exec(linea);
    if (directiva === null) {
      conCodigo.add(seccion);
      lineas.push({ ...comun, clase: 'instruccion', seccion, simbolo: null, punto: puntos.get(seccion) ?? null });
      continue;
    }
    const [, nombre = '', resto = ''] = directiva;
    const primero = sinComillas(resto.split(',')[0]?.trim() ?? '');
    if (nombre === 'text' || nombre === 'data' || nombre === 'bss') cambiar(`.${nombre}`);
    else if (nombre === 'section') cambiar(primero);
    else if (nombre === 'loc') {
      const [, linea = '0', columna = '0'] = resto.split(/\s+/u);
      puntos.set(seccion, { linea: Number(linea), columna: Number(columna) });
    } else if (nombre === 'pushsection') {
      pila.push(seccion);
      cambiar(primero);
    } else if (nombre === 'popsection') cambiar(pila.pop() ?? '.text');
    else if (nombre === 'previous') cambiar(anterior);
    else if (nombre === 'comm' || nombre === 'lcomm') {
      lineas.push({ ...comun, clase: 'dato', seccion: '.bss', simbolo: primero, punto: null });
    } else if (nombre === 'set' || nombre === 'equ') {
      lineas.push({ ...comun, clase: 'etiqueta', seccion, simbolo: primero, punto: null });
    } else if (DATOS.has(nombre)) lineas.push({ ...comun, clase: 'dato', seccion, simbolo: null, punto: null });
  }
  const propias = lineas.filter((linea) => !AJENAS.test(linea.seccion));
  // Una etiqueta del compilador solo se enseña si alguien la usa, y quien la usa se enseña.
  const usadas = new Set(
    propias.flatMap((linea) =>
      linea.clase === 'etiqueta' ? nombradas(linea.texto).slice(1) : nombradas(linea.texto),
    ),
  );
  return {
    lineas: propias.filter(
      ({ clase, simbolo }) => clase !== 'etiqueta' || simbolo?.startsWith('.L') !== true || usadas.has(simbolo),
    ),
    conCodigo: [...conCodigo].filter((una) => !AJENAS.test(una)),
  };
}

/**
 * Lo que dicen dos listados sin contar cómo numera el compilador sus etiquetas, que cambia al pedirle
 * información de depuración.
 */
export function sinNumerar({ lineas }: Listado): readonly string[] {
  const numeros = new Map<string, number>();
  return lineas.map(({ texto }) =>
    texto.replaceAll(LOCAL, (etiqueta) => {
      const numero = numeros.get(etiqueta) ?? numeros.size;
      numeros.set(etiqueta, numero);
      return `.L«${String(numero)}»`;
    }),
  );
}

export const MARCA = 'estratos_linea_';

/** El mismo listado con una etiqueta delante de cada instrucción. No cambia ni un byte y dice dónde cae cada una. */
export function marcar(texto: string, { lineas }: Listado): string {
  const instrucciones = new Set(
    lineas.filter(({ clase }) => clase === 'instruccion').map(({ indice }) => indice),
  );
  return texto
    .split('\n')
    .map((linea, indice) => (instrucciones.has(indice) ? `${MARCA}${String(indice)}:\n${linea}` : linea))
    .join('\n');
}

const SEPARACION = 0x100000;
const PRIMERA = 0x1000000;

/** Dónde se coloca cada sección con código: cada una lejos de las demás, para que una dirección valga por todas. */
export const basesDe = (secciones: readonly string[]): ReadonlyMap<string, number> =>
  new Map(secciones.map((seccion, indice) => [seccion, PRIMERA + indice * SEPARACION]));

/** El guion para el enlazador que pone cada sección en su sitio. */
export const guionDeEnlace = (secciones: readonly string[]): string =>
  `SECTIONS {\n${[...basesDe(secciones)]
    .map(([nombre, base]) => `  "${nombre}" 0x${base.toString(16)} : { *("${nombre}") }\n`)
    .join('')}}\n`;
