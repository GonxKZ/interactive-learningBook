import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'impulso-secuencial',
  nombre: 'impulsos secuenciales',
  ingles: 'sequential impulses',
  variantes: ['impulso secuencial', 'sequential impulse'],
  necesidad:
    'Los contactos de una pila se estorban unos a otros, y resolverlos todos a la vez cuesta demasiado para hacerlo sesenta veces por segundo.',
  definicion:
    'Método que resuelve las restricciones de una en una, como si cada una estuviera sola, y repite la pasada unas cuantas veces. Cada una cambia las velocidades que se encuentra la siguiente.',
  frontera:
    'Se acerca a la solución exacta y casi nunca llega. Lo que falta al parar se queda en las velocidades y se ve como cuerpos que se hunden. No obliga a acotar bien, y si se acota cada golpe en lugar de la suma, repetir no sirve de nada.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arranque-en-caliente',
      vinculo: 'se-distingue-de',
      explicacion:
        'El arranque en caliente es un punto de partida mejor para las vueltas. El método es el mismo.',
    },
  ],
  citas: [{ recurso: '15_pap_2006_catto_sequential_impulses_gdc', lugar: 'pp. 26–32' }],
});
