/** Lo que se puede cambiar en la escena libre. */
import type { Configuracion, Remedio } from '#dominio/instrumentos/ins-tunelizado/trayecto.ts';
import { REMEDIOS, SALIDAS } from '#dominio/instrumentos/ins-tunelizado/trayecto.ts';
import { avanceDe, medida, velocidadDe } from '#dominio/instrumentos/ins-tunelizado/palabras.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const NOMBRE_DEL_REMEDIO: Readonly<Record<Remedio, string>> = {
  ninguno: 'De un salto',
  'medios-pasos': 'En dos mitades',
  'cuatro-trozos': 'En cuatro trozos',
  especulativo: 'Como mucho, el hueco',
};

const esPared = ({ pared }: Configuracion): boolean => pared === 'dos-caras';
const esSuelo = ({ pared }: Configuracion): boolean => pared === 'maciza';
const enUnidades = (cuanto: number): string => medida({ pared: 'dos-caras' }, cuanto);
const enCentimetros = (cuanto: number): string => medida({ pared: 'maciza' }, cuanto);

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'pared',
    rotulo: 'Contra qué va',
    clase: 'elegir',
    opciones: [
      { valor: 'dos-caras', rotulo: 'Una pared de dos caras' },
      { valor: 'maciza', rotulo: 'Un suelo macizo' },
    ],
    leer: ({ pared }) => pared,
    poner: (antes, valor) =>
      valor === 'maciza'
        ? { ...antes, pared: 'maciza', grosor: 10, radio: 10, avance: avanceDe(20) }
        : { ...antes, pared: 'dos-caras', grosor: 16, radio: 6, avance: 20 },
  },
  {
    id: 'grosor',
    rotulo: 'Grosor de la pared',
    disponible: esPared,
    clase: 'numero',
    minimo: 2,
    maximo: 40,
    escribir: enUnidades,
    leer: ({ grosor }) => grosor,
    poner: (antes, grosor) => ({ ...antes, grosor }),
  },
  {
    id: 'avance',
    rotulo: 'Lo que avanza en un paso',
    disponible: esPared,
    clase: 'numero',
    minimo: 10,
    maximo: 40,
    escribir: enUnidades,
    leer: ({ avance }) => avance,
    poner: (antes, avance) => ({ ...antes, avance }),
  },
  {
    id: 'grosor-del-suelo',
    rotulo: 'Grosor del suelo',
    disponible: esSuelo,
    clase: 'numero',
    minimo: 5,
    maximo: 100,
    salto: 5,
    escribir: enCentimetros,
    leer: ({ grosor }) => grosor,
    poner: (antes, grosor) => ({ ...antes, grosor }),
  },
  {
    id: 'velocidad',
    rotulo: 'Velocidad',
    disponible: esSuelo,
    clase: 'numero',
    minimo: 5,
    maximo: 60,
    salto: 5,
    escribir: (valor) => `${valor} m/s`,
    leer: velocidadDe,
    poner: (antes, velocidad) => ({ ...antes, avance: avanceDe(velocidad) }),
  },
  {
    id: 'remedio',
    rotulo: 'Cómo avanza',
    clase: 'elegir',
    opciones: REMEDIOS.map((valor) => ({ valor, rotulo: NOMBRE_DEL_REMEDIO[valor] })),
    leer: ({ remedio }) => remedio,
    poner: (antes, valor) => ({ ...antes, remedio: REMEDIOS.find((uno) => uno === valor) ?? antes.remedio }),
  },
  {
    id: 'salida',
    rotulo: 'Desde dónde sale',
    ayuda: 'Los cien sitios están repartidos en lo que recorre en un paso.',
    clase: 'numero',
    minimo: 1,
    maximo: SALIDAS,
    leer: ({ salida }) => salida + 1,
    poner: (antes, cual) => ({ ...antes, salida: cual - 1 }),
  },
];
