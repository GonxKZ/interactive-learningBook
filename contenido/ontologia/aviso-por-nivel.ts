import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aviso-por-nivel',
  nombre: 'aviso por nivel',
  ingles: 'level-triggered notification',
  variantes: ['avisos por nivel', 'level-triggered'],
  necesidad:
    'Si el programa lee solo una parte de lo que ha llegado, hay que decidir si el núcleo se lo recuerda la próxima vez que pregunte.',
  definicion:
    'Manera de avisar en la que el núcleo repite el aviso cada vez que se le pregunta mientras el descriptor siga listo. Es la de `poll` y la de `epoll` si no se pide otra cosa.',
  frontera:
    'También repite lo que el programa no puede resolver. Si `accept` falla porque no quedan descriptores, la conexión sigue en la puerta, el aviso vuelve al instante y el servidor da vueltas sin hacer nada.',
  falsosAmigos: [
    {
      palabra: 'nivel',
      idioma: 'es',
      aclaracion:
        'Viene de los circuitos, donde es el valor de un cable, 0 o 1. No tiene que ver con los niveles de privilegio ni con los de una caché.',
    },
  ],
  lenguajes: {
    c: { como: 'Es lo que hacen `poll` y `epoll` sin más opciones.', codigo: 'e.events = EPOLLIN;' },
    cpp: { como: 'Igual que en C, porque se usan las mismas llamadas.' },
    java: {
      como: '`Selector` se porta así. Si quedan bytes sin leer, el siguiente `select` vuelve a contar con ese canal.',
    },
    python: { como: 'Es lo que hacen el módulo `selectors` y `select.epoll` si no se dice otra cosa.' },
    rust: {
      como: 'La biblioteca estándar no tiene ninguno de los dos. Con la crate `libc` se llama a `epoll` como en C.',
    },
    cuda: { noExiste: 'No hay descriptores que vigilar desde la GPU.' },
  },
  vecinos: [
    {
      termino: 'aviso-por-flanco',
      vinculo: 'alternativa-a',
      explicacion: 'Aquel avisa una vez por cada cambio y no lo repite.',
    },
    {
      termino: 'aviso-de-disponibilidad',
      vinculo: 'es-un',
      explicacion: 'Dice que el descriptor está listo, y lo dice todas las veces.',
    },
  ],
  citas: [
    { recurso: 'man-pages-2026-epoll', lugar: '«Level-triggered and edge-triggered»' },
    {
      recurso: '16_gui_1999_kegel_the_c10k_problem',
      lugar: '«1. Serve many clients with each thread…»',
    },
  ],
});
