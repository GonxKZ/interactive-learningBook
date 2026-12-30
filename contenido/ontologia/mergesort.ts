import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mergesort',
  nombre: 'mergesort',
  ingles: 'mergesort',
  variantes: ['ordenación por mezcla', 'merge sort', 'mergesorts'],
  necesidad:
    'Meter cada número en su sitio obliga a mover todos los que van detrás, y con muchos números eso no se acaba nunca.',
  definicion:
    'Manera de ordenar que parte la lista en dos, ordena cada mitad y después las junta mirando siempre el primero de cada una.',
  frontera:
    'Necesita otro sitio del mismo tamaño para ir dejando lo que junta. A cambio lee y escribe la memoria seguida, y conserva el orden de los que empatan.',
  falsosAmigos: [
    {
      palabra: 'merge',
      idioma: 'en',
      aclaracion:
        'En una herramienta de versiones, juntar los cambios de dos ramas. Aquí, juntar dos listas que ya están en orden.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recursion',
      vinculo: 'presupone',
      explicacion: 'Cada mitad se ordena de la misma manera.',
    },
    {
      termino: 'quicksort',
      vinculo: 'se-distingue-de',
      explicacion: 'Quicksort reparte antes y no tiene nada que juntar después.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch02',
      lugar: 'pp. 60 y 61',
    },
  ],
});
