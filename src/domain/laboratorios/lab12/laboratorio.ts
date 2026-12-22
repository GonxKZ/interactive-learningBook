/**
 * Portada del laboratorio 12. Es de `lab12b`, que la completa con sus mesas: esta versión solo nombra
 * las que ya existen en esta rama, porque el registro no admite mesas sin portada ni portadas con
 * mesas que faltan.
 */
import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const laboratorio: Laboratorio = {
  id: 'lab12',
  titulo: 'La GPU por dentro',
  resumen:
    'Cómo avanzan juntos los 32 hilos de un warp y cómo se reparten la memoria compartida y la memoria global.',
  mesas: ['simt', 'bancos', 'accesos'],
};

export default laboratorio;
