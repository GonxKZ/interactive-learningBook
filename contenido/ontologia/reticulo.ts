import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reticulo',
  nombre: 'retículo',
  ingles: 'lattice',
  variantes: ['retículos', 'lattices'],
  necesidad:
    'Un análisis tiene que comparar lo que sabe con lo que sabía, y juntar lo que le llega por dos caminos. Hace falta una idea de «más» y otra de «juntar» que sirvan para conjuntos, para números y para lo que se quiera apuntar.',
  definicion:
    'Un conjunto con un orden en el que cada dos elementos tienen uno que es el más bajo de los que están por encima de los dos, y otro que es el más alto de los que están por debajo.',
  frontera:
    'No todos los elementos se pueden comparar. `{a}` y `{b}` no están uno por encima del otro. Que dos tengan siempre dónde juntarse no asegura que se pueda dejar de subir. Para eso hace falta que la altura sea finita.',
  falsosAmigos: [
    {
      palabra: 'lattice',
      idioma: 'en',
      aclaracion:
        'En otras partes de las matemáticas es una red de puntos regular, como la de un cristal. Es otra cosa con el mismo nombre, y en español también se le dice retículo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'analisis-de-flujo-de-datos',
      vinculo: 'parte-de',
      explicacion: 'Lo que se puede saber en cada punto forma uno.',
    },
  ],
  citas: [{ recurso: '06-2026-moller-schwartzbach-static-program-analysis', lugar: 'cap. 4' }],
});
