import type { Laboratorio } from '../nucleo/motor.ts';

const laboratorio: Laboratorio = {
  id: 'lab02',
  titulo: 'La memoria que ven los núcleos',
  resumen:
    'Entre un núcleo y sus datos hay copias, y cada copia tiene sus reglas. Aquí se ve qué guarda una caché, cuándo falla y por qué el orden en que se leen los datos cambia lo que tarda un programa.',
  mesas: ['cache'],
  previstas: ['coherencia', 'orden', 'canal', 'prediccion', 'fuera-de-orden'],
};

export default laboratorio;
