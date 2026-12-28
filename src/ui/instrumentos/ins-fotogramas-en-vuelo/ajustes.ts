/** Cuántos se permiten en vuelo y lo que tarda cada una. */
import { MAXIMO_EN_VUELO } from '#dominio/instrumentos/ins-fotogramas-en-vuelo/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-fotogramas-en-vuelo/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const EN_VUELO = Array.from({ length: MAXIMO_EN_VUELO }, (_, cual) => cual + 1);

const loQueTarda = (cual: 'cpu' | 'gpu'): Ajuste<Configuracion> => ({
  clase: 'numero',
  id: cual,
  rotulo: `Lo que tarda la ${cual.toUpperCase()}`,
  minimo: 2,
  maximo: 20,
  escribir: (valor) => `${String(valor)} ms`,
  leer: (configuracion) => configuracion[cual],
  poner: (configuracion, valor) => ({ ...configuracion, [cual]: valor }),
});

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
  loQueTarda('cpu'),
  loQueTarda('gpu'),
  {
    clase: 'activar',
    id: 'tropieza',
    rotulo: 'La CPU se atasca 24 ms con el quinto',
    ayuda: 'Se nota al salir el quinto. Al final, las tres cuentas son ya las del octavo.',
    leer: ({ tropieza }) => tropieza,
    poner: (configuracion, tropieza) => ({ ...configuracion, tropieza }),
  },
];

export const ajustables = ['dos-en-vuelo'];
