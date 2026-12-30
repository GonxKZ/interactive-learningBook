/** Cuántos fotogramas se permiten en vuelo, y si un hilo se equivoca de etiqueta. */
import { MAXIMO_EN_VUELO } from '#dominio/instrumentos/ins-monton-etiquetado/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-monton-etiquetado/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const EN_VUELO = Array.from({ length: MAXIMO_EN_VUELO }, (_, cual) => cual + 1);

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'en-vuelo',
    rotulo: 'En vuelo, como mucho',
    opciones: EN_VUELO.map((cuantos) => ({ valor: String(cuantos), rotulo: String(cuantos) })),
    leer: ({ enVuelo }) => String(enVuelo),
    poner: (configuracion, valor) => ({
      ...configuracion,
      enVuelo: EN_VUELO.find((cuantos) => String(cuantos) === valor) ?? configuracion.enVuelo,
    }),
  },
  {
    clase: 'activar',
    id: 'despiste',
    rotulo: 'Un hilo se equivoca de etiqueta',
    ayuda: 'Con uno solo en vuelo no hay con quién confundirse.',
    disponible: ({ enVuelo }) => enVuelo > 1,
    leer: ({ despiste }) => despiste,
    poner: (configuracion, despiste) => ({ ...configuracion, despiste }),
  },
];

export const ajustables = ['tres-en-vuelo'];
