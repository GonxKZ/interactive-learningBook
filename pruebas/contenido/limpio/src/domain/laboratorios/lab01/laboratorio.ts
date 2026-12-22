import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

/** La portada del laboratorio: su título, su resumen y el orden de sus mesas. */
export default {
  id: 'lab01',
  titulo: 'Una caché pequeña',
  resumen: 'Aciertos y fallos en una caché de cuatro líneas.',
  mesas: ['cache'],
} satisfies Laboratorio;
