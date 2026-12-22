import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { ejecucion } from './ejecucion.ts';
import { entrada } from './entrada.ts';
import { agner, amd } from './fuentes.ts';
import { memoria } from './memoria.ts';
import { recorridos } from './recorridos.ts';
import { relaciones } from './relaciones.ts';

const lamina: Lamina = {
  id: 'lam-nucleo-superescalar-zen-4',
  titulo: 'Un núcleo Zen 4 entero',
  pregunta:
    '¿Por dónde pasa una instrucción desde que se leen sus bytes hasta que su resultado es definitivo?',
  omite: [
    'Es un esquema, y los tamaños no guardan proporción. En el chip, las cachés ocupan mucho más que las unidades de sumar.',
    'AMD publica las cantidades y las conexiones principales. No dice cómo es cada circuito por dentro ni en qué sitio del chip está, así que aquí van colocados por lo que hacen.',
    'La guía tampoco dice cuántas macro ops caben en la cola de operaciones.',
    'No salen las tres unidades que llevan a su cola el dato de cada escritura, ni el búfer en el que esperan las escrituras ya retiradas, del que la guía no da el tamaño.',
    'Todo está hecho en un solo cristal de silicio y no se puede separar. Aquí las partes se apartan para verlas.',
    'Dibuja un solo hilo. Con dos, el búfer de reordenación se parte por la mitad y las unidades se comparten.',
    'No sale la L3, que está fuera del núcleo y la comparten ocho.',
    'El predictor está dibujado sin escala. Lo lleno que se ve el búfer en cada paso es un ejemplo, menos cuando llega a las 320 entradas.',
    'Las tres cachés tienen tantas fichas como líneas o entradas, y de lejos se juntan. Cada raya que se ve es una vía.',
  ],
  fuentes: [amd('capítulo 2, pp. 10-46'), agner('§24, pp. 248-253')],
  piezas: [...entrada, ...ejecucion, ...memoria],
  relaciones,
  recorridos,
};

export default lamina;
