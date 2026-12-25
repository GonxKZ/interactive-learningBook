/** Lo que se puede cambiar en la escena de la ventana justa: los cuatro números del núcleo. */
import type { Configuracion } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const numero = (
  id: 'ventana' | 'ancho',
  rotulo: string,
  ayuda: string,
  minimo: number,
  maximo: number,
): Ajuste<Configuracion> => ({
  clase: 'numero',
  id,
  rotulo,
  ayuda,
  minimo,
  maximo,
  leer: (configuracion) => configuracion[id],
  poner: (configuracion, valor) => ({ ...configuracion, [id]: valor }),
});

export const ajustes: readonly Ajuste<Configuracion>[] = [
  numero(
    'ventana',
    'Sitios en la ventana',
    'Los que hay para las que han entrado y no se han retirado.',
    2,
    32,
  ),
  numero('ancho', 'Entran por ciclo', 'Como mucho, y siempre en el orden del programa.', 1, 8),
  {
    clase: 'numero',
    id: 'sumas',
    rotulo: 'Unidades de suma',
    ayuda: 'Las sumas que pueden empezar en cada ciclo.',
    minimo: 1,
    maximo: 6,
    leer: ({ unidades }) => unidades.suma,
    poner: (configuracion, suma) => ({ ...configuracion, unidades: { ...configuracion.unidades, suma } }),
  },
];
