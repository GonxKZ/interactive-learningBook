/**
 * Dónde pone el compilador cada cosa que se declara. Son las reglas de GCC 15 y Clang 21 para x86-64 en
 * Linux, sin optimizar; `pruebas/lab04/mapa` las compara con lo que hacen de verdad.
 */
import { FUERA, LITERAL, bytesDe, elementoDe, esAutomatico, objetosDe } from './codigo.ts';
import type { Archivo, Objeto } from './codigo.ts';

export type Compilador = 'gcc' | 'clang';

export const SECCIONES = ['text', 'rodata', 'tdata', 'tbss', 'data-rel-ro', 'data', 'bss'] as const;
export type Seccion = (typeof SECCIONES)[number];

/** Dónde cae un objeto que vive tanto como el programa, o tanto como su hilo. `null` si va a la pila. */
export function seccionDe(objeto: Objeto, compilador: Compilador): Seccion | null {
  if (esAutomatico(objeto)) return null;
  const { almacen, constante = false, tipo, valor } = objeto;
  const conDatos = valor === 'otro';
  if (almacen === 'hilo') {
    // Un cero constante es para Clang un valor como otro cualquiera; GCC lo pone con los ceros.
    const loGuarda = conDatos || (compilador === 'clang' && constante);
    return loGuarda ? 'tdata' : 'tbss';
  }
  // La dirección del literal no se sabe hasta que se carga el programa: alguien tiene que escribirla.
  if (constante) return conDatos && tipo === 'texto' ? 'data-rel-ro' : 'rodata';
  return conDatos ? 'data' : 'bss';
}

/** El texto literal al que apunta un objeto, si apunta a uno. */
export const literalDe = ({ tipo, valor }: Objeto): string | null =>
  tipo === 'texto' && valor === 'otro' ? LITERAL : null;

/** Un objeto dentro del marco de su función. */
export interface EnElMarco {
  readonly nombre: string;
  /** Distancia desde `%rbp`: siempre negativa, porque la pila crece hacia abajo. */
  readonly desde: number;
  readonly bytes: number;
}

export interface Marco {
  readonly objetos: readonly EnElMarco[];
  /** Los bytes que ocupa por debajo de `%rbp`, en múltiplos de 16 o, a veces con GCC, de 8. */
  readonly reserva: number;
}

const haciaAbajo = (posicion: number, alineacion: number): number =>
  Math.floor(posicion / alineacion) * alineacion;

/** Un array de 16 bytes o más se alinea a 16, como pide el ABI. */
const alineacionEnElMarco = (objeto: Objeto): number => {
  const { alineacion } = elementoDe(objeto.tipo);
  return objeto.cuantos !== undefined && bytesDe(objeto) >= 16 ? 16 : alineacion;
};

/** Lo que ocupa el sitio de un parámetro para GCC: como poco, un registro de 32 bits. */
const MINIMO_DE_UN_PARAMETRO = 4;

interface Hueco {
  readonly desde: number;
  readonly bytes: number;
}

/** GCC guarda los parámetros en otro bloque de 16, debajo de las locales, y aprovecha los huecos que deja. */
function ponerParametrosDeGcc(parametros: readonly Objeto[], fin: number): readonly EnElMarco[] {
  let cima = haciaAbajo(fin, 16);
  let huecos: readonly Hueco[] = [];
  return parametros.map((objeto): EnElMarco => {
    const bytes = Math.max(MINIMO_DE_UN_PARAMETRO, bytesDe(objeto));
    const { nombre } = objeto;
    const hueco = huecos.find((uno) => uno.bytes >= bytes);
    if (hueco !== undefined) {
      huecos = huecos.filter((uno) => uno !== hueco);
      return { nombre, desde: hueco.desde + hueco.bytes - bytes, bytes: bytesDe(objeto) };
    }
    const desde = haciaAbajo(cima - bytes, bytes);
    const sobra = cima - bytes - desde;
    if (sobra > 0) huecos = [...huecos, { desde: desde + bytes, bytes: sobra }];
    cima = desde;
    return { nombre, desde, bytes: bytesDe(objeto) };
  });
}

