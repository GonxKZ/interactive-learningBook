import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aviso-por-flanco',
  nombre: 'aviso por flanco',
  ingles: 'edge-triggered notification',
  variantes: ['avisos por flanco', 'edge-triggered'],
  necesidad:
    'Cuando varios hilos preguntan por los mismos descriptores, repetir cada aviso los despierta para un trabajo que ya está haciendo otro.',
  definicion:
    'Manera de avisar en la que el núcleo habla cuando llega algo nuevo y no vuelve a hacerlo hasta el cambio siguiente, haya leído el programa mucho o poco. En `epoll` se pide con `EPOLLET`.',
  frontera:
    'Un aviso no quiere decir que antes no hubiera nada. Si llegan más bytes a un socket que ya tenía, hay otro aviso. Lo que nunca llega es un recordatorio de los que quedaron sin leer, y por eso hay que leer hasta que la llamada conteste `EAGAIN`.',
  falsosAmigos: [
    {
      palabra: 'edge',
      idioma: 'en',
      aclaracion:
        'En un grafo, *edge* es una arista. Aquí es el flanco de una señal, el momento en que un cable pasa de 0 a 1.',
    },
  ],
  lenguajes: {
    c: { como: 'Se añade `EPOLLET` al registrar el descriptor.', codigo: 'e.events = EPOLLIN | EPOLLET;' },
    cpp: { como: 'Igual que en C, porque se usan las mismas llamadas.' },
    java: { noExiste: '`Selector` no deja pedirlo. Siempre avisa por nivel.' },
    python: { como: 'Con `select.epoll` y la opción `select.EPOLLET`. El módulo `selectors` no lo ofrece.' },
    rust: { como: 'Es como registra los descriptores la crate `mio`, sobre la que está hecho Tokio.' },
    cuda: { noExiste: 'No hay descriptores que vigilar desde la GPU.' },
  },
  vecinos: [
    {
      termino: 'aviso-por-nivel',
      vinculo: 'alternativa-a',
      explicacion: 'Aquel repite el aviso mientras quede algo.',
    },
    {
      termino: 'aviso-de-disponibilidad',
      vinculo: 'es-un',
      explicacion: 'Dice que el descriptor está listo, una vez por cada cambio.',
    },
  ],
  citas: [
    { recurso: 'man-pages-2026-epoll', lugar: '«Level-triggered and edge-triggered»' },
    {
      recurso: '16_gui_1999_kegel_the_c10k_problem',
      lugar: '«2. Serve many clients with each thread…»',
    },
  ],
});
