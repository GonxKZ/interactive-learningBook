import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'filtro-de-bloom',
  nombre: 'filtro de Bloom',
  ingles: 'Bloom filter',
  variantes: ['filtros de Bloom', 'Bloom'],
  necesidad:
    'Hay que saber si algo está en un conjunto que no cabe en la memoria, y equivocarse de vez en cuando diciendo que sí no hace daño.',
  definicion:
    'Array de bits en el que cada clave pone a uno unos cuantos, los que dice una [[funcion-hash|función hash]]. Si al preguntar por una alguno de los suyos está a cero, no está. Si están todos a uno, quizá.',
  frontera:
    'No guarda las claves, así que no las puede listar. Tampoco se puede borrar ninguna, porque sus bits pueden ser también de otra.',
  falsosAmigos: [
    {
      palabra: 'filtro',
      idioma: 'es',
      aclaracion: 'No quita nada de ningún sitio. Contesta a una pregunta, y quien la hace decide si sigue.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-hash',
      vinculo: 'presupone',
      explicacion: 'Con una mala, las claves comparten bits más de la cuenta y falla más de lo calculado.',
    },
    {
      termino: 'filtro-xor',
      vinculo: 'alternativa-a',
      explicacion: 'Si el conjunto no va a cambiar, falla menos con la misma memoria.',
    },
  ],
  citas: [
    { recurso: 'broder-mitzenmacher-2005-bloom', lugar: 'pp. 2-5' },
    { recurso: 'fan-2014-cuckoo-filter', lugar: '§2.1, p. 2' },
  ],
});
