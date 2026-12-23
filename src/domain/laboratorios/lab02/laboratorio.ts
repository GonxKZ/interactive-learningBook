/** Portada del laboratorio 2. La comparten dos equipos, y cada uno pasa sus mesas de `previstas` a `mesas` al entregarlas. */
import type { Laboratorio } from '../nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab02',
  titulo: 'Los núcleos y la memoria',
  resumen:
    'Cómo reparte su trabajo un núcleo, qué adivina, de dónde saca los datos y qué pasa cuando otro núcleo quiere los mismos.',
  mesas: ['canal', 'cache', 'coherencia'],
  previstas: ['orden', 'prediccion', 'fuera-de-orden'],
};

export default portada;
