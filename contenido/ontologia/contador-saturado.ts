import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contador-saturado',
  nombre: 'contador saturado',
  ingles: 'saturating counter',
  variantes: ['saturating counter', 'contador de dos bits', 'bimodal'],
  necesidad:
    'Recordar solo la última vez hace cambiar de opinión por una excepción, y en cada bucle se paga dos veces.',
  definicion:
    'Contador que sube y baja entre dos extremos y se queda en ellos sin dar la vuelta. En un predictor de dos bits va de 0 a 3, sube cuando el salto se toma, baja cuando no, y con 2 o 3 se apuesta que sí.',
  frontera:
    'Aprende hacia qué lado se inclina un salto. No aprende un orden, ni siquiera el de uno que se toma una vez sí y otra no.',
  falsosAmigos: [
    {
      palabra: 'contador',
      idioma: 'es',
      aclaracion: 'Un contador corriente, al pasar de su máximo, vuelve a cero. Este se queda en el máximo.',
    },
    {
      palabra: 'saturado',
      idioma: 'es',
      aclaracion:
        'El contador que ha llegado a un extremo sigue funcionando. Solo le costará más cambiar de opinión.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'prediccion-de-saltos',
      vinculo: 'parte-de',
      explicacion: 'Es la pieza que guarda lo aprendido en casi todas las tablas de un predictor.',
    },
  ],
  citas: [
    { recurso: 'mutlu-eth-2022-lec18-branch-prediction', lugar: 'pp. 23 a 27' },
    { recurso: 'danluu-2017-branch-prediction', lugar: '«Two-bit»' },
  ],
});
