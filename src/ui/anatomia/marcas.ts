/**
 * Lo que se marca en el dibujo para que la hoja de estilos lo enseñe.
 *
 * Las marcas de una pieza y de una relación se llaman igual en una lámina y en el banco de los
 * laboratorios (`src/ui/laboratorio/vista.ts`): la que tiene la ficha abierta, la que el lector señala y
 * las que están unidas a la que mira. Aquí se añaden las que solo tiene una lámina.
 */
import type { Aspecto } from '#dominio/anatomia/aspecto.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

type Marca = '' | undefined;
const si = (cierto: boolean): Marca => (cierto ? '' : undefined);

/**
 * `data-abierta`: se está dentro de ella. `data-quitada`: la ha quitado el lector para ver qué pasa.
 * `data-caida`: ha dejado de funcionar por lo que se ha quitado.
 */
export type MarcasDePieza = Readonly<
  Record<
    'data-elegida' | 'data-senalada' | 'data-vecina' | 'data-abierta' | 'data-quitada' | 'data-caida',
    Marca
  >
>;

export function marcasDePieza(aspecto: Aspecto, pieza: IdPieza): MarcasDePieza {
  return {
    'data-elegida': si(pieza === aspecto.elegida),
    'data-senalada': si(pieza === aspecto.senalada),
    'data-vecina': si(aspecto.vecinas.has(pieza)),
    'data-abierta': si(pieza === aspecto.vista),
    'data-quitada': si(aspecto.quitadas.has(pieza)),
    'data-caida': si(aspecto.caidas.has(pieza)),
  };
}

/** `data-encendida`: uno de sus extremos es la pieza que se mira. `data-tocada`: el lector la está tocando. */
export type MarcasDeRelacion = Readonly<Record<'data-encendida' | 'data-tocada', Marca>>;

/** `relacion` es su posición en `anatomia.relaciones`. */
export function marcasDeRelacion(aspecto: Aspecto, relacion: number): MarcasDeRelacion {
  return {
    'data-encendida': si(aspecto.vinculos.some((vinculo) => vinculo.relacion === relacion)),
    'data-tocada': si(relacion === aspecto.relacion),
  };
}

/** Pone los atributos que tienen valor y quita los demás, sin tocar los que ya están como deben. */
export function ponerAtributos(
  elemento: Element,
  atributos: Readonly<Record<string, string | undefined>>,
): void {
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (valor === undefined) elemento.removeAttribute(nombre);
    else if (elemento.getAttribute(nombre) !== valor) elemento.setAttribute(nombre, valor);
  }
}
