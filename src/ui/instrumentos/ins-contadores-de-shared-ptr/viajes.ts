/** Lo que se apunta en el bloque cada vez que alguien llega o se va. */
import type { Suceso } from '#dominio/instrumentos/ins-contadores-de-shared-ptr/estado.ts';
import { idDeBloque, idDePuntero } from '#dominio/instrumentos/ins-contadores-de-shared-ptr/textos.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

const piezaDe = (nombre: string) => idDePuntero(nombre.replace('->', '-'));

export function viajes({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'copiado':
        return [{ desde: piezaDe(suceso.a), hacia: idDeBloque(suceso.nodo), que: '+1' }];
      case 'soltado':
        return [{ desde: piezaDe(suceso.cual), hacia: idDeBloque(suceso.nodo), que: '−1' }];
      case 'contestado':
        return [
          { desde: piezaDe(suceso.con), hacia: idDeBloque(suceso.nodo), que: '¿sigue?', tramo: [0, 0.5] },
          {
            desde: idDeBloque(suceso.nodo),
            hacia: piezaDe(suceso.a),
            que: suceso.hay ? 'sí' : 'no',
            tramo: [0.5, 1],
          },
        ];
      case 'destruido':
      case 'devuelto':
      case 'no-procede':
        return [];
    }
  });
}
