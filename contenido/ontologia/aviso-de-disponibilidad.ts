import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aviso-de-disponibilidad',
  nombre: 'aviso de disponibilidad',
  ingles: 'readiness notification',
  variantes: ['avisos de disponibilidad', 'readiness notification'],
  necesidad:
    'Un hilo que atiende a muchos clientes no puede llamar a `read` a ciegas, porque si ese cliente está callado se queda dormido. Necesita saber antes en cuál hay algo.',
  definicion:
    'Mensaje del núcleo que dice que una operación sobre un descriptor se puede hacer ya sin esperar. La operación la hace después el programa, con otra llamada. En Linux lo dan `poll` y `epoll`.',
  frontera:
    'Es una pista. Entre el aviso y la llamada otro hilo puede haberse llevado los datos, y por eso se usa con descriptores que no bloquean. Con archivos corrientes no sirve, porque se consideran siempre listos aunque haya que esperar al disco.',
  falsosAmigos: [
    {
      palabra: 'interrupción',
      idioma: 'es',
      aclaracion:
        'El programa no se interrumpe. Pregunta y, si no hay nada, se queda dormido dentro de la llamada hasta que lo haya.',
    },
  ],
  lenguajes: {
    c: {
      como: '`poll` es de POSIX y `epoll`, de Linux. En los BSD y en macOS está `kqueue`.',
      codigo: 'int n = epoll_wait(vigia, listos, 32, -1);',
    },
    cpp: { como: 'Con las llamadas del sistema, o dentro de una biblioteca como Asio, que lo esconde.' },
    java: {
      como: 'La clase `Selector`, de `java.nio.channels`. En Linux usa `epoll` por debajo.',
      codigo: 'int n = selector.select();',
    },
    python: {
      como: 'El módulo `selectors` elige la mejor manera de cada sistema, y sobre él se apoya `asyncio` en Unix.',
      codigo: 'for clave, _ in selector.select():\n    atender(clave.fileobj)',
    },
    rust: {
      como: 'La biblioteca estándar no lo trae. Lo pone la crate `mio`, que es la que usa Tokio.',
    },
    cuda: {
      noExiste:
        'La GPU no espera a que un canal tenga datos. Lo que se puede preguntar es si un trabajo encargado ha acabado, y eso es un aviso de terminación.',
    },
  },
  vecinos: [
    {
      termino: 'aviso-de-terminacion',
      vinculo: 'alternativa-a',
      explicacion: 'Uno dice que se puede empezar y el otro, que ya está hecho.',
    },
    {
      termino: 'reactor',
      vinculo: 'se-distingue-de',
      explicacion: 'El Reactor es la manera de organizar el programa alrededor de estos avisos.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_1999_kegel_the_c10k_problem',
      lugar: '«1. Serve many clients with each thread…»',
    },
    { recurso: 'man-pages-2026-epoll', lugar: '«DESCRIPTION»' },
  ],
});
