/**
 * Busca una secuencia en el libro y comprueba que se puede dibujar. Lo usan la página y la orden que revisa el
 * contenido sin construir el sitio: las dos dicen lo mismo.
 */
import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';
import { esperado } from '../alcance.ts';
import type { Alcance } from '../alcance.ts';
import { defectosDe } from './dibujo.ts';

/** La secuencia con ese nombre. `null` si no hay ninguna. */
export function prepararSecuencia(alcance: Alcance, id: string): Secuencia | null {
  const anotar = (problema: string, que: string): void => {
    alcance.anotar({ componente: 'Secuencia', atributo: 'id', valor: id, problema, esperado: que });
  };
  const secuencias = [...alcance.libro.contenido.secuencias.values()];
  const secuencia = secuencias.find((una) => una.id === id);
  if (secuencia === undefined) {
    anotar(
      `no hay ninguna secuencia «${id}»`,
      esperado(
        'el nombre de un archivo de contenido/secuencias/',
        id,
        secuencias.map((una) => una.id),
      ),
    );
    return null;
  }
  for (const { problema, que } of defectosDe(secuencia)) anotar(problema, que);
  return secuencia;
}
