/**
 * Los trozos del código que el lector puede tocar, y qué líneas de cada capa salen de cada uno.
 *
 * El compilador señala la expresión más pequeña de la que sale una línea, y unas van dentro de otras: `v[i]` está
 * en `s += v[i]`. Al tocar una se sigue también lo que lleva dentro.
 */
import type { CapaDeRayosX, LineaDeCapa, Tramo } from '#dominio/evidencia/evidencia.ts';
import type { TrozoColoreado } from '../codigo/colorear.ts';

export interface LineaDeCodigo {
  readonly numero: number;
  readonly texto: string;
}

/** Un trozo de una sola línea del código, del que sale al menos una línea de alguna capa. */
export interface Simbolo {
  readonly linea: number;
  /** Posiciones dentro del texto de su línea, como las de `slice`. */
  readonly desde: number;
  readonly hasta: number;
  readonly texto: string;
}

export interface TrozoConSimbolo extends TrozoColoreado {
  /** El símbolo más pequeño al que pertenece, por su lugar en la lista, o `null`. */
  readonly simbolo: number | null;
}

const cabe = (dentro: Simbolo, fuera: Simbolo): boolean =>
  dentro.linea === fuera.linea && dentro.desde >= fuera.desde && dentro.hasta <= fuera.hasta;

/**
 * El tramo como símbolo, o `null` si ocupa más de una línea: una función entera no se toca. Los autores copian la
 * sentencia con su punto y coma y el compilador no lo cuenta, así que se quita.
 */
export function simboloDe(tramo: Tramo, codigo: ReadonlyMap<number, string>): Simbolo | null {
  const entera = codigo.get(tramo.linea);
  if (tramo.linea !== tramo.lineaFinal || entera === undefined) return null;
  const desde = tramo.columna - 1;
  const texto = entera.slice(desde, tramo.columnaFinal - 1).replace(/[\s;]+$/u, '');
  return texto === '' ? null : { linea: tramo.linea, desde, hasta: desde + texto.length, texto };
}

/** Las líneas de la capa del código, con su número en el archivo. Las vacías no traen de dónde salen. */
export function numerar(lineas: readonly LineaDeCapa[]): readonly LineaDeCodigo[] {
  const numeradas: LineaDeCodigo[] = [];
  const primera = lineas.findIndex(({ origenes }) => origenes.length > 0);
  let numero = (lineas[primera]?.origenes[0]?.linea ?? 1) - Math.max(0, primera);
  for (const { texto, origenes } of lineas) {
    numero = origenes[0]?.linea ?? numero;
    numeradas.push({ numero, texto });
    numero += 1;
  }
  return numeradas;
}

/** Todos los símbolos, en el orden en que se leen; de los que empiezan juntos, antes el más largo. */
export function simbolosDe(
  codigo: readonly LineaDeCodigo[],
  capas: readonly CapaDeRayosX[],
): readonly Simbolo[] {
  const textos = new Map(codigo.map(({ numero, texto }) => [numero, texto]));
  const vistos = new Map<string, Simbolo>();
  for (const { lineas } of capas) {
    for (const tramo of lineas.flatMap(({ origenes }) => origenes)) {
      const simbolo = simboloDe(tramo, textos);
      if (simbolo !== null) vistos.set(`${simbolo.linea}:${simbolo.desde}:${simbolo.hasta}`, simbolo);
    }
  }
  return [...vistos.values()].sort(
    (uno, otro) => uno.linea - otro.linea || uno.desde - otro.desde || otro.hasta - uno.hasta,
  );
}

export interface SalidaDeUnaLinea {
  /** Los símbolos que la encienden. */
  readonly enciende: readonly number[];
  /** El suyo: el que se elige al tocarla. */
  readonly propio: number | null;
}

/** Si un trozo está entero dentro de un tramo, que puede ocupar varias líneas. */
const dentroDe = ({ linea, desde, hasta }: Simbolo, tramo: Tramo): boolean =>
  (linea > tramo.linea || (linea === tramo.linea && desde + 1 >= tramo.columna)) &&
  (linea < tramo.lineaFinal || (linea === tramo.lineaFinal && hasta + 1 <= tramo.columnaFinal));

/**
 * Qué símbolos encienden una línea. Lo que ha escrito una herramienta sale de un trozo y se enciende con él y con
 * lo que lo contiene. Lo que explica alguien habla de una sentencia, o de varias seguidas, y sirve también para sus
 * partes.
 */
export function deQueSale(
  { origenes }: LineaDeCapa,
  { procedencia }: Pick<CapaDeRayosX, 'procedencia'>,
  simbolos: readonly Simbolo[],
  codigo: ReadonlyMap<number, string>,
): SalidaDeUnaLinea {
  const suyos = origenes.flatMap((tramo) => simboloDe(tramo, codigo) ?? []);
  const explica = procedencia.clase === 'explicada';
  const enciende = simbolos.flatMap((simbolo, lugar) =>
    suyos.some((suyo) => cabe(suyo, simbolo)) ||
    (explica && origenes.some((tramo) => dentroDe(simbolo, tramo)))
      ? [lugar]
      : [],
  );
  const [primero] = suyos;
  const propio =
    primero === undefined ? -1 : simbolos.findIndex((uno) => cabe(uno, primero) && cabe(primero, uno));
  return { enciende, propio: propio === -1 ? null : propio };
}

/** Parte una línea coloreada por los bordes de sus símbolos: cada letra sabe a cuál pertenece. */
export function repartir(
  { numero }: LineaDeCodigo,
  trozos: readonly TrozoColoreado[],
  simbolos: readonly Simbolo[],
): readonly TrozoConSimbolo[] {
  const suyos = simbolos
    .map((simbolo, lugar) => ({ simbolo, lugar }))
    .filter(({ simbolo }) => simbolo.linea === numero)
    .sort((uno, otro) => uno.simbolo.hasta - uno.simbolo.desde - (otro.simbolo.hasta - otro.simbolo.desde));
  const bordes = new Set(suyos.flatMap(({ simbolo }) => [simbolo.desde, simbolo.hasta]));
  const partidos: TrozoConSimbolo[] = [];
  let posicion = 0;
  for (const { texto, clase } of trozos) {
    let inicio = 0;
    for (let i = 1; i <= texto.length; i++) {
      if (i < texto.length && !bordes.has(posicion + i)) continue;
      const lugar = posicion + inicio;
      const dentro = suyos.find(({ simbolo }) => lugar >= simbolo.desde && lugar < simbolo.hasta);
      partidos.push({ texto: texto.slice(inicio, i), clase, simbolo: dentro?.lugar ?? null });
      inicio = i;
    }
    posicion += texto.length;
  }
  return partidos;
}
