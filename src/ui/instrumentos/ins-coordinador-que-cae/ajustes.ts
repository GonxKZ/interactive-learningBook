/** Cuándo se apaga Madrid, y si Fráncfort va a decir que sí. */
import { DURA } from '#dominio/instrumentos/ins-coordinador-que-cae/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-coordinador-que-cae/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'apagon',
    rotulo: 'Madrid se apaga en el milisegundo',
    ayuda: 'En el tope no se apaga.',
    minimo: 0,
    maximo: DURA,
    escribir: (ms) => (ms === DURA ? 'nunca' : String(ms)),
    leer: ({ apagon }) => apagon,
    poner: (configuracion, apagon) => ({ ...configuracion, apagon }),
  },
  {
    clase: 'activar',
    id: 'francfort',
    rotulo: 'Fráncfort puede confirmar',
    leer: ({ francfortPuede }) => francfortPuede,
    poner: (configuracion, francfortPuede) => ({ ...configuracion, francfortPuede }),
  },
];

export const ajustables = ['se-apaga-madrid'];
