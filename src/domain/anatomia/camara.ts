/**
 * Acercarse a una pieza: dónde va la cámara, qué se enseña a cada tamaño y en qué pieza se ha entrado.
 *
 * Las reglas son las mismas para cualquier dibujo. Un SVG con vistas fijas usa el encuadre; un lienzo por
 * el que el lector se mueve a su aire usa además las otras dos, y así una pieza se abre en todas las
 * láminas con el mismo gesto y al mismo tamaño.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { IndiceDeAnatomia } from './anatomia.ts';
import { centro, puntoDentro } from './geometria.ts';
import type { Caja } from './geometria.ts';

/** Píxeles de la letra más pequeña que se enseña. Un nombre que mediría menos no se escribe. */
export const LETRA_MINIMA = 11;

export interface Medida {
  readonly ancho: number;
  readonly alto: number;
}

/** Cuánto se desplaza el dibujo y por cuánto se multiplica: un punto `p` se ve en `x + escala · p.x`. */
export interface Encuadre {
  readonly x: number;
  readonly y: number;
  readonly escala: number;
}

export const DIBUJO_ENTERO: Encuadre = { x: 0, y: 0, escala: 1 };

/** Aire que se deja alrededor de una pieza abierta, a cada lado, en fracciones de su tamaño. */
const AIRE = 0.06;

/**
 * Encuadre que deja la pieza en medio de un lienzo, lo más grande que quepa. Abrir una pieza nunca aleja
 * el dibujo, y nunca se ve lo que hay más allá de sus bordes.
 */
export function encuadrar(pieza: Caja, lienzo: Medida): Encuadre {
  const escala = Math.max(
    1,
    Math.min(lienzo.ancho / (pieza.ancho * (1 + 2 * AIRE)), lienzo.alto / (pieza.alto * (1 + 2 * AIRE))),
  );
  const { x, y } = centro(pieza);
  const encajar = (medio: number, lado: number): number =>
    Math.min(0, Math.max(lado - escala * lado, lado / 2 - escala * medio));
  return { x: encajar(x, lienzo.ancho), y: encajar(y, lienzo.alto), escala };
}

/**
 * Lo que se enseña de una pieza según lo que mide en la pantalla:
 * - `textura`: es tan pequeña que solo da cuerpo a la que la contiene;
 * - `forma`: se distingue, pero su nombre no cabe;
 * - `nombre`: se lee cómo se llama, y se puede tocar;
 * - `partes`: se lee el nombre de alguna de sus partes, así que el suyo se aparta para dejarles sitio.
 */
export type Detalle = 'textura' | 'forma' | 'nombre' | 'partes';

/** Una pieza en la pantalla, en píxeles, y lo que ocuparía su nombre escrito a `LETRA_MINIMA`. */
export interface PiezaEnPantalla extends Medida {
  readonly nombre: Medida;
}

/** Con menos píxeles que estos en su lado mayor, una pieza no se distingue de la trama. */
const LADO_DE_FORMA = 4;

const cabeSuNombre = ({ ancho, alto, nombre }: PiezaEnPantalla): boolean =>
  nombre.ancho <= ancho && nombre.alto <= alto;

export function detalleDe(pieza: PiezaEnPantalla, partes: readonly PiezaEnPantalla[]): Detalle {
  if (Math.max(pieza.ancho, pieza.alto) < LADO_DE_FORMA) return 'textura';
  if (!cabeSuNombre(pieza)) return 'forma';
  return partes.some(cabeSuNombre) ? 'partes' : 'nombre';
}

/** Parte de la ventana, a lo ancho o a lo alto, que tiene que llenar una pieza para haber entrado en ella. */
const PARA_ENTRAR = 0.6;
/** Y la que tiene que dejar de llenar para haber salido. Es menor: en el límite, la vista no parpadea. */
const PARA_SALIR = 0.45;

/**
 * Pieza en la que está el lector cuando mueve él la cámara: la más honda que tiene partes, llena buena
 * parte de la ventana y está en su centro. `null` si ninguna.
 */
export function piezaEnLaQueSeEsta(
  ventana: Caja,
  cajaDe: (pieza: IdPieza) => Caja | null,
  indice: IndiceDeAnatomia,
  actual: IdPieza | null,
): IdPieza | null {
  const abiertas = new Set(
    actual === null ? [] : [actual, ...indice.ancestros(actual).map((ancestro) => ancestro.id)],
  );
  const medio = centro(ventana);
  const llena = (id: IdPieza): boolean => {
    const caja = cajaDe(id);
    if (caja === null || !puntoDentro(medio, caja, 'con-borde')) return false;
    const parte = Math.max(caja.ancho / ventana.ancho, caja.alto / ventana.alto);
    return parte >= (abiertas.has(id) ? PARA_SALIR : PARA_ENTRAR);
  };
  const hija = (id: IdPieza | null): IdPieza | null =>
    indice.partes(id).find((parte) => indice.partes(parte.id).length > 0 && llena(parte.id))?.id ?? null;
  let dentro: IdPieza | null = null;
  for (let siguiente = hija(null); siguiente !== null; siguiente = hija(siguiente)) dentro = siguiente;
  return dentro;
}
