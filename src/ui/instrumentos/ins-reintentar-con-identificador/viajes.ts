/** Lo que se mueve: la petición al salir y al llegar, y lo que contesta la tienda. */
import { IDENTIFICADOR } from '#dominio/instrumentos/ins-reintentar-con-identificador/estado.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-reintentar-con-identificador/estado.ts';
import { idDeButaca, idDePaquete } from '#dominio/instrumentos/ins-reintentar-con-identificador/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const LLEGAR = [0, 0.45] as const;
const CONTESTAR = [0.5, 1] as const;

function delSuceso(suceso: Suceso, conIdentificador: boolean): readonly Viaje[] {
  const pedido = conIdentificador ? IDENTIFICADOR : '1 entrada';
  switch (suceso.tipo) {
    case 'sale':
      return [
        { desde: 'ana', hacia: idDePaquete({ clase: 'peticion', intento: suceso.intento }), que: pedido },
      ];
    case 'vende':
    case 'repetida': {
      const { intento } = suceso;
      const butaca = suceso.tipo === 'vende' ? suceso.butaca : suceso.entrada.butaca;
      return [
        { desde: 'red', hacia: 'tienda', que: pedido, tramo: LLEGAR },
        {
          desde: 'tienda',
          hacia: idDePaquete({ clase: 'respuesta', intento }),
          que: `butaca ${butaca}`,
          tramo: CONTESTAR,
        },
      ];
    }
    case 'contestan':
      return [{ desde: 'red', hacia: 'ana', que: `butaca ${suceso.entrada.butaca}` }];
    case 'devuelve':
      return [{ desde: 'ana', hacia: idDeButaca(suceso.butaca), que: 'devuelta' }];
    case 'se-pierde':
    case 'olvida':
    case 'no-procede':
      return [];
  }
}

export const viajes = ({
  sucesos,
  estado: { conIdentificador },
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] => sucesos.flatMap((suceso) => delSuceso(suceso, conIdentificador));
