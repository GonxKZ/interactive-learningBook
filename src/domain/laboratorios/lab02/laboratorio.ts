/** Portada del laboratorio 2. La comparten dos equipos, y cada uno pasa sus mesas de `previstas` a `mesas` al entregarlas. */
import type { Laboratorio } from '../nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab02',
  titulo: 'Un núcleo por dentro',
  resumen:
    'Qué hace un procesador con un programa: cómo reparte el trabajo, qué adivina, qué adelanta y cuánto espera a la memoria.',
  mesas: ['canal'],
  previstas: ['prediccion', 'fuera-de-orden', 'cache', 'coherencia', 'orden'],
};

export default portada;
