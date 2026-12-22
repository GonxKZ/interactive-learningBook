import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hilo',
  nombre: 'hilo',
  ingles: 'thread',
  variantes: ['thread', 'hebra', 'hilos'],
  necesidad:
    'Un programa que espera a la red no puede atender mientras tanto a nada más, y uno que hace cuentas usa un procesador aunque haya dieciséis. Hace falta que avance por varios sitios a la vez sin partirlo en procesos que no se ven la memoria.',
  definicion:
    'Una línea de ejecución. Tiene su [[contador-de-programa|contador de programa]], sus registros y su [[pila|pila]], y avanza por su cuenta dentro de un [[proceso|proceso]]. Comparte con los demás hilos de ese proceso la memoria, los descriptores abiertos y casi todo lo demás.',
  frontera:
    'La pila es de cada uno por costumbre, porque nada impide a un hilo escribir en la de otro si tiene la dirección. Y en Linux la línea entre hilo y proceso la pone quien crea, que elige pieza a pieza qué se comparte. Se puede fabricar algo con la misma memoria y distinto número de proceso, que no es del todo ninguna de las dos cosas.',
  falsosAmigos: [
    {
      palabra: 'hilo hardware',
      idioma: 'es',
      aclaracion:
        'Es un juego de registros dentro de un núcleo del procesador, el sitio donde se ejecuta un hilo del sistema. Un procesador con dieciséis puede tener miles de hilos esperando turno.',
    },
    {
      palabra: 'thread',
      idioma: 'en',
      aclaracion:
        'En una GPU se llama igual a cada elemento de un cálculo. En las de NVIDIA avanzan en grupos de 32, y ningún sistema operativo los conoce de uno en uno.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En Unix, con `pthread_create` y `pthread_join`. La norma tiene los suyos desde C11, en `<threads.h>`, y son opcionales.',
      codigo: 'pthread_t h;\npthread_create(&h, nullptr, trabaja, &dato);\npthread_join(h, nullptr);',
    },
    cpp: {
      como: '`std::thread` y, desde C++20, `std::jthread`, que espera al hilo al destruirse. Olvidarse de esperar a un `std::thread` termina el programa.',
      codigo: 'std::jthread h{[&] { trabaja(dato); }};',
    },
    java: {
      como: 'Un `Thread` de siempre es uno del sistema. Desde Java 21 hay también hilos virtuales, que la máquina virtual reparte sobre unos pocos del sistema.',
      codigo: 'Thread.startVirtualThread(() -> trabaja(dato));',
    },
    python: {
      como: '`threading.Thread` crea un hilo del sistema. En CPython, salvo en la compilación especial sin ese cerrojo, solo uno ejecuta código de Python en cada momento, así que sirven para esperar y no para calcular más deprisa.',
      codigo: 'h = threading.Thread(target=trabaja, args=(dato,))\nh.start()\nh.join()',
    },
    rust: {
      como: '`std::thread::spawn` crea uno del sistema, y el compilador rechaza el programa si el hilo se lleva algo que no se puede compartir.',
      codigo: 'let h = std::thread::spawn(move || trabaja(dato));\nh.join().unwrap();',
    },
    cuda: {
      como: 'Se lanzan miles con una sola llamada, y cada uno sabe cuál es por `threadIdx`. Son otra cosa, porque avanzan juntos en grupos y no hay que crearlos ni esperarlos uno a uno.',
    },
  },
  vecinos: [
    {
      termino: 'proceso',
      vinculo: 'se-distingue-de',
      explicacion:
        'El proceso tiene la memoria y los archivos. El hilo es lo que avanza por el código. Todo proceso tiene al menos uno.',
    },
    {
      termino: 'pila',
      vinculo: 'presupone',
      explicacion:
        'Cada hilo está a mitad de unas llamadas distintas, y necesita su propia pila para saber por dónde se vuelve.',
    },
    {
      termino: 'nucleo-de-procesador',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los fabricantes llaman también hilo a cada juego de registros de un núcleo del procesador. Los de este término los crea el programa, y puede haber miles.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-26-threads-intro', lugar: 'págs. 1 y 2' },
    { recurso: '03-especificacion-2025-man-man2_clone', lugar: '«CLONE_THREAD» y «CLONE_VM»' },
  ],
});
