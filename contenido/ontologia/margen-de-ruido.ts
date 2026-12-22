import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'margen-de-ruido',
  nombre: 'margen de ruido',
  ingles: 'noise margin',
  variantes: ['márgenes de ruido', 'noise margin'],
  necesidad:
    'La tensión que sale de una puerta no es la que llega a la siguiente. Hay que saber cuánto puede moverse por el camino antes de que un 1 se lea como otra cosa.',
  definicion:
    'Diferencia entre la peor tensión que una salida garantiza para un valor y la peor que una entrada todavía lee como ese mismo valor. Hay uno para el 0 y otro para el 1.',
  frontera:
    'Sale de las cifras que garantiza el fabricante de cada chip, y cambia de uno a otro. Protege de cada tramo por separado: el ruido que cabe en el margen se borra en la puerta siguiente, y el que no cabe puede convertirse en un bit equivocado que nadie nota.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'puerta-logica',
      vinculo: 'presupone',
      explicacion:
        'Existe porque cada puerta lee una tensión y escribe otra nueva, sin copiar la que le ha llegado.',
    },
    {
      termino: 'bit',
      vinculo: 'presupone',
      explicacion: 'Es lo que permite tratar una tensión, que puede valer cualquier cosa, como un 0 o un 1.',
    },
  ],
  citas: [{ recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.1, figuras 4.1 y 4.2' }],
});
