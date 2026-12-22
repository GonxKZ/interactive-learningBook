/** El texto de un programa partido en renglones y en trozos que se pintan igual, para imprimirlo. */
import { PALABRAS_BLANDAS, PALABRAS_RESERVADAS, type Ficha } from '../fichas.ts';

/** De qué color va: las palabras de L, los valores escritos, los comentarios y lo demás. */
export type Tinte = 'palabra' | 'valor' | 'texto' | 'comentario' | 'nada';

/** Un trozo del texto que hay que destacar, en unidades UTF-16. Puede estar vacío: señala un hueco. */
export interface Marca<Clase extends string> {
  readonly clase: Clase;
  readonly desde: number;
  readonly hasta: number;
}
export interface Retal<Clase extends string> {
  readonly texto: string;
  /** Dónde empieza en el programa. */
  readonly desde: number;
  readonly tinte: Tinte;
  readonly marcas: readonly Clase[];
}

const PALABRAS: ReadonlySet<string> = new Set([...PALABRAS_RESERVADAS, ...PALABRAS_BLANDAS]);

function tinteDe({ clase, lexema }: Ficha): Tinte {
  if (clase === 'entero' || clase === 'real' || lexema === 'cierto' || lexema === 'falso') return 'valor';
  if (clase === 'texto') return 'texto';
  return PALABRAS.has(clase) ? 'palabra' : 'nada';
}

/** Lo que queda entre dos fichas son espacios y comentarios. */
function* conTinte(texto: string, fichas: readonly Ficha[]): Generator<Marca<Tinte>> {
  let hasta = 0;
  for (const ficha of fichas) {
    const { inicio, fin } = ficha.tramo;
    if (inicio.indice > hasta) yield { clase: 'comentario', desde: hasta, hasta: inicio.indice };
    if (fin.indice > inicio.indice) yield { clase: tinteDe(ficha), desde: inicio.indice, hasta: fin.indice };
    hasta = Math.max(hasta, fin.indice);
  }
  if (hasta < texto.length) yield { clase: 'comentario', desde: hasta, hasta: texto.length };
}

/**
 * Cada renglón, sin su salto de línea, en retales. Se corta donde cambia el color o donde empieza o acaba una
 * marca. Un renglón vacío no tiene retales, salvo si alguna marca vacía cae en él.
 */
export function enRenglones<Clase extends string>(
  texto: string,
  fichas: readonly Ficha[],
  marcas: readonly Marca<Clase>[],
): readonly (readonly Retal<Clase>[])[] {
  const tintes = Array.from(conTinte(texto, fichas));
  const cortes = new Set<number>();
  for (const { desde, hasta } of [...tintes, ...marcas]) cortes.add(desde).add(hasta);
  const ordenados = Array.from(cortes).sort((a, b) => a - b);
  let principio = 0;
  let siguiente = 0;
  return texto.split('\n').map((renglon) => {
    const final = principio + renglon.length;
    const suyos = [principio, ...ordenados.filter((corte) => corte > principio && corte < final), final];
    const retales: Retal<Clase>[] = [];
    const poner = (desde: number, hasta: number): void => {
      while ((tintes[siguiente]?.hasta ?? Infinity) <= desde) siguiente += 1;
      const vacio = desde === hasta;
      const encima = marcas.filter((marca) =>
        vacio
          ? marca.desde === marca.hasta && marca.desde === desde
          : marca.desde <= desde && hasta <= marca.hasta && marca.desde < marca.hasta,
      );
      if (vacio && encima.length === 0) return;
      const suya = tintes[siguiente];
      const tinte = suya !== undefined && suya.desde <= desde ? suya.clase : 'nada';
      retales.push({
        texto: texto.slice(desde, hasta),
        desde,
        tinte,
        marcas: encima.map(({ clase }) => clase),
      });
    };
    for (const [lugar, corte] of suyos.entries()) {
      // Las marcas vacías van en el sitio exacto, antes del retal que empieza ahí.
      if (corte !== suyos[lugar - 1]) poner(corte, corte);
      const hasta = suyos[lugar + 1];
      if (hasta !== undefined && hasta > corte) poner(corte, hasta);
    }
    principio = final + 1;
    return retales;
  });
}
