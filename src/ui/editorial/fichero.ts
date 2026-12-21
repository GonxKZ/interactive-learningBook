/**
 * Las fichas que una página lleva consigo. Una ficha puede enlazar con otras (un hito con las obras que
 * lo documentan, un término con las que cita), y esas también tienen que estar para abrirse sin salir.
 */
import type { Libro } from '#aplicacion/libro/libro.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';

const obras = (citas: Iterable<Cita>): readonly Elemento[] =>
  [...citas].map(({ recurso }): Elemento => `recurso:${recurso}`);

function necesita({ biblioteca, contenido }: Libro, elemento: Elemento): readonly Elemento[] {
  const clase = claseDe(elemento);
  const id = elemento.slice(clase.length + 1);
  if (clase === 'termino') return obras(contenido.terminos.get(id)?.citas ?? []);
  if (clase !== 'hito') return [];
  const hito = biblioteca.hipergrafo.hitos.find((uno) => uno.id === id);
  if (hito === undefined) return [];
  const fechas = Object.values(hito.fechas).map((fecha) => fecha.cita);
  return [...hito.recursos.map((recurso): Elemento => `recurso:${recurso}`), ...obras(fechas)];
}

/** Lo que falta para que las fichas pedidas no tengan enlaces rotos, en orden y sin repetir. */
export function dependenciasDe(libro: Libro, pedidas: readonly Elemento[]): readonly Elemento[] {
  const ya = new Set(pedidas);
  const faltan = pedidas.flatMap((elemento) => necesita(libro, elemento)).filter((uno) => !ya.has(uno));
  return [...new Set(faltan)];
}