/** Uno detrás de otro, hacia abajo y alineados, desde `fin`. */
function ponerSeguidos(objetos: readonly Objeto[], fin: number): readonly EnElMarco[] {
  let cima = fin;
  return objetos.map((objeto): EnElMarco => {
    const bytes = bytesDe(objeto);
    cima = haciaAbajo(cima - bytes, alineacionEnElMarco(objeto));
    return { nombre: objeto.nombre, desde: cima, bytes };
  });
}

const finDe = (objetos: readonly EnElMarco[], fin = 0): number =>
  objetos.reduce((abajo, { desde }) => Math.min(abajo, desde), fin);

/**
 * El ABI pide que la pila esté alineada a 16 en cada llamada. GCC se conforma con 8 cuando llama a una
 * función de este mismo archivo que ya ha compilado y sabe que no necesita más.
 */
function alineacionDeLaPila(archivo: Archivo, funcion: string, compilador: Compilador): 8 | 16 {
  const enLaPila = objetosDe(archivo, funcion).locales.filter(esAutomatico);
  const pideMas = enLaPila.some(
    (uno) => alineacionEnElMarco(uno) === 16 || (uno.tipo === 'puntero' && uno.valor === 'otro'),
  );
  const llama = archivo.funciones.find(({ nombre }) => nombre === funcion)?.llama ?? [];
  return compilador === 'clang' ||
    pideMas ||
    llama.some((otra) => alineacionDeLaPila(archivo, otra, compilador) === 16)
    ? 16
    : 8;
}

/** El marco de una función compilada sin optimizar: qué sitio da a cada parámetro y a cada local. */
export function marcoDe(archivo: Archivo, funcion: string, compilador: Compilador): Marco {
  const { parametros, locales } = objetosDe(archivo, funcion);
  const enLaPila = locales.filter(esAutomatico);
  const suyas = compilador === 'gcc' ? ponerSeguidos(enLaPila, 0) : [];
  const objetos =
    compilador === 'gcc'
      ? [...suyas, ...ponerParametrosDeGcc(parametros, finDe(suyas))]
      : ponerSeguidos([...parametros, ...enLaPila], 0);
  const alineacion = alineacionDeLaPila(archivo, funcion, compilador);
  // Lo que ocupan las locales se redondea a 16 aunque después no venga ningún parámetro.
  const fin = finDe(objetos, compilador === 'gcc' ? haciaAbajo(finDe(suyas), 16) : 0);
  return { objetos, reserva: 0 - haciaAbajo(fin, alineacion) };
}

/**
 * Los segmentos que el cargador proyecta en la memoria, en orden, con lo que lleva cada uno. `.tbss` no está en
 * ninguno: solo dice cuántos ceros hacen falta en la copia de cada hilo.
 */
export const SEGMENTOS = [
  { id: 'cabeceras', permisos: 'r--', secciones: [] },
  { id: 'codigo', permisos: 'r-x', secciones: ['text'] },
  { id: 'constantes', permisos: 'r--', secciones: ['rodata'] },
  { id: 'datos', permisos: 'rw-', secciones: ['tdata', 'data-rel-ro', 'data', 'bss'] },
] as const satisfies readonly {
  readonly id: string;
  readonly permisos: string;
  readonly secciones: readonly Seccion[];
}[];
export type IdDeSegmento = (typeof SEGMENTOS)[number]['id'];

/** Las que solo dicen cuánto miden: en el archivo no hay ni un byte suyo. */
export const SIN_BYTES: ReadonlySet<Seccion> = new Set<Seccion>(['bss', 'tbss']);

/** Lo que ponen los objetos del programa en cada sección, sin contar lo que añade la biblioteca de C. */
export function bytesDeSeccion(objetos: readonly Objeto[], seccion: Seccion, compilador: Compilador): number {
  const literales =
    seccion === 'rodata' && objetos.some((uno) => literalDe(uno) !== null) ? LITERAL.length + 1 : 0;
  return objetos
    .filter((uno) => seccionDe(uno, compilador) === seccion)
    .reduce((suma, uno) => suma + bytesDe(uno), literales);
}

/** ¿Está escrita fuera de toda función? */
export const esGlobal = ({ donde }: Objeto): boolean => donde === FUERA;
