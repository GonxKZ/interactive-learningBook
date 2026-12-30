import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Los tiempos son los de `cuenta.py`, 28 ms de ida, 40 de página y 20 de estilos, sin TLS. */
const secuencia: Secuencia = {
  id: 'sec-dos-peticiones-en-tuberia',
  titulo: 'Una página y sus estilos, pedidos en tubería',
  unidadDeTiempo: 'ms',
  participantes: [
    {
      id: 'navegador',
      nombre: 'Navegador',
      queEs: 'Quiere la página y su hoja de estilos, y las pide seguidas.',
    },
    {
      id: 'servidor',
      nombre: 'Servidor',
      queEs: 'Puede preparar las dos a la vez, y tiene que mandarlas en el orden en que se pidieron.',
    },
  ],
  intercambios: [
    {
      id: 'syn',
      de: 'navegador',
      a: 'servidor',
      sale: 0,
      llega: 28,
      texto: 'SYN',
      explicacion: 'Todavía no hay conexión. Esta ida y vuelta se paga una vez.',
    },
    {
      id: 'syn-ack',
      de: 'servidor',
      a: 'navegador',
      sale: 28,
      llega: 56,
      texto: 'SYN-ACK',
      explicacion: 'La conexión ya se puede usar.',
    },
    {
      id: 'peticiones',
      de: 'navegador',
      a: 'servidor',
      sale: 56,
      llega: 84,
      texto: 'GET página y GET estilos',
      explicacion: 'Las dos van en el mismo envío. Sin tubería, la segunda saldría en el milisegundo 152.',
    },
    {
      id: 'pagina',
      de: 'servidor',
      a: 'navegador',
      sale: 124,
      llega: 152,
      texto: 'página',
      explicacion: 'Se pidió primero y sale primero.',
    },
    {
      id: 'estilos',
      de: 'servidor',
      a: 'navegador',
      sale: 124,
      llega: 152,
      texto: 'estilos',
      explicacion: 'Sale detrás de la página, en la misma ráfaga. Estaba lista desde el milisegundo 104.',
    },
  ],
  actividades: [
    {
      id: 'prepara-pagina',
      de: 'servidor',
      desde: 84,
      hasta: 124,
      texto: 'prepara la página',
      explicacion: 'Tarda 40 ms.',
      espera: false,
    },
    {
      id: 'prepara-estilos',
      de: 'servidor',
      desde: 84,
      hasta: 104,
      texto: 'prepara los estilos',
      explicacion: 'Tarda 20 ms, a la vez que la página.',
      espera: false,
    },
    {
      id: 'guarda-estilos',
      de: 'servidor',
      desde: 104,
      hasta: 124,
      texto: 'estilos en espera',
      explicacion:
        'La respuesta está terminada y ocupa memoria. No puede salir, porque el navegador la tomaría por la página.',
      espera: true,
    },
  ],
  citas: [
    { recurso: '16_lib_2013_grigorik_hpbn_11_http1x', lugar: '«HTTP Pipelining»' },
    { recurso: 'fielding-2022-rfc9112-http11', lugar: '§9.3.2' },
  ],
};

export default secuencia;
