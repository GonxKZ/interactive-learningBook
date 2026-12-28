/** La versión, la celda y la partida, en la escena de los carriles. */
import type { Configuracion } from '#dominio/instrumentos/ins-particulas-versiones/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

/** Con la 11, la celda del centro tiene diez partículas y la 6, ninguna. */
const PARTIDAS = [2026, 11, 7, 3] as const;

const deCarriles = ({ que }: Configuracion): boolean => que === 'empujar';

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'version',
    rotulo: 'La versión',
    opciones: [
      { valor: 'P6', rotulo: 'P6, la celda entera' },
      { valor: 'P7', rotulo: 'P7, en bloques' },
    ],
    disponible: deCarriles,
    leer: (configuracion) => (configuracion.que === 'empujar' ? configuracion.version : 'P6'),
    poner: (configuracion, valor) =>
      configuracion.que === 'empujar'
        ? { ...configuracion, version: valor === 'P7' ? 'P7' : 'P6' }
        : configuracion,
  },
  {
    clase: 'numero',
    id: 'celda',
    rotulo: 'La celda',
    ayuda: 'Se numeran por filas, desde abajo a la izquierda. La 4 es la del centro.',
    minimo: 0,
    maximo: 8,
    disponible: deCarriles,
    leer: (configuracion) => (configuracion.que === 'empujar' ? configuracion.celda : 0),
    poner: (configuracion, celda) =>
      configuracion.que === 'empujar' ? { ...configuracion, celda } : configuracion,
  },
  {
    clase: 'elegir',
    id: 'semilla',
    rotulo: 'La partida',
    ayuda: 'Con cada una, las partículas empiezan en otros sitios.',
    opciones: PARTIDAS.map((semilla) => ({ valor: String(semilla), rotulo: String(semilla) })),
    leer: ({ semilla }) => String(semilla),
    poner: (configuracion, valor) => ({
      ...configuracion,
      semilla: PARTIDAS.find((semilla) => String(semilla) === valor) ?? configuracion.semilla,
    }),
  },
];
