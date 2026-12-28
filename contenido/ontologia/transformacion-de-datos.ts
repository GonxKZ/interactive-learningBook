import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transformacion-de-datos',
  nombre: 'transformación de datos',
  ingles: 'data transform',
  variantes: ['transformaciones de datos', 'data transform'],
  necesidad:
    'Una función miembro que cambia su objeto no dice en ningún sitio qué ha leído ni qué ha escrito. Para probarla, repartirla entre hilos o saber lo que cuesta hay que averiguarlo antes.',
  definicion:
    'Trozo de un programa del que se sabe qué datos entran, cuáles salen y qué relación hay entre unos y otros. Lo que entra y lo que sale suelen ser arrays o tablas enteras.',
  frontera:
    'Puede escribir encima de lo que ha leído, como al mover unas partículas. Lo que no puede es leer o cambiar algo que no esté en su lista.',
  falsosAmigos: [
    {
      palabra: 'transformación',
      idioma: 'es',
      aclaracion:
        'En los gráficos es una matriz que mueve, gira o escala. Mover mil vértices con una es, además, una transformación de datos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-pura',
      vinculo: 'se-distingue-de',
      explicacion: 'Una función pura no cambia nada de fuera. Esta sí puede, si se ha dicho qué.',
    },
  ],
  citas: [
    { recurso: '15_pap_2014_acton_data_oriented_design_cppcon', lugar: 'diap. 29' },
    { recurso: '15_lib_2018_fabian_dodbook_02_relational_databases', lugar: 'Stream Processing' },
  ],
});
