import type { Laboratorio } from '../nucleo/motor.ts';

const laboratorio: Laboratorio = {
  id: 'lab02',
  titulo: 'Los núcleos y la memoria',
  resumen:
    'Cómo reparte su trabajo un núcleo, qué adivina, de dónde saca los datos y qué pasa cuando otro núcleo quiere los mismos.',
  mesas: ['cache', 'coherencia', 'orden'],
  previstas: ['canal', 'prediccion', 'fuera-de-orden'],
};

export default laboratorio;
