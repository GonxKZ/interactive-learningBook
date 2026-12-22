/** Portada del laboratorio 12. Las mesas de `previstas` ya se pueden citar y llegan en otros cambios. */
import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const laboratorio: Laboratorio = {
  id: 'lab12',
  titulo: 'La GPU por dentro',
  resumen:
    'Cómo avanzan juntos los hilos de una GPU, cómo se reparten su memoria y sus registros, qué los hace esperar y cuánto se puede sacar de ella.',
  mesas: ['bancos', 'accesos', 'ocupacion'],
  previstas: ['simt', 'envios', 'techo', 'teselas'],
};

export default laboratorio;
