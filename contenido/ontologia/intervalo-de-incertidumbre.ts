import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'intervalo-de-incertidumbre',
  nombre: 'intervalo de incertidumbre',
  ingles: 'uncertainty interval',
  variantes: ['intervalos de incertidumbre', 'uncertainty interval', 'uncertainty window'],
  necesidad:
    'Una transacción encuentra un valor con una marca algo mayor que la suya, y no puede saber si se escribió después o si es que el otro reloj va adelantado.',
  definicion:
    'Tiempo que va desde la marca de una transacción hasta esa marca más la diferencia máxima que se admite entre relojes. Lo que se encuentre dentro se trata como si fuera de antes.',
  frontera:
    'Solo sirve si ningún par de relojes se separa más de ese máximo. Cuanto mayor se ponga, más transacciones encuentran algo dentro y más tienen que repetirse.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reloj-hibrido-logico',
      vinculo: 'presupone',
      explicacion: 'Las marcas que se comparan salen de relojes de este tipo.',
    },
    {
      termino: 'truetime',
      vinculo: 'alternativa-a',
      explicacion: 'Spanner espera al escribir para que quien lea no tenga dudas.',
    },
  ],
  citas: [{ recurso: '16_pap_2020_taft_cockroachdb_geo_distributed_sql_sigmod', lugar: '§4.2, pp. 7-8' }],
});
