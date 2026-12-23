import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ventana-de-congestion',
  nombre: 'ventana de congestión',
  ingles: 'congestion window',
  variantes: ['cwnd', 'congestion window'],
  necesidad:
    'El otro lado dice cuánto le cabe, y nadie dice cuánto cabe en los routers que hay en medio. Quien envía necesita un límite propio para no hundirlos.',
  definicion:
    'Límite que se pone quien envía por TCP a los datos que tiene por el camino sin confirmar. Sube mientras llegan confirmaciones y baja cuando se pierde algo.',
  frontera:
    'Es una suposición sobre la red que se va corrigiendo, y puede estar lejos de la verdad. Tampoco manda sola, porque en cada momento vale la menor entre ella y la ventana de recepción.',
  falsosAmigos: [
    {
      palabra: 'window',
      idioma: 'en',
      aclaracion:
        'A secas suele ser la que anuncia quien recibe, que viaja en cada paquete. La de congestión no viaja en ninguno.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se lee con `TCP_INFO`, en segmentos. No se puede fijar desde el programa.',
      codigo: 'getsockopt(s, IPPROTO_TCP, TCP_INFO, &t, &n);  // t.tcpi_snd_cwnd',
    },
    cpp: { como: 'Igual que en C.' },
    java: { noExiste: 'La biblioteca estándar no la enseña. Se mira desde fuera, con `ss --tcp --info`.' },
    python: { como: 'Está entre los bytes que devuelve `getsockopt` con `socket.TCP_INFO`.' },
    rust: { como: 'Con la crate `libc`, igual que en C.' },
    cuda: { noExiste: 'CUDA no tiene llamadas de red.' },
  },
  vecinos: [
    {
      termino: 'arranque-lento',
      vinculo: 'presupone',
      explicacion: 'Es la manera en que crece al principio.',
    },
    {
      termino: 'producto-ancho-de-banda-retardo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Ese producto dice cuánto cabe en el camino. La ventana es cuánto se atreve a meter quien envía.',
    },
  ],
  citas: [
    { recurso: 'allman-2009-rfc5681-tcp-congestion-control', lugar: '§2 y §3.1' },
    { recurso: '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp', lugar: '«Slow-Start»' },
  ],
});
