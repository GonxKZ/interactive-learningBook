import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recogida-y-dispersion',
  nombre: 'recogida y dispersión',
  ingles: 'gather and scatter',
  variantes: ['gather', 'scatter', 'gather y scatter', 'lectura por índices'],
  necesidad:
    'Una lectura vectorial normal coge números que están seguidos en la memoria. Muchos programas los tienen repartidos, y saben dónde está cada uno por una lista de índices.',
  definicion:
    'Leer con una sola instrucción un número para cada [[carril]], cada uno de la dirección que diga su índice. La dispersión hace lo mismo al escribir.',
  frontera:
    'Es una instrucción, y no es una sola lectura. El procesador va a la memoria una vez por cada carril, o casi, así que lo que se ahorra es poco.',
  falsosAmigos: [
    {
      palabra: 'gather',
      idioma: 'en',
      aclaracion: 'En MPI y en otras bibliotecas es juntar en un proceso los datos que tienen los demás.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'carril', vinculo: 'presupone', explicacion: 'Cada uno lleva su índice.' },
    {
      termino: 'soa',
      vinculo: 'alternativa-a',
      explicacion: 'Si los datos se guardan seguidos, no hay nada que recoger.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-ispc-perfguide', lugar: '«Understanding Gather and Scatter»' },
    { recurso: 'agner-fog-2025-instruction-tables', lugar: '«AMD Zen 4», pág. 138' },
  ],
});
