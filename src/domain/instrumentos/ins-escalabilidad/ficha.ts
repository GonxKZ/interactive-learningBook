import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-escalabilidad',
  titulo: 'Un hilo más',
  resumen:
    'Se ponen hilos de uno en uno, y a cada pedido se le suma lo que espera por turno y lo que cuesta ponerse de acuerdo. Con los números de un programa de verdad se puede ajustar la curva a lo que se ha medido.',
  representa: [
    'La ley de Amdahl, cuando ponerse de acuerdo no cuesta nada.',
    'La ley de Gustafson, cuando cada hilo trae su propio trabajo.',
    'La ley universal de escalabilidad, y sus dos números sacados de unas medidas por mínimos cuadrados.',
  ],
  omite: [
    'De dónde sale cada coste. El cerrojo o la línea de caché que lo causan no están.',
    'Que dos hilos puedan compartir un núcleo. Aquí cada uno tiene el suyo.',
    'Que lo medido cambie de una vez a otra. Cada punto es la mediana de muchas tandas, y se toma como si fuera exacto.',
  ],
  fuentes: [
    { recurso: 'gunther-2008-usl', lugar: '§2.1 a §2.3, pp. 2 y 3' },
    { recurso: 'gustafson-1988-amdahl', lugar: '«The expression and graph…» y «As a first approximation…»' },
  ],
};
