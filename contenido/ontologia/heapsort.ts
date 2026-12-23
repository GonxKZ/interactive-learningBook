import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'heapsort',
  nombre: 'heapsort',
  ingles: 'heapsort',
  variantes: ['ordenación por montículo', 'heap sort', 'Heap Sort'],
  necesidad:
    'Cualquier cola de prioridad ordena. Se meten todos y se van sacando. Pero así hacen falta dos sitios, el del array y el de la cola.',
  definicion:
    'Manera de ordenar un array convirtiéndolo en un [[monticulo|montículo]] con el mayor arriba, y sacándolos uno a uno. Al encoger, el montículo deja libre la última casilla, y ahí va el que acaba de salir.',
  frontera:
    'No usa más memoria que el propio array, y en el peor caso tarda como en los demás. No conserva el orden en que estaban los iguales, y salta tanto por la memoria que con muchos datos suele perder contra otros que hacen más comparaciones.',
  falsosAmigos: [
    {
      palabra: 'mergesort',
      idioma: 'en',
      aclaracion:
        'Ordena juntando trozos ya ordenados. Conserva el orden de los iguales y necesita otro sitio.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'monticulo', vinculo: 'presupone', explicacion: 'Es un montículo que se va vaciando.' },
  ],
  citas: [{ recurso: 'mit-6006-2020-lec08', lugar: 'p. 5' }],
});
