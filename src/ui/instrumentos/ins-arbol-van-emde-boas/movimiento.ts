/** Lo que se mueve de un paso a otro: la mitad del número con la que se sigue, camino del árbol al que se baja. */
import { BITS, dentroDe, grupoDe } from '#dominio/instrumentos/ins-arbol-van-emde-boas/arbol.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-arbol-van-emde-boas/estado.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { enBits, loQueSale } from './geometria.ts';

export function viajes({
  anterior,
  estado,
}: {
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  const [antes, ahora] = [estado.miradas[anterior.hechas - 1], estado.miradas[anterior.hechas]];
  if (estado.hechas !== anterior.hechas + 1 || antes?.en !== 'arbol' || ahora?.en !== 'arbol') return [];
  if (antes.visita.bits !== BITS) return [];
  const { donde } = ahora.visita;
  const { x } = antes.visita;
  return [{ desde: 'raiz', hacia: donde, que: enBits(donde === 'resumen' ? grupoDe(x) : dentroDe(x)) }];
}

/** Buscar desde el que ha salido, cuando ya se sabe, y meter o sacar aquel del que se busca. */
export function accionesDelLector(estado: Estado): readonly Accion[] {
  const { x, numeros } = estado;
  const sale = loQueSale(estado);
  return [
    ...(sale === null ? [] : [{ tipo: 'buscar', x: sale } satisfies Accion]),
    { tipo: numeros.includes(x) ? 'sacar' : 'meter', x },
  ];
}
