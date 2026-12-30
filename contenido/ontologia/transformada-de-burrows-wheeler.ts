import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transformada-de-burrows-wheeler',
  nombre: 'transformada de Burrows-Wheeler',
  ingles: 'Burrows–Wheeler transform',
  variantes: ['BWT', 'transformada de Burrows y Wheeler'],
  necesidad:
    'Un compresor aprovecha que las letras iguales estén juntas, y en un texto corriente no lo están.',
  definicion:
    'La última columna de todas las vueltas de un texto puestas en orden. Tiene las mismas letras, cada una colocada según lo que viene detrás de ella, y a partir de ella sola se recupera el texto.',
  frontera:
    'No comprime nada, porque salen tantas letras como entran. Las deja más juntas para el que comprime después.',
  falsosAmigos: [
    {
      palabra: 'transformada',
      idioma: 'es',
      aclaracion: 'No tiene que ver con la de Fourier. Aquí las letras solo cambian de sitio.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'array-de-sufijos',
      vinculo: 'se-implementa-con',
      explicacion: 'La letra de cada fila es la que va delante del final de ese puesto.',
    },
  ],
  citas: [{ recurso: 'jhu-langmead-2015-bwt', lugar: 'pp. 2-7' }],
});
