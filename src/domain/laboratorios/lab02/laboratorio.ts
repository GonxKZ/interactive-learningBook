/** Portada del laboratorio 2. La comparten dos equipos: cada uno añade sus mesas a la lista. */
import type { Laboratorio } from '../nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab02',
  titulo: 'Un núcleo por dentro',
  resumen:
    'Qué hace un procesador con un programa: cómo reparte el trabajo, qué adivina, qué adelanta y cuánto espera a la memoria.',
  mesas: ['canal', 'prediccion', 'fuera-de-orden'],
};

export default portada;
