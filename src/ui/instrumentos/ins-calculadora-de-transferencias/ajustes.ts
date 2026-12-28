/** Lo que se cambia en el ejercicio: en cuántos trozos se parte lo que hay que llevar, y si se copia mientras se calcula. */
import { lotesDe } from '#dominio/instrumentos/ins-calculadora-de-transferencias/motor.ts';
import { tamano } from '#dominio/instrumentos/ins-calculadora-de-transferencias/textos.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-calculadora-de-transferencias/tipos.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const KIB = 1024;
const TOTAL = 16 * KIB * KIB;
/** De uno que lo lleva todo a sesenta y cuatro pequeños. */
const LOTES = [1, 2, 4, 8, 16, 32, 64].map((cuantos) => TOTAL / cuantos);

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'lote',
    rotulo: 'Lo que lleva cada envío',
    opciones: LOTES.map((lote) => ({ valor: String(lote), rotulo: tamano(lote) })),
    leer: ({ lote }) => String(lote),
    poner: (configuracion, valor) => ({ ...configuracion, lote: Number(valor) }),
  },
  {
    clase: 'activar',
    id: 'solapar',
    rotulo: 'Copiar mientras se calcula',
    // Con un solo lote no hay nada que hacer a la vez.
    disponible: (configuracion) => lotesDe(configuracion) > 1,
    leer: ({ solapar }) => solapar,
    poner: (configuracion, solapar) => ({ ...configuracion, solapar }),
  },
];

export const ajustables = ['lote-que-compensa'];
