/** Lo que se mueve entre el disco y la memoria. */
import { idDePagina } from '#dominio/instrumentos/ins-reemplazo-de-paginas/piezas.ts';
import type { Suceso } from '#dominio/instrumentos/ins-reemplazo-de-paginas/reserva.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    const que = 'pagina' in suceso ? String(suceso.pagina) : '';
    switch (suceso.tipo) {
      case 'entra':
        return [{ desde: 'disco', hacia: idDePagina(suceso.pagina), que }];
      case 'echa':
        return [
          { desde: 'marcos', hacia: 'disco', que: `sale la ${suceso.sale.pagina}`, tramo: [0, 0.45] },
          { desde: 'disco', hacia: idDePagina(suceso.pagina), que, tramo: [0.5, 1] },
        ];
      case 'aparte':
        return suceso.leida ? [{ desde: 'disco', hacia: 'suyos', que }] : [];
      case 'estaba':
      case 'no-existe':
      case 'nada-que-pedir':
        return [];
    }
  });
