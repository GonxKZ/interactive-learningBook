/** Vuelve a armar las entradas de un índice leído, para comparar lo que se lee con lo que se escribió. */
import type { Indice, Rango } from '../indice.ts';
import type { Nombrado } from '../nombrados.ts';

export function nombradosDe(indice: Indice): readonly Nombrado[] {
  const textosDe = ({ desde, cuantos }: Rango): readonly string[] =>
    Array.from({ length: cuantos }, (_, cual) => indice.texto(desde + cual));
  return indice.filas.map(({ titulo, alias, datos, explica }, posicion) => ({
    elemento: indice.elemento(posicion),
    titulo: indice.texto(titulo),
    contexto: indice.contexto(posicion),
    alias: textosDe(alias),
    datos: textosDe(datos),
    explica: explica.map((termino) => indice.elemento(termino)),
  }));
}
