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
  /**
   * Va entre las instrucciones: una de ellas, o unos bytes escritos a mano, como los de «__asm__(".byte 0x90")».
   * Su origen lo dice la depuración, y no la etiqueta que tenga encima.
   */
  readonly enCodigo: boolean;
  /** Lo que dice la última directiva «.loc»: línea y columna. `null` sin información de depuración. */
  readonly punto: PuntoDeDepuracion | null;
}

export interface Listado {
  readonly lineas: readonly LineaDeListado[];
  /** Las secciones con instrucciones, en el orden en que aparecen. */
  readonly conCodigo: readonly string[];
}

const COMENTARIO = /^\s*(?:#|\/\/|;)/u;
/** Entre estos dos comentarios va lo que el autor ha escrito dentro de «__asm__». */
const INCRUSTADO = /^\s*(?:#|\/\/)\s*(NO_)?APP\b/u;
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
  let incrustado = false;
  /** Las secciones en las que lo último que hay es una instrucción, y no una etiqueta. */
  const traeCodigo = new Set<string>();
  for (const [indice, linea] of texto.split('\n').entries()) {
    const corte = INCRUSTADO.exec(linea);
    if (corte !== null) incrustado = corte[1] === undefined;
    if (linea.trim() === '' || COMENTARIO.test(linea)) continue;
    const comun = { texto: linea.trimEnd(), indice, enCodigo: false };
    const [marca = '', etiqueta] = ETIQUETA.exec(linea) ?? [];
    // Detrás de una etiqueta puede haber una instrucción, como en «1: lock decl %0».
    const detras = linea.slice(marca.length);
    if (etiqueta !== undefined && (detras.trim() === '' || COMENTARIO.test(detras))) {
      traeCodigo.delete(seccion);
      lineas.push({ ...comun, clase: 'etiqueta', seccion, simbolo: sinComillas(etiqueta), punto: null });
      continue;
    }
    const punto = puntos.get(seccion) ?? null;
    const directiva = DIRECTIVA.exec(detras);
    if (directiva === null) {
      conCodigo.add(seccion);
      traeCodigo.add(seccion);
      lineas.push({ ...comun, enCodigo: true, clase: 'instruccion', seccion, simbolo: null, punto });
      continue;
    }
    const [, nombre = '', resto = ''] = directiva;
    const primero = sinComillas(resto.split(',')[0]?.trim() ?? '');
    if (nombre === 'text' || nombre === 'data' || nombre === 'bss') cambiar(`.${nombre}`);
    else if (nombre === 'section') cambiar(primero);
    else if (nombre === 'loc') {
      const [, linea = '0', columna = '0'] = resto.split(/\s+/u);
      puntos.set(seccion, { linea: Number(linea), columna: Number(columna) });
    } else if (nombre === 'cfi_endproc' || nombre === 'size') {
      // Lo que haya detrás de una función, como un «__asm__» suelto, no sale de su última línea.
      puntos.delete(seccion);
    } else if (nombre === 'pushsection') {
      pila.push(seccion);
      cambiar(primero);
    } else if (nombre === 'popsection') cambiar(pila.pop() ?? '.text');
    else if (nombre === 'previous') cambiar(anterior);
    else if (nombre === 'comm' || nombre === 'lcomm') {
      lineas.push({ ...comun, clase: 'dato', seccion: '.bss', simbolo: primero, punto: null });
    } else if (nombre === 'set' || nombre === 'equ') {
      lineas.push({ ...comun, clase: 'etiqueta', seccion, simbolo: primero, punto: null });
    } else if (DATOS.has(nombre)) {
      const enCodigo = incrustado || traeCodigo.has(seccion);
      if (enCodigo) traeCodigo.add(seccion);
      lineas.push({
        ...comun,
        enCodigo,
        clase: 'dato',
        seccion,
        simbolo: null,
        punto: enCodigo ? punto : null,
      });
    }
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
      ({ clase, simbolo }) =>
        clase !== 'etiqueta' || simbolo?.startsWith('.L') !== true || usadas.has(simbolo),
    ),
    conCodigo: [...conCodigo].filter((una) => !AJENAS.test(una)),
  };
}

/**
 * Lo que dicen dos listados sin contar cómo numera el compilador sus etiquetas, que cambia al pedirle
 * información de depuración.
 */
export function sinNumerar({ lineas }: Pick<Listado, 'lineas'>): readonly string[] {
  const numeros = new Map<string, number>();
  return lineas.map(({ texto }) =>
    texto.replaceAll(LOCAL, (etiqueta) => {
      const numero = numeros.get(etiqueta) ?? numeros.size;
      numeros.set(etiqueta, numero);
      return `.L«${String(numero)}»`;
    }),
  );
}

/** Detrás de cada instrucción, «-dP» escribe además su número, lo que cuesta y su nombre. */
const DE_GCC_POR_DENTRO = /\s+# \d+\s+\[.*$/gmu;
/** Un sitio del código en una instrucción por dentro: «"suma.c":6:16». */
const SITIO = /"[^"\n]+":\d+/u;

/**
 * Las líneas del listado en las que GCC no sabe de qué código sale la instrucción. Detrás de una de ellas no
 * escribe ningún «.loc», y el depurador se queda con el de la anterior. Para saberlas hay que pedir «-dP», que
 * escribe delante de cada instrucción cómo la tiene GCC por dentro, con su sitio si lo tiene.
 */
export function sinSituar(conLoDeDentro: string): readonly LineaDeListado[] {
  const calladas = new Set<number>();
  let dentro = '';
  let anterior = '';
  for (const [indice, linea] of conLoDeDentro.split('\n').entries()) {
    if (linea.startsWith('#(')) dentro = linea;
    else if (linea.startsWith('#') && anterior.startsWith('#') && dentro !== '') dentro += linea;
    // Lo que va dentro de «__asm__» no lo escribe por dentro, y la entrada de una función es de la función.
    if (/^#APP|^\s*\.cfi_startproc/u.test(linea)) dentro = '';
    if (dentro !== '' && !SITIO.test(dentro) && !dentro.includes('UNSPECV_NOP_ENDBR')) calladas.add(indice);
    anterior = linea;
  }
  return leerListado(conLoDeDentro.replaceAll(DE_GCC_POR_DENTRO, '')).lineas.map((linea) =>
    calladas.has(linea.indice) ? { ...linea, punto: null } : linea,
  );
}

export const MARCA = 'estratos_linea_';

/**
 * El mismo listado con una etiqueta delante de cada instrucción y de los datos que haya entre ellas. No cambia ni
 * un byte y dice dónde cae cada línea.
 */
export function marcar(texto: string, { lineas, conCodigo }: Listado): string {
  const instrucciones = new Set(
    lineas
      .filter(({ clase, seccion }) => clase !== 'etiqueta' && conCodigo.includes(seccion))
      .map(({ indice }) => indice),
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
