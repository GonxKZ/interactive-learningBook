/** Portada del laboratorio 12. Las mesas de `previstas` ya se pueden citar y llegan en otros cambios. */
import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const laboratorio: Laboratorio = {
  id: 'lab12',
  titulo: 'La GPU por dentro',
  resumen:
    'Cómo avanzan juntos los 32 hilos de un warp y cómo se reparten la memoria compartida y la memoria global.',
  mesas: ['simt', 'bancos', 'accesos'],
  previstas: ['ocupacion', 'teselas', 'envios', 'techo'],
};

export default laboratorio;
