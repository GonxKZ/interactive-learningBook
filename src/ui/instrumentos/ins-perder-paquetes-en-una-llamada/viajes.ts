/** Lo que se mueve: un paquete al salir de una máquina y al llegar a la otra. */
import { losEnvios } from '#dominio/instrumentos/ins-perder-paquetes-en-una-llamada/estado.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-perder-paquetes-en-una-llamada/estado.ts';
import { idDeEnvio } from '#dominio/instrumentos/ins-perder-paquetes-en-una-llamada/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const PRIMERO = [0, 0.45] as const;
const DESPUES = [0.5, 1] as const;

/** Lo que sale de una máquina en este paso, si sale algo. */
const alSalir = (antes: Estado, ahora: Estado, tramo: Viaje['tramo']): readonly Viaje[] =>
  losEnvios(ahora)
    .slice(losEnvios(antes).length)
    .map(({ envio, de, paquete }) => ({
      desde: de,
      hacia: idDeEnvio(envio),
      que: paquete.clase,
      ...(tramo === undefined ? {} : { tramo }),
    }));

function alLlegar(suceso: Suceso): readonly Viaje[] {
  if (!('envio' in suceso)) return [];
  const desde = idDeEnvio(suceso.envio);
  switch (suceso.tipo) {
    case 'ejecuta':
      return [{ desde, hacia: 'servidor/butacas', que: suceso.nombre, tramo: PRIMERO }];
    case 'repetida':
    case 'vieja':
      return [{ desde, hacia: 'servidor/tabla', que: suceso.cual, tramo: PRIMERO }];
    case 'confirmado':
      return [{ desde, hacia: 'servidor/tabla', que: 'acuse', tramo: PRIMERO }];
    case 'rechaza':
      return [{ desde, hacia: 'servidor', que: String(suceso.trae), tramo: PRIMERO }];
    case 'le-dicen':
      return [{ desde, hacia: 'cliente/gente', que: `butaca ${suceso.butaca}`, tramo: PRIMERO }];
    case 'rechazada':
      return [{ desde, hacia: 'cliente/gente', que: '¿?', tramo: PRIMERO }];
    case 'esta-en-ello':
    case 'ya-lo-tenia':
      return [{ desde, hacia: 'cliente', que: 'llega', tramo: PRIMERO }];
    case 'sin-fila':
    case 'de-otra':
    case 'se-pierde':
    case 'nadie':
      return [];
  }
}

export const viajes = ({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] => {
  const llegan = sucesos.flatMap(alLlegar);
  return [...llegan, ...alSalir(anterior, estado, llegan.length === 0 ? undefined : DESPUES)];
};
