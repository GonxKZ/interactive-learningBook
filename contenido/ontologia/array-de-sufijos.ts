import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'array-de-sufijos',
  nombre: 'array de sufijos',
  ingles: 'suffix array',
  variantes: ['arrays de sufijos', 'tabla de sufijos', 'SA'],
  necesidad:
    'Para encontrar cualquier trozo de un texto sin leerlo entero hace falta tenerlo ordenado, y un texto no se puede ordenar sin deshacerlo.',
  definicion:
    'Las posiciones de un texto, ordenadas como quedarían los finales que empiezan en cada una. Todo trozo del texto es el principio de alguno de esos finales, y los que empiezan igual están seguidos.',
  frontera:
    'Guarda números y no letras, así que hace falta el texto al lado. Si el texto cambia por un sitio hay que rehacerlo.',
  falsosAmigos: [
    {
      palabra: 'sufijo',
      idioma: 'es',
      aclaracion:
        'En gramática es lo que se añade al final de una palabra. Aquí es el texto entero desde una letra hasta acabar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'indice-invertido',
      vinculo: 'alternativa-a',
      explicacion: 'El invertido solo encuentra palabras. Este encuentra cualquier trozo, y ocupa mucho más.',
    },
    {
      termino: 'radix-sort',
      vinculo: 'se-implementa-con',
      explicacion:
        'Ordenar por la primera mitad sin deshacer lo hecho con la segunda es una pasada de radix.',
    },
  ],
  citas: [
    { recurso: 'mit-6851-lec16', lugar: '§4.1, p. 7' },
    { recurso: 'jhu-langmead-2015-sa', lugar: 'pp. 2-4' },
  ],
});
