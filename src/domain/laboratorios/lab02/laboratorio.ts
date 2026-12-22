import type { Laboratorio } from '../nucleo/motor.ts';

const laboratorio: Laboratorio = {
  id: 'lab02',
  titulo: 'La memoria que ven los núcleos',
  resumen:
    'Entre un núcleo y sus datos hay copias, y cada copia tiene sus reglas. Aquí se ve qué guarda una caché, cuándo falla, qué se dicen varias cachés para que nadie lea un valor viejo y por qué, aun así, dos núcleos pueden no ver lo mismo.',
  mesas: ['cache', 'coherencia', 'orden'],
  previstas: ['canal', 'prediccion', 'fuera-de-orden'],
};

export default laboratorio;
