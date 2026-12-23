import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cola-de-latencia',
  nombre: 'cola de latencias',
  ingles: 'latency tail',
  variantes: ['cola de latencia', 'colas de latencia', 'tail latency'],
  necesidad:
    'Con una media de 10 ms puede haber gente que espere un segundo todos los días, y la media no la enseña.',
  definicion:
    'Las peticiones más lentas de un servicio, las que quedan al final cuando se ordenan todas por lo que han tardado. Se mira con percentiles, como el 99 o el 99,9.',
  frontera:
    'Se llama así por la forma de la gráfica, que hacia la derecha se alarga y se queda muy baja. La cola en la que se espera turno es otra, aunque a menudo sea la causa de esta.',
  falsosAmigos: [
    {
      palabra: 'queue',
      idioma: 'en',
      aclaracion: 'También se dice cola en español, y es la otra, la de esperar turno.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'parte-de',
      explicacion: 'Es el final de la distribución de latencias, y la media está muy lejos de él.',
    },
  ],
  citas: [
    { recurso: '16_pap_2013_dean_barroso_the_tail_at_scale_cacm', lugar: 'p. 1' },
    { recurso: '16_pap_2013_dean_barroso_the_tail_at_scale_cacm', lugar: 'p. 3' },
  ],
});
