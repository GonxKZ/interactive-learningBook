import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'almacenamiento-local-de-hilo',
  nombre: 'almacenamiento local de hilo',
  ingles: 'thread-local storage',
  variantes: ['almacenamiento local de cada hilo', 'thread-local storage', 'thread_local'],
  necesidad:
    'La variable `errno` guarda el último error de la biblioteca de C. Si fuese una sola para todo el proceso, un hilo leería el error que acaba de provocar otro. Hace falta que el mismo nombre sea una variable distinta en cada hilo.',
  definicion:
    'Memoria de la que cada hilo tiene su propia copia, que nace con él y desaparece con él. Todos escriben el mismo nombre en el código, y cada uno llega a su copia sumando una distancia fija a un registro que en cada hilo vale otra cosa.',
  frontera:
    'La copia es de un hilo, pero su dirección vale en todo el proceso. Si un hilo le pasa a otro un puntero a su variable, el otro puede leerla y escribirla, y cuando el primero termina ese puntero deja de servir. Que haya una copia por hilo tampoco la separa por tarea: en un grupo de hilos que atiende muchas peticiones, la siguiente petición encuentra lo que dejó la anterior.',
  falsosAmigos: [
    {
      palabra: 'TLS',
      idioma: 'en',
      aclaracion:
        'Las mismas siglas son las de *Transport Layer Security*, el protocolo que cifra las conexiones de internet.',
    },
    {
      palabra: 'thread local storage',
      idioma: 'en',
      aclaracion:
        'La guía de CUDA llama así a los registros y a la memoria local de cada hilo de un kernel. Ahí es privada cualquier variable corriente, sin tener que pedirlo.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se declara con `thread_local` desde C23. En C11 la palabra era `_Thread_local`, que sigue valiendo. El valor inicial es una constante y lo recibe cada hilo al crearse.',
      codigo: 'thread_local int intentos = 3;',
    },
    cpp: {
      como: '`thread_local`, desde C++11. A diferencia de C, la variable puede tener constructor. Cada hilo lo ejecuta como muy tarde la primera vez que la usa, y al terminar llama al destructor.',
    },
    java: {
      como: 'No hay palabra clave. Un objeto `ThreadLocal<T>` guarda un valor distinto para cada hilo que lo consulta, y se lee con `get` y se cambia con `set`.',
      codigo: 'static final ThreadLocal<Integer> INTENTOS =\n    ThreadLocal.withInitial(() -> 3);',
    },
    python: {
      como: '`threading.local()` crea un objeto cuyos atributos son distintos en cada hilo. Lo que le asigna el hilo principal no existe para los demás, que tienen que asignarle lo suyo.',
      codigo: 'datos = threading.local()\ndatos.intentos = 3   # solo en este hilo',
    },
    rust: {
      como: 'La macro `thread_local!` declara la variable, y cada hilo le da su valor inicial la primera vez que la usa. Se accede con `with`, que presta la referencia solo mientras dura una función.',
      codigo: 'thread_local! { static INTENTOS: Cell<u32> = const { Cell::new(3) }; }',
    },
    cuda: {
      noExiste:
        '`nvcc` rechaza `thread_local` en el código del dispositivo. Las variables corrientes de un kernel ya son de cada hilo, en registros o en su memoria local, y duran lo que el kernel.',
    },
  },
  vecinos: [
    {
      termino: 'hilo',
      vinculo: 'presupone',
      explicacion: 'Con un solo hilo hay una sola copia y se comporta como una variable global.',
    },
    {
      termino: 'duracion-de-almacenamiento',
      vinculo: 'se-implementa-con',
      explicacion:
        'La norma de C dice cuánto dura una variable así, lo que su hilo. Cómo se consigue es asunto del formato del ejecutable, de la biblioteca y del procesador.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2013-drepper-tls', lugar: '§1 a §3' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 4' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.5.3' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.3.3 y §2.3.3.4' },
  ],
});
