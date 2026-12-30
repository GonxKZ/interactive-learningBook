/** Lo que se puede cambiar en la escena libre antes de empezar. */
import type { Configuracion } from '#dominio/instrumentos/ins-recorrido-bidimensional/estado.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const NIVELES_MAXIMOS = 5;

/** En qué nivel se separa cada página de la anterior, según cuántos tenga el invitado. */
const PAGINAS = [
  { valor: 'una', rotulo: 'Una sola', separadas: () => [] },
  { valor: 'al-lado', rotulo: 'Dos seguidas', separadas: (niveles: number) => [niveles] },
  { valor: 'cuatro', rotulo: 'Cuatro seguidas', separadas: (niveles: number) => [niveles, niveles, niveles] },
  { valor: 'lejos', rotulo: 'Dos que no comparten más que la primera tabla', separadas: () => [1] },
] as const;

const cuales = ({ invitado, separadas }: Configuracion): (typeof PAGINAS)[number] =>
  PAGINAS.find((una) => una.separadas(invitado).join() === separadas.join()) ?? PAGINAS[0];

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'invitado',
    rotulo: 'Niveles del invitado',
    ayuda: 'Con páginas de 2 MiB, uno menos.',
    minimo: 1,
    maximo: NIVELES_MAXIMOS,
    leer: ({ invitado }) => invitado,
    poner: (configuracion, invitado) => ({
      ...configuracion,
      invitado,
      separadas: cuales(configuracion).separadas(invitado),
    }),
  },
  {
    clase: 'numero',
    id: 'anfitrion',
    rotulo: 'Niveles del hipervisor',
    ayuda: 'Con 0 no hay hipervisor.',
    minimo: 0,
    maximo: NIVELES_MAXIMOS,
    leer: ({ anfitrion }) => anfitrion,
    poner: (configuracion, anfitrion) => ({ ...configuracion, anfitrion }),
  },
  {
    clase: 'elegir',
    id: 'paginas',
    rotulo: 'Páginas que se traducen',
    opciones: PAGINAS.map(({ valor, rotulo }) => ({ valor, rotulo })),
    leer: (configuracion) => cuales(configuracion).valor,
    poner: (configuracion, valor) => ({
      ...configuracion,
      separadas: (PAGINAS.find((una) => una.valor === valor) ?? PAGINAS[0]).separadas(configuracion.invitado),
    }),
  },
  {
    clase: 'activar',
    id: 'fisicas',
    rotulo: 'Recuerda en qué marco está cada página «física»',
    disponible: ({ anfitrion }) => anfitrion > 0,
    leer: ({ guarda }) => guarda.fisicas,
    poner: (configuracion, fisicas) => ({ ...configuracion, guarda: { ...configuracion.guarda, fisicas } }),
  },
  {
    clase: 'activar',
    id: 'tablas',
    rotulo: 'Recuerda dónde están las tablas del invitado',
    leer: ({ guarda }) => guarda.tablas,
    poner: (configuracion, tablas) => ({ ...configuracion, guarda: { ...configuracion.guarda, tablas } }),
  },
];
