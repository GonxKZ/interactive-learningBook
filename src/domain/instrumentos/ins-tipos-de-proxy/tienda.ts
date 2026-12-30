/** La tienda de `tienda.py`, que está en otro ordenador. El proxy manda cada llamada por la red y espera la respuesta. */
import type { Avance, Llamada } from './llamada.ts';

export const PRECIO = 7;
export const MONEDAS = 100;
export const MS_POR_VIAJE = 30;
/** Las respuestas que se pueden perder como mucho. */
export const PERDIDAS = 3;

export const EL_QUE_REPITE = 'el proxy';
export type QuienLlama = 'el juego' | typeof EL_QUE_REPITE;

export interface Tienda {
  readonly clase: 'tienda';
  readonly que: 'catalogo' | 'compra';
  /** Si tiene las funciones que hacen falta por estar lejos: pedirlos todos juntos, y comprar con un recibo. */
  readonly pensadaParaEsto: boolean;
  readonly precios: number;
  /** Los viajes cuya respuesta se pierde, contando desde 1, mientras nadie decida otra cosa. */
  readonly sePierden: readonly number[];
  readonly viajes: number;
  readonly perdidas: number;
  /** Los precios que sabe el juego. `null` si no sabe ni cuántos hay. */
  readonly sabidos: number | null;
  readonly deCamino: boolean;
  /** Quién hace la próxima llamada, o la que está de camino. Si se pierde una respuesta, la repite el proxy. */
  readonly quienLlama: QuienLlama;
  readonly monedas: number;
  readonly compras: number;
  readonly acabado: boolean;
}

export const laTienda = (
  que: Tienda['que'],
  pensadaParaEsto: boolean,
  { precios = 5, sePierden = [] }: Partial<Pick<Tienda, 'precios' | 'sePierden'>> = {},
): Tienda => ({
  clase: 'tienda',
  que,
  pensadaParaEsto,
  precios,
  sePierden,
  viajes: 0,
  perdidas: 0,
  sabidos: null,
  deCamino: false,
  quienLlama: 'el juego',
  monedas: MONEDAS,
  compras: 0,
  acabado: false,
});

/** Lo que se pide en el próximo viaje, o en el que está de camino. */
export function loQuePide({ que, pensadaParaEsto, sabidos }: Tienda): string {
  if (que === 'compra') return pensadaParaEsto ? 'compra_una_vez(4)' : 'compra(4)';
  if (pensadaParaEsto) return 'todos()';
  return sabidos === null ? 'cuantas()' : `precio(${sabidos})`;
}
/** Los del programa, `3 + i % 7`. */
const precioDe = (cual: number): number => 3 + (cual % 7);

const laLlamada = (antes: Tienda, dice: string, como: Llamada['como']): Llamada => ({
  quien: antes.quienLlama,
  llama: loQuePide(antes),
  llega: 'de-verdad',
  dice,
  como,
});

export function mandar(antes: Tienda): Avance<Tienda> | null {
  if (antes.acabado || antes.deCamino) return null;
  const { que, pensadaParaEsto, compras, quienLlama } = antes;
  const llama = loQuePide(antes);
  const alguienLlama =
    quienLlama === EL_QUE_REPITE
      ? `El proxy repite \`${llama}\` por su cuenta, y el juego no se entera.`
      : `El juego llama a \`${llama}\`, y el proxy lo manda por la red.`;
  const cobra = que === 'compra' && !(pensadaParaEsto && compras > 0);
  const monedas = cobra ? antes.monedas - PRECIO : antes.monedas;
  const enLaCompra = cobra
    ? `La tienda cobra ${PRECIO} monedas, y quedan ${monedas}.`
    : 'La tienda reconoce el recibo, y no cobra otra vez.';
  return {
    mundo: {
      ...antes,
      deCamino: true,
      viajes: antes.viajes + 1,
      monedas,
      compras: compras + (cobra ? 1 : 0),
    },
    llamada: laLlamada(antes, '', 'a-medias'),
    nueva: true,
    texto: `${alguienLlama} ${que === 'catalogo' ? 'La tienda lo busca.' : enLaCompra}`,
  };
}

export function volver(antes: Tienda, llega: boolean): Avance<Tienda> | null {
  if (!antes.deCamino) return null;
  const { que, pensadaParaEsto, precios, sabidos, monedas, perdidas } = antes;
  if (!llega)
    return {
      mundo: { ...antes, deCamino: false, quienLlama: EL_QUE_REPITE, perdidas: perdidas + 1 },
      llamada: laLlamada(antes, 'se pierde', 'se-pierde'),
      nueva: false,
      texto: 'La respuesta se pierde. El proxy no sabe si se ha hecho o no, y va a intentarlo otra vez.',
    };
  const con = (cambios: Partial<Tienda>, dice: string, texto: string): Avance<Tienda> => ({
    mundo: { ...antes, deCamino: false, quienLlama: 'el juego', ...cambios },
    llamada: laLlamada(antes, dice, 'hecha'),
    nueva: false,
    texto,
  });
  if (que === 'compra')
    return con(
      { acabado: true },
      `quedan ${monedas}`,
      `Llega la respuesta. Quedan ${monedas} monedas, y para el juego ha sido una sola compra.`,
    );
  if (pensadaParaEsto)
    return con(
      { sabidos: precios, acabado: true },
      `los ${precios}`,
      `Llegan los ${precios} precios en un solo viaje.`,
    );
  if (sabidos === null)
    return con(
      { sabidos: 0 },
      String(precios),
      `La tienda tiene ${precios}. Ahora hay que preguntar el precio de cada uno.`,
    );
  const faltan = precios - sabidos - 1;
  const cuesta = precioDe(sabidos);
  return con(
    { sabidos: sabidos + 1, acabado: faltan === 0 },
    String(cuesta),
    `Cuesta ${cuesta}. ${faltan === 0 ? 'Era el último.' : `${faltan === 1 ? 'Queda' : 'Quedan'} ${faltan} por preguntar.`}`,
  );
}
