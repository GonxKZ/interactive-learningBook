/** Lo que va de una parada a otra: el tipo que se deduce, dónde se pone y lo que se saca de la maleta. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-colapsador-de-referencias/estado.ts';
import { escribir } from '#dominio/instrumentos/ins-colapsador-de-referencias/reglas.ts';
import { viajeDe } from '#dominio/instrumentos/ins-colapsador-de-referencias/viaje.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

export function viajes({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  const { t, facturar } = viajeDe(estado);
  const tipo = escribir(t);
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'hecha') return [];
    switch (suceso.fase) {
      case 'deducir':
        return [{ desde: 'argumento', hacia: 't', que: tipo }];
      case 'poner':
        return [{ desde: 't', hacia: 'parametro', que: tipo }];
      case 'entregar':
        return estado.entrega === 'forward' ? [{ desde: 't', hacia: 'entrega', que: tipo }] : [];
      case 'facturar':
        return [
          { desde: 'maleta', hacia: 'facturar', que: facturar === 'mueve' ? 'lo de dentro' : 'una copia' },
        ];
      case 'mirar':
      case 'juntar':
      case 'ligar':
      case 'juntar-la-entrega':
        return [];
    }
  });
}
