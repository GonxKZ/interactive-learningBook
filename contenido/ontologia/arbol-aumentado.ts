import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-aumentado',
  nombre: 'árbol aumentado',
  ingles: 'augmented tree',
  variantes: [
    'árboles aumentados',
    'aumentar un árbol',
    'árbol de estadísticos de orden',
    'order-statistic tree',
  ],
  necesidad:
    'Un árbol de búsqueda contesta si una clave está. Para saber cuántas hay menores que ella habría que contarlas.',
  definicion:
    'Árbol en el que cada nodo guarda algo calculado con lo que cuelga de él, como cuántas claves son. Al insertar, borrar o [[rotacion|girar]] se vuelve a calcular en los nodos que han cambiado.',
  frontera:
    'Solo sirven datos que se puedan sacar de los dos hijos. El tamaño vale. El puesto que ocupa la clave entre todas, no, porque meter una más pequeña cambiaría el de casi todas.',
  falsosAmigos: [
    {
      palabra: 'aumentar',
      idioma: 'es',
      aclaracion: 'Se aumenta lo que guarda cada nodo, y el número de claves sigue siendo el mismo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-binario-de-busqueda',
      vinculo: 'es-un',
      explicacion: 'Se le añade un campo y todo lo demás sigue igual.',
    },
  ],
  citas: [
    { recurso: 'mit-6046j-2015-lec09', lugar: 'pp. 1 y 2' },
    { recurso: 'mit-6006-2020-lec07', lugar: 'pp. 4 y 5' },
  ],
});
