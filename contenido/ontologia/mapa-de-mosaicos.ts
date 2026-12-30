import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mapa-de-mosaicos',
  nombre: 'mapa de mosaicos',
  ingles: 'tile map',
  variantes: ['tilemap', 'mapa de teselas', 'tile map'],
  necesidad:
    'Guardar dibujado un nivel de veinte pantallas ocupa más de un megabyte, y casi todo son los mismos ladrillos y la misma hierba.',
  definicion:
    'Una imagen descrita con números. Se guarda un juego de bloques del mismo tamaño, las teselas, y una tabla que dice cuál va en cada sitio.',
  frontera:
    'Ahorra cuando los bloques se repiten. Con una imagen en la que todos los bloques son distintos, la tabla se suma a lo que ya ocupaba el dibujo.',
  falsosAmigos: [
    {
      palabra: 'mosaico',
      idioma: 'es',
      aclaracion:
        'En un mosaico romano cada tesela es una piedra de un solo color. Aquí cada tesela es un dibujo pequeño.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'color-indexado',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es la misma idea a otra escala. En el color indexado, cada número elige un color, y aquí elige un dibujo entero.',
    },
  ],
  citas: [
    {
      recurso: 'commodore-1982-c64-programmers-reference-guide',
      lugar: 'cap. 3, «Character Graphics» y «Programmable Characters»',
    },
  ],
});
