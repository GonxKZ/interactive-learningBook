import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-retirado',
  nombre: 'objeto retirado',
  ingles: 'retired object',
  variantes: ['objetos retirados', 'retired object', 'retired objects'],
  necesidad:
    'Entre quitar un nodo de una lista compartida y llamar a `delete` puede pasar mucho tiempo. Mientras tanto no está en la lista ni está libre.',
  definicion:
    'Objeto al que ya no se llega desde la estructura y que todavía no se ha liberado, porque algún [[hilo|hilo]] pudo guardar antes su dirección.',
  frontera:
    'Retirarlo no lo borra ni avisa a nadie. Quien tuviera la dirección lo sigue leyendo entero. Se retira una sola vez, y le toca a quien lo quitó de la estructura.',
  falsosAmigos: [
    {
      palabra: 'retirar',
      idioma: 'es',
      aclaracion:
        'El procesador también retira instrucciones, y es otra cosa. Las da por definitivas cuando ya no se van a deshacer.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'uso-tras-liberar',
      vinculo: 'presupone',
      explicacion: 'Se retira, en vez de liberar enseguida, para no provocar uno.',
    },
    {
      termino: 'retiro',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que hace un núcleo con las instrucciones que ha terminado.',
    },
  ],
  citas: [
    { recurso: 'wg21-2023-p2530r3', lugar: '§2, p. 4' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.11.3.1, párrs. 4 y 5' },
    { recurso: 'fraser-2004-epoch', lugar: '§5.2.3, p. 80' },
  ],
});
