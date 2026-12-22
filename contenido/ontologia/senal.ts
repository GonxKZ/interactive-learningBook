import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'senal',
  nombre: 'señal',
  ingles: 'signal',
  variantes: ['signal', 'señales'],
  necesidad:
    'A veces hay que avisar a un proceso de algo que no ha pedido: que alguien ha pulsado Ctrl+C, que un hijo ha terminado o que ha usado una dirección que no es suya. No está esperando nada, así que hay que interrumpirlo donde esté.',
  definicion:
    'Un aviso con un número y casi sin más contenido, que el núcleo deja apuntado en la ficha de un [[proceso|proceso]] por su cuenta o porque se lo pide otro. Al recibirlo, el proceso muere, se para, no hace nada o ejecuta una función suya, según el número y lo que tenga dicho.',
  frontera:
    'Las señales corrientes no se cuentan. Si llegan cinco iguales antes de que el proceso atienda la primera, queda apuntada una. Las que se llaman de tiempo real sí hacen cola y llevan un dato pequeño. Con varios hilos, además, hay que decidir cuál de ellos atiende cada señal.',
  falsosAmigos: [
    {
      palabra: 'interrupción',
      idioma: 'es',
      aclaracion:
        'La manda un dispositivo al procesador y la atiende el núcleo. La señal la manda el núcleo a un proceso y la atiende el proceso, en modo usuario.',
    },
    {
      palabra: 'señal de notificación',
      idioma: 'es',
      aclaracion:
        'En las bibliotecas de interfaces gráficas, como Qt, una *signal* es una llamada corriente a las funciones que se hayan apuntado. No interviene el sistema operativo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma tiene `signal` y seis señales. El resto, y `sigaction`, son de POSIX. Dentro de la función que atiende una señal casi nada está permitido. Se puede escribir en una variable `volatile sig_atomic_t` y poco más.',
      codigo:
        'static volatile sig_atomic_t parar = 0;\nstatic void acaba(int) { parar = 1; }\n\nsignal(SIGTERM, acaba);',
    },
    cpp: {
      como: 'Como en C, con `<csignal>`. Desde C++11 también se puede usar un `std::atomic` que no necesite cerrojos.',
    },
    java: {
      como: 'La máquina virtual se queda con ellas. Un programa puede pedir que se ejecute algo al terminar, con `Runtime.addShutdownHook`.',
    },
    python: {
      como: '`signal.signal` apunta una función. El intérprete solo toma nota de la señal, y ejecuta la función un poco después, entre dos instrucciones de Python y en el hilo principal.',
      codigo: 'signal.signal(signal.SIGTERM, lambda numero, marco: salir())',
    },
    rust: {
      como: 'No están en la biblioteca estándar. Se usan bibliotecas como `signal-hook`, que apuntan la señal y dejan que el programa la atienda fuera del manejador.',
    },
    cuda: {
      noExiste:
        'Un fallo dentro de un *kernel* le llega al proceso de la CPU como un código de error en la siguiente llamada, no como un aviso que lo interrumpa.',
    },
  },
  vecinos: [
    {
      termino: 'proceso',
      vinculo: 'presupone',
      explicacion: 'Una señal va dirigida a un proceso, y qué hace con ella está apuntado en su ficha.',
    },
    {
      termino: 'interrupcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Se parecen en que las dos cortan lo que se estaba haciendo. Una es del hardware para el núcleo y la otra, del núcleo para un proceso.',
    },
  ],
  citas: [
    {
      recurso: '03-especificacion-2025-man-man7_signal',
      lugar: '«Signal dispositions» y «Queueing and delivery semantics for standard signals»',
    },
  ],
});
