/** Un tiempo que se pasa a otra unidad de seis maneras, una detrás de otra. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { MANERAS } from './estado.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { loQueSale } from './reglas.ts';
import { codigoDe, narrar } from './textos.ts';

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-unidades-chrono',
  iniciar: ({ cuenta, de, a }) => ({ cuenta, de, a, probadas: 0 }),
  reducir: (estado) => {
    const manera = MANERAS[estado.probadas];
    if (manera === undefined) return { estado, sucesos: [{ tipo: 'acabado' }] };
    const { cuenta, de, a } = estado;
    return {
      estado: { ...estado, probadas: estado.probadas + 1 },
      sucesos: [{ tipo: 'probada', manera, tiempo: { cuenta, de, a }, sale: loQueSale(manera, estado) }],
    };
  },
  siguiente: ({ probadas }) => (probadas < MANERAS.length ? { tipo: 'probar' } : null),
  describir: (_, estado) => {
    const manera = MANERAS[estado.probadas];
    return manera === undefined ? 'No queda ninguna' : `Se prueba \`${codigoDe(manera, estado)}\``;
  },
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'la cuenta es un número entero que cabe',
      seCumple: ({ cuenta }) => Number.isSafeInteger(cuenta),
    },
    {
      nombre: 'nunca se prueban más de seis',
      seCumple: ({ probadas }) => probadas >= 0 && probadas <= MANERAS.length,
    },
  ],
};
