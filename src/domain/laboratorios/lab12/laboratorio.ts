/**
 * Portada del laboratorio 12. Solo nombra las mesas que ya existen en esta rama: el registro no admite
 * mesas sin portada ni portadas con mesas que faltan.
 */
import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const laboratorio: Laboratorio = {
  id: 'lab12',
  titulo: 'La GPU por dentro',
  resumen:
    'Cómo se reparten el trabajo los hilos de una GPU, qué los hace esperar y cuánto se puede sacar de ella.',
  mesas: ['envios', 'techo', 'teselas'],
};

export default laboratorio;
