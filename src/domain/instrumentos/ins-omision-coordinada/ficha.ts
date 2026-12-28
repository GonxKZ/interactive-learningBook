import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-omision-coordinada',
  titulo: 'Un cliente que mide y un servidor que se para',
  resumen:
    'Un servidor atiende las peticiones de una en una y en algún momento se queda parado. El cliente apunta lo que tarda cada una, y lo que apunta depende de si espera la respuesta antes de volver a pedir.',
  representa: [
    'La cola del servidor, y lo que espera cada petición detrás de las que han llegado antes.',
    'Las peticiones que un cliente que espera deja de hacer.',
    'Los percentiles calculados con lo que ha apuntado cada cliente.',
  ],
  omite: [
    'La red. La petición llega en cuanto sale, y la respuesta también.',
    'Que cada petición cueste distinto. Aquí todas cuestan lo mismo, para que lo único raro sea la parada.',
    'Los clientes que se cansan y vuelven a pedir, que en un servicio de verdad empeoran la cola.',
    'Treinta peticiones son muy pocas para un p99. Por eso se mira el p90.',
  ],
  fuentes: [
    {
      recurso: '16_pap_2013_dean_barroso_the_tail_at_scale_cacm',
      lugar: 'p. 76, las causas de la variación',
    },
  ],
};
