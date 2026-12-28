/**
 * Las pistas que van de cada página del ordenador a la suya de la flash, como en una placa: bajan de su casilla,
 * corren cada una por su carril y entran por la izquierda de la página.
 *
 * El tablero tiene las alturas en renglones, así que las cuentas valen a cualquier tamaño: a lo ancho, 1000 partes; a lo
 * alto, veinte por renglón.
 */

/** Alturas del tablero, con veinte partes por renglón. La hoja de estilos usa estas mismas. */
export const ALTOS = { casilla: 20, carriles: 20, cabecera: 22, pagina: 20 } as const;
/** Lo que ocupa la calle que hay a la izquierda de cada bloque, sobre 1000. */
export const CALLE = 56;

export interface Forma {
  /** Páginas que ve el ordenador. */
  readonly logicas: number;
  readonly bloques: number;
  readonly paginasPorBloque: number;
}

export const altoDelTablero = ({ paginasPorBloque }: Forma): number =>
  ALTOS.casilla + ALTOS.carriles + ALTOS.cabecera + ALTOS.pagina * paginasPorBloque;

interface Punto {
  readonly x: number;
  readonly y: number;
}

/** El borde de abajo de la casilla de una página del ordenador. */
export const salidaDe = ({ logicas }: Forma, pagina: number): Punto => ({
  x: (1000 * (pagina + 0.5)) / logicas,
  y: ALTOS.casilla,
});

/** El borde izquierdo de una página de la flash, a media altura. */
export function entradaDe({ bloques, paginasPorBloque }: Forma, fisica: number): Punto {
  const bloque = Math.floor(fisica / paginasPorBloque);
  const renglon = fisica % paginasPorBloque;
  return {
    x: (1000 * bloque) / bloques + CALLE,
    y: ALTOS.casilla + ALTOS.carriles + ALTOS.cabecera + ALTOS.pagina * (renglon + 0.5),
  };
}

/** Por dónde baja la pista de una página: en la calle de su bloque, cada renglón tiene su carril. */
export function carrilDe(forma: Forma, fisica: number): number {
  const { paginasPorBloque } = forma;
  const renglon = fisica % paginasPorBloque;
  // La de más abajo va por fuera, y así no cruza a las otras al entrar.
  const parte = (paginasPorBloque - renglon) / (paginasPorBloque + 1);
  return entradaDe(forma, fisica).x - CALLE * 0.12 - CALLE * 0.76 * (1 - parte);
}

const redondo = (numero: number): number => Math.round(numero * 10) / 10;

/** El recorrido de la pista, de la casilla a la página. */
export function pistaDe(forma: Forma, pagina: number, fisica: number): string {
  const salida = salidaDe(forma, pagina);
  const entrada = entradaDe(forma, fisica);
  const carril = salida.y + (ALTOS.carriles * (pagina + 1)) / (forma.logicas + 1);
  const x = carrilDe(forma, fisica);
  return `M${redondo(salida.x)} ${salida.y}V${redondo(carril)}H${redondo(x)}V${redondo(entrada.y)}H${redondo(entrada.x)}`;
}
