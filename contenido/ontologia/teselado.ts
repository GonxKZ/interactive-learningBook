import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'teselado',
  nombre: 'teselado',
  ingles: 'tiling',
  variantes: ['tiling', 'cache blocking', 'blocking', 'trabajar por bloques', 'loop tiling'],
  necesidad:
    'Un programa que vuelve muchas veces a los mismos datos los trae cada vez de la memoria si entre medias pasa por demasiados.',
  definicion:
    'Partir unos bucles para acabar todo el trabajo de un trozo pequeño de los datos antes de pasar al siguiente. El trozo se elige de forma que quepa en la caché.',
  frontera:
    'Cambia el orden y deja las mismas operaciones, así que solo vale si pueden hacerse en otro orden. Quita fallos de capacidad. Con los de conflicto puede no servir, y si cada dato se usa una vez no hay nada que ganar.',
  falsosAmigos: [
    {
      palabra: 'bloque',
      idioma: 'es',
      aclaracion:
        'Mucha gente llama bloque a la tesela, y también a la línea de caché. Aquí se dice tesela para que no haya dudas.',
    },
    {
      palabra: 'tesela',
      idioma: 'es',
      aclaracion:
        'En gráficos, un mapa de teselas es un dibujo hecho con piezas repetidas. Aquí es un trozo de los datos con el que se trabaja a la vez.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'localidad',
      vinculo: 'presupone',
      explicacion: 'Lo que se busca es que los usos de un mismo dato queden juntos en el tiempo.',
    },
    {
      termino: 'fallo-de-capacidad',
      vinculo: 'presupone',
      explicacion: 'Son los fallos que quita. Aparecen cuando se tocan más líneas de las que caben.',
    },
  ],
  citas: [
    { recurso: 'mit-6172-2018-lec14', lugar: 'pp. 23 y 24' },
    { recurso: 'csapp3e-2015-waside-cache-blocking', lugar: 'p. 1' },
  ],
});
