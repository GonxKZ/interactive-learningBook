/**
 * El corte: de cada capa, solo las líneas que salen del símbolo elegido, y el hilo que las une. Lo usan la página al
 * construirse y el navegador al elegir otro símbolo, así que lo impreso y lo que se toca es el mismo dibujo.
 */

/** Cuántas líneas de cada capa se ven en el corte. Las demás, en la capa entera. */
export const TOPE = 6;

/** Las líneas de una capa que se enseñan y cuántas quedan sin enseñar. */
export function recortar(
  lineas: readonly { readonly enciende: readonly number[] }[],
  simbolo: number,
  tope = TOPE,
): { readonly lugares: readonly number[]; readonly quedan: number } {
  const lugares = lineas.flatMap(({ enciende }, lugar) => (enciende.includes(simbolo) ? [lugar] : []));
  // «Y una línea más» ocupa lo mismo que la línea.
  const caben = lugares.length <= tope + 1 ? lugares.length : tope;
  return { lugares: lugares.slice(0, caben), quedan: lugares.length - caben };
}

/** Lo que hace el hilo en un renglón: pasar de largo, entrar en él y seguir, entrar y acabar, o no llegar. */
export type Hilo = 'pasa' | 'entra' | 'acaba' | 'nada';

export interface Renglon {
  /** A cuántos renglones del código está: la luz llega a cada uno en su momento. */
  readonly orden: number;
  readonly hilo: Hilo;
}
export interface CapaTendida {
  /** Cuándo llega la luz al tramo que baja desde la hoja de encima. */
  readonly puente: number;
  readonly lengueta: Renglon;
  readonly renglones: readonly Renglon[];
  /** El renglón que dice cuántas líneas quedan sin enseñar, o que no hay ninguna. */
  readonly pie: Renglon | null;
}

/** Tiende el hilo por las capas, de arriba abajo: por los renglones que enciende cada una, hasta el último. */
export function tender(
  capas: readonly { readonly encendidos: number; readonly quedan: number }[],
): readonly CapaTendida[] {
  const ultima = capas.findLastIndex(({ encendidos }) => encendidos > 0);
  let orden = 0;
  return capas.map(({ encendidos, quedan }, capa) => ({
    puente: ++orden,
    lengueta: { orden: ++orden, hilo: capa <= ultima ? 'pasa' : 'nada' },
    renglones: Array.from({ length: encendidos }, (_, lugar) => ({
      orden: ++orden,
      hilo: capa === ultima && lugar === encendidos - 1 ? 'acaba' : 'entra',
    })),
    pie: encendidos > 0 && quedan === 0 ? null : { orden: ++orden, hilo: capa < ultima ? 'pasa' : 'nada' },
  }));
}

/** Una llave o un paréntesis solos: el compilador los señala, pero a quien lee no le dicen nada. */
const SOLO_SIGNOS = /^[^\p{L}\p{N}]*$/u;

/**
 * El símbolo con el que se imprime la figura: aquel del que más ha escrito el autor, en notas o en capas que explica
 * él. Si empatan, el que llega a más capas y luego el que más líneas enciende.
 */
export function elegirInicial(
  simbolos: readonly { readonly texto: string }[],
  capas: readonly (readonly { readonly enciende: readonly number[]; readonly delAutor: boolean }[])[],
): number {
  const puntos = simbolos.map(({ texto }, simbolo) => {
    const suyas = capas.map((lineas) => lineas.filter(({ enciende }) => enciende.includes(simbolo)));
    return [
      suyas.flat().filter(({ delAutor }) => delAutor).length,
      SOLO_SIGNOS.test(texto) ? 0 : 1,
      suyas.filter(({ length }) => length > 0).length,
      suyas.reduce((suma, { length }) => suma + Math.min(length, TOPE), 0),
    ];
  });
  let mejor = 0;
  for (const [simbolo, suyos] of puntos.entries()) {
    const diferencia = suyos.map((punto, i) => punto - (puntos[mejor]?.[i] ?? 0)).find((resta) => resta !== 0);
    if ((diferencia ?? 0) > 0) mejor = simbolo;
  }
  return mejor;
}

/** Renglones que siempre caben debajo del código: en una capa entera de menos no se puede leer seguido. */
export const RENGLONES_MINIMOS = 15;
/** Los que caben en una página del libro abierto en un portátil. */
const RENGLONES_MAXIMOS = 26;
/** El hueco entre dos hojas, en rem, cuando hay poco sitio. */
const HUECO_MINIMO = 1.25;
const [ANCHO, ANCHO_DE_NOTA] = [48, 56];

interface LineaMedida {
  readonly texto: string;
  readonly nota: string | null;
}

/**
 * Lo que ocupan las capas del corte, en renglones y sin contar el hueco entre ellas. Es una cuenta de letras y no una
 * medida: el servidor no sabe a qué ancho se va a leer.
 */
const renglonesDe = (capas: readonly (readonly LineaMedida[])[]): number =>
  capas
    .flatMap((lineas) => [
      1.4,
      ...lineas.map(({ texto }) => Math.max(1, Math.ceil(texto.length / ANCHO))),
      ...lineas.map(({ nota }) => Math.ceil((nota?.length ?? 0) / ANCHO_DE_NOTA)),
    ])
    .reduce((suma, uno) => suma + uno, 0);

/** Cuántas líneas de cada capa se imprimen, como mucho, para que el corte quepa en una página. */
export function topeQueCabe(
  capas: readonly (readonly (LineaMedida & { readonly enciende: readonly number[] })[])[],
  simbolo: number,
): number {
  const ocupa = (tope: number): number => {
    const cortes = capas.map((lineas) => ({ lineas, ...recortar(lineas, simbolo, tope) }));
    const suyas = cortes.map(({ lineas, lugares }) => lugares.flatMap((lugar) => lineas[lugar] ?? []));
    const pies = cortes.filter(({ lugares, quedan }) => lugares.length === 0 || quedan > 0).length;
    return renglonesDe(suyas) + pies + capas.length * (HUECO_MINIMO / 1.5);
  };
  return Array.from({ length: TOPE }, (_, i) => TOPE - i).find((tope) => ocupa(tope) <= RENGLONES_MAXIMOS) ?? 1;
}

/** El hueco entre dos hojas, en rem. Con pocas líneas se separan más y la figura no se queda coja. */
export function huecoEntre(capas: readonly (readonly LineaMedida[])[]): number {
  const sobra = ((RENGLONES_MINIMOS - renglonesDe(capas)) * 1.5) / Math.max(1, capas.length);
  return Math.round(Math.min(2.75, Math.max(HUECO_MINIMO, sobra)) * 100) / 100;
}
