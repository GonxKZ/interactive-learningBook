import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reentrada',
  nombre: 'reentrada',
  ingles: 'reentrancy',
  variantes: ['reentrante', 'reentrantes', 'función reentrante'],
  necesidad:
    'El programa está en mitad de una función cuando entra un manejador, y el manejador llama a esa misma función. Ahora hay dos llamadas a medias y ninguna sabe de la otra.',
  definicion:
    'Volver a empezar una función antes de que haya terminado una llamada anterior. Es **reentrante** la función que lo aguanta sin estropear ninguna de las dos.',
  frontera:
    'Suele bastar con que todo lo que apunta esté en sus variables locales, porque cada llamada tiene las suyas en la pila. La estropean las variables `static` y globales, los registros de un periférico y llamar a otra función que no sea reentrante. Que una función use un cerrojo tampoco la hace reentrante, porque el manejador se quedaría esperando a quien ha interrumpido.',
  falsosAmigos: [
    {
      palabra: 'thread-safe',
      idioma: 'en',
      aclaracion:
        'Una función segura entre hilos puede protegerse con un cerrojo. Dentro de un manejador, ese cerrojo lo tiene el programa que está parado debajo, y no lo va a soltar.',
    },
    {
      palabra: 'cerrojo reentrante',
      idioma: 'es',
      aclaracion:
        'En Java, `ReentrantLock` es un cerrojo que un mismo hilo puede echar varias veces. Habla del cerrojo y no de la función que lo usa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma no usa la palabra. `strtok` guarda por dónde va en una variable suya y no es reentrante. POSIX añade `strtok_r`, que recibe esa variable de quien la llama.',
    },
    cpp: { como: 'Lo mismo que en C, y además los objetos que cambian al llamar a un método suyo.' },
    java: {
      noExiste:
        'No hay manejadores que entren entre dos instrucciones. El problema parecido es el de los hilos.',
    },
    python: {
      como: 'Un manejador puesto con `signal.signal` corre entre dos instrucciones de la máquina virtual y puede encontrarse a medias la función que interrumpe.',
    },
    rust: {
      como: 'Una variable `static mut` solo se toca dentro de `unsafe`, así que el código seguro no puede guardar estado como lo hace `strtok`.',
    },
    cuda: {
      noExiste: 'Un hilo de la GPU no se interrumpe para ejecutar otra función del mismo programa.',
    },
  },
  vecinos: [
    {
      termino: 'recursion',
      vinculo: 'se-distingue-de',
      explicacion:
        'En la recursión, la función se llama a sí misma en un punto que ha elegido. Aquí la segunda llamada llega en cualquier instrucción.',
    },
    {
      termino: 'duracion-de-almacenamiento',
      vinculo: 'presupone',
      explicacion: 'Una variable automática existe una vez por llamada. Una estática, una vez para todas.',
    },
    {
      termino: 'manejador-de-interrupcion',
      vinculo: 'presupone',
      explicacion: 'Es quien puede volver a llamar a lo que estaba a medias.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§5.2.4 y §7.26.5.9' },
    { recurso: 'barry-2024-mastering-freertos', lugar: '§8.1, «Function Reentrancy»' },
  ],
});
