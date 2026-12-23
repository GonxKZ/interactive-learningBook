import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'peticion-cubierta',
  nombre: 'petición cubierta',
  ingles: 'hedged request',
  variantes: ['peticiones cubiertas', 'hedged request', 'hedged requests'],
  necesidad:
    'Si una copia de los datos está atascada, las otras seguramente no, y esperar a la primera es perder el tiempo.',
  definicion:
    'Petición que se manda a una copia de los datos y, si tarda más de lo normal, también a otra. Se usa la respuesta que llegue antes.',
  frontera:
    'No es un reintento. La primera sigue en marcha y no ha fallado, y las dos pueden acabar haciéndose. Solo vale para lo que se puede hacer dos veces.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cola-de-latencia',
      vinculo: 'presupone',
      explicacion: 'Se manda la segunda cuando la primera está ya entre las lentas.',
    },
    {
      termino: 'peticion-atada',
      vinculo: 'se-distingue-de',
      explicacion: 'En la atada las dos se mandan casi a la vez y los servidores se avisan entre ellos.',
    },
  ],
  citas: [{ recurso: '16_pap_2013_dean_barroso_the_tail_at_scale_cacm', lugar: 'p. 4' }],
});
