import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'monticulo',
  nombre: 'montículo',
  ingles: 'heap',
  variantes: ['montículos', 'montículo binario', 'binary heap', 'heap binario', 'cuaternario'],
  necesidad:
    'Tener los elementos en orden cuesta trabajo cada vez que llega uno, y no tenerlos obliga a buscar el menor entre todos. Hace falta un orden a medias, que se arregle deprisa.',
  definicion:
    'Árbol en el que ningún nodo es mayor que sus hijos, de modo que el menor de todos está arriba. El binario se guarda en un array sin punteros, piso a piso, con los hijos de la casilla i en la 2i + 1 y la 2i + 2.',
  frontera:
    'Solo compara a cada nodo con sus hijos. Entre dos hermanos no dice nada, y el segundo menor puede estar en cualquiera de los dos sitios de debajo de la raíz. No sirve para buscar, y recorrer el array no da los elementos en orden.',
  falsosAmigos: [
    {
      palabra: 'memoria dinámica',
      idioma: 'es',
      aclaracion:
        'En inglés también se llama *heap* a la memoria que da `malloc`. No tiene nada que ver con esto.',
    },
    {
      palabra: 'árbol de búsqueda',
      idioma: 'es',
      aclaracion:
        'Ahí lo de la izquierda es menor y lo de la derecha, mayor. En un montículo los dos lados son iguales.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cola-de-prioridad',
      vinculo: 'se-distingue-de',
      explicacion: 'La cola es lo que se pide y el montículo, una manera de hacerlo.',
    },
    {
      termino: 'array',
      vinculo: 'se-implementa-con',
      explicacion: 'El sitio de cada nodo dice quién es su padre, y no hay que guardar ningún puntero.',
    },
  ],
  citas: [
    { recurso: 'mit-6006-2020-lec08', lugar: 'pp. 3 y 4' },
    { recurso: 'morin-ods-2015', lugar: 'p. 212' },
  ],
});
