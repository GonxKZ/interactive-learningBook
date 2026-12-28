import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'combinador',
  nombre: 'combinador',
  ingles: 'combiner',
  variantes: ['combiner', 'función combinadora'],
  necesidad:
    'Al contar palabras salen miles de parejas iguales de cada máquina, y todas cruzarían la red para que las sume otra.',
  definicion:
    'Función que junta en la misma máquina las parejas de una clave antes de mandarlas por la red. Muchas veces es la misma que hace el cálculo final.',
  frontera: 'Solo vale si da igual el orden y da igual juntar por partes. Una suma lo cumple. Una media, no.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'map-reduce',
      vinculo: 'parte-de',
      explicacion: 'Es opcional, y se ejecuta al acabar la primera función.',
    },
  ],
  citas: [{ recurso: '16_pap_2004_dean_ghemawat_mapreduce_osdi', lugar: '§4.3, p. 6' }],
});
