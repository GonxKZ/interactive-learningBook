import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bucle-de-eventos',
  nombre: 'bucle de eventos',
  ingles: 'event loop',
  variantes: ['bucles de eventos', 'event loop', 'event loops'],
  necesidad:
    'Hay miles de conexiones abiertas, casi todas calladas, y un solo hilo para atenderlas. No se puede dormir esperando a una, porque la que hable primero será otra.',
  definicion:
    'Bucle que duerme hasta que ocurre algo, llama a la función que se ocupa de ello y vuelve a dormirse.',
  frontera:
    'No le puede quitar el turno a nadie. Solo sigue cuando la función a la que ha llamado acaba o se para por su cuenta, así que una que tarde medio segundo deja a todas las demás esperando medio segundo.',
  falsosAmigos: [
    {
      palabra: 'planificador',
      idioma: 'es',
      aclaracion:
        'El del sistema operativo reparte procesadores entre hilos y puede interrumpir al que corre. Un bucle de eventos reparte su único hilo entre funciones, y espera a que se lo devuelvan.',
    },
  ],
  lenguajes: {
    cpp: {
      como: 'La norma no trae ninguno. Se usa el de una biblioteca, como Asio o Qt.',
    },
    java: {
      como: 'Con un `Selector` de `java.nio` se escribe a mano. Los hilos virtuales tienen uno debajo, que no se ve.',
      codigo:
        'while (true) {\n    selector.select();\n    for (var aviso : selector.selectedKeys()) atiende(aviso);\n    selector.selectedKeys().clear();\n}',
    },
    rust: {
      como: 'No está en la biblioteca estándar. Lo pone la que ejecuta los futuros, y la más usada es Tokio.',
    },
    cuda: {
      como: 'No tiene. El trabajo se pone en colas, los *streams*, y la GPU lo saca de ellas.',
    },
    c: {
      como: 'Se escribe a mano alrededor de `epoll_wait` en Linux, o con una biblioteca.',
      codigo:
        'for (;;) {\n    int n = epoll_wait(ep, avisos, 64, -1);\n    for (int i = 0; i < n; i++) atiende(&avisos[i]);\n}',
    },
    python: {
      como: 'Lo trae `asyncio`. Se pone en marcha con `asyncio.run` y acaba con la función que se le da.',
      codigo: 'asyncio.run(principal())',
    },
  },
  vecinos: [
    {
      termino: 'superbucle',
      vinculo: 'se-distingue-de',
      explicacion:
        'El de un programa empotrado sin sistema operativo mira todo en cada vuelta. Este se duerme y solo se ocupa de lo que ha pasado.',
    },
    {
      termino: 'asincronia',
      vinculo: 'parte-de',
      explicacion: 'Es la pieza que hace posible esperar varias cosas con un hilo.',
    },
    {
      termino: 'descriptor-de-archivo',
      vinculo: 'presupone',
      explicacion: 'Es lo que se le da al sistema para que diga cuándo tiene algo.',
    },
  ],
  citas: [
    { recurso: 'ostep-2023-ch33', lugar: '§33.1, pp. 1 y 2' },
    { recurso: '16_lib_2016_aosa_500l_web_crawler_asyncio_coroutines', lugar: '«Async»' },
  ],
});
