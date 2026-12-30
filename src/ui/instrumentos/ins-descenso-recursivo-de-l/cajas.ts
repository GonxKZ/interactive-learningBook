/**
 * El programa metido en las cajas de su árbol. Cada nodo rodea las fichas que son suyas, y las cajas de sus hijos van
 * dentro. Se reparte una vez con el árbol acabado, y así nada se mueve al irse cerrando.
 */
import type { NodoPlano, VistaDeLectura } from '#dominio/lenguaje-l/index.ts';

type Ficha = VistaDeLectura['fichas'][number];

/** Un espacio delante, si en el programa lo hay. */
interface Separado {
  readonly separado: boolean;
}
export type Trozo =
  | (Separado & { readonly clase: 'ficha'; readonly numero: number; readonly texto: string })
  | (Separado & { readonly clase: 'comentario'; readonly texto: string })
  | (Separado & { readonly clase: 'caja'; readonly id: number; readonly renglones: readonly Renglon[] });
export type Renglon = readonly Trozo[];

/** Un trozo, de qué línea a qué línea va. */
interface ConLineas {
  readonly trozo: Trozo;
  readonly desde: number;
  readonly hasta: number;
}

/** Se empieza renglón donde lo empieza el programa, y lo que ocupa varios va en los suyos. */
function enRenglones(trozos: readonly ConLineas[]): readonly Renglon[] {
  const renglones: Trozo[][] = [];
  let anterior: ConLineas | undefined;
  for (const uno of trozos) {
    const largo = uno.desde !== uno.hasta || (anterior !== undefined && anterior.desde !== anterior.hasta);
    const ultimo = renglones.at(-1);
    if (ultimo === undefined || largo || uno.desde !== anterior?.hasta) renglones.push([uno.trozo]);
    else ultimo.push(uno.trozo);
    anterior = uno;
  }
  return renglones;
}

export function encajar(
  texto: string,
  fichas: readonly Ficha[],
  nodos: readonly NodoPlano[],
): readonly Renglon[] {
  const porId = new Map(nodos.map((nodo) => [nodo.id, nodo]));
  const conPadre = new Set(nodos.flatMap(({ hijos }) => hijos.map(({ nodo }) => nodo)));
  const enOrden = (unos: readonly NodoPlano[]): readonly NodoPlano[] =>
    unos.toSorted((uno, otro) => uno.tramo.inicio.indice - otro.tramo.inicio.indice);

  /** Los comentarios que hay entre dos fichas, cada uno en su línea. */
  const comentarios = (desde: number, hasta: number, linea: number): readonly ConLineas[] =>
    texto
      .slice(desde, hasta)
      .split('\n')
      .flatMap((renglon, i) =>
        renglon.trim() === ''
          ? []
          : [
              {
                trozo: { clase: 'comentario' as const, texto: renglon.trim(), separado: true },
                desde: linea + i,
                hasta: linea + i,
              },
            ],
      );

  /** Lo que hay desde una ficha hasta otra, sin incluirla, con las cajas de esos hijos en su sitio. */
  function dentro(desde: number, hasta: number, hijos: readonly NodoPlano[]): readonly ConLineas[] {
    const salen: ConLineas[] = [];
    const quedan = [...enOrden(hijos)];
    let numero = desde;
    while (numero < hasta) {
      const ficha = fichas[numero];
      if (ficha === undefined) break;
      const { inicio, fin } = ficha.tramo;
      const antes = fichas[numero - 1]?.tramo.fin;
      const separado = antes !== undefined && antes.indice < inicio.indice;
      // Los de delante de la primera son de quien lleva la caja.
      if (numero > desde && antes !== undefined)
        salen.push(...comentarios(antes.indice, inicio.indice, antes.linea));
      const [hijo] = quedan;
      if (hijo !== undefined && hijo.tramo.inicio.indice <= inicio.indice) {
        quedan.shift();
        const acaba = hijo.tramo.fin.indice;
        let despues = numero;
        while (despues < hasta && (fichas[despues]?.tramo.fin.indice ?? Infinity) <= acaba) despues += 1;
        if (despues === numero) continue;
        const suyos = hijo.hijos.flatMap(({ nodo }) => porId.get(nodo) ?? []);
        salen.push({
          trozo: {
            clase: 'caja',
            id: hijo.id,
            separado,
            renglones: enRenglones(dentro(numero, despues, suyos)),
          },
          desde: inicio.linea,
          hasta: fichas[despues - 1]?.tramo.fin.linea ?? inicio.linea,
        });
        numero = despues;
        continue;
      }
      salen.push({
        trozo: { clase: 'ficha', numero, texto: texto.slice(inicio.indice, fin.indice), separado },
        desde: inicio.linea,
        hasta: fin.linea,
      });
      numero += 1;
    }
    return salen;
  }

  // La última ficha es el final del programa, y no tiene letras.
  const cuantas = fichas.length - 1;
  const [primera, ultima, final] = [fichas[0]?.tramo, fichas[cuantas - 1]?.tramo, fichas[cuantas]?.tramo];
  const raices = nodos.filter(({ id }) => !conPadre.has(id));
  return enRenglones([
    ...comentarios(0, primera?.inicio.indice ?? 0, 1),
    ...dentro(0, cuantas, raices),
    ...(ultima === undefined || final === undefined
      ? []
      : comentarios(ultima.fin.indice, final.inicio.indice, ultima.fin.linea)),
  ]);
}
