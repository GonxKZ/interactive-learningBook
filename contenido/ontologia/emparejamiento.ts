import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'emparejamiento',
  nombre: 'emparejamiento',
  ingles: 'matching',
  variantes: ['emparejamientos', 'matching', 'emparejamiento bipartito'],
  necesidad:
    'Hay personas y turnos, cada una puede hacer solo algunos, y hay que cubrir todos los que se pueda.',
  definicion: 'Un grupo de aristas de un grafo en el que ningún vértice está en más de una.',
  frontera:
    'Que no se pueda añadir ninguna arista más no quiere decir que sea el mayor posible. A veces hay que deshacer una pareja para hacer dos.',
  falsosAmigos: [
    {
      palabra: 'coincidencia',
      idioma: 'es',
      aclaracion: 'Encontrar un patrón en un texto también se llama «matching» en inglés.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo',
      vinculo: 'parte-de',
      explicacion: 'Son algunas de sus aristas.',
    },
    {
      termino: 'flujo-maximo',
      vinculo: 'se-implementa-con',
      explicacion: 'El mayor se encuentra mandando un litro por cada pareja.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch07',
      lugar: 'p. 219',
    },
  ],
});
